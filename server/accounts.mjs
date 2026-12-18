/* Accounts, companies and teams. Someone signs in with a name and password, or through GitHub or Google.
   Everything else lives here, sealed with a key this server makes for itself on first start.
   Unlike an anonymous link, an account's list of projects can be read by whoever runs this server. */
import fs from 'node:fs/promises'
import fss from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as store from './store.mjs'

const { Problem, seal, unseal, newId, DIR, DAY } = store
const HOME = path.join(DIR, 'accounts'), SESSION_DAYS = 60
let root
function secret(name) {
  if (!root) { fss.mkdirSync(HOME, { recursive: true }); const f = path.join(HOME, 'secret'); if (!fss.existsSync(f)) fss.writeFileSync(f, crypto.randomBytes(32), { mode: 0o600, flag: 'wx' }); root = fss.readFileSync(f) }
  return Buffer.from(crypto.hkdfSync('sha256', root, 'tsugi', name, 32)) // 'tsugi' is the product's earlier name; it stays, or every stored account key would change
}
const str = (x, n) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '')
// One account, several ways in. A way that was connected to an account, or an account that was merged into another,
// is remembered here as "this ID now means that account".
const ALIAS = new Map(Object.entries((await read('aliases')) || {})), resolve = (id) => ALIAS.get(id) || id
const saveAliases = () => edit('aliases', () => ({}), (d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, Object.fromEntries(ALIAS)) })

// ---------------------------------------------------------------- ways in: a name and password, or GitHub, or Google
// GitHub and Google show up once their client ID and secret are set. OAUTH_BASE points both at a stand-in, for tests.
const env = (k) => process.env[k] || ''
const WAYS = {
  github: { id: env('GITHUB_CLIENT_ID'), secret: env('GITHUB_CLIENT_SECRET'), auth: 'https://github.com/login/oauth/authorize', token: 'https://github.com/login/oauth/access_token', scope: 'read:user user:email' },
  google: { id: env('GOOGLE_CLIENT_ID'), secret: env('GOOGLE_CLIENT_SECRET'), auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', scope: 'openid email profile' }
}
const at = (url) => (env('OAUTH_BASE') ? env('OAUTH_BASE') + new URL(url).pathname : url)
export const enabled = () => true
export async function providers() { return [...Object.keys(WAYS).filter((w) => WAYS[w].id && WAYS[w].secret), 'password'] }

const hash = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))))
const NAME = /^[\p{L}\p{N}_.-]{2,32}$/u, nameFile = (n) => `p-${crypto.createHmac('sha256', secret('names')).update('pw:' + n.toLowerCase()).digest('hex').slice(0, 32)}`
/** A new account with a name and password. The name is what others see; it cannot be taken twice, whatever its case. */
export async function signUp(name, pw) {
  const n = str(name, 40); if (!NAME.test(n)) throw new Problem(400, '用户名要 2 到 32 个字，只能用字母、数字、中文和 _ . -', 'A user name is 2 to 32 letters, digits, _ . or -')
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) throw new Problem(400, '密码至少 8 位', 'The password needs at least 8 characters')
  const salt = crypto.randomBytes(16), k = await hash(pw, salt), id = `pw-${newId(16)}`
  await edit(nameFile(n), () => ({}), (d) => { if (d.id) throw new Problem(409, '这个用户名已经有人用了', 'That user name is taken'); Object.assign(d, { id, name: n, salt: salt.toString('hex'), k: k.toString('hex') }) })
  return begin({ id, name: n, way: 'password', label: n })
}
const DUMMY = crypto.randomBytes(16)
export async function signIn(name, pw) {
  const n = str(name, 40), d = NAME.test(n) ? await read(nameFile(n)) : null, k = await hash(String(pw || ''), d ? Buffer.from(d.salt, 'hex') : DUMMY) // as slow for a name that does not exist
  if (!d?.id || !crypto.timingSafeEqual(k, Buffer.from(d.k, 'hex'))) throw new Problem(401, '用户名或密码不对', 'Wrong user name or password')
  return begin({ id: d.id, name: d.name, way: 'password', label: d.name })
}
const loginOf = (d, id) => d?.ways?.password || (id.startsWith('pw-') ? d?.name : '') || ''
/** Sets a new password, or gives an account its first one together with a user name. Whoever is signed in may do it,
    which is also the way back in after a forgotten password: sign in with GitHub or Google, then set a new one. */
export async function setPassword(me, pw, name) {
  need(me); if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) throw new Problem(400, '密码至少 8 位', 'The password needs at least 8 characters')
  const login = loginOf(await read(userFile(me.id)), me.id), salt = crypto.randomBytes(16).toString('hex'), k = (await hash(pw, Buffer.from(salt, 'hex'))).toString('hex')
  if (login) return edit(nameFile(login), null, (d) => { if (resolve(d.id) !== me.id) throw new Problem(404, '没有找到', 'Not found'); d.salt = salt; d.k = k })
  const n = str(name, 40); if (!NAME.test(n)) throw new Problem(400, '用户名要 2 到 32 个字，只能用字母、数字、中文和 _ . -', 'A user name is 2 to 32 letters, digits, _ . or -')
  await edit(nameFile(n), () => ({}), (d) => { if (d.id) throw new Problem(409, '这个用户名已经有人用了', 'That user name is taken'); Object.assign(d, { id: me.id, name: n, salt, k }) })
  await edit(userFile(me.id), null, (d) => { d.ways = { ...d.ways, password: n } })
}
/** Which ways lead into this account. */
export async function waysOf(me) { const d = await read(userFile(need(me).id)); const first = (pre) => (me.id.startsWith(pre) ? d?.email || d?.name || '' : ''); return { github: d?.ways?.github || first('gh-'), google: d?.ways?.google || first('g-'), password: loginOf(d, me.id) } } // an account made before ways were recorded still knows how it began

/** Everything one account has moves into another: projects, companies, teams, and its ways in. */
async function merge(from, to) {
  const f = await read(userFile(from)); if (!f || from === to) return
  for (const o of f.orgs || []) await edit(orgFile(o), null, (d) => { const m = d.members[from]; if (m) { const had = d.members[to]; d.members[to] = had ? { ...had, role: had.role === 'owner' || m.role === 'owner' ? 'owner' : had.role } : m; delete d.members[from] } for (const t of d.teams) t.members = [...new Set(t.members.map((u) => (u === from ? to : u)))]; for (const p of d.projects) if (p.by === from) p.by = to }).catch(() => {})
  await edit(userFile(to), null, (d) => { const have = new Set(d.projects.map((p) => p.id)); d.projects.push(...(f.projects || []).filter((p) => !have.has(p.id))); d.orgs = [...new Set([...d.orgs, ...(f.orgs || [])])]; d.ways = { ...f.ways, ...d.ways }; d.email ||= f.email })
  const login = loginOf(f, from); if (login) await edit(nameFile(login), null, (d) => { d.id = to }).catch(() => {})
  await fs.rm(path.join(HOME, userFile(from)), { force: true })
}
/** Connects a way in to the account that is signed in. If that way already had an account of its own, the two become one. */
async function connect(me, user) {
  const id = String(user.id), was = resolve(id); if (was === me.id) return
  await merge(was, me.id); for (const [k, v] of ALIAS) if (v === was) ALIAS.set(k, me.id); ALIAS.set(id, me.id); ALIAS.set(was, me.id); await saveAliases()
}

/** Where to send the browser, and a random state the callback must bring back. */
export function oauthStart(way, back) {
  const w = WAYS[way]; if (!w?.id || !w.secret) throw new Problem(404, '没有启用这种登录方式', 'That way of signing in is not switched on')
  const state = newId(24), q = new URLSearchParams({ client_id: w.id, redirect_uri: back, scope: w.scope, state, ...(way === 'google' ? { response_type: 'code', prompt: 'select_account' } : { allow_signup: 'true' }) })
  return { url: `${at(w.auth)}?${q}`, state }
}
const getJson = async (url, opt) => { let r; try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout(12_000) }) } catch { throw new Problem(502, '登录服务暂时连不上，请稍后再试', 'The sign-in service is not reachable, please try again shortly') } const j = await r.json().catch(() => ({})); if (!r.ok || j.error) { console.error('oauth', new URL(url).host, r.status, j.error || ''); throw new Problem(401, '登录没有成功，请再试一次', 'Signing in did not work, please try again') } return j }
export async function oauthFinish(way, code, back, into) {
  const w = WAYS[way]; if (!w?.id || !w.secret || !code) throw new Problem(400, '登录没有成功，请再试一次', 'Signing in did not work, please try again')
  const t = await getJson(at(w.token), { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: w.id, client_secret: w.secret, code: str(code, 500), redirect_uri: back, grant_type: 'authorization_code' }) })
  const auth = { authorization: `Bearer ${t.access_token}`, accept: 'application/json', 'user-agent': 'Code2go' }
  if (way === 'github') {
    const u = await getJson(at('https://api.github.com/user'), { headers: auth }), mails = await getJson(at('https://api.github.com/user/emails'), { headers: auth }).catch(() => [])
    const mail = (Array.isArray(mails) ? mails : []).find((m) => m.primary && m.verified)?.email || ''
    const who = { id: `gh-${u.id}`, email: mail, name: u.name || u.login, way, label: u.login }; if (into) await connect(into, who); return begin(who)
  }
  const u = await getJson(at('https://openidconnect.googleapis.com/v1/userinfo'), { headers: auth })
  const who = { id: `g-${u.sub}`, email: u.email_verified ? u.email : '', name: u.name || (u.email || '').split('@')[0], way, label: u.email || u.name }; if (into) await connect(into, who); return begin(who)
}

// ---------------------------------------------------------------- sessions: a signed note, nothing to look up
const sign = (x) => crypto.createHmac('sha256', secret('session')).update(x).digest('base64url')
async function begin(user) {
  if (!user?.id || !user.name) throw new Problem(401, '没能确认你的身份，请再登录一次', 'Could not confirm who you are, please sign in again')
  const id = resolve(String(user.id)); let me // the account this way in belongs to; its own name and address stay as they were
  await edit(userFile(id), () => ({ id, projects: [], orgs: [] }), (d) => { d.name ||= str(user.name, 80); d.email ||= str(user.email || '', 200); if (user.way) d.ways = { ...d.ways, [user.way]: str(user.label || user.name, 200) }; me = { u: id, e: d.email, n: d.name } })
  const body = Buffer.from(JSON.stringify({ ...me, x: Date.now() + SESSION_DAYS * DAY })).toString('base64url'); return `${body}.${sign(body)}`
}
export function who(token) {
  const [body, mac] = String(token || '').split('.'); if (!body || !mac) return null
  const a = Buffer.from(mac), b = Buffer.from(sign(body)); if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try { const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); return s.x > Date.now() ? { id: resolve(s.u), email: s.e, name: s.n } : null } catch { return null }
}
const need = (me) => { if (!me) throw new Problem(401, '请先登录', 'Please sign in first'); return me }

// ---------------------------------------------------------------- sealed documents, changed one at a time
const userFile = (id) => `u-${crypto.createHmac('sha256', secret('names')).update(id).digest('hex').slice(0, 32)}`, orgFile = (id) => `o-${id}`
async function read(name) { try { return JSON.parse(unseal(secret('data'), await fs.readFile(path.join(HOME, name))).toString('utf8')) } catch { return null } }
const locks = new Map()
async function edit(name, make, fn) {
  const before = locks.get(name) || Promise.resolve(); let done; const mine = before.then(() => new Promise((r) => (done = r))); locks.set(name, mine); await before; await Promise.resolve()
  try { const d = (await read(name)) ?? make?.(); if (!d) throw new Problem(404, '没有找到', 'Not found'); const out = await fn(d), f = path.join(HOME, name); await fs.mkdir(HOME, { recursive: true }); await fs.writeFile(`${f}.new`, seal(secret('data'), Buffer.from(JSON.stringify(d)))); await fs.rename(`${f}.new`, f); return out } finally { done(); if (locks.get(name) === mine) locks.delete(name) }
}

// ---------------------------------------------------------------- one person's own list
const entry = (x) => ({ id: x.id, title: str(x.title, 160), at: Number(x.at) || Date.now(), ...(x.token ? { token: str(x.token, 64), mine: true } : {}) })
export async function library(me) { need(me); return ((await read(userFile(me.id)))?.projects || []).slice(0, 500) }
/** Adds projects. A project already known keeps its place and gains whatever is new. */
export const remember = (me, items) => edit(userFile(need(me).id), null, (d) => { for (const x of (Array.isArray(items) ? items : []).slice(0, 300)) { if (!store.validId(x?.id)) continue; const e = entry(x), i = d.projects.findIndex((p) => p.id === x.id); if (i < 0) d.projects.unshift(e); else d.projects[i] = { ...d.projects[i], ...e, at: d.projects[i].at, title: e.title || d.projects[i].title } } d.projects = d.projects.slice(0, 1000) })
export const forget = (me, id) => edit(userFile(need(me).id), null, (d) => { d.projects = d.projects.filter((p) => p.id !== id) })

// ---------------------------------------------------------------- companies and their teams
const role = (o, me) => o?.members[me.id]?.role, sees = (o, me, team) => role(o, me) === 'owner' || !team || o.teams.find((t) => t.id === team)?.members.includes(me.id)
async function org(me, id) { const o = /^[1-9A-HJ-NP-Za-km-z]{12}$/.test(id) ? await read(orgFile(id)) : null; if (!o || !role(o, need(me))) throw new Problem(404, '你不在这个公司里，或者它不存在', 'You are not in this company, or it does not exist'); return o }
/** Runs a change as a member, or as an owner where only owners may. */
const asMember = async (me, id, fn, owner) => { await org(me, id); return edit(orgFile(id), null, (o) => { const r = role(o, me); if (!r || (owner && r !== 'owner')) throw new Problem(403, '只有公司的管理者能这样做', 'Only a company owner can do that'); return fn(o) }) }
export async function profile(me) {
  if (!me) return null; const d = await read(userFile(me.id)), spaces = []
  for (const id of d?.orgs || []) { const o = await read(orgFile(id)); if (o && role(o, me)) spaces.push({ id, name: o.name, role: role(o, me), people: Object.keys(o.members).length, count: o.projects.filter((p) => !p.team).length, teams: o.teams.filter((t) => sees(o, me, t.id)).map((t) => ({ id: t.id, name: t.name, people: t.members.length, count: o.projects.filter((p) => p.team === t.id).length })) }) }
  return { email: me.email, name: me.name, spaces }
}
export async function createOrg(me, name) {
  need(me); const n = str(name, 60); if (!n) throw new Problem(400, '请写公司名称', 'Please give the company a name')
  if (((await read(userFile(me.id)))?.orgs || []).length >= 20) throw new Problem(400, '你加入的公司太多了', 'You are already in too many companies')
  const id = newId(); await edit(orgFile(id), () => ({ id, name: n, members: {}, teams: [], projects: [], invites: [], drop: null }), (o) => { o.members[me.id] = { email: me.email, name: me.name, role: 'owner', at: Date.now() } }); await edit(userFile(me.id), null, (d) => { d.orgs.push(id) }); return { id }
}
const link = (x, rx) => { const s = str(x, 1500); if (s && !rx.test(s)) throw new Problem(400, '地址格式不对', 'That address is not valid'); return s }
export const updateOrg = (me, id, x) => asMember(me, id, (o) => { if (x.name !== undefined) o.name = str(x.name, 60) || o.name; if (x.drop !== undefined) { const d = { name: str(x.drop?.name, 120), url: link(x.drop?.url, /^(?:smb|afp|nfs):\/\/[^\s"<>]+$/), drive: link(x.drop?.drive, /^https:\/\/[^\s"<>]+$/) }; o.drop = d.url || d.drive ? { ...d, name: d.name || o.name } : null } }, true)
export const addTeam = (me, id, name) => asMember(me, id, (o) => { const n = str(name, 60); if (!n) throw new Problem(400, '请写团队名称', 'Please give the team a name'); if (o.teams.length >= 100) throw new Problem(400, '团队太多了', 'Too many teams'); const t = { id: newId(), name: n, members: [me.id] }; o.teams.push(t); return { id: t.id } }, true)
/** Who and what one person may see in a company, or in one of its teams. */
export async function space(me, id, team) {
  const o = await org(me, id), t = team ? o.teams.find((x) => x.id === team) : null; if (team && (!t || !sees(o, me, team))) throw new Problem(404, '你不在这个团队里', 'You are not in this team')
  const owner = role(o, me) === 'owner', ids = t ? t.members : Object.keys(o.members)
  return { id, name: o.name, team: t && { id: t.id, name: t.name }, role: role(o, me), drop: o.drop, people: ids.filter((u) => o.members[u]).map((u) => ({ id: u, name: o.members[u].name, email: o.members[u].email, role: o.members[u].role, me: u === me.id })), projects: o.projects.filter((p) => (p.team || null) === (team || null)).map((p) => ({ id: p.id, title: p.title, at: p.at, by: o.members[p.by]?.name || '', can: owner || p.by === me.id })) }
}
/** Puts a project in a company's or a team's library. With its owner's token it is then kept for a year. */
export async function share(me, id, { cap, team, token }) {
  const o = await org(me, id); if (team && !sees(o, me, team)) throw new Problem(404, '你不在这个团队里', 'You are not in this team')
  const { b } = await store.load(cap), key = token || (await library(me)).find((p) => p.id === cap)?.token; if (key) await store.keepFor(cap, key, 365, o.drop).catch(() => {})
  await asMember(me, id, (d) => { d.projects = d.projects.filter((p) => p.id !== cap || (p.team || null) !== (team || null)); d.projects.unshift({ id: cap, title: b.title, by: me.id, team: team || null, at: Date.now() }); d.projects = d.projects.slice(0, 2000) })
}
export const unshare = (me, id, cap, team) => asMember(me, id, (o) => { const p = o.projects.find((x) => x.id === cap && (x.team || null) === (team || null)); if (!p) return; if (p.by !== me.id && role(o, me) !== 'owner') throw new Problem(403, '只有放进来的人或管理者能移除', 'Only the person who added it, or an owner, can remove it'); o.projects = o.projects.filter((x) => x !== p) })

// invitations: the code starts with the company's ID, so nothing has to be searched
export const invite = (me, id, team) => asMember(me, id, (o) => { if (team && !o.teams.some((t) => t.id === team)) throw new Problem(404, '没有这个团队', 'No such team'); o.invites = o.invites.filter((i) => i.until > Date.now() && i.left > 0).slice(-40); const i = { code: newId(16), team: team || null, by: me.name, until: Date.now() + 7 * DAY, left: 50 }; o.invites.push(i); return { code: id + i.code, until: i.until } }, true)
export const revoke = (me, id) => asMember(me, id, (o) => { o.invites = [] }, true)
const lookup = async (code) => { const id = String(code).slice(0, 12), o = /^[1-9A-HJ-NP-Za-km-z]{28}$/.test(code) ? await read(orgFile(id)) : null, i = o?.invites.find((x) => x.code === code.slice(12) && x.until > Date.now() && x.left > 0); if (!i) throw new Problem(404, '这个邀请已经失效了，请让对方再发一个', 'This invitation no longer works, please ask for a new one'); return { o, i, id } }
export async function invitation(code) { const { o, i } = await lookup(code); return { org: o.name, team: o.teams.find((t) => t.id === i.team)?.name || '', by: i.by } }
export async function join(me, code) {
  need(me); const { id } = await lookup(code)
  const team = await edit(orgFile(id), null, (o) => { const i = o.invites.find((x) => x.code === code.slice(12) && x.left > 0); if (!i) throw new Problem(404, '这个邀请已经失效了', 'This invitation no longer works'); if (!o.members[me.id]) { o.members[me.id] = { email: me.email, name: me.name, role: 'member', at: Date.now() }; i.left-- } const t = o.teams.find((x) => x.id === i.team); if (t && !t.members.includes(me.id)) t.members.push(me.id); return t?.id || null })
  await edit(userFile(me.id), null, (d) => { if (!d.orgs.includes(id)) d.orgs.push(id) }); return { org: id, team }
}
export async function removeMember(me, id, uid) {
  const gone = uid === 'me' ? need(me).id : uid
  await asMember(me, id, (o) => { if (!o.members[gone]) return; if (o.members[gone].role === 'owner' && Object.values(o.members).filter((m) => m.role === 'owner').length < 2) throw new Problem(400, '公司至少要有一位管理者', 'A company needs at least one owner'); delete o.members[gone]; for (const t of o.teams) t.members = t.members.filter((u) => u !== gone) }, gone !== me.id)
  await edit(userFile(gone), null, (d) => { d.orgs = d.orgs.filter((x) => x !== id) }).catch(() => {})
}

// ---------------------------------------------------------------- signing in from a command line
const devices = new Map()
export function device() { for (const [k, d] of devices) if (d.until < Date.now()) devices.delete(k); if (devices.size > 2000) throw new Problem(503, '请稍后再试', 'Please try again shortly'); const d = { key: newId(32), code: newId(8), until: Date.now() + 6e5, token: null }; devices.set(d.key, d); return { key: d.key, code: d.code } }
export function approve(me, token, code) { need(me); const d = [...devices.values()].find((x) => x.code === code && x.until > Date.now() && !x.token); if (!d) throw new Problem(404, '这个登录请求已经过期了，请在终端里再运行一次', 'This sign-in request has expired, please run the command again'); d.token = token }
export function collect(key) { const d = devices.get(key); if (!d || d.until < Date.now()) throw new Problem(404, '登录请求过期了', 'The sign-in request expired'); if (!d.token) return { waiting: true }; devices.delete(key); const me = who(d.token); return { token: d.token, name: me.name, email: me.email } }
