import { line } from '/v1/type.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------------------------------------------------------------- type that gives way under the pointer
for (const el of $$('svg.stretch.live')) {
  const { text, h, s, w } = el.dataset, H = +h, S = +s, W = +w, paths = $$('path', el), n = paths.length
  const rest = paths.map((p, i) => { const a = +p.getAttribute('transform').match(/\(([-\d.]+)/)[1], b = paths[i + 1] ? +paths[i + 1].getAttribute('transform').match(/\(([-\d.]+)/)[1] - S * 1.05 : W; return b - a })
  const even = line(text, W, H, S).map((g) => g.w), home = rest.map((r, i) => r / even[i]) // the composition the server drew
  const now = still ? [...home] : home.map((_, i) => 1 + (i % 2 ? 0.9 : -0.35)), speed = home.map(() => 0); let aim = [...home], busy = 0, last = 0
  const draw = () => line(text, W, H, S, now).forEach((g, i) => { paths[i].setAttribute('d', g.d); paths[i].setAttribute('transform', `translate(${g.x} 0)`) })
  const tick = (t) => {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let moving = false
    for (let i = 0; i < n; i++) { speed[i] += ((aim[i] - now[i]) * 70 - speed[i] * 11) * dt; now[i] = Math.max(0.12, now[i] + speed[i] * dt); if (Math.abs(aim[i] - now[i]) > 0.002 || Math.abs(speed[i]) > 0.004) moving = true }
    draw(); busy = moving ? requestAnimationFrame(tick) : 0
  }
  const go = () => { if (still) return; if (!busy) { last = performance.now(); busy = requestAnimationFrame(tick) } }
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, at = line(text, W, H, S, home); aim = home.map((g, i) => { const d = (x - (at[i].x + at[i].w / 2)) / (W / n); return g * (0.72 + 1.5 * Math.exp(-d * d * 1.1)) }); go() })
  el.addEventListener('pointerleave', () => { aim = [...home]; go() })
  if (!still) { draw(); go() }
}

// ---------------------------------------------------------------- rail, copying
const rolled = () => document.body.classList.toggle('rolled', scrollY > 120)
addEventListener('scroll', rolled, { passive: true }); rolled()
async function copy(text) { try { await navigator.clipboard.writeText(text) } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove() } }
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return
  e.preventDefault(); await copy(b.dataset.copy)
  if (b.dataset.busy) return
  const was = b.innerHTML, wide = b.offsetWidth; b.dataset.busy = 1; b.style.minWidth = `${wide}px`; b.textContent = b.dataset.done || document.body.dataset.copied
  setTimeout(() => { b.innerHTML = was; b.style.minWidth = ''; delete b.dataset.busy }, 1600)
})

// ---------------------------------------------------------------- home: the joints close, the circles are drawn
if (!still && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((all) => all.forEach((x) => {
    if (!x.isIntersecting) return
    seen.unobserve(x.target)
    if (x.target.matches('.joint')) { const k = { j0: 150, j1: 60, j2: 90, j3: 0 }[x.target.classList[1]] ?? 0; $$('.through', x.target).forEach((p) => p.animate([{ transform: 'translateX(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1100, delay: 450, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.15,1)' })); for (const [q, d] of [['.a', -k], ['.b', k]]) $(q, x.target).animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.2,.75,.15,1)' }); $$('.word', x.target).forEach((p, i) => p.animate([{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 500 + i * 70, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.15,1)' })); $$('.ask', x.target).forEach((p) => p.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -32 }], { duration: 1400, iterations: Infinity })) }
    else $$('.stay', x.target).forEach((c) => c.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 2200, easing: 'cubic-bezier(.5,0,.1,1)' }))
  }), { threshold: 0.35 })
  $$('.joint').forEach((x) => seen.observe(x)); const c = $('.circles'); if (c) new IntersectionObserver((a, o) => { if (a[0].isIntersecting) { o.disconnect(); $$('.stay', c).forEach((q) => q.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 2200, easing: 'cubic-bezier(.5,0,.1,1)' })) } }, { threshold: 0.15 }).observe(c)
}

// ---------------------------------------------------------------- home: open a link, or make one from pasted text
const opener = $('.opener')
opener?.addEventListener('submit', (e) => { e.preventDefault(); const m = $('input', opener).value.trim().match(/(?:\/c\/|^)([1-9A-HJ-NP-Za-km-z]{12})(?:\b|$)/); if (m) location.href = `/c/${m[1]}`; else $('output', opener).textContent = opener.dataset.bad })
const paste = $('.paste')
paste?.addEventListener('submit', async (e) => {
  e.preventDefault(); const t = JSON.parse(paste.dataset.text), out = $('output', paste), go = $('button[type=submit]', paste), text = paste.elements.text.value
  if (!text.trim()) { out.textContent = t.empty; paste.elements.text.focus(); return }
  if (text.length > 4e6) { out.textContent = t.big; return }
  go.disabled = true; go.textContent = t.making; out.textContent = ''
  try {
    const r = await fetch('/api/paste', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: paste.elements.title.value, text, lang: document.documentElement.lang.startsWith('zh') ? 'zh' : 'en' }) }), j = await r.json()
    if (!r.ok) throw new Error(j.error)
    out.innerHTML = ''; const a = Object.assign(document.createElement('a'), { href: j.url, textContent: j.url }); out.append(`${t.made}  `, a); await copy(j.url)
  } catch (x) { out.textContent = x.message }
  go.disabled = false; go.textContent = t.make
})

// ---------------------------------------------------------------- capsule
const main = $('main[data-cap]')
if (main) {
  const cap = JSON.parse(main.dataset.cap), T = cap.t, fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? ''), reader = $('.reader'), asker = $('.asker')
  const show = (title, ...body) => { $('h3', reader).textContent = title; $('div', reader).replaceChildren(...body); reader.showModal(); reader.scrollTop = 0 }
  const pre = (x, cls = '') => Object.assign(document.createElement('pre'), { textContent: x, className: cls })
  for (const d of [reader, asker]) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close() })

  const sheet = $('.sheet'), press = (b) => $$('button', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', x === b))
  const move = (f) => (document.startViewTransition && !still ? document.startViewTransition(f) : f())
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return
    const d = b.dataset
    if ('filter' in d) { press(b); move(() => $$('.file', sheet).forEach((f) => (f.hidden = !!d.filter && f.dataset.state !== d.filter))) }
    else if (d.view) { press(b); move(() => sheet.classList.toggle('list', d.view === 'list')) }
    else if (d.read) show(b.closest('.file').querySelector('h3').textContent, $(`#body-${d.read}`).content.cloneNode(true))
    else if (d.step) {
      const r = await fetch(`/c/${cap.id}/t/${d.step}.json`); if (!r.ok) return
      const s = await r.json(), note = Object.assign(document.createElement('p'), { className: 'dim', textContent: s.cut ? fill(T.excerpt, { n: s.len.toLocaleString('en-US') }) : '' })
      show(`${d.step} ${s.k}`, pre(s.i), pre(s.o || '–', 'out'), note)
    } else if (d.ask) {
      const f = b.closest('.file'), name = $('h3', f).textContent.replace(/^\S+\s+/, ''); asker.dataset.file = d.ask
      Object.assign(asker.dataset, { name, where: `${cap.machine} ${$('.where', f)?.dataset.copy || ''}`, size: $('.dim', f).textContent.split(' · ').pop() })
      $('h3', asker).textContent = fill(T.askTitle, { o: cap.owner.name || '–' }); $('.lead', asker).textContent = `${d.ask} ${name}. ${fill(T.askLead, { m: cap.machine })}${cap.owner.contact ? '' : ` ${T.noMail}`}`
      $('[data-mail]', asker).hidden = !/@/.test(cap.owner.contact || ''); $('output', asker).textContent = ''; asker.showModal()
    } else if ('mail' in d || 'leave' in d) {
      const out = $('output', asker), a = asker.dataset, letter = 'mail' in d
      try {
        const { page } = await send(), link = Object.assign(document.createElement('a'), { href: page, textContent: page })
        out.replaceChildren(T.left, document.createElement('br'), link); copy(page)
        if (letter) { const o = { o: cap.owner.name, t: cap.title, i: a.file, f: a.name, s: a.size, w: a.where, y: $('#ask-why').value || '–', p: page }; location.href = `mailto:${encodeURIComponent(cap.owner.contact).replace('%40', '@')}?subject=${encodeURIComponent(fill(T.mailSub, o))}&body=${encodeURIComponent(fill(T.mailBody, o).replace(/\n[^\n]*(?:指纹|Fingerprint)[^\n]*/, ''))}` }
      } catch (x) { out.textContent = x.message }
    }
  })
  async function send() { const r = await fetch(`/api/capsules/${cap.id}/requests`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: asker.dataset.file, from: $('#ask-who').value, note: $('#ask-why').value }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j }

  // the drawing and the page point at each other
  const marks = new Map($$('.cut a').map((a) => [a.getAttribute('href').slice(1), a]))
  const near = new IntersectionObserver((all) => all.forEach((x) => marks.get(x.target.id)?.classList.toggle('lit', x.isIntersecting)), { rootMargin: '-25% 0px -45% 0px' })
  $$('.me[id], .file[id]').forEach((x) => near.observe(x))
  const secs = $$('.rail .sec'), part = new IntersectionObserver((all) => all.forEach((x) => { if (x.isIntersecting) secs.forEach((a) => a.classList.toggle('on', a.hash === `#${x.target.id}`)) }), { rootMargin: '-30% 0px -60% 0px' })
  secs.forEach((a) => { const t = $(a.hash); if (t) part.observe(t) })
  const jump = () => { const t = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; const d = t?.closest('details'); if (d) { d.open = true; t.scrollIntoView({ block: 'center' }) } }
  addEventListener('hashchange', jump); jump()
}

// ---------------------------------------------------------------- the page an owner opens when someone needs a file
const req = $('main[data-req]')
if (req) {
  const { api, t } = JSON.parse(req.dataset.req), zone = $('.dropzone'), result = $('.result')
  const done = (x) => { result.textContent = x; result.hidden = false; $('.ways').hidden = true; result.scrollIntoView({ block: 'center' }) }, fail = (x) => { result.textContent = x; result.hidden = false }
  const upload = (file) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', `${api}/file`); x.setRequestHeader('x-name', encodeURIComponent(file.name)); x.setRequestHeader('content-type', 'application/octet-stream'); x.upload.onprogress = (e) => zone.style.setProperty('--p', e.loaded / e.total); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText) } catch {} x.status < 300 ? ok(j) : no(new Error(j.error || x.statusText)) }; x.onerror = () => no(new Error('–')); x.send(file) })
  async function take(file) {
    if (!file) return
    if (file.size > 25e6) return fail(fill25(file.size))
    zone.classList.add('busy'); $('.say', zone).textContent = `${t.sending} ${file.name}`
    try { const j = await upload(file); done(j.ok ? t.ok : t.differ) } catch (x) { zone.classList.remove('busy'); zone.style.removeProperty('--p'); $('.say', zone).textContent = t.drop; fail(x.message) }
  }
  const fill25 = (n) => t.big.replace('{s}', `${Math.round(n / 1e6)} MB`)
  if (zone) {
    $('input', zone).addEventListener('change', (e) => take(e.target.files[0]))
    addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over') }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) zone.classList.remove('over') })
    addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); take(e.dataTransfer.files[0]) })
  }
  /** A pasted address: a web link, a server address, or a Windows \\\\server\\share path. */
  const read = (x) => {
    x = x.trim().replace(/^\\\\/, 'smb://').replace(/\\/g, '/'); if (/^https:\/\//.test(x)) return { kind: 'link', root: new URL(x).host, rel: '', url: encodeURI(decodeURI(x)) }
    const m = x.match(/^(smb|afp|nfs):\/\/(?:[^@/]*@)?([^/]+)\/([^/]+)\/(.+)$/); return m ? { kind: m[1], root: `${m[2]}/${decodeURIComponent(m[3])}`, rel: decodeURIComponent(m[4]), url: encodeURI(decodeURI(`${m[1]}://${m[2]}/${m[3]}/${m[4]}`)) } : null
  }
  $$('.addr').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault(); let at = null; try { at = read(f.elements.addr.value) } catch {} if (!at) return fail(t.badAddr)
    const r = await fetch(`${api}/placed`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(at) }), j = await r.json(); r.ok ? done(t.placed) : fail(j.error)
  }))
  $('[data-decline]')?.addEventListener('click', async () => { const r = await fetch(`${api}/decline`, { method: 'POST' }); if (r.ok) done(t.nope) })
}
