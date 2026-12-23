/* Storage. The link is the key: a capsule's folder name and its encryption key are both derived from the
   link's ID, and the ID itself is never written down. A copy of this disk is unreadable without the links. */
import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import zlib from 'node:zlib'
import { promisify } from 'node:util'
import { AsyncLocalStorage } from 'node:async_hooks'
import { part, partOf, span, withNotes, redact, kindOf } from '../cli/code2go.mjs'

const scrypt = promisify(crypto.scrypt), gunzip = promisify(zlib.gunzip), gzip = promisify(zlib.gzip)
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export const DAY = 864e5
export const LIMIT = { link: 5e6, original: 25e6, originals: 25e6, unpacked: 60e6, days: 30, total: Number(process.env.MAX_TOTAL_BYTES) || 4e9, requests: 50, versions: 40, added: 10e6, notes: 60, words: 100_000 }
export const DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.resolve('data')

export class Problem extends Error { constructor(status, zh, en) { super(en); this.status = status; this.zh = zh; this.en = en } }
export const newId = (n = 12) => Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')
export const validId = (id) => /^[1-9A-HJ-NP-Za-km-z]{12}$/.test(id)
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex')

export const seal = (key, data) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv), body = Buffer.concat([c.update(data), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]) }
export const unseal = (key, data) => { const d = crypto.createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)); d.setAuthTag(data.subarray(12, 28)); return Buffer.concat([d.update(data.subarray(28)), d.final()]) }

const keys = new Map(), open = new Map() // small caches, in memory only
async function derive(id) {
  if (keys.has(id)) return keys.get(id)
  // 'tsugi/v1' is the product's earlier name. It stays: the place and key of every stored link come from it.
  const k = await scrypt(id, 'tsugi/v1', 48, { N: 16384, r: 8, p: 1 }), v = { dir: path.join(DIR, k.subarray(0, 16).toString('hex')), key: k.subarray(16) }
  keys.set(id, v); if (keys.size > 500) keys.delete(keys.keys().next().value)
  return v
}
const GONE = () => new Problem(404, '这个链接不存在，或者已经过期、被撤回', 'This link does not exist, has expired, or was taken back')
/** What is known about a link without opening it: enough to delete it or keep it longer. */
async function bare(id) {
  if (!validId(id)) throw GONE()
  const { dir, key } = await derive(id); let m
  try { m = JSON.parse(await fs.readFile(path.join(dir, 'meta.json'), 'utf8')) } catch { throw GONE() }
  if (m.expires < Date.now()) { await fs.rm(dir, { recursive: true, force: true }); open.delete(id); throw GONE() }
  return { m, dir, key }
}
/** `at` is where the sealed files are: beside meta.json, or in a folder of their own once the code was changed. */
async function meta(id) { const { m, dir, key } = await bare(id), at = m.at ? path.join(dir, m.at) : dir; return m.lock ? { m, dir, at, ...(await unlock(id, m, dir)) } : { m, dir, at, key, code: '' } }
const writeMeta = async (dir, m) => { const f = path.join(dir, `meta.${newId(6)}`); await fs.writeFile(f, JSON.stringify(m)); await fs.rename(f, path.join(dir, 'meta.json')) }

// ---------------------------------------------------------------- access codes, for links that ask for one
/* With a code, the key comes from the link and the code together. The code itself is never written down, so neither the
   link nor this disk opens the capsule without it, and a forgotten one cannot be recovered. */
const PLAIN = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', TRIES = 30
export const newCode = (n = 4) => Array.from({ length: n }, () => PLAIN[crypto.randomInt(PLAIN.length)]).join('')
/** Typed on a phone, with a Chinese keyboard or in lower case, it is still the same code. */
export const codeOf = (x) => (typeof x === 'string' ? x.normalize('NFKC').replace(/\s+/g, '').toUpperCase().slice(0, 40) : '')
const held = new AsyncLocalStorage(), opened = new Map(), misses = new Map() // the codes one request brought; keys of right codes; wrong ones per link, in memory only
export const withCodes = (map, any, fn) => held.run({ map, any: new Set(any.filter(Boolean)) }, fn)
export const present = (code) => { const c = codeOf(code); if (c) held.getStore()?.any.add(c) }
const LOCKED = (wrong) => Object.assign(wrong ? new Problem(401, '提取码不对', 'That access code is not right') : new Problem(401, '这个链接需要提取码，请向发给你的人要。命令行加 --code 提取码（需要 Code2go 0.4 或更新），读地址就在后面加 ?code=提取码', 'This link needs an access code; ask whoever sent it. In the tool add --code CODE (Code2go 0.4 or newer), or add ?code=CODE to the address'), { locked: true, wrong })
const stretch = (id, code, salt) => scrypt(`${id}\0${code}`, Buffer.from(salt, 'hex'), 32, { N: 16384, r: 8, p: 1 })
const recall = (k, key) => { opened.set(k, key); if (opened.size > 500) opened.delete(opened.keys().next().value) }
async function unlock(id, m, dir) {
  const h = held.getStore(), tries = [...new Set([h?.map.get(id), ...(h?.any || [])].filter(Boolean))], name = (c) => `${dir}:${m.lock.salt}:${c}`
  for (const code of tries) if (opened.has(name(code))) { h.any.add(code); return { key: opened.get(name(code)), code } }
  for (const code of tries) { // every new wrong code counts, before it is tried, whoever tries it; the same one again teaches nobody anything
    let x = misses.get(dir); if (!x || x.until < Date.now()) misses.set(dir, (x = { seen: new Set(), until: Date.now() + DAY })); if (misses.size > 5000) misses.delete(misses.keys().next().value)
    if (x.seen.has(code)) continue; if (x.seen.size >= TRIES) throw new Problem(429, '输错太多次了，请明天再试，或让发链接的人换一个提取码', 'Too many wrong codes; try again tomorrow, or have the owner set a new one')
    x.seen.add(code); const key = await stretch(id, code, m.lock.salt)
    try { unseal(key, Buffer.from(m.lock.check, 'base64')) } catch { continue }
    x.seen.delete(code); recall(name(code), key); h.any.add(code); return { key, code }
  }
  throw LOCKED(tries.length > 0)
}
async function lockFor(id, code) { if (code.length < 4) throw new Problem(400, '提取码至少 4 位', 'An access code needs at least 4 characters'); const salt = crypto.randomBytes(16).toString('hex'), key = await stretch(id, code, salt); recall(`${(await derive(id)).dir}:${salt}:${code}`, key); held.getStore()?.any.add(code); return { key, lock: { salt, check: seal(key, Buffer.from('ok')).toString('base64') } } }
const owner = (m, token) => { const a = Buffer.from(sha(String(token || ''))), b = Buffer.from(m.token); if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Problem(403, '只有发出链接的人才能这样做', 'Only the person who made this link can do that') }

// ---------------------------------------------------------------- what a capsule may contain
const str = (x, n = 2e6) => (typeof x === 'string' ? x.slice(0, n) : ''), int = (x) => (Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0), list = (x, n) => (Array.isArray(x) ? x.slice(0, n) : [])
/** A shared address: a server share or a cloud drive, never a script or an unknown scheme. */
const place = (x) => (x && typeof x === 'object' && ['smb', 'afp', 'nfs', 'webdav', 'gdrive', 'folder', 'link'].includes(x.kind) ? { kind: x.kind, root: str(x.root, 300), rel: str(x.rel, 1500), url: /^(?:smb|afp|nfs|https):\/\/[^\s"<>]+$/.test(x.url || '') ? str(x.url, 2500) : '' } : null)
const when = (x) => (Number.isFinite(x) && x > 0 && x < 1e14 ? Math.round(x) : null)
const KINDS = ['image', 'pdf', 'video', 'audio', 'model', 'archive', 'office', 'data', 'text'], STATES = ['current', 'spare', 'source', 'old', 'temp'], ROLES = ['given', 'delivered', 'made', 'read', 'used', 'linked']
const marks = (x) => (x && Array.isArray(x.i) ? { i: list(x.i, 60).map(int), r: str(x.r, 60).replace(/[^gdmrul]/g, 'u') } : null)
const past = (x) => list(x, 80).filter((h) => Array.isArray(h) && Number.isInteger(h[0])).map((h) => (h[1] === null || h[1] === false ? [int(h[0]), h[1]] : [int(h[0]), int(h[1]), int(h[2]), h[3] == null ? null : str(h[3], 400_000)]))
/** Which part of a conversation this is. */
const portion = (x, n) => { const y = x && typeof x === 'object' ? x : {}, i = list(y.i, 2).map(int); return { v: /^\d{1,4}(?:\.\d{1,4}){0,4}$/.test(y.v) ? y.v : '1', name: str(y.name, 60).trim(), from: int(y.from), to: int(y.to), ...Object.fromEntries(['whole', 'head', 'tail', 'half', 'late'].filter((k) => y[k]).map((k) => [k, true])), ...(x ? {} : { whole: true }), i: i.length === 2 ? i : [0, n] } }
/** Rebuilds an upload field by field, so nothing unexpected is ever stored or shown. */
export function clean(b) {
  if (!b || typeof b !== 'object' || b.v !== 1 || !Array.isArray(b.log)) throw new Problem(400, '内容格式不对', 'Not a Code2go capsule')
  const out = {
    v: 1, kind: b.kind === 'paste' ? 'paste' : 'session', lang: b.lang === 'zh' ? 'zh' : 'en', title: str(b.title, 160) || 'Untitled', gist: str(b.gist, 300).replace(/\s+/g, ' ').trim(), brief: str(b.brief, 40_000), note: str(b.note, 4000), created: Date.now(),
    source: { agent: str(b.source?.agent, 60), session: str(b.source?.session, 120), transcript: str(b.source?.transcript, 1000), cwd: str(b.source?.cwd, 1000), first: when(b.source?.first), last: when(b.source?.last) },
    machine: { id: str(b.machine?.id, 60), name: str(b.machine?.name, 120), os: str(b.machine?.os, 80) }, owner: { name: str(b.owner?.name, 120), contact: str(b.owner?.contact, 200) }, drop: b.drop && typeof b.drop === 'object' ? { name: str(b.drop.name, 200), url: /^(?:smb|afp|nfs):\/\/[^\s"<>]+$/.test(b.drop.url || '') ? str(b.drop.url, 1500) : '', drive: /^https:\/\/[^\s"<>]+$/.test(b.drop.drive || '') ? str(b.drop.drive, 1500) : '' } : null,
    stats: Object.fromEntries(['users', 'words', 'steps', 'subagents', 'compactions', 'files', 'stay', 'sent'].map((k) => [k, int(b.stats?.[k])])),
    log: list(b.log, 60_000).flatMap((e) => e?.r === 'u' ? [{ r: 'u', n: int(e.n), x: str(e.x), t: when(e.t), ...(e.h ? { h: 1 } : {}), ...(e.add ? { add: 1, by: str(e.by, 80) } : {}) }] : e?.r === 'a' ? [{ r: 'a', x: str(e.x), t: when(e.t) }] : e?.r === 'c' ? [{ r: 'c' }] : e?.r === 's' && /^T\d{4,6}$/.test(e.id) ? [{ r: 's', id: e.id, k: str(e.k, 60), x: str(e.x, 400), ok: e.ok !== false, len: int(e.len), t: when(e.t) }] : []),
    out: {}, subs: list(b.subs, 500).map((s) => ({ name: str(s?.name, 160), task: str(s?.task, 8000), report: str(s?.report, 200_000), steps: int(s?.steps), ...(Number.isInteger(s?.at) ? { at: int(s.at) } : {}) })), files: [], folders: list(b.folders, 80).map((d) => ({ path: str(d?.path, 1000), count: int(d?.count), bytes: int(d?.bytes) })), previews: {}, removed: {}
  }
  for (const [k, o] of Object.entries(b.out || {}).slice(0, 60_000)) if (/^T\d{4,6}$/.test(k)) out.out[k] = { i: str(o?.i, 6000), o: str(o?.o, 6000), cut: !!o?.cut }
  for (const f of list(b.files, 240)) {
    if (!/^[FI]\d{1,3}$/.test(f?.id)) continue
    const c = f.card, g = { id: f.id, name: str(f.name, 300), path: f.path ? str(f.path, 1500) : null, kind: KINDS.includes(f.kind) ? f.kind : 'text', size: f.size == null ? null : int(f.size), mtime: when(f.mtime), sha: str(f.sha, 40), roles: list(f.roles, 6).filter((r) => ROLES.includes(r)), refs: list(f.refs, 6).filter((r) => /^[UT]\d+$/.test(r)), drive: f.drive ? { name: str(f.drive.name, 120), external: !!f.drive.external } : null, share: place(f.share), gone: !!f.gone, changed: !!f.changed, pasted: !!f.pasted, copies: list(f.copies, 20).map((x) => str(x, 1500)) }
    if (c && typeof c === 'object') g.card = { state: STATES.includes(c.state) ? c.state : 'source', what: str(c.what, 1500), key: list(c.key, 40).map((x) => str(x, 600)), fetch: str(c.fetch, 600), ...(c.by ? { by: str(c.by, 80) } : {}) }
    if (/^F\d{1,3}$/.test(f.via)) g.via = f.via; if (f.hint) g.hint = str(f.hint, 120); if (typeof f.text === 'string') g.text = str(f.text, 260_000); if (typeof f.facts === 'string') g.facts = str(f.facts, 4000)
    const w = marks(f.marks); if (w) g.marks = w; if (g.text != null && Array.isArray(f.was)) g.was = past(f.was); if (f.later) g.later = true; if (f.then) g.then = true; if (f.held) g.held = true; if (f.added) g.added = g.pasted = true
    out.files.push(g)
    const p = b.previews?.[f.id]
    if (typeof p === 'string' && p.length < 600_000) { const d = Buffer.from(p.slice(0, 16), 'base64'); if (d.readUInt16BE(0) === 0xffd8 || d.readUInt32BE(0) === 0x89504e47) out.previews[f.id] = p }
  }
  for (const [k, n] of Object.entries(b.removed || {}).slice(0, 20)) out.removed[str(k, 40)] = int(n)
  out.part = portion(b.part, out.log.length); if (b.hide && typeof b.hide === 'object') out.hide = { mine: !!b.hide.mine, some: !!b.hide.some }
  if (b.box && typeof b.box === 'object') out.box = { mode: b.box.mode === 'task' ? 'task' : 'sealed', about: str(b.box.about, 300), pack: str(b.box.pack, 60_000), never: list(b.box.never, 30).map((x) => str(x, 200)) }
  return out
}

// ---------------------------------------------------------------- operations
let used = 0
export async function create(raw, gzipped, { days, max, after, code } = {}) {
  let json
  try { json = JSON.parse((gzipped ? await gunzip(raw, { maxOutputLength: LIMIT.unpacked }) : raw).toString('utf8')) } catch { throw new Problem(400, '读不懂上传的内容', 'Could not read the upload') }
  const b = clean(json), old = after?.length ? await earlier(after, b) : null; if (old) b.part.v = old.v
  return { ...(await save(b, { days, max, code, versions: old?.list })), v: b.part.v }
}
const label = (b) => b.part?.v || '1'
/** The same conversation handed over again: which versions came before. Their links are left out, since they were given to other people.
    Every hand-off of one conversation counts on from the same number, whichever link a version was made from. */
async function earlier(ids, b) {
  const all = new Map(), kin = []; let last = 0; if (!b.source.session) return null
  for (const id of ids) try {
    const { at, key } = await meta(id), { b: was, core } = await load(id), s = await state(at, key); if (was.source.session !== b.source.session) continue
    const shift = (was.part?.i[0] || 0) - b.part.i[0]; kin.push(id); last = Math.max(last, s.last || 0)
    for (const x of [...s.versions.filter((x) => !x.old && x.from < core).map((x) => ({ ...x, to: Math.min(x.to, core) })), { v: label(was), name: was.part?.name || '', from: 0, to: core, at: was.created }]) { last = Math.max(last, parseInt(x.v, 10) || 1); all.set(x.v, { v: x.v, name: x.name, at: x.at, from: x.from + shift, to: x.to + shift }) }
  } catch {}
  if (!kin.length) return null; const v = last + 1; for (const id of kin) await change(id, ({ s }) => { s.last = Math.max(s.last || 0, v) }).catch(() => {})
  return { v: String(v), list: [...all.values()].filter((x) => x.from >= 0 && x.to <= b.log.length).sort((x, y) => parseFloat(x.v) - parseFloat(y.v)).slice(-LIMIT.versions) }
}
/** `blobs` are files that travel whole: [{ id, name, data }]. With a `code`, the link alone does not open it. */
export async function save(bundle, { days = 7, max = LIMIT.days, expires, versions, code, blobs = [] } = {}) {
  let gz = await gzip(JSON.stringify(bundle), { level: 9 }); if (!bundle.stats.sent && bundle.files.length) { bundle.stats.sent = gz.length; gz = await gzip(JSON.stringify(bundle), { level: 9 }) }
  if (gz.length > LIMIT.link * 1.1) throw new Problem(413, '超过 5 MB 上限', 'Over the 5 MB limit')
  const extra = blobs.reduce((a, f) => a + f.data.length, 0); if (extra > LIMIT.originals) throw new Problem(413, '文件合计超过 25 MB', 'The files exceed 25 MB in all')
  if (used + gz.length + extra > LIMIT.total) throw new Problem(507, '空间满了，请稍后再试', 'Storage is full, please try again later')
  const id = newId(), token = newId(32), { dir, key: own } = await derive(id), now = Date.now(), locked = code ? await lockFor(id, code) : null, key = locked?.key || own
  const m = { created: now, expires: expires || now + Math.min(Math.max(1, Number(days) || 7), max) * DAY, bytes: gz.length, token: sha(token), extra, ...(locked ? { lock: locked.lock } : {}) }
  await fs.mkdir(dir, { recursive: true }); await fs.writeFile(path.join(dir, 'bundle'), seal(key, gz)); for (const f of blobs) await fs.writeFile(path.join(dir, `original-${f.id}`), seal(key, f.data))
  if (versions?.length || blobs.length) await fs.writeFile(path.join(dir, 'state'), seal(key, Buffer.from(JSON.stringify({ asks: [], extras: Object.fromEntries(blobs.map((f) => [f.id, sent(f)])), versions: versions || [] })))); await writeMeta(dir, m); used += gz.length + extra
  return { id, token, expires: m.expires, bytes: gz.length, title: bundle.title, ...(code ? { code } : {}) }
}
const sent = (f) => ({ given: { name: f.name, bytes: f.data.length, ok: true, at: Date.now() } })
/** The capsule as it stands now: what was handed over, and after it what people added on the page. `core` is where the additions begin. */
export async function load(id) {
  const { m, dir, at, key, code } = await meta(id), s = await state(at, key), sig = s.notes.map((n) => n.id).join(); let o = open.get(id)
  if (!o || o.sig !== sig) {
    const raw = o?.raw || JSON.parse((await gunzip(unseal(key, await fs.readFile(path.join(at, 'bundle'))), { maxOutputLength: LIMIT.unpacked })).toString('utf8')), notes = []
    for (const n of s.notes) notes.push({ id: n.id, at: n.at, by: n.by, ...JSON.parse(unseal(key, await fs.readFile(path.join(at, `note-${n.id}`))).toString('utf8')) })
    o = { raw, sig, notes, b: withNotes(raw, notes) }; open.set(id, o); while (open.size > 12) open.delete(open.keys().next().value)
  }
  return { b: s.drop && !o.b.drop ? { ...o.b, drop: s.drop } : o.b, core: o.raw.log.length, notes: o.notes, code, expires: m.expires, bytes: m.bytes, extras: s.extras, last: s.last || 0, versions: s.versions.filter((v) => !v.old && v.from < v.to && (!v.d || existsSync(path.join(DIR, v.d, 'meta.json')))) }
}

// Requests, and the originals they brought: one sealed file beside the capsule.
// extras: { F06: { given: { name, bytes, ok, at } | placed: { kind, root, rel, url } } }, X1, X2… for files that were never in the index
async function state(at, key) { try { return { versions: [], notes: [], ...JSON.parse(unseal(key, await fs.readFile(path.join(at, 'state'))).toString('utf8')) } } catch { return { asks: [], extras: {}, versions: [], notes: [] } } }
const locks = new Map()
/** One change at a time per capsule, so two uploads cannot overwrite each other's record. */
async function inTurn(id, fn) {
  const before = locks.get(id) || Promise.resolve(); let done; const mine = new Promise((r) => (done = r)); locks.set(id, before.then(() => mine)); await before
  try { return await fn() } finally { done(); if (locks.size > 500) locks.clear() }
}
const change = (id, fn) => inTurn(id, async () => { const { m, dir, at, key, code } = await meta(id), s = await state(at, key), { b, core } = await load(id), out = await fn({ m, at, key, code, s, b, core }); if (m.lock) m.kids = s.versions.filter((v) => v.d).map((v) => v.d); await fs.writeFile(path.join(at, 'state'), seal(key, Buffer.from(JSON.stringify(s)))); await writeMeta(dir, m); return out })
const find = (s, rid) => s.asks.find((a) => a.rid === rid) || (() => { throw new Problem(404, '没有这个请求', 'No such request') })()
const named = (b, a) => b.files.find((f) => f.id === a.file)?.name
/** A file that arrived or was put somewhere answers every request that was waiting for it. */
const settle = (s, key, to, rid) => { for (const a of s.asks) if (a.rid === rid || a.file === key) { a.state = to; a.file ||= key } }

export const ask = (id, { file, want, from, note }) => change(id, ({ s, b }) => {
  const f = b.files.find((x) => x.id === file && x.path); if (!f && !str(want).trim()) throw new Problem(404, '没有这个文件', 'No such file')
  const same = s.asks.find((a) => a.state === 'waiting' && (f ? a.file === f.id : a.want === str(want, 400))); if (same) return same.rid // asking twice is one request
  if (s.asks.length >= LIMIT.requests) throw new Problem(429, '这个链接收到的索取太多了，请直接联系主人', 'Too many requests on this link; contact the owner directly')
  const a = { rid: newId(), ...(f ? { file: f.id } : { want: str(want, 400) }), from: str(from, 200), note: str(note, 600), at: Date.now(), state: 'waiting' }; s.asks.push(a); return a.rid
})
export async function asks(id, token) { // a project answers for its versions too
  const { m, at, key } = await meta(id); owner(m, token); const s = await state(at, key), { b } = await load(id), out = s.asks.map((a) => ({ ...a, name: named(b, a) }))
  for (const v of s.versions.filter((v) => v.id)) try { const c = await meta(v.id), k = (await state(c.at, c.key)).asks; if (k.length) { const { b: cb } = await load(v.id); out.push(...k.map((a) => ({ ...a, name: named(cb, a), cap: v.id, v: v.v }))) } } catch {}
  return out
}
// ---- questions to a black box. What its pack cannot answer waits for the owner.
const asked = (s, qid) => (s.qs || []).find((q) => q.qid === qid) || (() => { throw new Problem(404, '没有这个问题', 'No such question') })()
export const question = (id, { q, from }) => change(id, ({ s, b }) => {
  if (!b.box) throw new Problem(400, '这个链接不是黑盒', 'This link is not a black box'); const t = str(q, 1000).trim(); if ([...t].length < 2) throw new Problem(400, '请写下问题', 'Please write a question')
  s.qs ||= []; if (s.qs.length >= 400) throw new Problem(429, '这个黑盒收到的问题太多了，请直接联系主人', 'This box has had too many questions; contact its owner')
  const x = { qid: newId(), q: t, from: str(from, 80), at: Date.now(), state: 'new', a: '', by: '' }; s.qs.push(x); return x
})
export const settle2 = (id, qid, { a, by, state }) => change(id, ({ s }) => Object.assign(asked(s, qid), { a: str(a, 6000), by, state, done: Date.now() }))
export async function questionOf(id, qid) { const { at, key } = await meta(id); return asked(await state(at, key), qid) }
export async function questions(id, token) { const { m, at, key } = await meta(id); owner(m, token); return (await state(at, key)).qs || [] }
/** The owner answers. With `add`, the answer joins what the box may tell from now on. */
export const replyTo = (id, qid, token, a, add) => change(id, async ({ m, at, key, s, b }) => {
  owner(m, token); const x = asked(s, qid), t = str(a, 6000).trim(); if (!t) throw new Problem(400, '回答是空的', 'The answer is empty')
  Object.assign(x, { a: t, by: 'owner', state: 'answered', done: Date.now() })
  if (add && b.box) { const next = { ...b, box: { ...b.box, pack: `${b.box.pack}\n\nQ: ${x.q}\nA: ${t}`.slice(0, 60_000) } }, gz = await gzip(JSON.stringify(next), { level: 9 }); await fs.writeFile(path.join(at, 'bundle'), seal(key, gz)); open.delete(id) }
  return x
})

/** One request, for the page its address opens. */
export async function request(id, rid) { const { at, key } = await meta(id), { b, expires, extras, code } = await load(id), a = find(await state(at, key), rid); return { a, b, code, f: b.files.find((f) => f.id === a.file), expires, extras } }

const matches = (f, data) => { const h = crypto.createHash('sha256').update(data).digest('hex'); return !!f?.sha && f.sha.length >= 24 && !f.sha.startsWith('~') && h.startsWith(f.sha) }
/** Stores an original. With a request's address instead of the owner's token, it may not replace one already verified. */
export const give = (id, { token, rid, file, name, data }) => change(id, async ({ m, at, key, s, b }) => {
  let k = file
  if (rid) { const a = find(s, rid); if (a.state === 'declined') throw new Problem(409, '这个请求已经谢绝了', 'This request was declined'); k = a.file || 'new' } else owner(m, token)
  const f = b.files.find((x) => x.id === k && x.path); if (!f && k !== 'new') throw new Problem(404, '没有这个文件', 'No such file')
  if (!data.length) throw new Problem(400, '文件是空的', 'The file is empty')
  if (k === 'new') k = `X${Object.keys(s.extras).filter((x) => /^X/.test(x)).length + 1}`
  const was = s.extras[k]?.given, ok = matches(f, data); if (rid && was?.ok && !ok) throw new Problem(409, '已经有一份和交接时完全一致的原件了', 'An original identical to the one at hand-off is already here')
  const sum = m.extra - (was?.bytes || 0) + data.length
  if (sum > LIMIT.originals) throw new Problem(413, '这个链接给出的原件合计超过 25 MB', 'Originals on one link may not exceed 25 MB in all')
  if (used + data.length > LIMIT.total) throw new Problem(507, '空间满了', 'Storage is full')
  await fs.writeFile(path.join(at, `original-${k}`), seal(key, data)); used += data.length - (was?.bytes || 0); m.extra = sum
  s.extras[k] = { given: { name: str(name, 200).replace(/[\\/\u0000-\u001f]/g, '_') || f?.name || k, bytes: data.length, ok, at: Date.now() } }; settle(s, k, 'given', rid); return { key: k, ok }
})
/** Records that an original now sits somewhere shared. */
export const put = (id, { token, rid, file, at }) => change(id, ({ m, s, b }) => {
  let k = file; if (rid) k = find(s, rid).file || 'new'; else owner(m, token)
  const x = place(at); if (!x || !(x.url || x.rel)) throw new Problem(400, '请给出文件放在哪里', 'Say where the file is'); if (k !== 'new' && !b.files.some((f) => f.id === k)) throw new Problem(404, '没有这个文件', 'No such file')
  if (k === 'new') k = `X${Object.keys(s.extras).filter((e) => /^X/.test(e)).length + 1}`
  if (rid && s.extras[k]?.given?.ok) throw new Problem(409, '已经有一份和交接时完全一致的原件了', 'An original identical to the one at hand-off is already here')
  s.extras[k] = { placed: x }; settle(s, k, 'placed', rid); return { key: k }
})
export const decline = (id, rid) => change(id, ({ s }) => { const a = find(s, rid); if (a.state === 'waiting') a.state = 'declined' })
export async function original(id, k) { const { at, key } = await meta(id), g = (await state(at, key)).extras[k]?.given; if (!g) throw new Problem(404, '主人还没有给这个原件', 'The owner has not sent this original'); return { name: g.name, data: unseal(key, await fs.readFile(path.join(at, `original-${k}`))) } }
/** The folders of every version cut from a link. Without its code only the names kept beside it are known. */
async function kids(id, m) { try { const c = await meta(id); return (await state(c.at, c.key)).versions.filter((v) => v.d).map((v) => v.d) } catch { return m.kids || [] } }
const beside = async (d) => { const dir = path.join(DIR, path.basename(d)); try { return { dir, m: JSON.parse(await fs.readFile(path.join(dir, 'meta.json'), 'utf8')) } } catch { return null } }
/** Keeps a project longer, for its owner, and points requests at the company's shared folder when the project has none. */
export async function keepFor(id, token, days, drop) { const { m, dir } = await bare(id); owner(m, token); m.expires = Math.max(m.expires, Date.now() + days * DAY); await writeMeta(dir, m); if (drop) await change(id, ({ s }) => { s.drop = drop }).catch((e) => { if (!e.locked) throw e }); for (const d of await kids(id, m)) { const c = await beside(d); if (c) { c.m.expires = Math.max(c.m.expires, m.expires); await writeMeta(c.dir, c.m) } } }
/** Deletes a link and every version cut from it. */
async function drop(id) {
  const { m, dir } = await bare(id), gone = async (dir, m) => { await fs.rm(dir, { recursive: true, force: true }); used = Math.max(0, used - m.bytes - (m.extra || 0)) }; let ids = null
  try { const c = await meta(id); ids = (await state(c.at, c.key)).versions.filter((v) => v.id).map((v) => v.id) } catch {}
  if (ids) for (const v of ids) await drop(v).catch(() => {}); else for (const d of m.kids || []) { const c = await beside(d); if (c) await gone(c.dir, c.m) }
  await gone(dir, m); open.delete(id)
}
export async function remove(id, token) { owner((await bare(id)).m, token); await drop(id) }

// ---------------------------------------------------------------- setting, changing and removing the code of a link that exists
/** Everything is sealed again under the new key in a folder of its own, and only then does meta.json point there: a crash leaves one or the other, never a mix. Versions cut from the link follow it. */
export async function relock(id, token, code, trusted) {
  const list = await inTurn(id, async () => {
    const { m, dir, at, key } = await meta(id); if (!trusted) owner(m, token); const s = await state(at, key), next = code ? await lockFor(id, code) : { key: (await derive(id)).key }, sub = `k${newId(8)}`, to = path.join(dir, sub)
    const sealed = (await fs.readdir(at)).filter((f) => /^(?:bundle|state|original-\w+|note-\w+)$/.test(f)); await fs.mkdir(to); for (const f of sealed) await fs.writeFile(path.join(to, f), seal(next.key, unseal(key, await fs.readFile(path.join(at, f)))))
    const { lock, kids, ...rest } = m, versions = s.versions.filter((v) => v.id); await writeMeta(dir, { ...rest, at: sub, ...(code ? { lock: next.lock, kids: versions.map((v) => v.d) } : {}) })
    if (m.at) await fs.rm(at, { recursive: true, force: true }); else for (const f of sealed) await fs.rm(path.join(dir, f), { force: true }); misses.delete(dir); return versions
  })
  for (const v of list) await relock(v.id, null, code, true).catch(() => {})
}

// ---------------------------------------------------------------- words and small files that people add on the page
/** Files as a browser sends them, turned into entries of the index, the pictures drawn for them, and the files themselves. */
export function take(list_, first, ref) {
  const files = [], previews = {}, blobs = []; let sum = 0
  for (const f of list(list_, 21)) {
    if (files.length === 20) throw new Problem(413, '一次最多 20 个文件', 'At most 20 files at a time')
    const data = Buffer.from(str(f?.data, 2e7), 'base64'), name = str(f?.name, 200).replace(/[\\/\u0000-\u001f]/g, '_').trim() || 'file', id = `F${String(first + files.length).padStart(2, '0')}`; if (!data.length) throw new Problem(400, `文件是空的：${name}`, `This file is empty: ${name}`)
    if ((sum += data.length) > LIMIT.added) throw new Problem(413, '一次最多放 10 MB 的文件', 'At most 10 MB of files at a time')
    let kind = kindOf(name), text; if (data.length <= 200_000 && ['text', 'data'].includes(kind) && !data.includes(0)) try { text = redact(new TextDecoder('utf-8', { fatal: true }).decode(data)) } catch {}
    if (kind === 'text' && text == null && data.length <= 200_000) kind = 'data'
    const picture = (d) => d.length > 8 && (d.readUInt16BE(0) === 0xffd8 || d.readUInt32BE(0) === 0x89504e47), p = Buffer.from(str(f.preview, 600_000), 'base64'); if (picture(p) && p.length < 440_000) previews[id] = p.toString('base64'); else if (picture(data) && data.length < 440_000) previews[id] = data.toString('base64')
    files.push({ id, name, path: null, kind, size: data.length, mtime: null, sha: sha(data).slice(0, 32), roles: ['given'], refs: [ref], gone: false, changed: false, pasted: true, added: true, copies: [], ...(text != null ? { text } : {}) }); blobs.push({ id, name, data })
  }
  return { files, previews, blobs }
}
export const words = (x) => { if (typeof x === 'string' && x.length > LIMIT.words) throw new Problem(413, '文字太长了，请作为文件放进来', 'That is too much text; add it as a file instead'); return redact(str(x)).trim() }
/** Anyone who can read a link may add to its end. Whoever wrote it, or the owner of the link, can take it away again. */
export const addNote = (id, { x, by, files } = {}) => change(id, async ({ m, at, key, s, b }) => {
  if (b.box) throw new Problem(400, '黑盒里不能加东西', 'Nothing can be added to a black box'); const t = words(x), first = 1 + Math.max(s.nf || 0, b.files.reduce((a, f) => (f.id[0] === 'F' ? Math.max(a, +f.id.slice(1)) : a), 0)), got = take(files, first, 'U0')
  if (!t && !got.files.length) throw new Problem(400, '先写点什么，或放一个文件', 'Write something or add a file first'); if (s.notes.length >= LIMIT.notes || first + got.files.length > 999) throw new Problem(429, '这个链接里补充的内容太多了', 'Too much has been added to this link already')
  const body = seal(key, Buffer.from(JSON.stringify({ x: t, files: got.files, previews: got.previews }))), bytes = body.length + got.blobs.reduce((a, f) => a + f.data.length, 0), token = newId(32), nid = `N${(s.nn = (s.nn || 0) + 1)}`
  if (m.extra + bytes > LIMIT.originals) throw new Problem(413, '这个链接里放的文件合计超过 25 MB', 'Files on one link may not exceed 25 MB in all'); if (used + bytes > LIMIT.total) throw new Problem(507, '空间满了', 'Storage is full')
  await fs.writeFile(path.join(at, `note-${nid}`), body); for (const f of got.blobs) { await fs.writeFile(path.join(at, `original-${f.id}`), seal(key, f.data)); s.extras[f.id] = sent(f) }
  s.nf = first + got.files.length - 1; m.extra += bytes; used += bytes; s.notes.push({ id: nid, at: Date.now(), by: str(by, 80).trim(), token: sha(token), bytes, files: got.files.map((f) => f.id) }); return { note: nid, token, n: b.log.reduce((a, e) => (e.r === 'u' ? Math.max(a, e.n) : a), 0) + 1 }
})
export const removeNote = (id, nid, token) => change(id, async ({ m, at, s, core }) => {
  const i = s.notes.findIndex((n) => n.id === nid), n = s.notes[i], p = core + i; if (!n) throw new Problem(404, '没有这一条', 'No such addition'); if (sha(String(token || '')) !== n.token) owner(m, token)
  for (const f of n.files) { delete s.extras[f]; await fs.rm(path.join(at, `original-${f}`), { force: true }) } await fs.rm(path.join(at, `note-${nid}`), { force: true }); s.notes.splice(i, 1); m.extra = Math.max(0, m.extra - n.bytes); used = Math.max(0, used - n.bytes)
  for (const v of s.versions) { if (v.from <= p && v.to > p) v.old = true; else if (v.from > p) { v.from--; v.to-- } } // a version that holds it keeps its link, but no longer matches a stretch of this timeline
})

/** Pinned links are the public examples and nothing else: one left over from an earlier set of examples is removed. A link somebody made is never pinned, so it is never touched. */
export async function unpinExcept(ids) {
  const keep = new Set(); for (const id of ids) keep.add(path.basename((await derive(id)).dir))
  for (const d of await fs.readdir(DIR)) { if (!/^[0-9a-f]{32}$/.test(d) || keep.has(d)) continue; let m = null; try { m = JSON.parse(await fs.readFile(path.join(DIR, d, 'meta.json'), 'utf8')) } catch {} if (m?.pinned === true) await fs.rm(path.join(DIR, d), { recursive: true, force: true }) }
}

// ---------------------------------------------------------------- versions: a link that holds only part of another
/** Cuts one part out and gives it a link of its own. Anyone who can read the whole may do this; whoever gets the new link sees only the part. */
export const split = (id, { from, to, turns, name, by }, { listed = true, days } = {}) => change(id, async ({ m, at: home, key, code, s, b }) => {
  const n = b.log.length, at = Array.isArray(turns) ? span(b, { from: turns[0], to: turns[1] }) : [Number(from) || 0, to == null ? n : Number(to)], edge = (i) => i === 0 || i === n || ['u', 'a', 'c'].includes(b.log[i]?.r)
  if (!at || !at.every(Number.isInteger) || at[0] < 0 || at[1] > n || at[0] >= at[1] || !at.every(edge)) throw new Problem(400, '没有这一段，请重新选一下起点和终点', 'There is no such part; please choose where it starts and ends again')
  if (b.box) throw new Problem(400, '黑盒不能再切出版本', 'A black box cannot be cut into versions'); const p = partOf(b, ...at); if (p.whole) throw new Problem(400, '这就是全部内容，直接用原来的链接就行', 'That is everything; the link you have already holds it')
  const same = s.versions.find((v) => v.id && !v.old && v.from === at[0] && v.to === at[1] && existsSync(path.join(DIR, v.d, 'meta.json'))); if (same && !str(name, 60).trim()) return { id: same.id, v: same.v, name: same.name, from: at[0], to: at[1], part: { ...p, v: same.v, name: same.name }, same: true, code, expires: m.expires, title: b.title, bytes: 0, stats: part(b, ...at).stats, later: 0 }
  if (s.versions.length >= LIMIT.versions) throw new Problem(429, '这个项目的版本太多了，请先撤回几个', 'This project has too many versions; take some back first')
  const mine = b.part && !b.part.whole ? `${label(b)}.` : '', v = mine + (1 + Math.max(...(mine ? [0] : [parseInt(label(b), 10), s.last || 0]), ...s.versions.filter((x) => x.v.startsWith(mine)).map((x) => parseInt(x.v.slice(mine.length), 10) || 0))), base = b.part?.i[0] || 0
  const c = clean({ ...part(b, ...at), part: { ...p, v, name, i: [base + at[0], base + at[1]] } }), blobs = []; for (const f of c.files) if (f.added && s.extras[f.id]?.given) blobs.push({ id: f.id, name: f.name, data: unseal(key, await fs.readFile(path.join(home, `original-${f.id}`))) })
  const r = await save(c, { ...(days ? { days } : { expires: m.expires }), code, blobs }), info = { v, name: c.part.name, from: at[0], to: at[1], at: Date.now(), by: str(by, 80) }
  if (listed) s.versions.push({ ...info, id: r.id, d: path.basename((await derive(r.id)).dir) })
  return { ...r, ...info, part: c.part, stats: c.stats, later: c.files.filter((f) => f.later).length }
})
/** Takes one version back: its maker may, and so may whoever made the link it was cut from. */
export const unsplit = (id, v, token) => change(id, async ({ m, s }) => { const x = s.versions.find((q) => q.v === v && q.id); if (!x) throw new Problem(404, '没有这个版本', 'No such version'); try { owner(m, token) } catch { owner((await bare(x.id)).m, token) } await drop(x.id).catch(() => {}); s.versions = s.versions.filter((q) => q !== x) })
/** A link whose ID is fixed in advance: only for the public example, which holds invented content. */
export async function pin(id, bundle, versions = []) {
  const put = async (id, b, list) => { const { dir, key } = await derive(id), gz = await gzip(JSON.stringify(clean(b)), { level: 9 }); await fs.mkdir(dir, { recursive: true }); await fs.writeFile(path.join(dir, 'bundle'), seal(key, gz)); await fs.writeFile(path.join(dir, 'state'), seal(key, Buffer.from(JSON.stringify({ asks: [], extras: {}, versions: list })))); await writeMeta(dir, { created: Date.now(), expires: Date.now() + 3650 * DAY, bytes: gz.length, token: sha(newId(32)), extra: 0, pinned: true }); open.delete(id); return path.basename(dir) }
  const list = []; for (const v of versions) { const at = span(bundle, { from: v.from, to: v.to }), p = { ...partOf(bundle, ...at), v: v.v, name: v.name, i: at }; list.push({ v: v.v, name: v.name, from: at[0], to: at[1], at: bundle.created || Date.now(), by: '', id: v.id, d: await put(v.id, { ...part(bundle, ...at, { brief: v.brief }), part: p }, []) }) }
  await put(id, bundle, list); return list
}
export async function sweep() {
  await fs.mkdir(DIR, { recursive: true }); let n = 0
  for (const d of await fs.readdir(DIR)) {
    if (!/^[0-9a-f]{32}$/.test(d)) continue
    const p = path.join(DIR, d); let m = null; try { m = JSON.parse(await fs.readFile(path.join(p, 'meta.json'), 'utf8')) } catch {}
    if (m ? m.expires < Date.now() : existsSync(p) && (await fs.stat(p)).mtimeMs < Date.now() - DAY) { await fs.rm(p, { recursive: true, force: true }); continue }
    if (m) n += m.bytes + (m.extra || 0)
  }
  used = n; return n
}
