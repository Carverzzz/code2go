/* The drawer: a whole conversation as a row of standing sheets, seen from the side like cards in a file drawer.
   Messages stand above the floor, files hang below it. Under the pointer the sheets open up, so a conversation of
   any length can be leafed through. What will be shared is blue, what stays behind is black. */
const USER = 0, AGENT = 1, STEP = 2, BAD = 3
export const BLUE = '#1433e6', BLACK = '#0a0a0a'
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const root2 = (x, top) => Math.sqrt(Math.min(1, x / top)), clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const tallness = ([k, len]) => (k === USER ? 62 + 64 * root2(len, 600) : k === AGENT ? 28 + 58 * root2(len, 2600) : k === BAD ? 20 : 6 + 11 * Math.min(1, Math.log2(1 + len) / 15))

export class Drawer {
  /** `d` is what strip() makes on the server; `t` holds the words; `on.range(from, to)` hears every new choice. */
  constructor(box, d, t, on = {}) {
    Object.assign(this, { box, d, t, on, n: d.e.length, c: box.querySelector('canvas'), plus: box.querySelector('.plus'), note: box.querySelector('.note'), from: 0, to: d.e.length, mu: 0, aim: 0, open: 0, want: 0, pin: null, act: -1, shown: '', frame: 0 })
    this.g = this.c.getContext('2d'); const { e } = d, n = this.n
    this.msg = []; e.forEach((x, i) => { if (x[0] < 2) this.msg.push(i) })
    this.turns = []; e.forEach((x, i) => { if (x[0] === USER) { if (this.turns.length) this.turns.at(-1).to = i; this.turns.push({ n: x[3], from: i, to: n }) } })
    this.own = new Float32Array(n); this.gap = new Uint16Array(n) // which sheet a step belongs to, and how many share its gap
    for (let m = -1, i = 0; m < this.msg.length; m++) { const a = m < 0 ? 0 : this.msg[m], z = this.msg[m + 1] ?? n; for (i = a; i < z; i++) { this.own[i] = m < 0 ? (i - z) / (z - a + 1) : m + (i - a) / (z - a); this.gap[i] = z - a } }
    this.X = new Float32Array(n + 1); this.K = new Float32Array(n); this.H = Float32Array.from(e, tallness); this.base = Float32Array.from(e, ([k]) => (k === USER ? 6 : k === AGENT ? 3.2 : k === 4 ? 2 : 1))
    this.things = d.f.map((f) => { const k = Math.max(0, [...f.r].findIndex((r) => 'mgd'.includes(r))); return { ...f, at: f.i[k] ?? f.i[0], first: f.i[0] } }).sort((a, b) => a.at - b.at); this.few = this.things.length <= 16
    this.furnish(); this.listen(); new ResizeObserver(() => this.size()).observe(box); this.size(); document.fonts?.ready.then(() => this.draw())
  }

  // ---------------------------------------------------------------- pieces that are real buttons
  furnish() {
    const make = (tag, cls, html = '') => { const x = document.createElement(tag); x.className = cls; if (tag === 'button') x.type = 'button'; x.innerHTML = html; return x }, hang = this.box.querySelector('.hang'), rows = this.box.querySelector('.rows')
    this.lanes = this.few ? 2 : 3; this.small = this.few ? 34 : 13
    for (const f of this.things) { const b = make('button', `thing${f.h ? '' : ' away'}`); b.dataset.more = f.id; b.title = f.n; b.setAttribute('aria-label', f.n); if (f.p && this.t.pics) { const i = new Image(); i.src = this.t.pics(f.id); i.alt = ''; i.loading = 'lazy'; b.append(i) } else b.append(make('span', '', (f.n.match(/\.([A-Za-z0-9]{1,4})$/)?.[1] || '·').toUpperCase())); hang.append(b); f.el = b }
    this.grips = Object.fromEntries(['from', 'to'].map((k) => { const b = make('div', `grip ${k}`, '<i></i><b></b>'); b.tabIndex = 0; b.setAttribute('role', 'slider'); b.setAttribute('aria-label', k === 'from' ? this.t.start : this.t.stop); b.setAttribute('aria-valuemin', 1); b.setAttribute('aria-valuemax', this.msg.length); this.box.append(b); return [k, b] }))
    this.rows = rows; this.versions(this.d.v)
  }
  /** The saved versions, drawn like the dimension lines under an architect's section. */
  versions(list) {
    this.d.v = list; const all = [{ ...this.d.me, from: 0, to: this.n, self: true }, ...list]
    this.vers = all.map((v) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ver'; b.append(Object.assign(document.createElement('span'), { textContent: `V${v.v}` }), Object.assign(document.createElement('em'), { textContent: v.name || this.say(v.from, v.to) })); b.addEventListener('click', () => this.choose(v.from, v.to, { glide: true })); return { ...v, el: b } })
    this.rows.replaceChildren(...this.vers.map((v) => v.el)); this.box.style.setProperty('--rows', this.vers.length); this.size()
  }

  // ---------------------------------------------------------------- saying where something is
  turn(i) { let t = this.turns[0]; for (const x of this.turns) if (x.from <= i) t = x; else break; return t }
  /** The same names the server gives: up to turn 6, turns 3 to 6. */
  say(a, z) {
    const t = this.t, x = this.turn(a), y = this.turn(Math.max(a, z - 1)), h = z < this.n && this.d.e[z][0] !== USER ? t.half : '', l = a > 0 && this.d.e[a][0] !== USER ? t.half : '', put = (s) => s.replace(/\{(\w)\}/g, (_, k) => ({ a: x?.n, b: y?.n, h, l })[k] ?? '')
    return a <= 0 && z >= this.n ? t.all : a <= 0 ? put(t.upto) : z >= this.n ? put(t.since) : x === y ? put(h || l ? t.some : t.one) : put(h || l ? t.mixed : t.between)
  }
  when(i) { const s = this.d.e[i][2]; return this.d.t0 ? new Date(this.d.t0 + s * 1000).toLocaleString(document.documentElement.lang.startsWith('zh') ? 'zh-CN' : 'en-US', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '' }
  /** The place nearest to px where a part may start or end. Dragging goes turn by turn; only inside a very long turn does it stop at single messages. */
  edge(px, side) {
    let best = side === 'to' ? this.n : 0, near = Math.abs((side === 'to' ? this.W : 0) - px)
    for (const t of this.turns) { const wide = this.X[t.to] - this.X[t.from] > 420; for (let i = t.from; i < t.to; i += 1) { if (i > t.from && (!wide || this.d.e[i][0] !== AGENT)) { if (!wide) break; continue } if (side === 'to' ? i <= this.from : i >= this.to) continue; const q = Math.abs(this.X[i] - 5 - px); if (q < near) { near = q; best = i } } }
    return best
  }
  /** Where a part may end after sheet m: a question takes its whole turn along. */
  after(m) { const i = this.msg[m]; return this.d.e[i][0] === USER ? this.turn(i).to : this.msg[m + 1] ?? this.n }

  // ---------------------------------------------------------------- where every sheet stands
  size() {
    const r = this.box.getBoundingClientRect(); if (!r.width) return; const s = getComputedStyle(this.box), px = (k) => parseFloat(s.getPropertyValue(k)) || 0, dpr = Math.min(2, devicePixelRatio || 1)
    this.W = r.width; this.HH = r.height; this.floor = this.grips.from.offsetHeight; this.pad = px('--pad') || 22; this.wide = this.W - this.pad * 2 - (this.plus ? 78 : 16); this.c.width = Math.round(this.W * dpr); this.c.height = Math.round(this.HH * dpr); this.g.setTransform(dpr, 0, 0, dpr, 0, 0); this.unit = this.wide / this.base.reduce((a, x) => a + x, 0); this.draw()
  }
  lay(mu, a) {
    const { n, base, own, gap, X, K, unit, wide, d } = this; let fixed = 0, loose = 0; const T = this.T ||= new Float32Array(n)
    for (let i = 0; i < n; i++) { const q = own[i] - mu, k = a * Math.exp((-q * q) / 7), b = base[i] * unit, t = d.e[i][0]; K[i] = k; T[i] = Math.max(b, t === USER ? 46 : t === AGENT ? 34 : Math.min(8, 110 / gap[i])); fixed += k * T[i]; loose += (1 - k) * b }
    const most = wide * 0.66, f = fixed > most ? most / fixed : 1, c = (wide - fixed * f) / Math.max(1e-6, loose); let x = this.pad
    for (let i = 0; i < n; i++) { X[i] = x; x += c * base[i] * unit * (1 - K[i]) + f * K[i] * T[i] } X[n] = x
  }
  /** The sheet that should open so that it stands right under the pointer. */
  under(px) { let a = 0, z = this.msg.length - 1; for (let k = 0; k < 14 && z - a > 0.01; k++) { const m = (a + z) / 2; this.lay(m, 1); const i = Math.floor(m), x0 = this.X[this.msg[i]], x1 = this.X[this.msg[Math.min(i + 1, this.msg.length - 1)]]; if (x0 + (x1 - x0) * (m - i) < px) a = m; else z = m } return (a + z) / 2 }

  // ---------------------------------------------------------------- drawing
  kick() { if (!this.frame) { this.last = performance.now(); this.frame = requestAnimationFrame((t) => this.tick(t)) } }
  tick(t) {
    const dt = Math.min(48, t - this.last); this.last = t; const ease = (v, to, ms) => (still ? to : v + (to - v) * (1 - Math.exp(-dt / ms))); this.open = ease(this.open, this.want, 70); this.mu = ease(this.mu, this.aim, 55)
    if (this.glide) { const g = this.glide, k = clamp((t - g.t) / 620, 0, 1), s = 1 - (1 - k) ** 4; g.k = still ? 1 : s; if (g.k >= 1) this.glide = null }
    this.draw(); const busy = this.glide || Math.abs(this.open - this.want) > 0.003 || Math.abs(this.mu - this.aim) > 0.004; this.frame = busy ? requestAnimationFrame((x) => this.tick(x)) : 0; if (!busy) { this.open = this.want; this.mu = this.aim }
  }
  draw() {
    const { g, W, HH, floor: F, n, d, X, K, H, msg } = this; if (!W) return; this.lay(this.mu, this.open)
    const end = (i, far) => (i <= 0 ? 0 : i >= n ? W : X[i] - (far ? 5 : 5)), G = this.glide, xa = G ? G.a + (end(this.from) - G.a) * G.k : end(this.from), xb = G ? G.z + (end(this.to, 1) - G.z) * G.k : end(this.to, 1); this.xa = xa; this.xb = xb
    g.fillStyle = BLACK; g.fillRect(0, 0, W, HH); g.fillStyle = BLUE; g.fillRect(xa, 0, xb - xa, HH)
    const inside = (i) => (G ? X[i] >= xa - 6 && X[i] < xb - 3 : i >= this.from && i < this.to), act = this.act, low = new Path2D(), lowOut = new Path2D(); let lastX = -9, lastH = 0
    for (let i = 0; i < n; i++) { // left to right, so nearer sheets cover farther ones
      const k = d.e[i][0]; if (k === 4) continue; const x = X[i], o = K[i], on = inside(i)
      if (k >= STEP) { if (x - lastX < 0.55 && H[i] <= lastH) continue; lastX = x; lastH = H[i]; const p = on ? low : lowOut, h = H[i] * (1 + 0.35 * o), w = 5 + 9 * o; p.moveTo(x, F); p.lineTo(x, F - h); p.lineTo(x + w, F - h - w * 0.42); if (k === BAD) p.rect(x - 1.5, F - h - 6, 3, 3); continue }
      if (k === AGENT && o < 0.02 && x - lastX < 0.7 && H[i] <= lastH + 14) continue; if (k === AGENT) { lastX = x; lastH = H[i] }
      const hot = i === act, h = H[i] * (1 + 0.08 * o) + (hot ? 12 * this.open : 0), w = 11 + 27 * o, r = w * (0.62 - 0.3 * o)
      g.beginPath(); g.moveTo(x, F); g.lineTo(x, F - h); g.lineTo(x + w, F - h - r); g.lineTo(x + w, F - r); g.closePath()
      if (k === USER) { g.fillStyle = on ? '#fff' : hot ? '#8d8d8d' : '#5c5c5c'; g.fill(); g.strokeStyle = on ? BLUE : BLACK; g.lineWidth = 0.8; g.stroke() }
      else { g.fillStyle = on ? (hot ? '#4b64f2' : BLUE) : hot ? '#333' : BLACK; g.fill(); g.strokeStyle = on ? 'rgba(255,255,255,.95)' : `rgba(255,255,255,${hot ? 0.8 : 0.34})`; g.lineWidth = hot ? 1.6 : 1; g.stroke() }
    }
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.62)'; g.stroke(low); g.strokeStyle = 'rgba(255,255,255,.24)'; g.stroke(lowOut)
    for (const t of this.turns) { const x = X[t.from], o = K[t.from], room = (this.turns[this.turns.indexOf(t) + 1] ? X[t.to] : W) - x; if (room < 17 && o < 0.5) continue; g.fillStyle = inside(t.from) ? '#fff' : 'rgba(255,255,255,.5)'; g.font = `${t.from === act ? 700 : 400} 11px "Code2go Mono", ui-monospace, Menlo, monospace`; g.textBaseline = 'alphabetic'; g.fillText(t.n, x, F - H[t.from] * (1 + 0.08 * o) - (11 + 27 * o) * (0.62 - 0.3 * o) - 6 - (t.from === act ? 12 * this.open : 0)) }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, F, W, 1); g.fillStyle = '#fff'; g.fillRect(xa, F, xb - xa, 1)
    this.hang(g, F); this.fit(F, act)
  }
  /** Files below the floor. Those near the pointer grow; lanes keep their order so nothing jumps. */
  hang(g, F) {
    const { X, K, W, lanes, small } = this, big = this.few ? 46 : 30, lane = this.few ? 40 : 21, now = this.act >= 0 && this.open > 0.2 && !this.held ? this.act : -1, list = this.things, right = Array(lanes).fill(8)
    list.forEach((f, j) => { const k = K[Math.min(f.at, this.n - 1)] || 0, s = small + (big - small) * k, l = j % lanes; f.s = s; f.l = l; f.x = Math.max(X[f.at] - 2, right[l]); right[l] = f.x + s + 4 })
    const left = Array(lanes).fill(W - 10); for (let j = list.length - 1; j >= 0; j--) { const f = list[j]; f.x = Math.min(f.x, left[f.l] - f.s); left[f.l] = f.x - 4 }
    g.lineWidth = 1
    for (const f of list) {
      const k = K[Math.min(f.at, this.n - 1)] || 0, y = F + 14 + f.l * (this.few ? lane : lane + 9 * k), out = f.first >= this.to || (this.from > 0 && !f.i.some((i) => i >= this.from && i < this.to)), dim = now >= 0 ? f.first > now : out; f.y = y
      g.strokeStyle = `rgba(255,255,255,${dim ? 0.18 : 0.55})`; g.beginPath(); g.moveTo(X[f.at] + 0.5, F); g.lineTo(X[f.at] + 0.5, F + 7); g.lineTo(f.x + Math.min(6, f.s / 2) + 0.5, y); g.stroke()
      const e = f.el; e.style.transform = `translate(${f.x.toFixed(1)}px, ${y.toFixed(1)}px)`; e.style.width = e.style.height = `${f.s.toFixed(1)}px`; e.style.zIndex = Math.round(k * 20) + 1; e.classList.toggle('dim', dim); e.classList.toggle('out', out); e.classList.toggle('big', f.s > 24)
    }
    for (const f of list) { const t = f.b && list.find((q) => q.id === f.b); if (t && t !== f) { g.setLineDash([2, 3]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(f.x + f.s, f.y + f.s / 2); g.lineTo(t.x, t.y + t.s / 2); g.stroke(); g.setLineDash([]) } }
  }
  /** Everything that has to follow the sheets: the two handles, the version lines, the note. */
  fit(F, act) {
    const { xa, xb, W, X, n } = this
    for (const [k, x] of [['from', xa], ['to', xb]]) { const b = this.grips[k], lab = b.lastChild, w = lab.offsetWidth; b.style.transform = `translateX(${clamp(x, 0, W).toFixed(1)}px)`; b.classList.toggle('flip', k === 'to' ? x + w + 10 > W : x - w - 10 > 0) }
    if (this.plus) this.plus.style.transform = `translate(${(W - 62).toFixed(1)}px, ${(F - 104).toFixed(1)}px)` // the empty sheet at the end, for whoever wants to add one
    for (const v of this.vers) { const a = v.from <= 0 ? 8 : X[v.from], z = v.to >= n ? W - 8 : X[v.to] - 5, mine = v.from === this.from && v.to === this.to; v.el.style.transform = `translateX(${a.toFixed(1)}px)`; v.el.style.width = `${Math.max(2, z - a).toFixed(1)}px`; v.el.classList.toggle('mine', mine); v.el.setAttribute('aria-pressed', mine); v.el.classList.toggle('tuck', W - a < 190) }
    const q = this.note, show = act >= 0 && this.want > 0; q.classList.toggle('on', show); if (show) { const w = q.offsetWidth, x = X[act]; q.style.transform = `translateX(${clamp(x - 26, 10, Math.max(10, W - w - 10)).toFixed(1)}px)`; const top = F - this.H[act] - 34, y = F - 150; const g = this.g; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 0.5, Math.min(top, F - 60)); g.lineTo(x + 0.5, y - 4); if (top > y) g.stroke() }
  }

  // ---------------------------------------------------------------- the note that pops up
  tell(i, step) {
    const key = `${i}/${step}/${this.pin}`; if (key === this.shown) return; this.shown = key; const { d, t, note: q } = this, T = this.turn(i), e = d.e[i], you = T ? d.e[T.from] : null, mk = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text }), mine = e[0] === USER, say = mine ? d.e.slice(i + 1, T.to).find((x) => x[0] === AGENT) : e
    const steps = []; for (let k = T ? T.from : 0; k < (T ? T.to : this.n); k++) if (d.e[k][0] === STEP || d.e[k][0] === BAD) steps.push(k); const at = steps.indexOf(step), put = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? ''), name = step >= 0 ? this.on.step?.(step) || d.e[step][4] : ''
    const head = mk('header', '', ''); head.append(mk('b', '', put(t.turn, { n: T?.n ?? 0 })), mk('time', '', this.when(i))); const body = [head]; if (you) body.push(mk('p', mine ? 'you' : 'you less', you[4])); if (say) body.push(mk('p', 'it', say[4]))
    if (steps.length) body.push(mk('p', 'did', at >= 0 ? `${put(t.atStep, { k: at + 1, n: steps.length })}${name ? `  ${name}` : ''}` : put(t.steps, { n: steps.length })))
    const here = this.things.filter((f) => f.first <= (step >= 0 ? step : i) || (T && f.first < T.to && mine)), old = new Set(here.filter((f) => f.b && here.some((q) => q.id === f.b)).map((f) => f.id)), cur = here.filter((f) => !old.has(f.id)).slice(-4).reverse()
    if (cur.length) { const p = mk('p', 'had', ''); p.append(mk('span', '', t.then), ...cur.map((f) => { const b = mk('button', '', f.n); b.type = 'button'; b.dataset.more = f.id; return b })); if (here.length - old.size > cur.length) p.append(mk('span', '', `+${here.length - old.size - cur.length}`)); body.push(p) }
    const foot = mk('footer', '', ''); if (this.pin != null) { const b = (cls, text, fn) => { const x = mk('button', cls, text); x.type = 'button'; x.addEventListener('click', fn); return x }, m = this.msg.indexOf(i); foot.append(b('go', t.startHere, () => this.choose(mine ? T.from : i, this.to > i ? this.to : this.n, { done: true })), b('go', t.stopHere, () => this.choose(this.from < this.after(m) ? this.from : 0, this.after(m), { done: true }))); if (this.on.read) foot.append(b('', t.read, () => { this.free(); this.on.read(i) })) } else foot.append(mk('span', '', t.press)); body.push(foot); q.replaceChildren(...body); q.classList.toggle('pinned', this.pin != null)
  }
  /** Opens the drawer at a place on the floor. */
  look(px) { const m = this.under(px); this.aim = m; if (!this.want) this.mu = m; this.want = 1; this.lay(m, 1); this.point(px); this.kick() }
  point(px) { const { X, d, msg } = this; let s = -1, best = 1e9; for (let i = 0; i < this.n; i++) { const q = Math.abs(X[i] + 2 - px); if (q < best && (d.e[i][0] === STEP || d.e[i][0] === BAD)) { best = q; s = i } if (X[i] > px + 60) break } const m = clamp(Math.round(this.aim), 0, msg.length - 1); this.m = m; this.act = msg[m]; this.tell(this.act, best < 14 && Math.abs(X[msg[m]] - px) > 8 ? s : -1) }
  show(m, pin = false) { m = clamp(m, 0, this.msg.length - 1); this.m = m; this.aim = m; if (!this.want) this.mu = m; this.want = 1; this.act = this.msg[m]; if (pin) this.pin = m; this.tell(this.act, -1); this.kick() }
  free() { this.pin = null; this.want = 0; this.act = -1; this.shown = ''; this.kick() }

  // ---------------------------------------------------------------- choosing a part
  choose(from, to, { glide = false, quiet = false, done = false } = {}) {
    from = clamp(from, 0, this.n); to = clamp(to, 0, this.n); if (to <= from) return; if ((glide || done) && this.W) this.glide = { a: this.xa, z: this.xb, t: performance.now(), k: 0 }
    this.from = from; this.to = to; if (glide || done) { this.pin = null; this.want = 0; this.act = -1; this.shown = '' }
    const { grips: q, t } = this, a = this.msg.findIndex((i) => i >= from) + 1, z = this.msg.filter((i) => i < to).length; q.from.lastChild.textContent = from <= 0 ? t.fromStart : this.say(from, this.n); q.to.lastChild.textContent = to >= this.n ? t.toEnd : this.say(0, to); q.from.setAttribute('aria-valuenow', a); q.to.setAttribute('aria-valuenow', z); q.from.setAttribute('aria-valuetext', q.from.lastChild.textContent); q.to.setAttribute('aria-valuetext', q.to.lastChild.textContent)
    q.from.classList.toggle('idle', from <= 0); q.to.classList.toggle('idle', to >= this.n); this.box.classList.toggle('cut', from > 0 || to < this.n); this.kick(); if (!quiet) this.on.range?.(from, to)
  }
  /** What a part holds. */
  count(a = this.from, z = this.to) { const e = this.d.e.slice(a, z); return { turns: e.filter((x) => x[0] === USER).length, steps: e.filter((x) => x[0] === STEP || x[0] === BAD).length, files: this.things.filter((f) => f.first < z && (a <= 0 || f.i.some((i) => i >= a && i < z))).length } }

  listen() {
    const { box, c } = this, at = (ev) => ev.clientX - box.getBoundingClientRect().left; let down = null
    c.addEventListener('pointermove', (ev) => { this.touched = true; if (down && Math.abs(at(ev) - down.x) > 6) { down.drag = true } if (down?.drag && ev.pointerType === 'mouse') { const x = at(ev); this.free(); this.lay(0, 0); const [a, z] = [Math.min(down.x, x), Math.max(down.x, x)]; this.from = 0; this.to = this.n; const f = this.edge(a, 'from'); this.from = f; this.choose(f, Math.max(this.edge(z, 'to'), this.turn(f).to)); return } if (this.pin == null) this.look(at(ev)) })
    c.addEventListener('pointerdown', (ev) => { if (ev.button) return; this.pin = null; this.look(at(ev)); down = { x: at(ev), m: this.m }; if (ev.pointerType === 'mouse') c.setPointerCapture(ev.pointerId) })
    c.addEventListener('pointerup', () => { if (down && !down.drag) { this.pin = this.m; this.shown = ''; this.tell(this.act, -1); this.kick() } else if (down) this.free(); down = null }); c.addEventListener('pointercancel', () => { down = null })
    box.addEventListener('pointerleave', () => { if (this.pin == null && !down && !this.held) this.free() })
    document.addEventListener('pointerdown', (ev) => { if (this.pin != null && !box.contains(ev.target)) this.free() }); document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && this.pin != null) this.free() })
    c.tabIndex = 0; c.addEventListener('keydown', (ev) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (k) { ev.preventDefault(); const u = this.msg.map((i, m) => (this.d.e[i][0] === USER ? m : -1)).filter((m) => m >= 0), m = this.m ?? 0; this.show(ev.shiftKey ? m + k : k > 0 ? u.find((x) => x > m) ?? this.msg.length - 1 : [...u].reverse().find((x) => x < m) ?? 0, true) } else if (ev.key === 'Enter' && this.act >= 0) { ev.preventDefault(); this.note.querySelector('footer button')?.focus() } })
    for (const k of ['from', 'to']) {
      const b = this.grips[k]
      b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(ev.pointerId); this.held = k; this.pin = null; this.touched = true; box.classList.add('held') })
      b.addEventListener('pointermove', (ev) => { if (this.held !== k) return; const x = at(ev), m = this.under(x); this.aim = m; if (!this.want) this.mu = m; this.want = 1; this.lay(m, 1); const i = this.edge(x, k); if (k === 'from' ? i < this.to : i > this.from) k === 'from' ? this.choose(i, this.to) : this.choose(this.from, i); this.act = k === 'from' ? this.msg.find((q) => q >= this.from) : this.turns.filter((t) => t.from < this.to).at(-1)?.from ?? this.msg[0]; this.tell(this.act, -1); this.kick() })
      const up = () => { if (this.held === k) { this.held = null; box.classList.remove('held'); this.free() } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up)
      b.addEventListener('keydown', (ev) => { const s = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[ev.key]; if (!s && !['Home', 'End'].includes(ev.key)) return; ev.preventDefault(); const u = this.turns, cur = k === 'from' ? this.from : this.to, stops = k === 'from' ? [0, ...u.slice(1).map((x) => x.from)] : u.map((x) => x.to), i = stops.findIndex((x) => x >= cur), j = ev.key === 'Home' ? 0 : ev.key === 'End' ? stops.length - 1 : clamp((i < 0 ? stops.length - 1 : i) + s, 0, stops.length - 1); k === 'from' ? stops[j] < this.to && this.choose(stops[j], this.to, { glide: true }) : stops[j] > this.from && this.choose(this.from, stops[j], { glide: true }) })
    }
    this.choose(0, this.n, { quiet: true })
  }
}

/** A still drawing from an outline: one letter per message or step. `cut` is the part that travels, in letters; without it the drawing is all black. */
export function sketch(canvas, line, { cut } = {}) {
  const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!W) return; canvas.width = W * dpr; canvas.height = H * dpr; const g = canvas.getContext('2d'); g.scale(dpr, dpr)
  const at = [...line].map((c) => { const k = c.charCodeAt(0); return k >= 97 ? [STEP, k - 97, 1] : k >= 75 ? [AGENT, k - 75, 3.2] : [USER, k - 65, 6] }), sum = at.reduce((a, x) => a + x[2], 0) || 1, S = Math.min(1, H / 200), u = (W - 36 * S - 14) / sum, F = Math.round(H * 0.8), X = []; let x = 18 * S
  for (const q of at) { X.push(x); x += q[2] * u } X.push(W)
  const a = cut ? (cut[0] <= 0 ? 0 : X[cut[0]] - 4) : 0, z = cut ? (cut[1] >= at.length ? W : X[cut[1]] - 4) : 0; g.fillStyle = BLACK; g.fillRect(0, 0, W, H); g.fillStyle = BLUE; g.fillRect(a, 0, z - a, H)
  at.forEach(([k, l], i) => {
    const on = !cut || (i >= cut[0] && i < cut[1]), ground = cut && on ? BLUE : BLACK, h = S * (k === USER ? 66 + l * 8 : k === AGENT ? 30 + l * 7 : 6 + l * 1.5), w = S * (k >= STEP ? 6 : 13), q = X[i]; g.beginPath(); g.moveTo(q, F); g.lineTo(q, F - h); g.lineTo(q + w, F - h - w * 0.55)
    if (k < STEP) { g.lineTo(q + w, F - w * 0.55); g.closePath(); g.fillStyle = k === USER ? (on ? '#fff' : '#5c5c5c') : ground; g.fill() } g.lineWidth = k === USER ? 0.7 : 1; g.strokeStyle = k === USER ? ground : `rgba(255,255,255,${(on ? 0.95 : 0.36) * (k >= STEP ? 0.6 : 1)})`; g.stroke()
  })
  g.fillStyle = '#fff'; g.globalAlpha = 0.5; g.fillRect(0, F, W, 1); g.globalAlpha = 1; if (cut && z > a) g.fillRect(a, F, z - a, 1)
}
