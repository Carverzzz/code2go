import { line, place } from './type.js'
import { Drawer, sketch } from './drawer.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, zh = document.documentElement.lang.startsWith('zh')
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }, dataOf = (box) => JSON.parse($(':scope > script[type="application/json"]', box).textContent)
const fill = (s, o) => String(s).replace(/\{(\w)\}/g, (_, k) => o[k] ?? ''), store = { get: () => { try { return JSON.parse(localStorage.getItem('code2go.projects') || '[]') } catch { return [] } }, set: (x) => { try { localStorage.setItem('code2go.projects', JSON.stringify(x.slice(0, 300))) } catch {} } }
/** Adds to this browser's own list of projects. What is already known is kept. */
const remember = (x) => { const all = store.get(), i = all.findIndex((p) => p.id === x.id); if (i < 0) all.unshift({ seen: Date.now(), ...x }); else all[i] = { ...all[i], ...x }; store.set(all) }
/** Links of versions made in this browser, so that they can be taken back from here. */
const kept = { get: () => { try { return JSON.parse(localStorage.getItem('code2go.versions') || '{}') } catch { return {} } }, put: (id, token) => { try { localStorage.setItem('code2go.versions', JSON.stringify({ ...kept.get(), [id]: token })) } catch {} } }
for (const t of $$('time[datetime]')) { const d = new Date(t.dateTime), loc = zh ? 'zh-CN' : 'en-US'; t.textContent = t.dataset.day === 'long' ? d.toLocaleDateString(loc, { month: 'long', day: 'numeric' }) : t.dataset.day ? d.toLocaleDateString(loc, { year: 'numeric', month: zh ? 'numeric' : 'short', day: 'numeric' }) : d.toLocaleString(loc, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) }

// ---------------------------------------------------------------- letters that give way under the pointer
if (!still && matchMedia('(hover: hover)').matches) for (const e of $$('svg.type.live')) {
  const W = +e.dataset.w, upright = !!e.closest('.mark'), rows = $$('g[data-t]', e).map((g) => {
    const H = +g.dataset.h, S = +g.dataset.s, paths = $$('path', g), items = [...g.dataset.t].map((c, i) => (paths[i].dataset.a ? { c, a: +paths[i].dataset.a, d: '' } : { c })), home = g.dataset.g ? g.dataset.g.split(',').map(Number) : items.map(() => 1)
    return { H, S, paths, items, home, now: [...home], aim: [...home], speed: home.map(() => 0), y: +g.getAttribute('transform').match(/ ([-\d.]+)\)/)[1] }
  }); let busy = 0, last = 0
  const tick = (t) => {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let moving = false
    for (const r of rows) { let m = false; r.now.forEach((_, i) => { r.speed[i] += ((r.aim[i] - r.now[i]) * 80 - r.speed[i] * 13) * dt; r.now[i] = Math.max(0.14, r.now[i] + r.speed[i] * dt); if (Math.abs(r.aim[i] - r.now[i]) > 0.002 || Math.abs(r.speed[i]) > 0.004) m = true }); if (!m) continue; moving = true; line(r.items, W, r.H, r.S, r.now).forEach((g, i) => { if (!g.k) r.paths[i].setAttribute('d', g.d); r.paths[i].setAttribute('transform', place(g)) }) }
    busy = moving ? requestAnimationFrame(tick) : 0
  }
  const go = () => { if (!busy) { last = performance.now(); busy = requestAnimationFrame(tick) } }, box = e.closest('a') || e
  box.addEventListener('pointermove', (ev) => { const q = e.getBoundingClientRect(), x = (upright ? (ev.clientY - q.top) / q.height : (ev.clientX - q.left) / q.width) * W, y = upright ? 0 : ((ev.clientY - q.top) / q.width) * W; for (const r of rows) { const at = line(r.items, W, r.H, r.S, r.home), n = r.items.length, far = rows.length > 1 && (y < r.y - 8 || y > r.y + r.H + 8) ? 0.35 : 1; r.aim = r.home.map((g, i) => { const d = (x - (at[i].x + at[i].w / 2)) / (W / n), k = Math.exp(-d * d * 1.1); return g * (r.items[i].a ? 1 - 0.12 * far + 0.62 * k * far : 1 - 0.24 * far + 1.3 * k * far) }) } go() })
  box.addEventListener('pointerleave', () => { for (const r of rows) r.aim = [...r.home]; go() })
}

// ---------------------------------------------------------------- copying, dialogs, opening a link
async function copy(text) { try { await navigator.clipboard.writeText(text) } catch { const t = el('textarea', { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove() } }
function said(b, text) { if (b.dataset.busy) return; const was = [...b.childNodes], w = b.offsetWidth; b.dataset.busy = 1; b.style.minWidth = `${w}px`; b.replaceChildren(text); setTimeout(() => { b.replaceChildren(...was); b.style.minWidth = ''; delete b.dataset.busy }, 1800) }
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (b) { e.preventDefault(); await copy(b.dataset.copy); said(b, b.dataset.done || document.body.dataset.copied); return }
  const d = e.target.closest('[data-dialog]'); if (d) { const x = $(`#${d.dataset.dialog}`); x?.showModal(); $('textarea', x)?.focus(); return }
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close()
})
const opener = $('.opener')
opener?.addEventListener('submit', (e) => { e.preventDefault(); const x = $('input', opener).value.trim(), r = x.match(/\/c\/([1-9A-HJ-NP-Za-km-z]{12})\/r\/([1-9A-HJ-NP-Za-km-z]{12})/), m = x.match(/(?:\/c\/|^)([1-9A-HJ-NP-Za-km-z]{12})(?:\b|$)/); if (r) location.href = `/c/${r[1]}/r/${r[2]}`; else if (m) location.href = `/c/${m[1]}`; else $('output', opener).textContent = opener.dataset.bad })

// ---------------------------------------------------------------- still drawings, made when they come into view
const drawing = new ResizeObserver((all) => all.forEach(({ target: c }) => sketch(c, c.dataset.still, { cut: c.dataset.cut?.split(',').map(Number) })))
$$('canvas.still').forEach((c) => drawing.observe(c))

// ---------------------------------------------------------------- home: the timeline plays by itself until someone touches it
const stage = $('.drawer.demo'), pics = (id) => { const d = $('.drawer').dataset; return `${d.pics}/${id}?${d.stamp}` }
if (stage) {
  const { line: d, words } = dataOf(stage), D = new Drawer(stage, d, { ...words, pics }), cut = +stage.dataset.demo, wait = (ms) => new Promise((r) => setTimeout(r, ms)); let mine = false, seen = false
  for (const ev of ['pointerenter', 'pointerdown', 'focusin']) stage.addEventListener(ev, () => { if (!mine) { mine = true; D.free() } }); new IntersectionObserver(([x]) => { seen = x.isIntersecting }, { threshold: 0.3 }).observe(stage)
  const at = (i) => D.msg.indexOf(i), turn = (n) => D.turns.find((t) => t.n === n) || D.turns.at(-1), idle = () => mine || !seen || document.hidden
  if (still) D.choose(0, cut, { quiet: true }); else (async () => {
    await wait(1300)
    for (let round = 0; round < 4 && !mine; round++) {
      while (idle() && !mine) await wait(400)
      const last = D.turns.filter((t) => t.from < cut).at(-1), bad = D.turns.filter((t) => t.from >= cut)
      for (const t of [...bad].reverse().slice(0, 3).concat(last)) { if (mine) return; D.show(at(t.from)); await wait(t === last ? 1500 : 1100) }
      if (mine) return; D.choose(0, cut, { glide: true }); await wait(4600); if (mine) return
      if (round === 3) return; const a = turn(3).from; D.choose(a, turn(5).to, { glide: true }); await wait(3200); if (mine) return; D.choose(0, D.n, { glide: true }); await wait(2600)
    }
  })()
}
if (!still && 'IntersectionObserver' in window) { // the plans draw themselves: what travels crosses over
  const go = new IntersectionObserver((all) => all.forEach(({ isIntersecting, target: x }) => { if (!isIntersecting) return; go.unobserve(x); $$('.go', x).forEach((p) => { const n = p.getTotalLength(); p.animate([{ strokeDasharray: `${n}`, strokeDashoffset: n }, { strokeDasharray: `${n}`, strokeDashoffset: 0 }], { duration: 900, easing: 'cubic-bezier(.3,0,.1,1)' }) }); $$('.moving', x).forEach((p) => p.animate([{ transform: 'translateX(-82px)' }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.3,0,.1,1)' })) }), { threshold: 0.6 }); $$('.plan').forEach((x) => go.observe(x))
}

// ---------------------------------------------------------------- pasting and uploading, on the home page, at /new and at the end of a project
const PLAIN = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map((x) => PLAIN[x % PLAIN.length]).join('')
const weigh = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`), MOST = 10e6
const base64 = (blob) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = no; f.readAsDataURL(blob) })
/** A small picture of a picture, drawn here, so the server never has to open a file. */
async function thumb(file) {
  if (!/^image\//.test(file.type)) return ''
  try { const i = await createImageBitmap(file); for (const [most, q] of [[1400, 0.82], [1000, 0.75], [640, 0.7]]) { const k = Math.min(1, most / Math.max(i.width, i.height)), c = el('canvas', { width: Math.max(1, Math.round(i.width * k)), height: Math.max(1, Math.round(i.height * k)) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q).split(',')[1]; if (d.length < 560_000) return d } } catch {}
  return ''
}
/** The files somebody picks, drops or pastes into a form. */
function gather(form, t) {
  const ul = $('.picked', form), input = $('input[type=file]', form), out = $('output', form); let list = []
  const draw = () => ul.replaceChildren(...list.map((x) => { const b = el('button', { type: 'button', textContent: t.off }); b.setAttribute('aria-label', `${t.off} ${x.name}`); b.addEventListener('click', () => { list = list.filter((y) => y !== x); draw() }); return el('li', {}, el('b', { textContent: x.name }), el('small', { textContent: weigh(x.file.size) }), b) }))
  const put = (files) => { out.textContent = ''; for (const file of files) { if (list.length >= 20 || list.reduce((a, x) => a + x.file.size, file.size) > MOST) { out.textContent = fill(t.over, { f: file.name }); continue } const base = file.name || 'file'; let name = base, n = 1; while (list.some((x) => x.name === name)) name = base.replace(/(\.[^.]*)?$/, `-${++n}$1`); list.push({ file, name }) } draw() }
  input.addEventListener('change', () => { put([...input.files]); input.value = '' })
  form.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length && !e.clipboardData.getData('text/plain')) { e.preventDefault(); put(f) } }) // a table copied from a spreadsheet also carries a picture of itself: the words win
  const well = $('.well', form); form.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); well.classList.add('over') } }); form.addEventListener('dragleave', (e) => { if (!form.contains(e.relatedTarget)) well.classList.remove('over') }); form.addEventListener('drop', (e) => { well.classList.remove('over'); if (e.dataTransfer.files.length) { e.preventDefault(); put([...e.dataTransfer.files]) } })
  return { count: () => list.length, clear: () => { list = []; draw() }, pack: () => Promise.all(list.map(async ({ file, name }) => { let data; try { data = await base64(file) } catch { throw new Error(fill(t.bad, { f: name })) } return { name, data, preview: await thumb(file) } })) }
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-fresh]'); if (b) { const x = $('input', b.parentNode); x.value = newCode(); x.focus(); x.select() } })
const paste = $('.paste')
if (paste) {
  const t = JSON.parse(paste.dataset.text), out = $('output', paste), go = $('button[type=submit]', paste), box = $('.locking', paste), f = paste.elements, files = gather(paste, t), handed = $('.handed')
  const tick = () => { box.hidden = !f.lock.checked; if (f.lock.checked && !f.code.value) f.code.value = newCode() }; f.lock.addEventListener('change', tick); tick()
  paste.addEventListener('submit', async (e) => {
    e.preventDefault(); const text = f.text.value; if (!text.trim() && !files.count()) { out.textContent = t.empty; f.text.focus(); return } if (text.length > 4e6) { out.textContent = t.big; return }
    go.disabled = true; go.textContent = t.making; out.textContent = ''
    try {
      const j = await api('POST', '/paste', { title: f.title.value, text, files: await files.pack(), days: +f.days.value, ...(f.lock.checked ? { code: f.code.value.trim() || true } : {}), lang: zh ? 'zh' : 'en' }); remember({ id: j.id, token: j.token, title: j.title, mine: true })
      const both = j.code ? `${j.url}\n${t.line}${j.code}` : j.url, button = (cls, text, copied) => { const b = el('button', { type: 'button', className: `btn ${cls}`, textContent: text }); b.dataset.copy = copied; return b }, again = el('button', { type: 'button', className: 'plain', textContent: t.again })
      handed.replaceChildren(el('h2', { textContent: t.made }), el('a', { className: 'to', href: j.url, textContent: j.url.replace(/^https?:\/\//, '') }), ...(j.code ? [el('p', { className: 'big-code' }, el('small', { textContent: t.code }), j.code)] : []), el('div', { className: 'row' }, button('blue', j.code ? t.copyBoth : t.copyLink, both), ...(j.code ? [button('line', t.copyLink, j.url)] : []), el('a', { className: 'btn line', href: j.url, textContent: t.open })), el('p', { className: 'dim', textContent: fill(t.until, { d: new Date(j.expires).toLocaleDateString(zh ? 'zh-CN' : 'en-US', { month: 'long', day: 'numeric' }) }) }), again)
      again.addEventListener('click', () => { handed.hidden = true; paste.hidden = false; f.text.focus() }); paste.reset(); f.code.value = ''; files.clear(); tick(); paste.hidden = true; handed.hidden = false; $('button', handed).focus({ preventScroll: true })
    } catch (x) { out.textContent = x.message }
    go.disabled = false; go.textContent = t.make
  })
}
$('.unlock')?.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target, out = $('output', f), b = $('button', f); b.disabled = true; out.textContent = ''; try { await api('POST', `/capsules/${f.dataset.id}/unlock`, { code: f.elements.code.value }); location.reload() } catch (x) { out.textContent = x.message; b.disabled = false; f.elements.code.select() } })

// ---------------------------------------------------------------- talking to the server as this person
const api = async (method, path, body, headers = {}) => { const r = await fetch(`/api${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || r.statusText), { status: r.status }); return j }
$('[data-logout]')?.addEventListener('click', async () => { await api('POST', '/logout', {}); location.href = '/' })
$('[data-login]')?.addEventListener('click', () => { try { if (!['/', '/login'].includes(location.pathname)) sessionStorage.setItem('code2go.next', location.pathname) } catch {} })

// ---------------------------------------------------------------- library: kept in this browser, or with the account once signed in
const lib = $('body.lib main')
if (lib) {
  const { l, a, in: signed, sample } = dataOf(lib)
  // code2go projects opens this page with the list after the #, which browsers never send to a server
  if (location.hash.startsWith('#add=')) { try { const b = atob(location.hash.slice(5).replace(/-/g, '+').replace(/_/g, '/')); for (const [id, token, code] of JSON.parse(decodeURIComponent(escape(b))).reverse()) if (/^[1-9A-HJ-NP-Za-km-z]{12}$/.test(id)) { remember({ id, ...(token ? { token, mine: true } : {}) }); if (code) await api('POST', `/capsules/${id}/unlock`, { code }).catch(() => {}) } } catch {} history.replaceState(null, '', '/projects') }
  const dialog = $('#ask'), facts = new Map(); let place = null, profile = null
  /** A small form in a sheet. Resolves with what was typed, or null. */
  const ask = (title, lead, fields, go) => new Promise((ok) => {
    const form = el('form', { className: 'one' }, el('h3', { textContent: title }), ...(lead ? [el('p', { className: 'dim', textContent: lead })] : [])), inputs = fields.map((f, i) => { const x = el('input', { id: `ask-${i}`, type: 'text', value: f.value || '', placeholder: f.hint || '', maxLength: f.max || 1500, required: !!f.need, autocomplete: 'off' }); form.append(el('label', { htmlFor: x.id, textContent: f.label }), x); return x })
    form.append(el('div', { className: 'row' }, el('button', { type: 'submit', className: 'btn blue', textContent: go }))); form.addEventListener('submit', (e) => { e.preventDefault(); ok(inputs.map((x) => x.value.trim())); dialog.close() }); dialog.addEventListener('close', () => ok(null), { once: true }); $('.body', dialog).replaceChildren(form); dialog.showModal()
  })
  const tell = (...kids) => { $('.body', dialog).replaceChildren(...kids); dialog.showModal() }, oops = (x) => tell(el('h3', { textContent: x.message }))
  const twice = (b, word, fn) => b.addEventListener('click', async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = word; return } try { await fn() } catch (x) { oops(x) } })
  async function look(list) { await Promise.all(list.filter((p) => !facts.has(p.id)).slice(0, 160).map(async (p) => { try { const r = await fetch(`/c/${p.id}/summary.json`, { headers: p.token ? { authorization: `Bearer ${p.token}` } : {} }); facts.set(p.id, r.ok ? await r.json() : r.status === 401 ? { locked: true } : null) } catch {} })) }
  function card(p, off) {
    const s = p.sample || facts.get(p.id), box = el('div', { className: `project${s ? '' : ' lost'}` }), days = s?.expires ? Math.floor((s.expires - Date.now()) / 864e5) : 0, cover = el('span', { className: 'cover' }), c = el('canvas', { className: 'still' }); box.dataset.find = `${s?.title || p.title || ''} ${s?.gist || ''} ${s?.agent || ''} ${p.by || ''} ${s?.machine || ''}`.toLowerCase()
    c.dataset.still = s?.line || ''; cover.append(c); if (s?.preview) cover.append(el('img', { src: `/c/${p.id}/p/${s.preview}`, alt: '', loading: 'lazy' })); requestAnimationFrame(() => drawing.observe(c))
    const part = s?.part ? ` V${s.v}${s.part.name ? ` ${s.part.name}` : ''}` : '', cap = el('span', { className: 'cap' }, el('b', { textContent: `${s?.title || p.title || p.id}${part}` }), el('small', { textContent: s?.locked ? l.locked : s ? [`${s.turns} ${l.turns}`, `${s.files} ${l.files}`, s.versions ? fill(l.vers, { n: s.versions + 1 }) : '', s.agent, p.by ? fill(a.by, { n: p.by }) : '', days > 400 ? '' : days < 1 ? l.today : `${days} ${l.left}`].filter(Boolean).join(' • ') : l.gone }))
    if (s) { const k = el('a', { href: `/c/${p.id}` }, cover, cap); k.addEventListener('click', () => { cover.style.viewTransitionName = 'drawer' }); box.append(k) } else box.append(el('div', {}, cover, cap)); if (s?.waiting) box.append(el('span', { className: 'want', textContent: fill(l.waiting, { n: s.waiting }) }))
    const tools = el('div', { className: 'tools' }); if (s && !p.sample) { const q = el('button', { type: 'button', textContent: l.copyLink }); q.dataset.copy = `${location.origin}/c/${p.id}${s.say ? `\n${s.say}` : ''}${s.code ? `\n${l.code}${s.code}` : ''}`; tools.append(q) } if (off) tools.append(off(p, s)); box.append(tools); return box
  }
  const takeBack = (p, s) => { const b = el('button', { type: 'button', textContent: p.token && s ? l.take : l.hide }), done = async () => { store.set(store.get().filter((q) => q.id !== p.id)); if (signed) await api('DELETE', `/library/${p.id}`); mine() }; if (p.token && s) twice(b, l.sure, async () => { await fetch(`/api/capsules/${p.id}`, { method: 'DELETE', headers: { authorization: `Bearer ${p.token}` } }); facts.delete(p.id); await done() }); else b.addEventListener('click', done); return b }
  $('.rowof.sample .cards').replaceChildren(card({ id: sample.id, sample }))
  async function mine() {
    let all = store.get(); if (signed) { if (all.length) { await api('POST', '/library', { items: all }); store.set([]) } all = (await api('GET', '/library')).projects }
    await look(all); if (place) return; for (const p of all) { const s = facts.get(p.id); if (!signed && s?.title && p.title !== s.title) remember({ id: p.id, title: s.title }) }
    for (const [cls, list] of [['mine', all.filter((p) => p.mine)], ['got', all.filter((p) => !p.mine)]]) { const row = $(`.rowof.${cls}`); row.hidden = !list.length; $('.cards', row).replaceChildren(...list.map((p) => card(p, takeBack))) }
    $('.none').hidden = all.some((p) => p.mine); $('.sample').hidden = false; seek()
  }
  const find = $('#find'); function seek() { const q = find.value.trim().toLowerCase(); let n = 0; $$('.project', lib).forEach((x) => { const on = !q || x.dataset.find.includes(q); x.hidden = !on; if (on) n++ }); $('.nothing').hidden = !q || n > 0 } find.addEventListener('input', seek)
  // a company, or one of its teams
  async function room() {
    const q = place.team ? `?team=${place.team}` : '', s = await api('GET', `/orgs/${place.org}${q}`), boss = s.role === 'owner', panel = $('.team'), title = s.team ? `${s.name} / ${s.team.name}` : s.name
    const btn = (text, cls, fn) => { const b = el('button', { type: 'button', className: `btn ${cls}`, textContent: text }); if (fn) b.addEventListener('click', () => fn(b).catch(oops)); return b }
    const invite = async () => { const i = await api('POST', `/orgs/${place.org}/invites`, { team: place.team || null }), text = fill(a.inviteTo, { o: title, u: i.url }), c = el('button', { type: 'button', className: 'btn blue full', textContent: a.copyInvite }); c.dataset.copy = text; tell(el('h3', { textContent: a.invite }), el('p', { className: 'dim', textContent: a.inviteLead }), el('pre', { className: 'msg', textContent: text }), c) }
    const folder = async () => { const d = s.drop || {}, v = await ask(a.settings, a.setLead, [{ label: a.server, hint: a.serverHint, value: d.url }, { label: a.drive, hint: a.driveHint, value: d.drive }], a.save); if (v) { await api('PUT', `/orgs/${place.org}`, { drop: { name: s.name, url: v[0], drive: v[1] } }); room() } }
    const team = async () => { const v = await ask(a.newTeam, '', [{ label: a.teamName, hint: a.teamHint, need: true, max: 60 }], a.create); if (v?.[0]) { const t = await api('POST', `/orgs/${place.org}/teams`, { name: v[0] }); await spaces(); go({ org: place.org, team: t.id }) } }
    const face = (p) => { const x = el('span', { className: p.role === 'owner' ? 'boss' : '', textContent: `${p.name}${p.me ? ` (${a.you})` : ''}` }); x.title = p.email; if (!s.team && (boss ? !p.me : p.me)) { const b = el('button', { type: 'button', textContent: p.me ? a.leave : a.remove }); twice(b, a.sure, async () => { await api('DELETE', `/orgs/${place.org}/members/${p.me ? 'me' : p.id}`); if (p.me) location.reload(); else room() }); x.append(b) } return x }
    panel.replaceChildren(el('header', {}, el('h2', { textContent: title }), ...(boss ? [btn(a.invite, 'blue', invite), ...(s.team ? [] : [btn(a.newTeam, 'line', team), btn(a.settings, 'line', folder)])] : [])), el('div', { className: 'faces' }, ...s.people.map(face))); panel.hidden = false
    await look(s.projects); const row = $('.rowof.place'); row.hidden = false; $('.cards', row).replaceChildren(...(s.projects.length ? s.projects.map((p) => card(p, p.can ? () => { const b = el('button', { type: 'button', textContent: a.unshare }); twice(b, a.sure, async () => { await api('DELETE', `/orgs/${place.org}/projects/${p.id}${q}`); room() }); return b } : null)) : [el('div', { className: 'empty' }, el('h3', { textContent: a.emptySpace }), el('p', { textContent: a.emptySpaceText }))]))
    for (const x of ['.mine', '.got', '.sample']) $(`.rowof${x}`).hidden = true; $('.none').hidden = true; seek()
  }
  function go(to) { place = to; $$('.spaces button[data-key]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === (to ? `${to.org}/${to.team || ''}` : ''))); if (to) room().catch(oops); else { $('.team').hidden = true; $('.rowof.place').hidden = true; mine() } }
  async function spaces() {
    profile = (await api('GET', '/me')).me; const nav = $('.spaces'), b = (text, to, cls = '') => { const x = el('button', { type: 'button', className: cls, textContent: text }); x.dataset.key = to ? `${to.org}/${to.team || ''}` : ''; x.addEventListener('click', () => go(to)); return x }
    const add = el('button', { type: 'button', className: 'more', textContent: `+ ${a.newOrg}` }); add.addEventListener('click', async () => { const v = await ask(a.newOrg, '', [{ label: a.orgName, hint: a.orgHint, need: true, max: 60 }], a.create); if (!v?.[0]) return; try { const o = await api('POST', '/orgs', { name: v[0] }); await spaces(); go({ org: o.id }) } catch (x) { oops(x) } })
    nav.replaceChildren(b(a.mine, null), ...profile.spaces.flatMap((o) => [b(o.name, { org: o.id }), ...o.teams.map((t) => b(t.name, { org: o.id, team: t.id }, 'of'))]), add); go(place)
  }
  if (signed) { const m = new URLSearchParams(location.search).get('in')?.split('/'); if (m) place = { org: m[0], team: m[1] || null }; spaces().catch(oops) } else mine()
}

// ---------------------------------------------------------------- signing in, joining, letting a terminal in
const door = $('main[data-door]')
if (door) {
  const d = JSON.parse(door.dataset.door), pw = $('.pw', door), here = location.pathname + location.search, say = (x) => { const o = $$('output', door).find((q) => q.offsetParent); if (o) o.textContent = x }
  const onward = () => { let to = d.next; try { to ||= sessionStorage.getItem('code2go.next') || localStorage.getItem('code2go.next'); sessionStorage.removeItem('code2go.next'); localStorage.removeItem('code2go.next') } catch {} location.replace(to && /^\/(?!\/)/.test(to) ? to : '/projects') }
  const keep = () => { try { localStorage.setItem('code2go.next', d.code || d.device ? here : sessionStorage.getItem('code2go.next') || d.next || '') } catch {} } // GitHub and Google send the browser back to /login, which must find its way on
  const back = new URLSearchParams(location.hash.slice(1)); if (location.hash === '#linked') history.replaceState(null, '', location.pathname); else if (location.hash === '#signed') { history.replaceState(null, '', location.pathname); $('.slip h1').textContent = d.a.checking; onward() } else if (back.get('error')) { history.replaceState(null, '', location.pathname); say(back.get('error')) }
  $$('a[href^="/api/login/"]', door).forEach((x) => x.addEventListener('click', keep))
  const mode = (create) => { pw.dataset.mode = create ? 'new' : 'in'; $('[type=submit]', pw).textContent = create ? d.a.make : d.a.enter; $('[data-flip]', pw).textContent = create ? d.a.toOld : d.a.toNew; $('.new-only', pw).hidden = !create; pw.elements.password.autocomplete = create ? 'new-password' : 'current-password'; say('') }
  $('[data-flip]', pw)?.addEventListener('click', () => mode(pw.dataset.mode !== 'new'))
  pw?.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('[type=submit]', pw); b.disabled = true; try { await api('POST', '/login/password', { name: pw.elements.name.value.trim(), password: pw.elements.password.value, create: pw.dataset.mode === 'new' }); if (d.code || d.device) location.replace(here); else onward() } catch (x) { say(x.message) } b.disabled = false })
  $('.setpw', door)?.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; try { await api('PUT', '/password', { name: f.elements.name?.value.trim(), password: f.elements.password.value }); location.reload() } catch (x) { say(x.message) } })
  $('[data-join]')?.addEventListener('click', async () => { try { const r = await api('POST', '/join', { code: d.code }); location.href = `/projects?in=${r.org}${r.team ? `/${r.team}` : ''}` } catch (x) { say(x.message) } })
  $('[data-allow]')?.addEventListener('click', async (e) => { try { await api('POST', '/device/approve', { code: d.device }); e.target.hidden = true; say(d.a.deviceDone) } catch (x) { say(x.message) } })
}

// ---------------------------------------------------------------- one project
const main = $('main[data-cap]')
if (main) {
  const cap0 = JSON.parse(main.dataset.cap), askbox = $('.askbox')
  if (askbox) { // a black box: ask, and keep this browser's own questions in view
    const t = cap0.t, list = $('.qa'), key = `code2go.q.${cap0.id}`, own = () => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } }
    const draw = (x) => { let li = $(`[data-q="${x.qid}"]`, list); if (!li) { li = el('li'); li.dataset.q = x.qid; list.prepend(li) } li.replaceChildren(el('p', { className: 'q', textContent: x.q }), el('p', { className: x.a ? 'a' : 'a wait', textContent: x.a || t.boxWait }), ...(x.a ? [el('small', { textContent: x.by === 'owner' ? t.boxOwner : t.boxBy })] : [])) }
    const look = async () => { for (const qid of own()) { const r = await fetch(`/api/capsules/${cap0.id}/questions/${qid}`).catch(() => null); if (r?.ok) draw(await r.json()) } }
    askbox.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('button', askbox), out = $('output', askbox); b.disabled = true; out.textContent = t.boxThinking; try { const r = await fetch(`/api/capsules/${cap0.id}/questions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: askbox.elements.q.value.trim(), from: askbox.elements.from.value.trim() }) }), x = await r.json(); if (!r.ok) throw new Error(x.error); try { localStorage.setItem(key, JSON.stringify([...own(), x.qid].slice(-100))) } catch {} draw(x); askbox.elements.q.value = ''; out.textContent = '' } catch (x) { out.textContent = x.message } b.disabled = false })
    look(); setInterval(look, 20_000)
  }
  const cap = JSON.parse(main.dataset.cap), T = cap.t, reader = $('#reader'), asker = $('#asker'), adder = $('.adding'), locks = $('.locks'), work = $('.work'), bar = $('.bar'); if (!cap.example) remember({ id: cap.id, title: cap.title })
  let token = store.get().find((p) => p.id === cap.id)?.token || null // only whoever handed this over has one
  // what people add at the end, and the code: both change what the server holds, so the page is read again
  const added = { get: () => { try { return JSON.parse(localStorage.getItem('code2go.notes') || '{}') } catch { return {} } }, set: (x) => { try { localStorage.setItem('code2go.notes', JSON.stringify(x)) } catch {} } }, again = (hash) => { history.replaceState(null, '', `${location.pathname}${hash}`); location.reload() }
  if (adder) {
    const t = JSON.parse(adder.dataset.text), out = $('output', adder), go = $('button[type=submit]', adder), f = adder.elements, files = gather(adder, t); try { f.from.value = localStorage.getItem('code2go.me') || '' } catch {}
    adder.addEventListener('submit', async (e) => {
      e.preventDefault(); if (!f.text.value.trim() && !files.count()) { out.textContent = t.empty; f.text.focus(); return } go.disabled = true; go.textContent = t.making; out.textContent = ''; try { localStorage.setItem('code2go.me', f.from.value.trim()) } catch {}
      try { const r = await api('POST', `/capsules/${cap.id}/notes`, { text: f.text.value, from: f.from.value.trim(), files: await files.pack() }); added.set({ ...added.get(), [`${cap.id}/${r.note}`]: r.token }); f.text.value = ''; again(`#U${r.n}`) } catch (x) { out.textContent = x.message; go.disabled = false; go.textContent = t.go }
    })
  }
  if (locks) {
    const out = $('output', locks), set = async (code) => { out.textContent = ''; try { await api('PUT', `/capsules/${cap.id}/lock`, { code }, { authorization: `Bearer ${token}` }); again('') } catch (x) { out.textContent = x.message } }; locks.elements.code.value = newCode()
    locks.addEventListener('submit', (e) => { e.preventDefault(); set(locks.elements.code.value.trim() || true) }); $('[data-unlock]', locks)?.addEventListener('click', () => set(null))
  }
  /** What only the owner, or whoever wrote it, may touch. */
  const mayTouch = () => { const li = $('.lock'); if (li && token) { li.hidden = false; $('button', li).hidden = false } const mine = added.get(); $$('[data-unnote]').forEach((b) => { b.hidden = !(token || mine[`${cap.id}/${b.dataset.unnote}`]) }) }; mayTouch()
  $$('[data-unnote]').forEach((b) => b.addEventListener('click', async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T.sure; return } const k = `${cap.id}/${b.dataset.unnote}`, all = added.get(); try { await api('DELETE', `/capsules/${cap.id}/notes/${b.dataset.unnote}`, undefined, { authorization: `Bearer ${all[k] || token}` }); delete all[k]; added.set(all); again('') } catch (x) { b.textContent = x.message } }))
  // signed in: the same project can also live in a company's or a team's library
  const putin = $('.putin'); if (putin) { const a = JSON.parse(putin.dataset.a); api('POST', '/library', { items: [{ id: cap.id, title: cap.title }] }).then(() => { store.set(store.get().filter((p) => p.id !== cap.id)); api('GET', '/library').then(({ projects }) => { token ||= projects.find((p) => p.id === cap.id)?.token || null; mayTouch(); show?.() }).catch(() => {}); return api('GET', '/me') }).then(({ me }) => { const list = me.spaces.flatMap((o) => [[`${o.id}/`, o.name], ...o.teams.map((t) => [`${o.id}/${t.id}`, `${o.name} / ${t.name}`])]); if (!list.length) return; const sel = $('select', putin), out = $('output', putin); sel.replaceChildren(el('option', { value: '', textContent: a.none }), ...list.map(([value, textContent]) => el('option', { value, textContent }))); putin.hidden = false; sel.addEventListener('change', async () => { if (!sel.value) { out.textContent = ''; return } const [o, t] = sel.value.split('/'); try { await api('POST', `/orgs/${o}/projects`, { id: cap.id, team: t || null }); out.textContent = fill(a.done, { t: sel.selectedOptions[0].textContent }) } catch (y) { out.textContent = y.message } }) }).catch(() => {}) }
  const brief = $('.brief .text'), fold = $('.fold'); if (brief && brief.scrollHeight > 420) { fold.hidden = false; brief.classList.add('folded'); fold.addEventListener('click', () => { const f = brief.classList.toggle('folded'); fold.textContent = f ? fold.dataset.moreText : fold.dataset.lessText }) }
  const tab = (t) => { work.dataset.show = t; $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === t)) }; if ($('.tabs')) tab('talk'); $$('[data-tab]').forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)))
  const flash = (x) => { x.classList.add('lit'); setTimeout(() => x.classList.remove('lit'), 2000) }
  /** Brings a message, a step or an asset into view. */
  function reveal(id) {
    const x = typeof id === 'string' ? document.getElementById(id) : id; if (!x) return; const pane = x.closest('.pane'); if (pane) tab(pane.id); const d = x.closest('details'); if (d) d.open = true
    if (pane?.id === 'files' && pane.scrollHeight > pane.clientHeight + 4) pane.scrollTo({ top: x.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 90 }); if (pane?.id !== 'files' || getComputedStyle(pane).position !== 'sticky') x.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); flash(x)
  }
  const look = (id) => { const t = document.getElementById(`more-${id}`); if (!t) return; $('.body', reader).replaceChildren(t.content.cloneNode(true)); if (!reader.open) reader.showModal(); reader.scrollTop = 0; const x = document.getElementById(id); if (x) flash(x) }

  // ---- the timeline, the conversation, the assets and the bar below all show one choice: from where, to where
  const stage = $('.drawer'), blocks = $$('#talk [data-i]'), turns = $$('.turn'), tiles = $$('.asset').map((x) => [x, x.dataset.at ? x.dataset.at.split(',').map(Number) : []]), out = $('output', bar), make = $('.new', bar), have = $('.have', bar); let D = null, list = [], show = null
  const c = cap.code, q = c ? `?code=${encodeURIComponent(c)}` : '', agentText = (url) => (zh ? `@code2go ${url}${c ? `\n${cap.codeLine}` : ''}\n\n（没有装 Code2go 的话，直接读这个链接：${url}.md${q} ，然后接着做。）` : `@code2go ${url}${c ? `\n${cap.codeLine}` : ''}\n\n(If Code2go is not installed, read ${url}.md${q} and carry on from there.)`)
  const own = { id: cap.id, v: cap.v, url: cap.url, self: true }, current = () => (!D || (D.from === 0 && D.to === D.n) ? own : list.find((v) => v.id && v.from === D.from && v.to === D.to) || null)
  $('[data-agent]', bar).addEventListener('click', async (e) => { const v = current(), b = e.currentTarget; if (!v) return; await copy(agentText(v.url || `${location.origin}/c/${v.id}`)); said(b, T.done) })
  $('[data-link]', bar).addEventListener('click', async (e) => { const v = current(), b = e.currentTarget; if (!v) return; const line = v.self ? cap.say : ''; await copy(`${v.url || `${location.origin}/c/${v.id}`}${line ? `\n${line}` : ''}${c ? `\n${cap.codeLine}` : ''}`); said(b, c ? T.copied2 : document.body.dataset.copied) })
  if (stage) {
    const { line: d, words } = dataOf(stage); list = d.v
    D = new Drawer(stage, d, { ...words, pics }, { range: () => show(), read: (i) => { const t = [...blocks].reverse().find((x) => +x.dataset.i <= i); if (t) reveal(t) }, step: (i) => { const s = stepAt(i); return s ? s.textContent : '' } })
    const steps = $$('#talk [data-step]'), idx = new Map(); { let k = 0; d.e.forEach((e, i) => { if (e[0] === 2 || e[0] === 3) idx.set(i, steps[k++]) }) } const stepAt = (i) => idx.get(i)
    const name = $('.what span', bar).textContent, holds = $('.what small', bar)
    show = () => {
      const { from, to, n } = D, all = from === 0 && to === n, v = current(), c = D.count()
      blocks.forEach((x) => { const i = +x.dataset.i; x.classList.toggle('out', i < from || i >= to) }); turns.forEach((x) => { const a = +x.dataset.i, z = +x.dataset.z; x.classList.toggle('out', z <= from || a >= to); x.classList.toggle('first', !all && a <= from && z > from && from > 0); x.classList.toggle('last', !all && a < to && z >= to && to < n) })
      tiles.forEach(([x, at]) => x.classList.toggle('out', at.length > 0 && (at[0] >= to || (from > 0 && !at.some((i) => i >= from && i < to)))))
      main.classList.toggle('parted', !all); $('.what b', bar).textContent = fill(T.version, { v: v ? v.v : next() }); $('.what span', bar).textContent = all ? name : `${v?.name ? `${v.name}${zh ? '，' : ', '}` : ''}${D.say(from, to)}`; holds.textContent = `${T.holds.split(/，|, /).filter((x, k) => !k || [c.steps, c.files][k - 1]).map((x) => fill(x, { a: c.turns, b: c.steps, c: c.files })).join(zh ? '，' : ', ')}${all ? '' : `${zh ? '。' : '. '}${T.leaves}`}`
      make.hidden = !!v; have.hidden = !v; $('[data-link]', bar).textContent = v?.self && cap.gist ? T.linkGist : T.linkOnly; $('[data-whole]', have).hidden = all; const back = $('[data-takeback]', have); back.hidden = !v || v.self || !(token || kept.get()[v.id]); delete back.dataset.sure; back.textContent = T.takeVer; if (!busy) out.textContent = ''
    }
    /** The label the server will give the next version. */
    const next = () => { const mine = d.part ? `${cap.v}.` : ''; return mine + (1 + Math.max(...(mine ? [0] : [parseInt(cap.v, 10), d.last || 0]), ...list.filter((x) => x.v.startsWith(mine)).map((x) => parseInt(x.v.slice(mine.length), 10) || 0))) }; let busy = false
    const say = (x, ms = 6000) => { busy = true; out.textContent = x; clearTimeout(say.t); say.t = setTimeout(() => { busy = false; out.textContent = '' }, ms) }
    make.addEventListener('submit', async (e) => {
      e.preventDefault(); const go = $('button[type=submit]', make), was = go.textContent, f = make.elements.name; go.disabled = true; go.textContent = T.making
      try { const r = await api('POST', `/capsules/${cap.id}/versions`, { from: D.from, to: D.to, name: f.value }); if (r.token) kept.put(r.id, r.token); if (!list.some((v) => v.id === r.id)) { list = [...list, { v: r.v, name: r.name, from: r.from, to: r.to, at: r.at, id: r.id }]; D.versions(list) } f.value = ''; show(); $('[data-agent]', bar).focus({ preventScroll: true }); say(`${fill(T.made, { v: r.v })}${cap.example ? `${zh ? '。' : '. '}${T.tryOut}` : ''}`, 9000) } catch (x) { say(x.message) }
      go.disabled = false; go.textContent = was
    })
    $$('[data-whole]', bar).forEach((b) => b.addEventListener('click', () => D.choose(0, D.n, { glide: true })))
    $('[data-takeback]', have).addEventListener('click', async (e) => { const b = e.currentTarget, v = current(); if (!v?.id || v.self) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T.sure; return } try { await api('DELETE', `/capsules/${cap.id}/versions/${v.v}`, undefined, { authorization: `Bearer ${token || kept.get()[v.id]}` }); list = list.filter((x) => x !== v); D.versions(list); D.choose(0, D.n, { glide: true }); say(T.tookVer) } catch (x) { say(x.message) } })
    $('#talk').addEventListener('click', (e) => { const b = e.target.closest('[data-start], [data-stop]'); if (!b) return; const t = b.closest('.turn'), a = +t.dataset.i, z = +t.dataset.z; if ('start' in b.dataset) D.choose(t === turns[0] ? 0 : a, D.to > a ? D.to : D.n, { glide: true }); else D.choose(D.from < z ? D.from : 0, z, { glide: true }) })
    show()
  }
  document.addEventListener('click', async (e) => {
    const spot = e.target.closest('a[href^="#"]'), b = e.target.closest('button, a[data-more]'); if (b?.dataset.more) { e.preventDefault(); return look(b.dataset.more) }
    if (spot && main.parentNode.contains(spot)) { const id = spot.getAttribute('href').slice(1); if (document.getElementById(id)) { e.preventDefault(); if (reader.open) reader.close(); reveal(id) } return }
    if (!b) return; const d = b.dataset
    if ('filter' in d) { $$('button', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', x === b)); const go = () => $$('.asset').forEach((f) => (f.hidden = !!d.filter && f.dataset.state !== d.filter)); document.startViewTransition && !still ? document.startViewTransition(go) : go() }
    else if (d.step) { const r = await fetch(`/c/${cap.id}/t/${d.step}.json`); if (!r.ok) return; const s = await r.json(); $('.body', reader).replaceChildren(el('header', {}, el('h3', { textContent: s.k })), el('pre', { textContent: s.i }), el('h4', { textContent: T.out }), el('pre', { textContent: s.o || '–' }), el('p', { className: 'dim', textContent: s.cut ? fill(T.excerpt, { n: s.len.toLocaleString('en-US') }) : '' })); reader.showModal() }
    else if (d.ask) { reader.close(); Object.assign(asker.dataset, { file: d.ask, name: d.name, size: d.size }); $('.it-is', asker).textContent = `${d.name} • ${d.size}`; $('.one', asker).hidden = false; $('.two-step', asker).hidden = true; $('.one output', asker).textContent = ''; asker.showModal() }
    else if ('msg' in d) { await copy($('.msg', asker).textContent); said(b, document.body.dataset.copied) } else if ('page' in d) { await copy(asker.dataset.page); said(b, document.body.dataset.copied) }
  })
  try { $('#ask-who').value = localStorage.getItem('code2go.me') || '' } catch {}
  $('.one', asker).addEventListener('submit', async (e) => {
    e.preventDefault(); const from = $('#ask-who').value.trim(), note = $('#ask-why').value.trim(), a = asker.dataset, out = $('.one output', asker); try { localStorage.setItem('code2go.me', from) } catch {}
    try {
      const j = await api('POST', `/capsules/${cap.id}/requests`, { file: a.file, from, note }); a.page = j.page
      const o = cap.owner.name || '', text = fill(T.msg, { o: o ? ` ${o}` : '', t: cap.title, f: a.name, s: a.size, y: note || '–', p: `${j.page}${cap.code ? `\n${cap.codeLine}` : ''}` }), mail = $('[data-mail]', asker); $('.two-step h3', asker).textContent = fill(T.ready, { o: o || '…' }); $('.msg', asker).textContent = text
      mail.href = `mailto:${/@/.test(cap.owner.contact || '') ? encodeURIComponent(cap.owner.contact).replace('%40', '@') : ''}?subject=${encodeURIComponent(fill(T.mailSub, { f: a.name }))}&body=${encodeURIComponent(text)}`; $('.one', asker).hidden = true; $('.two-step', asker).hidden = false
    } catch (x) { out.textContent = x.message }
  })
  const jump = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) { reveal(id); if (/^[FI]\d+$/.test(id)) look(id) } }; addEventListener('hashchange', jump); jump()
}

// ---------------------------------------------------------------- a request, seen by the person who has the file
const req = $('main[data-req]')
if (req) {
  const { api: to, t } = JSON.parse(req.dataset.req), zone = $('.dropzone'), result = $('.result'), fail = (x) => { result.textContent = x; result.hidden = false }, done = (x) => { fail(x); $('.ways').hidden = true }
  const upload = (file) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', `${to}/file`); x.setRequestHeader('x-name', encodeURIComponent(file.name)); x.setRequestHeader('content-type', 'application/octet-stream'); x.upload.onprogress = (e) => zone.style.setProperty('--p', e.loaded / e.total); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText) } catch {} x.status < 300 ? ok(j) : no(new Error(j.error || x.statusText)) }; x.onerror = () => no(new Error('–')); x.send(file) })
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
  $$('.addr').forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); let at = null; try { at = read(f.elements.addr.value) } catch {} if (!at) return fail(t.badAddr); const r = await fetch(`${to}/placed`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(at) }), j = await r.json(); r.ok ? done(t.placed) : fail(j.error) }))
  $('[data-decline]')?.addEventListener('click', async () => { const r = await fetch(`${to}/decline`, { method: 'POST' }); if (r.ok) done(t.nope) })
}
