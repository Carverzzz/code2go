import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import * as store from './store.mjs'
import * as text from './text.mjs'
import * as pages from './pages.mjs'
import { skill, install } from './skill.mjs'
import * as acc from './accounts.mjs'
import * as box from './box.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..'), PORT = Number(process.env.PORT) || 4173
const { Problem, LIMIT } = store
const read = (p) => fs.readFileSync(path.join(ROOT, p))
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1433e6"/><path d="M6 26V8l5-3v18zM14 26V12l5-3v14z" fill="#fff"/><path d="M22.5 25.500V10.800l4-2.400v14.700z" fill="none" stroke="#fff" stroke-width="1.200" stroke-dasharray="2 1.600"/></svg>'
const FILES = { '/style.css': ['text/css', read('public/style.css')], '/app.js': ['text/javascript', read('public/app.js')], '/type.js': ['text/javascript', read('public/type.js')], '/drawer.js': ['text/javascript', read('public/drawer.js')], '/mono-400.ttf': ['font/ttf', read('public/mono-400.ttf')], '/mono-700.ttf': ['font/ttf', read('public/mono-700.ttf')], '/icon.svg': ['image/svg+xml', Buffer.from(ICON)] }
for (const v of ['v1', 'v2']) for (const f of fs.readdirSync(path.join(ROOT, 'archive', v))) if (!f.endsWith('.mjs')) FILES[`/${v}/${f}`] = [{ css: 'text/css', js: 'text/javascript', html: 'text/html' }[f.split('.').pop()], read(`archive/${v}/${f}`)] // earlier designs, kept as they were
const V = crypto.createHash('sha256').update(Buffer.concat(Object.values(FILES).map((f) => f[1]))).digest('hex').slice(0, 10)
for (const f of ['/app.js', '/drawer.js']) FILES[f][1] = Buffer.from(FILES[f][1].toString().replace(/from '\.\/(\w+)\.js'/g, `from './$1.js?${V}'`)) // so a new version never meets an old module

// The public examples: invented content, real tool output. Their links are fixed.
const EXAMPLES = { zh: { id: 'Code2goDemo1' }, en: { id: 'Code2goDemo2' } }, isExample = (id) => Object.values(EXAMPLES).some((e) => e.id === id || e.versions?.some((v) => v.id === id))
async function pinExamples() { for (const [lang, e] of Object.entries(EXAMPLES)) { const b = JSON.parse(zlib.gunzipSync(read(`example/${lang}.json.gz`)).toString('utf8')); const { versions = [], ...whole } = b; e.b = store.clean(whole); e.versions = await store.pin(e.id, whole, versions) } await store.unpinExcept(Object.values(EXAMPLES).flatMap((e) => [e.id, ...e.versions.map((v) => v.id)])) }

// ---------------------------------------------------------------- plumbing
const origin = (req) => process.env.PUBLIC_URL?.replace(/\/$/, '') || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : `http://${req.headers.host}`)
const who = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '').trim()
const buckets = new Map()
/** At most n actions per window for one address. Kept in memory, never logged. */
function allow(req, what, n, ms) {
  const k = `${what}:${crypto.createHash('sha256').update(who(req)).digest('hex').slice(0, 16)}`, now = Date.now(), b = buckets.get(k)
  if (!b || b.until < now) { buckets.set(k, { n: 1, until: now + ms }); return }
  if (++b.n > n) throw new Problem(429, '太频繁了，请过一会儿再试', 'Too many requests, please try again in a while')
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.until < now) buckets.delete(k) }, 60_000).unref()

const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self' mailto:; base-uri 'none'; frame-ancestors 'none'"
function send(req, res, status, type, body, extra = {}) {
  let b = Buffer.isBuffer(body) ? body : Buffer.from(body)
  const h = { 'content-type': type.startsWith('text/') || type.includes('json') || type.includes('svg') ? `${type}; charset=utf-8` : type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store', vary: 'accept, accept-encoding, accept-language, cookie, user-agent', ...extra }
  if (b.length > 1200 && /text|json|javascript|svg|font/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { b = zlib.gzipSync(b, { level: 6 }); h['content-encoding'] = 'gzip' }
  h['content-length'] = b.length; res.writeHead(status, h); res.end(req.method === 'HEAD' ? undefined : b)
}
const json = (req, res, status, o) => send(req, res, status, 'application/json', JSON.stringify(o))
const page = (req, res, status, html) => send(req, res, status, 'text/html', html, { 'content-security-policy': CSP })
const str = (x, n = 200) => (typeof x === 'string' ? x.slice(0, n) : '')
const body = (req, max) => new Promise((ok, no) => { const parts = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { no(new Problem(413, '内容太大', 'Too large')); req.destroy() } else parts.push(c) }); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no) })
const bodyJson = async (req, max) => { try { return JSON.parse((await body(req, max)).toString('utf8')) } catch (e) { throw e instanceof Problem ? e : new Problem(400, '内容格式不对', 'Not valid JSON') } }
const bearer = (req) => (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
function langOf(req, url) { const q = url.searchParams.get('lang'); if (q === 'zh' || q === 'en') return q; const c = (req.headers.cookie || '').match(/\blang=(zh|en)\b/); if (c) return c[1]; return /^\s*zh|,\s*zh/i.test((req.headers['accept-language'] || '').split(';')[0]) ? 'zh' : 'en' }
const unescaped = (x) => { try { return decodeURIComponent(String(x || '')) } catch { return '' } }
const cookieOf = (req) => (req.headers.cookie || '').match(/(?:^|;\s*)code2go=([\w.-]+)/)?.[1] || ''
/** The person asking: a browser's cookie, or a command line's own header. */
const meOf = (req) => acc.who(req.headers['x-code2go-session'] || cookieOf(req))
const setCookie = (at, token, days = 60) => ({ 'set-cookie': `code2go=${token}; Path=/; Max-Age=${token ? days * 86400 : 0}; HttpOnly; SameSite=Lax${at.startsWith('https') ? '; Secure' : ''}` })
/** Codes a browser or a command line already has, by link: "id.code~id.code", each code in base64url. */
const codesIn = (req) => new Map(`${req.headers['x-code2go-codes'] || ''}~${(req.headers.cookie || '').match(/(?:^|;\s*)c2g_codes=([\w.~-]+)/)?.[1] || ''}`.split('~').slice(0, 60).map((x) => x.split('.')).filter(([id, c]) => store.validId(id) && c).reverse().map(([id, c]) => [id, store.codeOf(Buffer.from(c, 'base64url').toString('utf8'))]))
/** Remembers in this browser the code of one link, or with no code forgets it. Scripts cannot read it. */
const codeCookie = (req, at, id, code) => { const had = codesIn(req); had.delete(id); const all = [...(code ? [[id, code]] : []), ...[...had].reverse()].slice(0, 15); return `c2g_codes=${all.map(([i, c]) => `${i}.${Buffer.from(c).toString('base64url')}`).join('~')}; Path=/; Max-Age=${all.length ? 90 * 86400 : 0}; HttpOnly; SameSite=Lax${at.startsWith('https') ? '; Secure' : ''}` }
/** A new link's code: the one asked for, one made here when the request only says yes, or none. */
const wanted = (x) => (x === true || x === 'new' ? store.newCode() : store.codeOf(x))
/** Browsers get the page; agents and command lines get Markdown. */
const FETCHERS = /\b(?:curl|wget|python-requests|python-httpx|aiohttp|node-fetch|undici|axios|go-http-client|claude-user|claude-code|claudebot|claude-web|chatgpt-user|oai-searchbot|gptbot|perplexity-user|perplexitybot|gemini-deep-research|google-extended|cursor-agent)\b/i
const wantsText = (req) => !/text\/html/.test(req.headers.accept || '') || FETCHERS.test(req.headers['user-agent'] || '')

// ---------------------------------------------------------------- MCP: for chat apps that can add a connector
const TOOLS = [
  { name: 'open_handoff', title: 'Open a Code2go link', description: 'Reads the work another agent handed over: brief, file index and conversation. Use when the user gives a Code2go link (…/c/…) or writes @code2go followed by one.', inputSchema: { type: 'object', properties: { link: { type: 'string', description: 'The Code2go link' }, code: { type: 'string', description: 'The access code, if the link needs one and the user gave it' }, from: { type: 'integer', description: 'First turn to take, when the user wants only part' }, to: { type: 'integer', description: 'Last turn to take, included, when the user wants to continue from an earlier point' } }, required: ['link'] }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'ask_box', title: 'Ask a black box', description: 'Asks a question of a Code2go black box: a hand-off whose owner shows nothing but lets people ask. Use when a link says it is a black box. One question at a time. If the answer says it went to the owner, call again later with the id from the address it gave.', inputSchema: { type: 'object', properties: { link: { type: 'string', description: 'The Code2go link' }, code: { type: 'string', description: 'The access code, if the link needs one and the user gave it' }, question: { type: 'string' }, id: { type: 'string', description: 'An earlier question to look up, instead of asking a new one' }, from: { type: 'string', description: 'Who is asking, if the user wants to say' } }, required: ['link'] } },
  { name: 'make_version', title: 'Share only part of a hand-off', description: 'Makes another link that holds only some turns of an existing Code2go link. Later messages and files are left out, and whoever gets it cannot see the rest. Use when the user wants to share a hand-off only up to some point.', inputSchema: { type: 'object', properties: { link: { type: 'string' }, code: { type: 'string', description: 'The access code, if the link needs one and the user gave it' }, from: { type: 'integer', description: 'First turn; leave out to start at the beginning' }, to: { type: 'integer', description: 'Last turn, included' }, name: { type: 'string', description: 'A short name; whoever gets the link sees it' } }, required: ['link'] }, annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: 'read_item', title: 'Read one item', description: 'Reads one part of an opened hand-off: a file card or text (F01), a step (T0001), or a range of the conversation (U3-U9).', inputSchema: { type: 'object', properties: { link: { type: 'string' }, code: { type: 'string', description: 'The access code, if the link needs one and the user gave it' }, item: { type: 'string', description: 'F01, T0001 or U3-U9' } }, required: ['link', 'item'] }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'create_handoff', title: 'Hand work over', description: 'Makes a link another agent can continue from. Use when the user writes @code2go or asks to hand the work over. Send only a brief you write for this purpose: goal, hard requirements, current state, decisions and why, dead ends, open questions, likely next step. Do not send the conversation itself. The result is the link and, under it, your one-sentence summary: give the user both together.', inputSchema: { type: 'object', properties: { title: { type: 'string', description: 'Names the job, under 60 characters' }, summary: { type: 'string', description: 'One sentence, under 30 words, telling someone who has not seen the conversation what this is and where it stands. It is shown with the link to anyone who has it' }, brief: { type: 'string', description: 'The brief, in Markdown' }, lang: { type: 'string', enum: ['en', 'zh'], description: 'Language of the few words in front of the summary. English unless the user asked for Chinese; do not guess it from the conversation' }, access_code: { type: 'boolean', description: 'true to make a link that opens only with a short random code. Only if the user asks for a code, a password or encryption' } }, required: ['title', 'brief'] }, annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } }
]
const linkId = (x) => String(x || '').match(/(?:\/c\/|^)([1-9A-HJ-NP-Za-km-z]{12})(?:\b|$)/)?.[1] || ''
async function mcp(req, res) {
  if (req.method !== 'POST') return send(req, res, 405, 'text/plain', 'POST only', { allow: 'POST' })
  const m = await bodyJson(req, 400_000), reply = (result) => json(req, res, 200, { jsonrpc: '2.0', id: m.id, result }), tell = (t, isError) => reply({ content: [{ type: 'text', text: t }], ...(isError ? { isError } : {}) })
  if (m.id === undefined) return send(req, res, 202, 'text/plain', '')
  if (m.method === 'initialize') return reply({ protocolVersion: typeof m.params?.protocolVersion === 'string' ? m.params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'code2go', title: 'Code2go', version: '0.4.0' } })
  if (m.method === 'ping') return reply({})
  if (m.method === 'tools/list') return reply({ tools: TOOLS })
  if (m.method !== 'tools/call') return json(req, res, 200, { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Unknown method' } })
  const a = m.params?.arguments || {}, at = origin(req)
  try {
    if (m.params.name === 'create_handoff') {
      allow(req, 'create', 30, 864e5); if (!String(a.brief || '').trim()) return tell('The brief is empty.', true)
      const lang = /[一-鿿]/.test(a.brief) ? 'zh' : 'en', c = store.clean(text.fromPaste({ title: a.title, brief: String(a.brief), gist: a.summary || text.opening(String(a.brief)), text: '', lang })), r = await store.save(c, { code: a.access_code ? store.newCode() : '' }), gist = text.tagged(c, a.lang === 'zh' ? 'zh' : 'en')
      return tell(`${at}/c/${r.id}${gist ? `\n${gist}` : ''}${r.code ? `\n${text.codeLine(r.code, a.lang)}` : ''}\n\nGive the user ${gist || r.code ? 'those lines together' : 'this link'}. It expires in 7 days. In the other agent they can say: @code2go ${at}/c/${r.id}`)
    }
    store.present(a.code || String(a.link || '').match(/[?&]code=([^&\s]+)/)?.[1]); const id = linkId(a.link), { b, extras, code } = await found(req, id), url = `${at}/c/${id}`, say = (t, bad) => tell(text.addressed(t, url, { code }), bad)
    if (m.params.name === 'ask_box') return say(answerText(a.id ? told(await store.questionOf(id, String(a.id))) : await askBox(req, id, { q: a.question, from: a.from }), url, b.lang === 'zh'))
    if (m.params.name === 'open_handoff') { const part = text.narrow(b, new URLSearchParams(Object.entries({ from: a.from, to: a.to }).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]))); return part ? say(text.handoff(part, url, extras, code)) : say('There is no such turn in this hand-off.', true) }
    if (m.params.name === 'make_version') { allow(req, 'create', 30, 864e5); const v = await store.split(id, { turns: [a.from ?? null, a.to ?? null], name: a.name }, isExample(id) ? { listed: false, days: 1 } : {}); return say(`${at}/c/${v.id}${v.code ? `\n${text.codeLine(v.code)}` : ''}\n\nVersion ${v.v}: turns ${v.part.from} to ${v.part.to}, ${v.stats.files} files. Whoever has this link cannot see the rest. It has no brief, because the original one was written knowing what came later.`) }
    const item = String(a.item || '').toUpperCase(), u = item.match(/^U(\d+)(?:-U?(\d+))?$/), f = b.files.find((x) => x.id === item)
    const t = u ? text.dialogue(b, +u[1], +(u[2] || u[1])) : f ? text.file(b, f, url, extras) : text.step(b, item)
    return t ? say(t) : say(`There is no ${item} in this hand-off.`, true)
  } catch (e) { if (e instanceof Problem) return tell(e.locked && !e.wrong ? 'This link needs an access code. Ask the user for it, then call this tool again with it as code.' : e.en, true); throw e }
}
/** Wrong guesses are counted, so link IDs cannot be searched for. */
async function whole(req, id) { try { return await store.load(id) } catch (e) { if (e.status === 404) allow(req, 'miss', 40, 60_000); throw e } }
/** What a black box may tell stays on the server: nobody who opens the link is ever sent the pack itself. */
const shut = (b) => (b.box ? { ...b, box: { mode: b.box.mode, about: b.box.about } } : b)
async function found(req, id) { const got = await whole(req, id); return { ...got, b: shut(got.b) } }
const told = (x) => ({ qid: x.qid, q: x.q, a: x.a, by: x.by, state: x.state === 'new' ? 'waiting' : x.state })
/** A question to a box: answered from its pack when a model is set up and the pack holds the answer, else left for the owner. */
async function askBox(req, id, data) {
  allow(req, 'question', 30, 36e5); const { b } = await whole(req, id), x = await store.question(id, data || {}); let r = { can: false, a: '' }
  if (box.on()) try { r = await box.answer(b.box, x.q, b.lang) } catch (e) { console.error('box', e.message) }
  return told(await store.settle2(id, x.qid, r.can ? { a: r.a, by: 'box', state: 'answered' } : { a: '', by: '', state: 'waiting' }))
}
const LONG = 1.5e7, answerText = (x, base, z) => x.state === 'answered' ? `${x.a}\n\n${x.by === 'owner' ? (z ? '（主人的回答）' : '(answered by the owner)') : z ? '（黑盒根据主人批准的资料回答）' : '(answered by the box, from what its owner approved)'}\n` : z ? `黑盒答不了这个问题，已经转给主人。过一会儿再读这个地址：\n${base}/q/${x.qid}.md\n` : `The box cannot answer this; it went to the owner. Read this address again later:\n${base}/q/${x.qid}.md\n`

// ---------------------------------------------------------------- routes
async function route(req, res) {
  const url = new URL(req.url, 'http://x'), p = url.pathname, get = req.method === 'GET' || req.method === 'HEAD', lang = langOf(req, url), at = origin(req)
  const cookie = url.searchParams.get('lang') ? { 'set-cookie': `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax` } : {}
  if (get && /^\/v[12]\/?$/.test(p)) return send(req, res, 200, 'text/html', FILES[`/${p.slice(1, 3)}/home-${lang}.html`][1], { 'content-security-policy': CSP })
  if (get && FILES[p]) return send(req, res, 200, FILES[p][0], FILES[p][1], { 'cache-control': url.search === `?${V}` ? 'public, max-age=31536000, immutable' : 'public, max-age=300' })
  if (p === '/healthz') return send(req, res, 200, 'text/plain', 'ok')
  if (p === '/mcp') return mcp(req, res)
  if (get && p === '/') return send(req, res, 200, 'text/html', pages.home({ lang, origin: at, example: EXAMPLES[lang], v: V, account: { on: acc.enabled(), me: meOf(req) } }), { 'content-security-policy': CSP, ...cookie })
  const me = meOf(req), frame = { lang, origin: at, v: V, account: { on: acc.enabled(), me } }
  if (get && p === '/new') return send(req, res, 200, 'text/html', pages.drop(frame), { 'content-security-policy': CSP, ...cookie })
  if (get && p === '/projects') return send(req, res, 200, 'text/html', pages.projects({ ...frame, example: EXAMPLES[lang] }), { 'content-security-policy': CSP, ...cookie })
  if (get && p === '/privacy') return send(req, res, 200, 'text/html', pages.privacy(frame), { 'content-security-policy': CSP, ...cookie })
  if (get && p === '/robots.txt') return send(req, res, 200, 'text/plain', 'User-agent: *\nAllow: /\n')
  if (get && /^\/install(\/(zh|en))?$/.test(p)) return send(req, res, 200, 'text/plain', install(at, p.split('/')[2] || lang))
  if (get && p === '/skill.md') return send(req, res, 200, 'text/markdown', skill)
  if (get && p === '/code2go.mjs') return send(req, res, 200, 'text/javascript', read('cli/code2go.mjs').toString().replace("'__CODE2GO_SERVER__'", JSON.stringify(at)))

  const m = p.match(/^\/c\/([^/.]+)(\.md|\/.*)?$/)
  if (get && m) {
    const [, id, rest = ''] = m, got = await found(req, id), { expires, extras, versions, last, code, notes } = got; let b = got.b, only = ''; if (/^(?:|\.md|\/.*\.md|\/bundle\.json|\/[tf]\/\w+(?:\.json)?)$/.test(rest) && (rest || wantsText(req))) { b = text.narrow(b, url.searchParams); if (!b) throw new Problem(404, '没有这一轮', 'No such turn'); if (b !== got.b) only = `?${new URLSearchParams(['from', 'to'].flatMap((k) => (url.searchParams.get(k) ? [[k, url.searchParams.get(k)]] : [])))}` } // an agent that asked for an earlier point stays there, whichever address it follows
    const base = `${at}/c/${id}`, md = (t, name) => send(req, res, 200, 'text/markdown', text.addressed(t, base, { only, code }), { 'x-robots-tag': 'noindex', ...(name ? { 'content-disposition': `inline; filename="${name}"` } : {}) }); let k
    if (url.searchParams.get('code') && /^(?:|\/|\/r\/\w+)$/.test(rest) && !wantsText(req)) { url.searchParams.delete('code'); return send(req, res, 302, 'text/plain', '', { location: `${p}${url.search}`, ...(code ? { 'set-cookie': codeCookie(req, at, id, code) } : {}) }) } // the code does not stay in the address bar
    if (rest === '' || rest === '/') return wantsText(req) ? md(text.handoff(b, base, extras, code)) : send(req, res, 200, 'text/html', pages.viewer({ b, id, origin: at, lang: url.searchParams.get('lang') || /\blang=/.test(req.headers.cookie || '') ? lang : b.lang, expires, extras, versions, last, code, example: isExample(id), v: V, account: { on: acc.enabled(), me } }), { 'content-security-policy': CSP, 'x-robots-tag': 'noindex', ...cookie })
    if (rest === '.md') return md(text.handoff(b, base, extras, code))
    if (rest === '/dialogue.md') return md(`# ${b.title}\n${text.dialogue(b)}`)
    if (rest === '/index.md') return md(text.index(b, base, extras))
    if (rest === '/steps.md') return md(text.steps(b))
    if (rest === '/subagents.md') return md(text.subagents(b))
    if (rest === '/ask') { const q = url.searchParams.get('q') || ''; if (!q.trim()) throw new Problem(400, '在地址后面加 ?q=你的问题', 'Add ?q=your question to the address'); return md(answerText(await askBox(req, id, { q, from: url.searchParams.get('from') || '' }), base, b.lang === 'zh')) }
    if ((k = rest.match(/^\/q\/([1-9A-HJ-NP-Za-km-z]{12})(?:\.md)?$/))) return md(answerText(told(await store.questionOf(id, k[1])), base, b.lang === 'zh'))
    if (rest === '/bundle.json') return json(req, res, 200, b)
    if (rest === '/notes.json') return json(req, res, 200, notes)
    if (rest === '/extras.json') return json(req, res, 200, extras)
    if (rest === '/summary.json') { // one card in someone's library; what is waiting is for the owner only
      let waiting = 0; if (bearer(req)) try { waiting = (await store.asks(id, bearer(req))).filter((a) => a.state === 'waiting').length } catch {}
      const cover = b.files.find((f) => b.previews[f.id] && f.card?.state === 'current') || b.files.find((f) => b.previews[f.id])
      return json(req, res, 200, { title: b.title, gist: b.gist || '', say: text.tagged(b, lang), agent: b.source.agent, machine: b.machine.name, owner: b.owner.name, talk: b.log.filter((e) => e.r === 'u' || e.r === 'a').length, files: b.files.length, created: b.created, expires, turns: b.stats.users, steps: b.stats.steps, line: text.outline(b), v: b.part?.v || '1', part: b.part && !b.part.whole ? { ...b.part, i: undefined } : null, versions: versions.filter((x) => x.id).length, preview: cover ? `${cover.id}?${pages.stamp(b)}` : null, code: code || undefined, kind: b.files[0]?.kind || 'text', waiting })
    }
    if ((k = rest.match(/^\/r\/([1-9A-HJ-NP-Za-km-z]{12})(\.md|\.json)?$/))) {
      const q = await store.request(id, k[1]); if (k[2] === '.json') return json(req, res, 200, { title: b.title, file: q.f ? { id: q.f.id, name: q.f.name, path: q.f.path, size: q.f.size, sha: q.f.sha, mtime: q.f.mtime } : null, want: q.a.want || '', from: q.a.from, note: q.a.note, state: q.a.state, machine: b.machine, drop: b.drop })
      if (k[2] || wantsText(req)) return md(text.request(q, base, code))
      return send(req, res, 200, 'text/html', pages.request({ ...q, id, origin: at, lang: url.searchParams.get('lang') || /\blang=/.test(req.headers.cookie || '') ? lang : b.lang, v: V }), { 'content-security-policy': CSP, 'x-robots-tag': 'noindex', ...cookie })
    }
    if ((k = rest.match(/^\/t\/(T\d+)(\.json)?$/))) { const s = text.step(b, k[1]); if (!s) throw new Problem(404, '没有这一步', 'No such step'); if (!k[2]) return md(s); const e = b.log.find((x) => x.id === k[1]); return json(req, res, 200, { ...b.out[k[1]], k: e.k, len: e.len }) }
    if ((k = rest.match(/^\/f\/([FI]\d+)$/))) { const f = b.files.find((x) => x.id === k[1]); if (!f) throw new Problem(404, '没有这个文件', 'No such file'); return md(text.file(b, f, base, extras)) }
    if ((k = rest.match(/^\/p\/([FI]\d+)(?:\.\w+)?$/))) { const d = b.previews[k[1]]; if (!d) throw new Problem(404, '没有预览', 'No preview'); const i = Buffer.from(d, 'base64'); return send(req, res, 200, i[0] === 0xff ? 'image/jpeg' : 'image/png', i, { 'cache-control': 'private, max-age=86400', 'x-robots-tag': 'noindex' }) }
    if ((k = rest.match(/^\/o\/([FX]\d+)$/))) { const o = await store.original(id, k[1]); return send(req, res, 200, 'application/octet-stream', o.data, { 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(o.name)}` }) }
  }
  if (req.method === 'POST' && p === '/api/capsules') { allow(req, 'create', me ? 200 : 30, 864e5); const r = await store.create(await body(req, LIMIT.link * 1.1), /gzip/.test(req.headers['content-encoding'] || ''), { days: url.searchParams.get('days') || (me ? 90 : 7), max: me ? 365 : 30, code: wanted(unescaped(req.headers['x-code2go-lock'])), after: String(req.headers['x-after'] || '').split(',').filter(store.validId).slice(0, 8) })
    if (me) { await acc.remember(me, [{ id: r.id, token: r.token, title: r.title }]); const [o, t] = String(url.searchParams.get('space') || '').split('/'); if (o) { await acc.share(me, o, { cap: r.id, team: t || null, token: r.token }); r.expires = (await store.load(r.id)).expires } }
    return json(req, res, 201, { id: r.id, url: `${at}/c/${r.id}`, token: r.token, expires: r.expires, v: r.v, ...(r.code ? { code: r.code } : {}) }) }
  if (req.method === 'POST' && p === '/api/paste') { // words and small files straight from the page, for an agent or for a person
    allow(req, 'create', me ? 200 : 30, 864e5); const b = await bodyJson(req, LONG), got = store.take(b.files, 1, 'U1'), words = typeof b.text === 'string' ? b.text : ''; if (!words.trim() && !got.files.length) throw new Problem(400, '先贴一段文字，或放一个文件', 'Paste some text or add a file first')
    const c = store.clean(text.fromPaste({ title: str(b.title, 160), text: words, lang: b.lang === 'zh' ? 'zh' : 'en', ...got })), r = await store.save(c, { days: b.days || (me ? 90 : 7), max: me ? 365 : 30, code: wanted(b.code), blobs: got.blobs })
    if (me) await acc.remember(me, [{ id: r.id, token: r.token, title: r.title }]); return send(req, res, 201, 'application/json', JSON.stringify({ id: r.id, url: `${at}/c/${r.id}`, token: r.token, expires: r.expires, title: r.title, ...(r.code ? { code: r.code } : {}) }), r.code ? { 'set-cookie': codeCookie(req, at, r.id, r.code) } : {})
  }
  if (get && (p === '/login' || /^\/join\/\w+$/.test(p))) { const code = p.split('/')[2]; return send(req, res, 200, 'text/html', pages.door({ ...frame, ways: await acc.providers(), mine: me ? await acc.waysOf(me) : null, invite: code ? { code, ...(await acc.invitation(code).catch(() => ({ dead: true }))) } : null, device: str(url.searchParams.get('device')), next: str(url.searchParams.get('next')) }), { 'content-security-policy': CSP, 'x-robots-tag': 'noindex', ...cookie }) }
  if (get && /^\/api\/login\/(github|google)$/.test(p)) { const w = p.split('/')[3], o = acc.oauthStart(w, `${at}/login/${w}`), join = url.searchParams.get('link') && meOf(req) ? '.link' : ''; return send(req, res, 302, 'text/plain', '', { location: o.url, 'set-cookie': `c2g_state=${o.state}${join}; Path=/login/${w}; Max-Age=600; HttpOnly; SameSite=Lax${at.startsWith('https') ? '; Secure' : ''}` }) }
  if (get && /^\/login\/(github|google)$/.test(p)) { // the provider sends the browser back here with a code
    const w = p.split('/')[2], [state, join] = ((req.headers.cookie || '').match(/(?:^|;\s*)c2g_state=([\w.]+)/)?.[1] || '').split('.'), into = join ? meOf(req) : null, clear = `c2g_state=; Path=/login/${w}; Max-Age=0`
    try { if (!state || state !== url.searchParams.get('state') || (join && !into)) throw new Problem(400, '登录没有成功，请再试一次', 'Signing in did not work, please try again'); const t = await acc.oauthFinish(w, url.searchParams.get('code'), `${at}/login/${w}`, into); return send(req, res, 302, 'text/plain', '', { location: into ? '/login#linked' : '/login#signed', 'set-cookie': [setCookie(at, t)['set-cookie'], clear] }) }
    catch (e) { if (!(e instanceof Problem)) throw e; return send(req, res, 302, 'text/plain', '', { location: `/login#error=${encodeURIComponent(lang === 'zh' ? e.zh : e.en)}`, 'set-cookie': clear }) }
  }
  if (p.startsWith('/api/') && !p.startsWith('/api/capsules') && p !== '/api/paste') {
    // a page on another site must not be able to act with someone's cookie
    const from = req.headers.origin; let same = false; try { same = new URL(from).host === req.headers.host } catch {}
    if (!get && !req.headers['x-code2go-session'] && (from ? !same : cookieOf(req))) throw new Problem(403, '来源不对', 'Wrong origin')
    const data = get || req.method === 'DELETE' ? {} : await bodyJson(req, 400_000), ok = (o = { ok: true }, h) => send(req, res, 200, 'application/json', JSON.stringify(o), h), k = p.split('/').slice(2), q = (n) => url.searchParams.get(n) || null
    if (p === '/api/me' && get) return ok({ on: acc.enabled(), me: await acc.profile(me) })
    if (p === '/api/login/password' && req.method === 'POST') { allow(req, 'verify', 12, 6e5); return ok(undefined, setCookie(at, await (data.create ? acc.signUp(data.name, data.password) : acc.signIn(data.name, data.password)))) }
    if (p === '/api/password' && req.method === 'PUT') { allow(req, 'verify', 12, 6e5); await acc.setPassword(me, data.password, data.name); return ok() }
    if (p === '/api/logout') return ok(undefined, setCookie(at, ''))
    if (k[0] === 'device') { if (req.method === 'POST' && !k[1]) { allow(req, 'device', 20, 6e5); const d = acc.device(); return ok({ key: d.key, code: d.code, url: `${at}/login?device=${d.code}` }) } if (k[1] === 'approve') { allow(req, 'verify', 30, 6e5); acc.approve(me, cookieOf(req), data.code); return ok() } if (get) return ok(acc.collect(k[1])) }
    if (k[0] === 'library') { if (get) return ok({ projects: await acc.library(me) }); if (req.method === 'POST') { await acc.remember(me, data.items); return ok() } if (req.method === 'DELETE') { await acc.forget(me, k[1]); return ok() } }
    if (k[0] === 'join') { allow(req, 'join', 30, 36e5); return ok(await acc.join(me, String(data.code || ''))) }
    if (k[0] === 'orgs') {
      const [, o, what, x] = k, team = q('team') || data.team || null
      if (!o && req.method === 'POST') { allow(req, 'org', 10, 864e5); return ok(await acc.createOrg(me, data.name)) }
      if (o && !what) { if (get) return ok(await acc.space(me, o, team)); if (req.method === 'PUT') { await acc.updateOrg(me, o, data); return ok() } }
      if (what === 'teams' && req.method === 'POST') return ok(await acc.addTeam(me, o, data.name))
      if (what === 'invites') { if (req.method === 'POST') { const i = await acc.invite(me, o, team); return ok({ url: `${at}/join/${i.code}`, until: i.until }) } if (req.method === 'DELETE') { await acc.revoke(me, o); return ok() } }
      if (what === 'members' && req.method === 'DELETE') { await acc.removeMember(me, o, x); return ok() }
      if (what === 'projects') { if (req.method === 'POST') { await acc.share(me, o, { cap: String(data.id || ''), team, token: data.token }); return ok() } if (req.method === 'DELETE') { await acc.unshare(me, o, x, team); return ok() } }
    }
  }
  const a = p.match(/^\/api\/capsules\/([^/]+)(?:\/(requests|originals|placed|versions|questions|notes|lock|unlock)(?:\/([A-Za-z0-9.]+)(?:\/(file|placed|decline))?)?)?$/)
  if (a) {
    const [, id, what, key, act] = a, name = () => { try { return decodeURIComponent(String(req.headers['x-name'] || '')) } catch { return '' } }, where = async () => (await bodyJson(req, 8000))
    if (what === 'unlock' && !key && req.method === 'POST') { store.present((await bodyJson(req, 2000)).code); const { code } = await whole(req, id); return send(req, res, 200, 'application/json', '{"ok":true}', code ? { 'set-cookie': codeCookie(req, at, id, code) } : {}) }
    if (what === 'lock' && !key && req.method === 'PUT') { allow(req, 'lock', 40, 36e5); const code = wanted((await bodyJson(req, 2000)).code); await store.relock(id, bearer(req), code); return send(req, res, 200, 'application/json', JSON.stringify({ code }), { 'set-cookie': codeCookie(req, at, id, code) }) }
    if (what === 'notes') { // what somebody adds at the end, on the page
      if (!key && req.method === 'POST') { allow(req, 'note', 60, 36e5); if (isExample(id)) throw new Problem(400, '这是公开的例子，不能往里加东西', 'This is a public example; nothing can be added to it'); await whole(req, id); const d = await bodyJson(req, LONG); return json(req, res, 201, await store.addNote(id, { x: d.text, by: str(d.from, 80) || me?.name || '', files: d.files })) }
      if (key && req.method === 'DELETE') { await store.removeNote(id, key, bearer(req)); return json(req, res, 200, { ok: true }) }
    }
    if (what === 'questions') {
      if (!key && req.method === 'POST') return json(req, res, 201, await askBox(req, id, await bodyJson(req, 8000)))
      if (!key && get) return json(req, res, 200, { questions: await store.questions(id, bearer(req)) })
      if (key && get) { await found(req, id); return json(req, res, 200, told(await store.questionOf(id, key))) }
      if (key && req.method === 'PUT') { const d = await bodyJson(req, 20_000); return json(req, res, 200, told(await store.replyTo(id, key, bearer(req), d.a, d.add))) }
    }
    if (what === 'requests' && !key && req.method === 'POST') { allow(req, 'ask', 20, 36e5); await found(req, id); if (isExample(id)) throw new Problem(400, '这是例子，没有真正的主人', 'This is an example, so there is no real owner'); const rid = await store.ask(id, await bodyJson(req, 20_000)); return json(req, res, 201, { rid, page: `${at}/c/${id}/r/${rid}` }) }
    if (what === 'requests' && !key && get) return json(req, res, 200, { requests: await store.asks(id, bearer(req)) })
    if (what === 'requests' && key) { // whoever was sent the request's address may answer it
      allow(req, 'answer', 60, 36e5); await found(req, id)
      if (act === 'file' && req.method === 'PUT') return json(req, res, 200, await store.give(id, { rid: key, name: name(), data: await body(req, LIMIT.original) }))
      if (act === 'placed' && req.method === 'PUT') return json(req, res, 200, await store.put(id, { rid: key, at: await where() }))
      if (act === 'decline' && req.method === 'POST') { await store.decline(id, key); return json(req, res, 200, { ok: true }) }
    }
    if (what === 'originals' && key && req.method === 'PUT') return json(req, res, 200, await store.give(id, { token: bearer(req), file: key, name: name(), data: await body(req, LIMIT.original) }))
    if (what === 'placed' && key && req.method === 'PUT') return json(req, res, 200, await store.put(id, { token: bearer(req), file: key, at: await where() }))
    if (what === 'versions' && !key && req.method === 'POST') { // either side may choose where a version starts and stops
      allow(req, 'create', me ? 200 : 30, 864e5); await found(req, id); const example = isExample(id), v = await store.split(id, { by: me?.name || '', ...(await bodyJson(req, 8000)) }, example ? { listed: false, days: 1 } : {}), { d, ...out } = v
      if (me && out.token && !example) await acc.remember(me, [{ id: out.id, token: out.token, title: out.title }]).catch(() => {})
      return json(req, res, out.same ? 200 : 201, { ...out, url: `${at}/c/${out.id}` })
    }
    if (what === 'versions' && key && req.method === 'DELETE') { await store.unsplit(id, key, bearer(req)); return json(req, res, 200, { ok: true }) }
    if (!what && req.method === 'DELETE') { await store.remove(id, bearer(req)); return json(req, res, 200, { ok: true }) }
  }
  throw new Problem(404, '没有这个地址', 'Nothing here')
}

const server = http.createServer(async (req, res) => {
  try { let q = null; try { q = new URL(req.url, 'http://x').searchParams.get('code') } catch {} await store.withCodes(codesIn(req), [store.codeOf(q)], () => route(req, res)) } catch (e) {
    const known = e instanceof Problem, status = known ? e.status : 500, lang = langOf(req, new URL(req.url, 'http://x'))
    if (!known) console.error('error', e?.message) // never the path: it holds the link
    if (res.headersSent) return res.end()
    const t = known ? (lang === 'zh' ? e.zh : e.en) : lang === 'zh' ? '服务器出错了，请稍后再试' : 'Something went wrong here, please try again'
    if (status === 404 && req.method === 'GET' && !wantsText(req) && !req.url.startsWith('/api/')) return page(req, res, 404, pages.gone({ lang, v: V }))
    if (e.locked && req.method === 'GET' && /^\/c\/\w+(?:\/|\/r\/\w+)?(?:\?|$)/.test(req.url) && !wantsText(req)) return page(req, res, 401, pages.locked({ lang, v: V, id: req.url.split(/[/?]/)[2], wrong: e.wrong && /[?&]code=/.test(req.url) }))
    if (req.url.startsWith('/api/')) return json(req, res, status, { error: t, ...(e.locked ? { locked: true } : {}) })
    send(req, res, status, 'text/plain', t)
  }
})
server.requestTimeout = 120_000
await pinExamples(); await store.sweep()
setInterval(() => store.sweep().catch((e) => console.error('sweep', e.message)), 36e5).unref()
server.listen(PORT, () => console.log(`Code2go on ${PORT}`))
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => process.exit(0)))
