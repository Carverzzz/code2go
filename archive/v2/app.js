import { line } from '/v2/type.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, zh = document.documentElement.lang.startsWith('zh')
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const fill = (s, o) => String(s).replace(/\{(\w)\}/g, (_, k) => o[k] ?? ''), store = { get: () => { try { return JSON.parse(localStorage.getItem('code2go.projects') || '[]') } catch { return [] } }, set: (x) => { try { localStorage.setItem('code2go.projects', JSON.stringify(x.slice(0, 300))) } catch {} } }
/** Adds to this browser's own list of projects. What is already known is kept. */
const remember = (x) => { const all = store.get(), i = all.findIndex((p) => p.id === x.id); if (i < 0) all.unshift({ seen: Date.now(), ...x }); else all[i] = { ...all[i], ...x }; store.set(all) }

// ---------------------------------------------------------------- letters that give way under the pointer
for (const e of $$('svg.stretch.live')) {
  const { text, h, s, w } = e.dataset, H = +h, S = +s, W = +w, paths = $$('path', e), n = paths.length, at0 = (p) => +p.getAttribute('transform').match(/\(([-\d.]+)/)[1]
  const rest = paths.map((p, i) => (paths[i + 1] ? at0(paths[i + 1]) - S * 1.05 : W) - at0(p)), even = line(text, W, H, S).map((g) => g.w), home = rest.map((r, i) => r / even[i])
  const now = [...home], speed = home.map(() => 0); let aim = [...home], busy = 0, last = 0
  const tick = (t) => {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let moving = false
    for (let i = 0; i < n; i++) { speed[i] += ((aim[i] - now[i]) * 70 - speed[i] * 11) * dt; now[i] = Math.max(0.12, now[i] + speed[i] * dt); if (Math.abs(aim[i] - now[i]) > 0.002 || Math.abs(speed[i]) > 0.004) moving = true }
    line(text, W, H, S, now).forEach((g, i) => { paths[i].setAttribute('d', g.d); paths[i].setAttribute('transform', `translate(${g.x} 0)`) }); busy = moving ? requestAnimationFrame(tick) : 0
  }
  const go = () => { if (!still && !busy) { last = performance.now(); busy = requestAnimationFrame(tick) } }, box = e.closest('a') || e
  box.addEventListener('pointermove', (ev) => { const r = e.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * W, at = line(text, W, H, S, home); aim = home.map((g, i) => { const d = (x - (at[i].x + at[i].w / 2)) / (W / n); return g * (0.72 + 1.5 * Math.exp(-d * d * 1.1)) }); go() })
  box.addEventListener('pointerleave', () => { aim = [...home]; go() })
}

// ---------------------------------------------------------------- glass catches the light; the sun drifts behind it
if (!still && matchMedia('(hover: hover)').matches) {
  const panes = $$('.glass'), suns = $$('.sun'); let ask = 0
  addEventListener('pointermove', (e) => { if (ask) return; ask = requestAnimationFrame(() => { ask = 0; for (const g of panes) { const r = g.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue; g.style.setProperty('--mx', `${e.clientX - r.left}px`); g.style.setProperty('--my', `${e.clientY - r.top}px`) } for (const s of suns) { s.style.setProperty('--sx', ((e.clientX / innerWidth) - 0.5) * 26); s.style.setProperty('--sy', ((e.clientY / innerHeight) - 0.5) * 20) } }) }, { passive: true })
}

// ---------------------------------------------------------------- copying, dialogs, opening a link
async function copy(text) { try { await navigator.clipboard.writeText(text) } catch { const t = el('textarea', { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove() } }
function said(b, text) { if (b.dataset.busy) return; const was = [...b.childNodes], w = b.offsetWidth; b.dataset.busy = 1; b.style.minWidth = `${w}px`; b.replaceChildren(text); setTimeout(() => { b.replaceChildren(...was); b.style.minWidth = ''; delete b.dataset.busy }, 1800) }
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (b) { e.preventDefault(); await copy(b.dataset.copy); said(b, b.dataset.done || document.body.dataset.copied); return }
  const d = e.target.closest('[data-dialog]'); if (d) { $(`#${d.dataset.dialog}`)?.showModal(); return }
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close()
})
const opener = $('.opener')
opener?.addEventListener('submit', (e) => { e.preventDefault(); const x = $('input', opener).value.trim(), r = x.match(/\/c\/([1-9A-HJ-NP-Za-km-z]{12})\/r\/([1-9A-HJ-NP-Za-km-z]{12})/), m = x.match(/(?:\/c\/|^)([1-9A-HJ-NP-Za-km-z]{12})(?:\b|$)/); if (r) location.href = `/c/${r[1]}/r/${r[2]}`; else if (m) location.href = `/c/${m[1]}`; else $('output', opener).textContent = opener.dataset.bad })

// ---------------------------------------------------------------- home
if (!still && document.visibilityState === 'visible' && 'IntersectionObserver' in window) {
  const ease = 'cubic-bezier(.2,.75,.15,1)', seen = new IntersectionObserver((all) => all.forEach(({ isIntersecting, target: x }) => {
    if (!isIntersecting) return; seen.unobserve(x)
    if (x.matches('.circles')) return $$('.stay', x).forEach((c) => c.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 2000, easing: 'cubic-bezier(.5,0,.1,1)' }))
    const k = { j0: 150, j1: 60, j2: 90, j3: 0 }[x.classList[1]] ?? 0; for (const [q, d] of [['.a', -k], ['.b', k]]) $(q, x).animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 1200, easing: ease })
    $$('.through', x).forEach((p) => p.animate([{ transform: 'translateX(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, delay: 420, fill: 'backwards', easing: ease })); $$('.word', x).forEach((p, i) => p.animate([{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 480 + i * 65, fill: 'backwards', easing: ease })); $$('.ask', x).forEach((p) => p.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -32 }], { duration: 1400, iterations: Infinity }))
  }), { threshold: 0.3 }); $$('.joint, .circles').forEach((x) => seen.observe(x))
  $$('.scene .card').forEach((c, i) => c.animate([{ opacity: .001, transform: `translate(${[-26, 30, -20][i]}px, 24px)` }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 160 + i * 420, fill: 'backwards', easing: ease }))
}
const paste = $('.paste')
paste?.addEventListener('submit', async (e) => {
  e.preventDefault(); const t = JSON.parse(paste.dataset.text), out = $('output', paste), go = $('button[type=submit]', paste), text = paste.elements.text.value
  if (!text.trim()) { out.textContent = t.empty; paste.elements.text.focus(); return } if (text.length > 4e6) { out.textContent = t.big; return }
  go.disabled = true; go.textContent = t.making; out.textContent = ''
  try { const r = await fetch('/api/paste', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: paste.elements.title.value, text, lang: zh ? 'zh' : 'en' }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); remember({ id: j.id, token: j.token, mine: true }); out.replaceChildren(`${t.made}  `, el('a', { href: j.url, textContent: j.url })); await copy(j.url) } catch (x) { out.textContent = x.message }
  go.disabled = false; go.textContent = t.make
})

/** A cover for a project without a picture: a small poster composed from its ID, the same every time. */
function crest(id) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const next = (n) => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n }, ink = ['#213f78', '#f1b11c', '#e0381b', '#0e0e0e', '#f3f2f0'], cell = (x, y) => { const g = next(5), a = ink[(g + 1 + next(4)) % 5], k = next(6), q = 60, p = [[x, y], [x + q, y], [x + q, y + q], [x, y + q]][next(4)]; return `<rect x="${x}" y="${y}" width="${q}" height="${q}" fill="${ink[g]}"/>${k < 3 ? `<circle cx="${p[0]}" cy="${p[1]}" r="${q}" fill="${a}" clip-path="inset(0)"/>` : k === 3 ? `<circle cx="${x + 30}" cy="${y + 30}" r="30" fill="${a}"/>` : k === 4 ? `<path d="M${x} ${y}h${q}L${x} ${y + q}z" fill="${a}"/>` : ''}` }
  let out = ''; for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) out += `<svg x="${x * 60}" y="${y * 60}" width="60" height="60" viewBox="${x * 60} ${y * 60} 60 60">${cell(x * 60, y * 60)}</svg>`
  return `<svg class="crest" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`
}

// ---------------------------------------------------------------- talking to the server as this person
const api = async (method, path, body) => { const r = await fetch(`/api${path}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || r.statusText), { status: r.status }); return j }
$('[data-logout]')?.addEventListener('click', async () => { await api('POST', '/logout', {}); location.href = '/' })
$('[data-login]')?.addEventListener('click', () => { try { if (!['/', '/login'].includes(location.pathname)) sessionStorage.setItem('code2go.next', location.pathname) } catch {} })

// ---------------------------------------------------------------- library: kept in this browser, or with the account once signed in
const lib = $('main[data-lib]')
if (lib) {
  const { l, a, in: signed } = JSON.parse(lib.dataset.lib), NS = 'http://www.w3.org/2000/svg', sign = (k) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), i = el('i', { className: `sign ${k}` }); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'i'); p.setAttribute('d', k === 'talk' ? 'M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3.1A2.5 2.5 0 0 1 3 11.5z' : k === 'box' ? 'M10 2.5 16.5 6v8L10 17.5 3.5 14V6zM3.7 6.1 10 9.6l6.3-3.5M10 9.6v7.7' : 'M4 10h12M11 5l5 5-5 5'); s.append(p); if (k === 'arrow') return s; i.append(s); return i }
  // code2go projects opens this page with the list after the #, which browsers never send to a server
  if (location.hash.startsWith('#add=')) { try { const b = atob(location.hash.slice(5).replace(/-/g, '+').replace(/_/g, '/')); for (const [id, token] of JSON.parse(decodeURIComponent(escape(b))).reverse()) if (/^[1-9A-HJ-NP-Za-km-z]{12}$/.test(id)) remember({ id, ...(token ? { token, mine: true } : {}) }) } catch {} history.replaceState(null, '', '/projects') }
  const dialog = $('#ask'), facts = new Map(); let place = null, profile = null
  /** A small form in a sheet. Resolves with what was typed, or null. */
  const ask = (title, lead, fields, go) => new Promise((ok) => {
    const form = el('form', { className: 'one' }, el('h3', { textContent: title }), ...(lead ? [el('p', { className: 'dim', textContent: lead })] : [])), inputs = fields.map((f, i) => { const x = el('input', { id: `ask-${i}`, type: 'text', value: f.value || '', placeholder: f.hint || '', maxLength: f.max || 1500, required: !!f.need, autocomplete: 'off' }); form.append(el('label', { htmlFor: x.id, textContent: f.label }), x); return x })
    form.append(el('div', { className: 'row' }, el('button', { type: 'submit', className: 'btn hot', textContent: go }))); form.addEventListener('submit', (e) => { e.preventDefault(); ok(inputs.map((x) => x.value.trim())); dialog.close() }); dialog.addEventListener('close', () => ok(null), { once: true }); $('.body', dialog).replaceChildren(form); dialog.showModal()
  })
  const tell = (...kids) => { $('.body', dialog).replaceChildren(...kids); dialog.showModal() }, oops = (x) => tell(el('h3', { textContent: x.message }))
  const twice = (b, word, fn) => b.addEventListener('click', async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = word; return } try { await fn() } catch (x) { oops(x) } })
  async function look(list) { await Promise.all(list.filter((p) => !facts.has(p.id)).slice(0, 160).map(async (p) => { try { const r = await fetch(`/c/${p.id}/summary.json`, { headers: p.token ? { authorization: `Bearer ${p.token}` } : {} }); facts.set(p.id, r.ok ? await r.json() : null) } catch {} })) }
  function card(p, off) {
    const s = facts.get(p.id), box = el('div', { className: `project${s ? '' : ' lost'}` }), cover = el('span', { className: 'cover' }), days = s ? Math.floor((s.expires - Date.now()) / 864e5) : 0, meta = el('span', { className: 'meta' }, el('b', { textContent: s?.title || p.title || p.id }))
    if (s?.preview) cover.append(el('img', { src: `/c/${p.id}/p/${s.preview}`, alt: '', loading: 'lazy' })); else cover.innerHTML = crest(p.id)
    if (s) meta.append(el('span', {}, sign('talk'), `${s.talk} ${l.talk}`), el('span', {}, sign('box'), `${s.files} ${l.files}`), el('small', { textContent: [s.agent, p.by ? fill(a.by, { n: p.by }) : '', days > 400 ? '' : days < 1 ? l.today : `${days} ${l.left}`].filter(Boolean).join(' · ') }), el('em', {}, l.open, sign('arrow'))); else meta.append(el('small', { textContent: l.gone }))
    box.append(s ? el('a', { href: `/c/${p.id}` }, cover, meta) : el('div', {}, cover, meta)); if (s?.waiting) box.append(el('span', { className: 'want', textContent: fill(l.waiting, { n: s.waiting }) }))
    const tools = el('div', { className: 'tools' }); if (s) { const c = el('button', { type: 'button', textContent: l.copyLink }); c.dataset.copy = `${location.origin}/c/${p.id}`; tools.append(c) } if (off) tools.append(off(p, s)); box.append(tools); return box
  }
  const takeBack = (p, s) => { const b = el('button', { type: 'button', textContent: p.token && s ? l.take : l.hide }), done = async () => { store.set(store.get().filter((q) => q.id !== p.id)); if (signed) await api('DELETE', `/library/${p.id}`); mine() }; if (p.token && s) twice(b, l.sure, async () => { await fetch(`/api/capsules/${p.id}`, { method: 'DELETE', headers: { authorization: `Bearer ${p.token}` } }); facts.delete(p.id); await done() }); else b.addEventListener('click', done); return b }
  async function mine() {
    let all = store.get(); if (signed) { if (all.length) { await api('POST', '/library', { items: all }); store.set([]) } all = (await api('GET', '/library')).projects }
    await look(all); if (place) return; for (const p of all) { const s = facts.get(p.id); if (!signed && s && p.title !== s.title) remember({ id: p.id, title: s.title }) }
    for (const [cls, list] of [['mine', all.filter((p) => p.mine)], ['got', all.filter((p) => !p.mine)]]) { const row = $(`.rowof.${cls}`); row.hidden = !list.length; $('.cards', row).replaceChildren(...list.map((p) => card(p, takeBack))) }
    $('.none').hidden = all.some((p) => p.mine); $('.sample').hidden = false
  }
  // a company, or one of its teams
  async function room() {
    const q = place.team ? `?team=${place.team}` : '', s = await api('GET', `/orgs/${place.org}${q}`), boss = s.role === 'owner', panel = $('.team'), title = s.team ? `${s.name} / ${s.team.name}` : s.name
    const btn = (text, cls, fn) => { const b = el('button', { type: 'button', className: `btn small ${cls}`, textContent: text }); if (fn) b.addEventListener('click', () => fn(b).catch(oops)); return b }
    const invite = async () => { const i = await api('POST', `/orgs/${place.org}/invites`, { team: place.team || null }), text = fill(a.inviteTo, { o: title, u: i.url }), c = el('button', { type: 'button', className: 'btn hot full', textContent: a.copyInvite }); c.dataset.copy = text; tell(el('h3', { textContent: a.invite }), el('p', { className: 'dim', textContent: a.inviteLead }), el('pre', { className: 'msg', textContent: text }), c) }
    const folder = async () => { const d = s.drop || {}, v = await ask(a.settings, a.setLead, [{ label: a.server, hint: a.serverHint, value: d.url }, { label: a.drive, hint: a.driveHint, value: d.drive }], a.save); if (v) { await api('PUT', `/orgs/${place.org}`, { drop: { name: s.name, url: v[0], drive: v[1] } }); room() } }
    const team = async () => { const v = await ask(a.newTeam, '', [{ label: a.teamName, hint: a.teamHint, need: true, max: 60 }], a.create); if (v?.[0]) { const t = await api('POST', `/orgs/${place.org}/teams`, { name: v[0] }); await spaces(); go({ org: place.org, team: t.id }) } }
    const face = (p) => { const x = el('span', { className: p.role === 'owner' ? 'boss' : '' }, el('i', { textContent: [...p.name][0]?.toUpperCase() || '·' }), `${p.name}${p.me ? ` (${a.you})` : ''}`); x.title = p.email; if (!s.team && (boss ? !p.me : p.me)) { const b = el('button', { type: 'button', textContent: p.me ? a.leave : a.remove }); twice(b, a.sure, async () => { await api('DELETE', `/orgs/${place.org}/members/${p.me ? 'me' : p.id}`); if (p.me) location.reload(); else room() }); x.append(b) } return x }
    panel.replaceChildren(el('header', {}, el('h2', { textContent: title }), ...(boss ? [btn(a.invite, 'hot', invite), ...(s.team ? [] : [btn(a.newTeam, 'line', team), btn(a.settings, 'line', folder)])] : [])), el('div', { className: 'faces' }, ...s.people.map(face))); panel.hidden = false
    await look(s.projects); const row = $('.rowof.place'); row.hidden = false; $('.cards', row).replaceChildren(...(s.projects.length ? s.projects.map((p) => card(p, p.can ? () => { const b = el('button', { type: 'button', textContent: a.unshare }); twice(b, a.sure, async () => { await api('DELETE', `/orgs/${place.org}/projects/${p.id}${q}`); room() }); return b } : null)) : [el('div', { className: 'empty' }, el('h3', { textContent: a.emptySpace }), el('p', { className: 'dim', textContent: a.emptySpaceText }))]))
    for (const x of ['.mine', '.got', '.sample']) $(`.rowof${x}`).hidden = true; $('.none').hidden = true
  }
  function go(to) { place = to; $$('.spaces button[data-key]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === (to ? `${to.org}/${to.team || ''}` : ''))); if (to) room().catch(oops); else { $('.team').hidden = true; $('.rowof.place').hidden = true; mine() } }
  async function spaces() {
    profile = (await api('GET', '/me')).me; const nav = $('.spaces'), b = (text, to, cls = '') => { const x = el('button', { type: 'button', className: cls, textContent: text }); x.dataset.key = to ? `${to.org}/${to.team || ''}` : ''; x.addEventListener('click', () => go(to)); return x }
    const add = el('button', { type: 'button', className: 'more', textContent: `＋ ${a.newOrg}` }); add.addEventListener('click', async () => { const v = await ask(a.newOrg, '', [{ label: a.orgName, hint: a.orgHint, need: true, max: 60 }], a.create); if (!v?.[0]) return; try { const o = await api('POST', '/orgs', { name: v[0] }); await spaces(); go({ org: o.id }) } catch (x) { oops(x) } })
    nav.replaceChildren(b(a.mine, null), ...profile.spaces.flatMap((o) => [b(o.name, { org: o.id }), ...o.teams.map((t) => b(t.name, { org: o.id, team: t.id }, 'of'))]), add); go(place)
  }
  if (signed) { const m = new URLSearchParams(location.search).get('in')?.split('/'); if (m) place = { org: m[0], team: m[1] || null }; spaces().catch(oops) } else mine()
}

// ---------------------------------------------------------------- signing in, joining, letting a terminal in
const door = $('main[data-door]')
if (door) {
  const d = JSON.parse(door.dataset.door), mail = $('.mail', door), code = $('.code', door), here = location.pathname + location.search, say = (x) => { const o = $$('output', door).find((q) => q.offsetParent); if (o) o.textContent = x }
  const onward = () => { let to = d.next; try { to ||= sessionStorage.getItem('code2go.next') || localStorage.getItem('code2go.next'); sessionStorage.removeItem('code2go.next'); localStorage.removeItem('code2go.next') } catch {} location.replace(d.code || d.device ? here : to && /^\/(?!\/)/.test(to) ? to : '/projects') }
  const keep = () => { if (d.code || d.device) try { localStorage.setItem('code2go.next', here) } catch {} } // the email opens a new tab, which must find its way back
  const back = new URLSearchParams(location.hash.slice(1)); if (back.get('access_token')) { history.replaceState(null, '', here); $('.slip h1').textContent = d.a.checking; api('POST', '/login/token', { token: back.get('access_token') }).then(onward, (x) => { $('.slip h1').textContent = x.message }) } else if (back.get('error_description')) { history.replaceState(null, '', here); say(back.get('error_description')) }
  $$('a[href^="/api/login/"]', door).forEach((x) => x.addEventListener('click', keep))
  mail?.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('button', mail), to = mail.elements.email.value.trim(); b.disabled = true; try { await api('POST', '/login/email', { email: to }); keep(); $('.sent', code).textContent = fill(d.a.sent, { e: to }); mail.hidden = true; code.hidden = false; $('#code').focus() } catch (x) { say(x.message) } b.disabled = false })
  code?.addEventListener('submit', async (e) => { e.preventDefault(); try { await api('POST', '/login/verify', { email: mail.elements.email.value.trim(), code: $('#code').value.trim() }); onward() } catch (x) { say(x.message) } })
  $('[data-again]')?.addEventListener('click', () => { code.hidden = true; mail.hidden = false })
  $('[data-join]')?.addEventListener('click', async () => { try { const r = await api('POST', '/join', { code: d.code }); location.href = `/projects?in=${r.org}${r.team ? `/${r.team}` : ''}` } catch (x) { say(x.message) } })
  $('[data-allow]')?.addEventListener('click', async (e) => { try { await api('POST', '/device/approve', { code: d.device }); e.target.hidden = true; say(d.a.deviceDone) } catch (x) { say(x.message) } })
}

// ---------------------------------------------------------------- one project
const main = $('main[data-cap]')
if (main) {
  const cap = JSON.parse(main.dataset.cap), T = cap.t, reader = $('#reader'), asker = $('#asker'), work = $('.work'); if (!cap.example) remember({ id: cap.id, title: cap.title })
  // signed in: the same project can also live in a company's or a team's library
  const putin = $('.putin'); if (putin) { const a = JSON.parse(putin.dataset.a); api('POST', '/library', { items: [{ id: cap.id, title: cap.title }] }).then(() => { store.set(store.get().filter((p) => p.id !== cap.id)); return api('GET', '/me') }).then(({ me }) => { const list = me.spaces.flatMap((o) => [[`${o.id}/`, o.name], ...o.teams.map((t) => [`${o.id}/${t.id}`, `${o.name} / ${t.name}`])]); if (!list.length) return; const sel = $('select', putin), out = $('output', putin); sel.replaceChildren(el('option', { value: '', textContent: a.none }), ...list.map(([value, textContent]) => el('option', { value, textContent }))); putin.hidden = false; sel.addEventListener('change', async () => { if (!sel.value) { out.textContent = ''; return } const [o, t] = sel.value.split('/'); try { await api('POST', `/orgs/${o}/projects`, { id: cap.id, team: t || null }); out.textContent = fill(a.done, { t: sel.selectedOptions[0].textContent }) } catch (y) { out.textContent = y.message } }) }).catch(() => {}) }
  const brief = $('.brief'), fold = $('.fold'); if (brief && $('.md', brief).scrollHeight > 320) { fold.hidden = false; brief.classList.add('folded'); fold.addEventListener('click', () => { const f = brief.classList.toggle('folded'); fold.textContent = f ? fold.dataset.moreText : fold.dataset.lessText }) }
  const show = (tab) => { work.dataset.show = tab; $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab)) }; if ($('.tabs')) show('talk'); $$('[data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)))
  const flash = (x) => { x.classList.add('flash', 'lit'); setTimeout(() => x.classList.remove('flash', 'lit'), 2200) }
  /** Brings a message, a step or an asset into view in its own pane. */
  function reveal(id) {
    const x = document.getElementById(id); if (!x) return; const pane = x.closest('.pane'); if (pane) show(pane.id); const d = x.closest('details'); if (d) d.open = true
    const box = x.closest('.in'); if (box && box.scrollHeight > box.clientHeight + 4 && getComputedStyle(box).overflowY !== 'visible') { if (work.getBoundingClientRect().top > 140) work.scrollIntoView({ block: 'start' }); box.scrollTo({ top: x.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight / 3 }) } else x.scrollIntoView({ block: 'center' })
    flash(x)
  }
  const look = (id) => { const t = document.getElementById(`more-${id}`); if (!t) return; $('.body', reader).replaceChildren(t.content.cloneNode(true)); if (!reader.open) reader.showModal(); reader.scrollTop = 0; document.getElementById(id)?.classList.add('lit'); setTimeout(() => document.getElementById(id)?.classList.remove('lit'), 1800) }
  document.addEventListener('click', async (e) => {
    const spot = e.target.closest('a[href^="#"]'), b = e.target.closest('button, a[data-more]'); if (b?.dataset.more) { e.preventDefault(); return look(b.dataset.more) }
    if (spot && main.parentNode.contains(spot)) { const id = spot.getAttribute('href').slice(1); if (document.getElementById(id)) { e.preventDefault(); if (reader.open) reader.close(); reveal(id) } return }
    if (!b) return; const d = b.dataset
    if ('filter' in d) { $$('button', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', x === b)); const go = () => $$('.asset').forEach((f) => (f.hidden = !!d.filter && f.dataset.state !== d.filter)); document.startViewTransition && !still ? document.startViewTransition(go) : go() }
    else if (d.step) { const r = await fetch(`/c/${cap.id}/t/${d.step}.json`); if (!r.ok) return; const s = await r.json(); $('.body', reader).replaceChildren(el('header', {}, el('h3', { textContent: s.k })), el('pre', { textContent: s.i }), el('h4', { textContent: T.out }), el('pre', { textContent: s.o || '–' }), el('p', { className: 'dim', textContent: s.cut ? fill(T.excerpt, { n: s.len.toLocaleString('en-US') }) : '' })); reader.showModal() }
    else if (d.ask) { reader.close(); Object.assign(asker.dataset, { file: d.ask, name: d.name, size: d.size }); $('.it-is', asker).textContent = `${d.name} · ${d.size}`; $('.one', asker).hidden = false; $('.two-step', asker).hidden = true; $('.one output', asker).textContent = ''; asker.showModal() }
    else if ('msg' in d) { await copy($('.msg', asker).textContent); said(b, document.body.dataset.copied) } else if ('page' in d) { await copy(asker.dataset.page); said(b, document.body.dataset.copied) }
  })
  try { $('#ask-who').value = localStorage.getItem('code2go.me') || '' } catch {}
  $('.one', asker).addEventListener('submit', async (e) => {
    e.preventDefault(); const from = $('#ask-who').value.trim(), note = $('#ask-why').value.trim(), a = asker.dataset, out = $('.one output', asker); try { localStorage.setItem('code2go.me', from) } catch {}
    try {
      const r = await fetch(`/api/capsules/${cap.id}/requests`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: a.file, from, note }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); a.page = j.page
      const o = cap.owner.name || '', text = fill(T.msg, { o: o ? ` ${o}` : '', t: cap.title, f: a.name, s: a.size, y: note || '–', p: j.page }), mail = $('[data-mail]', asker); $('.two-step h3', asker).textContent = fill(T.ready, { o: o || '…' }); $('.msg', asker).textContent = text
      mail.href = `mailto:${/@/.test(cap.owner.contact || '') ? encodeURIComponent(cap.owner.contact).replace('%40', '@') : ''}?subject=${encodeURIComponent(fill(T.mailSub, { f: a.name }))}&body=${encodeURIComponent(text)}`; $('.one', asker).hidden = true; $('.two-step', asker).hidden = false
    } catch (x) { out.textContent = x.message }
  })
  const marks = new Map($$('.map a').map((a) => [a.getAttribute('href').slice(1), a])), watch = (root) => new IntersectionObserver((all) => all.forEach((x) => marks.get(x.target.id)?.classList.toggle('lit', x.isIntersecting)), { root, rootMargin: '-10% 0px -40% 0px' })
  if (marks.size) for (const p of $$('.pane .in')) { const o = watch(getComputedStyle(p).overflowY === 'visible' ? null : p); $$('.who[id], .asset[id]', p).forEach((x) => o.observe(x)) }
  const jump = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) { if (/^[FI]\d+$/.test(id)) { reveal(id); look(id) } else reveal(id) } }; addEventListener('hashchange', jump); jump()
}

// ---------------------------------------------------------------- a request, seen by the person who has the file
const req = $('main[data-req]')
if (req) {
  const { api, t } = JSON.parse(req.dataset.req), zone = $('.dropzone'), result = $('.result'), fail = (x) => { result.textContent = x; result.hidden = false }, done = (x) => { fail(x); $('.ways').hidden = true }
  const upload = (file) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', `${api}/file`); x.setRequestHeader('x-name', encodeURIComponent(file.name)); x.setRequestHeader('content-type', 'application/octet-stream'); x.upload.onprogress = (e) => zone.style.setProperty('--p', e.loaded / e.total); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText) } catch {} x.status < 300 ? ok(j) : no(new Error(j.error || x.statusText)) }; x.onerror = () => no(new Error('–')); x.send(file) })
  async function take(file) {
    if (!file) return; if (file.size > 25e6) return fail(fill(t.big, { s: `${Math.round(file.size / 1e6)} MB` }))
    const say = (mouse, touch) => { $('b.mouse', zone).textContent = mouse; $('b.touch', zone).textContent = touch }
    zone.classList.add('busy'); say(`${t.sending} ${file.name}`, `${t.sending} ${file.name}`)
    try { done((await upload(file)).ok ? t.ok : t.differ) } catch (x) { zone.classList.remove('busy'); zone.style.removeProperty('--p'); say(t.drop, t.tap); fail(x.message) }
  }
  if (zone) { $('input', zone).addEventListener('change', (e) => take(e.target.files[0])); addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over') }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) zone.classList.remove('over') }); addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); take(e.dataTransfer.files[0]) }) }
  /** A pasted address: a web link, a server address, or a Windows network path. */
  const read = (x) => {
    x = x.trim(); if (x.startsWith('\\\\')) x = `smb://${x.slice(2).replaceAll('\\', '/')}`; if (/^https:\/\//.test(x)) return { kind: 'link', root: new URL(x).host, rel: '', url: encodeURI(decodeURI(x)) }
    const m = x.match(/^(smb|afp|nfs):\/\/(?:[^@/]*@)?([^/]+)\/([^/]+)\/(.+)$/); return m ? { kind: m[1], root: `${m[2]}/${decodeURIComponent(m[3])}`, rel: decodeURIComponent(m[4]), url: encodeURI(decodeURI(`${m[1]}://${m[2]}/${m[3]}/${m[4]}`)) } : null
  }
  $$('.addr').forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); let at = null; try { at = read(f.elements.addr.value) } catch {} if (!at) return fail(t.badAddr); const r = await fetch(`${api}/placed`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(at) }), j = await r.json(); r.ok ? done(t.placed) : fail(j.error) }))
  $('[data-decline]')?.addEventListener('click', async () => { const r = await fetch(`${api}/decline`, { method: 'POST' }); if (r.ok) done(t.nope) })
}
