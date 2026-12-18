/* Letters as drawings. Latin letters and digits are single strokes: widening one moves its strokes apart and
   never thickens them. Chinese characters are heavy outlines, scaled sideways. Either way a line of type can
   be pulled to any width. Runs on the server and in the page. */

const NATURAL = { I: 0.34, '.': 0.16, ',': 0.16, ':': 0.16, 1: 0.4, '-': 0.46, '/': 0.46, '+': 0.62, M: 0.94, W: 1.0, '@': 1.0, ' ': 0.34 }
export const natural = (ch) => NATURAL[ch] ?? 0.64
export const BOX = 460 // height of the box an outline is drawn in

/** Path data for one character in a w × h box, drawn with a stroke of width s. */
export function glyph(ch, w, h, s) {
  const i = s / 2, l = i, r = Math.max(i + 0.01, w - i), t = i, b = h - i, m = h / 2, c = w / 2, W = r - l
  const R = Math.min(h * 0.27, W / 2), q = Math.min(h * 0.2, W / 2, (m - t) / 2)
  const n = (v) => Math.round(v * 100) / 100
  const M = (x, y) => `M${n(x)} ${n(y)}`, H = (x) => `H${n(x)}`, V = (y) => `V${n(y)}`, P = (x, y) => `L${n(x)} ${n(y)}`
  const A = (k, sweep, x, y) => `A${n(k)} ${n(k)} 0 0 ${sweep} ${n(x)} ${n(y)}`
  const past = (x0, y0, x1, y1) => { const k = (s * 1.2) / Math.hypot(x1 - x0, y1 - y0); return [x1 + (x1 - x0) * k, y1 + (y1 - y0) * k] } // slanted strokes run on past the line and are cut level with it
  const ring = (x0, y0, x1, y1, k) => M(x0 + k, y0) + H(x1 - k) + A(k, 1, x1, y0 + k) + V(y1 - k) + A(k, 1, x1 - k, y1) + H(x0 + k) + A(k, 1, x0, y1 - k) + V(y0 + k) + A(k, 1, x0 + k, y0) + 'Z'
  const bowl = (y0, y1, k) => H(r - k) + A(k, 1, r, y0 + k) + V(y1 - k) + A(k, 1, r - k, y1)
  switch (ch) {
    case 'A': return M(l, b) + V(t + R) + A(R, 1, l + R, t) + H(r - R) + A(R, 1, r, t + R) + V(b) + M(l, h * 0.62) + H(r)
    case 'B': return M(l, t) + bowl(t, m, q) + H(l) + M(r - q, m) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(l) + V(t - i)
    case 'C': return M(r, t + R) + A(R, 0, r - R, t) + H(l + R) + A(R, 0, l, t + R) + V(b - R) + A(R, 0, l + R, b) + H(r - R) + A(R, 0, r, b - R)
    case 'D': return M(l, t - i) + V(b) + H(r - R) + A(R, 0, r, b - R) + V(t + R) + A(R, 0, r - R, t) + H(l)
    case 'E': return M(r + i, t) + H(l) + V(b) + H(r + i) + M(l, m) + H(r - W * 0.12)
    case 'F': return M(r + i, t) + H(l) + V(h) + M(l, m) + H(r - W * 0.12)
    case 'G': return M(r, t + R) + A(R, 0, r - R, t) + H(l + R) + A(R, 0, l, t + R) + V(b - R) + A(R, 0, l + R, b) + H(r - R) + A(R, 0, r, b - R) + V(m) + H(c)
    case 'H': return M(l, 0) + V(h) + M(r, 0) + V(h) + M(l, m) + H(r)
    case 'I': return w > h * 0.46 ? M(0, t) + H(w) + M(c, t) + V(b) + M(0, b) + H(w) : M(c, 0) + V(h)
    case 'J': return M(r, 0) + V(b - R) + A(R, 1, r - R, b) + H(l + R) + A(R, 1, l, b - R)
    case 'K': return M(l, 0) + V(h) + M(...past(l, h * 0.6, r, 0)) + P(l, h * 0.6) + M(l + W * 0.34, h * 0.4) + P(...past(l + W * 0.34, h * 0.4, r, h))
    case 'L': return M(l, 0) + V(b) + H(w)
    case 'M': return M(l, h) + V(t) + P(c, h * 0.62) + P(r, t) + V(h)
    case 'N': return M(l, h) + V(t) + P(r, b) + V(0)
    case 'O': case '0': return ring(l, t, r, b, R)
    case 'P': return M(l, h) + V(t) + bowl(t, h * 0.57, q) + H(l)
    case 'Q': return ring(l, t, r, b, R) + M(c, h * 0.68) + P(r + i * 0.4, h)
    case 'R': return M(l, h) + V(t) + bowl(t, h * 0.55, q) + H(l) + M(c, h * 0.55) + P(...past(c, h * 0.55, r, h))
    case 'S': return M(r, t + q) + A(q, 0, r - q, t) + H(l + q) + A(q, 0, l, t + q) + V(m - q) + A(q, 0, l + q, m) + H(r - q) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(l + q) + A(q, 1, l, b - q)
    case 'T': return M(0, t) + H(w) + M(c, t) + V(h)
    case 'U': return M(l, 0) + V(b - R) + A(R, 0, l + R, b) + H(r - R) + A(R, 0, r, b - R) + V(0)
    case 'V': return M(...past(c, b, l, 0)) + P(c, b) + P(...past(c, b, r, 0))
    case 'W': return M(...past(l + W * 0.26, b, l, 0)) + P(l + W * 0.26, b) + P(c, h * 0.3) + P(r - W * 0.26, b) + P(...past(r - W * 0.26, b, r, 0))
    case 'X': return M(...past(r, h, l, 0)) + P(...past(l, 0, r, h)) + M(...past(l, h, r, 0)) + P(...past(r, 0, l, h))
    case 'Y': return M(...past(c, h * 0.54, l, 0)) + P(c, h * 0.54) + P(...past(c, h * 0.54, r, 0)) + M(c, h * 0.54) + V(h)
    case 'Z': return M(0, t) + H(r) + P(l, b) + H(w)
    case '1': return (w > h * 0.5 ? M(0, b) + H(w) : '') + M(Math.max(0, c - h * 0.26), h * 0.25) + P(c, t) + V(b + i)
    case '2': return M(l, t + q) + A(q, 1, l + q, t) + H(r - q) + A(q, 1, r, t + q) + V(m - q) + A(q, 1, r - q, m) + H(l + q) + A(q, 0, l, m + q) + V(b) + H(w)
    case '3': return M(0, t) + bowl(t, m, q) + H(l + W * 0.22) + M(r - q, m) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(0)
    case '4': return M(l, 0) + V(h * 0.62) + H(r) + M(r, 0) + V(h)
    case '5': return M(w, t) + H(l) + V(m - i * 0.2) + H(r - q) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(0)
    case '6': return M(r, t) + H(l + R) + A(R, 0, l, t + R) + V(b - q) + A(q, 0, l + q, b) + H(r - q) + A(q, 0, r, b - q) + V(m + q) + A(q, 0, r - q, m) + H(l)
    case '7': return M(0, t) + H(r) + P(...past(r, t, l + W * 0.34, h))
    case '8': return ring(l, t, r, m, q) + ring(l, m, r, b, q)
    case '9': return M(l, b) + H(r - R) + A(R, 0, r, b - R) + V(t + q) + A(q, 0, r - q, t) + H(l + q) + A(q, 0, l, t + q) + V(m - q) + A(q, 0, l + q, m) + H(r)
    case '.': return M(c - i, b) + H(c + i)
    case ',': return M(c, b - i) + V(b + s)
    case ':': return M(c - i, h * 0.32) + H(c + i) + M(c - i, b) + H(c + i)
    case '-': return M(0, m) + H(w)
    case '+': { const k = Math.min(W, h) / 2; return M(0, m) + H(w) + M(c, m - k) + V(m + k) }
    case '/': return M(...past(r, 0, l, h)) + P(...past(l, h, r, 0))
    case '@': {
      const x0 = l + W * 0.3, x1 = r - W * 0.27, y0 = t + (b - t) * 0.3, y1 = b - (b - t) * 0.3, k = Math.min((y1 - y0) / 2.4, (x1 - x0) / 2), z = Math.min((r - x1) / 2, (b - y1) * 0.6)
      return M(r, b) + H(l + R) + A(R, 1, l, b - R) + V(t + R) + A(R, 1, l + R, t) + H(r - R) + A(R, 1, r, t + R) + V(y1 - z) + A(z, 1, r - z, y1) + H(x1 + z) + A(z, 1, x1, y1 - z) + V(y0) + H(x0 + k) + A(k, 0, x0, y0 + k) + V(y1 - k) + A(k, 0, x0 + k, y1) + H(x1)
    }
    default: return ''
  }
}

/** Places one line across an exact width. Each item is { c } for a stroke letter or { c, a, d } for an outline whose
    advance is a. `gain` pulls single letters wider; the rest give way. */
export function line(items, width, h, s, gain = []) {
  const gap = items.map((q, i) => (i === items.length - 1 ? 0 : q.a || items[i + 1].a ? s * (q.a && items[i + 1].a ? 0.34 : 0.8) : s * 1.05)), free = Math.max(1, width - gap.reduce((a, x) => a + x, 0))
  const want = items.map((q, i) => (q.a ? q.a / BOX : natural(q.c)) * (gain[i] ?? 1)), min = items.map((q) => (q.a ? (q.a / BOX) * h * 0.5 : q.c === '.' || q.c === ',' || q.c === ':' ? s * 1.02 : q.c === ' ' ? 0 : s * 1.6))
  const sum = want.reduce((a, x) => a + x, 0); let w = want.map((x, i) => Math.max(min[i], (x / sum) * free))
  const over = w.reduce((a, x) => a + x, 0) - free // letters held at their minimum borrow from the rest
  if (over > 0.01) { const slack = w.map((x, i) => x - min[i]), all = slack.reduce((a, x) => a + x, 0) || 1; w = w.map((x, i) => x - (over * slack[i]) / all) }
  let x = 0
  return items.map((q, i) => { const o = { x, w: w[i], d: q.a ? q.d : glyph(q.c, w[i], h, s), y: q.a ? h * 0.012 : 0, k: q.a ? [w[i] / q.a, (h / BOX) * 0.976] : null }; x += w[i] + gap[i]; return o })
}
export const place = (g) => `translate(${Math.round(g.x * 100) / 100} ${Math.round(g.y * 100) / 100})${g.k ? ` scale(${g.k[0].toFixed(4)} ${g.k[1].toFixed(4)})` : ''}`
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

let clips = 0
/** Lines of type as static markup, so the first paint needs no script. `outline(c)` gives [advance, path] or nothing. */
export function type(rows, { width = 1000, gap = 12, cls = '', label = '', weight = 0.15, outline = () => null, tag = '' } = {}) {
  let y = 0; const out = rows.map(({ t, h, s = h * weight, gain }) => {
    const items = [...t.toUpperCase()].map((c) => { if (c === ' ' || natural(c) !== 0.64 || /[A-Z0-9]/.test(c)) return { c }; const o = outline(c) || outline(c.toLowerCase()); return o ? { c, a: o[0], d: o[1] } : { c: ' ' } })
    const id = `t${(clips = (clips + 1) % 1e6)}`, g = `<clipPath id="${id}"><rect x="-9" width="${width + 18}" height="${h}"/></clipPath><g clip-path="url(#${id})" transform="translate(0 ${Math.round(y * 100) / 100})" data-h="${h}" data-s="${Math.round(s * 100) / 100}" data-t="${esc(items.map((q) => q.c).join(''))}"${gain ? ` data-g="${gain.join(',')}"` : ''} stroke-width="${Math.round(s * 100) / 100}">${line(items, width, h, s, gain).map((p, i) => `<path${items[i].a ? ` class="k" data-a="${items[i].a}"` : ''} d="${p.d}" transform="${place(p)}"/>`).join('')}</g>`; y += h + gap; return g
  })
  return `<svg class="type ${cls}" viewBox="0 0 ${width} ${Math.round((y - gap) * 100) / 100}" data-w="${width}"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}${tag}>${out.join('')}</svg>`
}
/** One word on one line. */
export const svg = (text, { width = 1000, h = 100, s = h * 0.15, gain, ...o } = {}) => type([{ t: text, h, s, gain }], { width, ...o })

/** How wide a text is at height 1, before anything is pulled. */
const wide = (c) => /[\u2e80-\u9fff\uff00-\uffef]/.test(c), size = (c) => (wide(c) ? (/[\u4e00-\u9fff]/.test(c) ? 1.14 : 0.45) : natural(c.toUpperCase()) + 0.17)
export const measure = (text) => [...text].reduce((a, c) => a + size(c), 0)
/** Breaks a title into one to four lines and gives each its own height, so that every line fills the width. */
export function compose(text, width, { want = 150, max = 150, min = 40, most = 3, pull = 1.2, limit = Infinity } = {}) {
  const words = [], clean = String(text).trim().replace(/\s+/g, ' '), ends = new Set(); if (typeof Intl !== 'undefined' && Intl.Segmenter && /[\u4e00-\u9fff]/.test(clean)) { let n = 0; for (const s of new Intl.Segmenter('zh', { granularity: 'word' }).segment(clean)) { n += [...s.segment].length; ends.add(n) } } let at = 0 // Chinese has no spaces, but a line still must not end inside a word
  for (const c of clean) { const inWord = ends.size && at && !ends.has(at); at++; if (inWord && words.at(-1) && !words.at(-1).sp && wide(c)) { words.at(-1).t += c; continue } const last = words.at(-1); if (c === ' ') { if (last) last.sp = true } else if (wide(c) && !/[，。、：；！？）》」』”’…]/.test(c)) words.push({ t: c }); else if (last && !last.sp && (!wide(last.t.at(-1)) || /[，。、：；！？）》」』”’…·/\-+.,:]/.test(c))) last.t += c; else words.push({ t: c }) }
  const n = words.length, span = words.map((w) => [...w.t].reduce((a, c) => a + size(c), 0) + (w.sp ? 0.5 : 0)), cost = (i, j) => span.slice(i, j).reduce((a, x) => a + x, 0)
  let best = null
  for (let L = 1; L <= Math.min(most, n); L++) { // the most even split into L lines
    const F = Array.from({ length: L + 1 }, () => Array(n + 1).fill(null)); F[0][0] = { m: 0, cut: [] }
    for (let l = 1; l <= L; l++) for (let j = 1; j <= n; j++) for (let i = l - 1; i < j; i++) { const p = F[l - 1][i]; if (!p) continue; const m = Math.max(p.m, cost(i, j)); if (!F[l][j] || m < F[l][j].m) F[l][j] = { m, cut: [...p.cut, i] } }
    const cut = [...F[L][n].cut, n], rows = cut.slice(0, -1).map((a, k) => { const z = cut[k + 1], t = words.slice(a, z).map((w) => w.t + (w.sp ? ' ' : '')).join('').trim(); return { t, h: Math.min(max, Math.max(min * 0.7, width / (cost(a, z) * pull))) } })
    if (rows.some((r) => r.h < min) && L < Math.min(most, n)) continue
    const off = Math.abs(rows.reduce((a, r) => a + r.h, 0) - want); if (!best || off < best.off) best = { off, rows }
  }
  const tall = best?.rows.reduce((a, r) => a + r.h, 0), k = tall > limit ? limit / tall : 1; return best?.rows.map((r) => ({ t: r.t, h: Math.round(r.h * k) })) || []
}
