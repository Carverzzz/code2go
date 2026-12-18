/* Code2go stretch: letters drawn as single strokes. Widening a letter moves its strokes apart and never
   thickens or thins them, so a line of type can be pulled to any width. Runs on the server and in the page. */

const NATURAL = { I: 0.34, '.': 0.16, ',': 0.16, ':': 0.16, 1: 0.4, '-': 0.46, '/': 0.46, '+': 0.62, M: 0.94, W: 1.0, '@': 1.0, ' ': 0.34 }
export const natural = (ch) => NATURAL[ch] ?? 0.64

/** Path data for one character in a w × h box, drawn with a stroke of width s. */
export function glyph(ch, w, h, s) {
  const i = s / 2, l = i, r = Math.max(i + 0.01, w - i), t = i, b = h - i, m = h / 2, c = w / 2, W = r - l
  const R = Math.min(h * 0.27, W / 2), q = Math.min(h * 0.2, W / 2, (m - t) / 2)
  const n = (v) => Math.round(v * 100) / 100
  const M = (x, y) => `M${n(x)} ${n(y)}`, H = (x) => `H${n(x)}`, V = (y) => `V${n(y)}`, P = (x, y) => `L${n(x)} ${n(y)}`
  const A = (k, sweep, x, y) => `A${n(k)} ${n(k)} 0 0 ${sweep} ${n(x)} ${n(y)}`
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
    case 'K': return M(l, 0) + V(h) + M(r, 0) + P(l, h * 0.6) + M(l + W * 0.34, h * 0.4) + P(r, h)
    case 'L': return M(l, 0) + V(b) + H(w)
    case 'M': return M(l, h) + V(t) + P(c, h * 0.62) + P(r, t) + V(h)
    case 'N': return M(l, h) + V(t) + P(r, b) + V(0)
    case 'O': case '0': return ring(l, t, r, b, R)
    case 'P': return M(l, h) + V(t) + bowl(t, h * 0.57, q) + H(l)
    case 'Q': return ring(l, t, r, b, R) + M(c, h * 0.68) + P(r + i * 0.4, h)
    case 'R': return M(l, h) + V(t) + bowl(t, h * 0.55, q) + H(l) + M(c, h * 0.55) + P(r, h)
    case 'S': return M(r, t + q) + A(q, 0, r - q, t) + H(l + q) + A(q, 0, l, t + q) + V(m - q) + A(q, 0, l + q, m) + H(r - q) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(l + q) + A(q, 1, l, b - q)
    case 'T': return M(0, t) + H(w) + M(c, t) + V(h)
    case 'U': return M(l, 0) + V(b - R) + A(R, 0, l + R, b) + H(r - R) + A(R, 0, r, b - R) + V(0)
    case 'V': return M(l, 0) + P(c, b) + P(r, 0)
    case 'W': return M(l, 0) + P(l + W * 0.26, b) + P(c, h * 0.3) + P(r - W * 0.26, b) + P(r, 0)
    case 'X': return M(l, 0) + P(r, h) + M(r, 0) + P(l, h)
    case 'Y': return M(l, 0) + P(c, h * 0.54) + P(r, 0) + M(c, h * 0.54) + V(h)
    case 'Z': return M(0, t) + H(r) + P(l, b) + H(w)
    case '1': return (w > h * 0.5 ? M(0, b) + H(w) : '') + M(Math.max(0, c - h * 0.26), h * 0.25) + P(c, t) + V(b + i)
    case '2': return M(l, t + q) + A(q, 1, l + q, t) + H(r - q) + A(q, 1, r, t + q) + V(m - q) + A(q, 1, r - q, m) + H(l + q) + A(q, 0, l, m + q) + V(b) + H(w)
    case '3': return M(0, t) + bowl(t, m, q) + H(l + W * 0.22) + M(r - q, m) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(0)
    case '4': return M(l, 0) + V(h * 0.62) + H(r) + M(r, 0) + V(h)
    case '5': return M(w, t) + H(l) + V(m - i * 0.2) + H(r - q) + A(q, 1, r, m + q) + V(b - q) + A(q, 1, r - q, b) + H(0)
    case '6': return M(r, t) + H(l + R) + A(R, 0, l, t + R) + V(b - q) + A(q, 0, l + q, b) + H(r - q) + A(q, 0, r, b - q) + V(m + q) + A(q, 0, r - q, m) + H(l)
    case '7': return M(0, t) + H(r) + P(l + W * 0.34, h)
    case '8': return ring(l, t, r, m, q) + ring(l, m, r, b, q)
    case '9': return M(l, b) + H(r - R) + A(R, 0, r, b - R) + V(t + q) + A(q, 0, r - q, t) + H(l + q) + A(q, 0, l, t + q) + V(m - q) + A(q, 0, l + q, m) + H(r)
    case '.': return M(c - i, b) + H(c + i)
    case ',': return M(c, b - i) + V(b + s)
    case ':': return M(c - i, h * 0.32) + H(c + i) + M(c - i, b) + H(c + i)
    case '-': return M(0, m) + H(w)
    case '+': { const k = Math.min(W, h) / 2; return M(0, m) + H(w) + M(c, m - k) + V(m + k) }
    case '/': return M(l, h) + P(r, 0)
    case '@': {
      const x0 = l + W * 0.3, x1 = r - W * 0.27, y0 = t + (b - t) * 0.3, y1 = b - (b - t) * 0.3, k = Math.min((y1 - y0) / 2.4, (x1 - x0) / 2), z = Math.min((r - x1) / 2, (b - y1) * 0.6)
      return M(r, b) + H(l + R) + A(R, 1, l, b - R) + V(t + R) + A(R, 1, l + R, t) + H(r - R) + A(R, 1, r, t + R) + V(y1 - z) + A(z, 1, r - z, y1) + H(x1 + z) + A(z, 1, x1, y1 - z) + V(y0) + H(x0 + k) + A(k, 0, x0, y0 + k) + V(y1 - k) + A(k, 0, x0 + k, y1) + H(x1)
    }
    default: return ''
  }
}

/** Places a word across an exact width. `gain` pulls individual letters wider; the rest give way. */
export function line(text, width, h, s, gain = []) {
  const chars = [...text.toUpperCase()], gap = s * 1.05, free = Math.max(1, width - gap * (chars.length - 1))
  const want = chars.map((c, i) => natural(c) * (gain[i] ?? 1)), min = chars.map((c) => (c === '.' || c === ',' || c === ':' ? s * 1.02 : c === ' ' ? 0 : s * 1.6))
  let sum = want.reduce((a, x) => a + x, 0), w = want.map((x, i) => Math.max(min[i], (x / sum) * free))
  const over = w.reduce((a, x) => a + x, 0) - free // letters held at their minimum borrow from the rest
  if (over > 0.01) { const slack = w.map((x, i) => x - min[i]), all = slack.reduce((a, x) => a + x, 0) || 1; w = w.map((x, i) => x - (over * slack[i]) / all) }
  let x = 0
  return chars.map((c, i) => { const o = { c, x, w: w[i], d: glyph(c, w[i], h, s) }; x += w[i] + gap; return o })
}

/** The same line as static markup, so the first paint needs no script. */
export function svg(text, { width = 1000, h = 100, s = 8, gain, cls = '', label } = {}) {
  const pad = s * 0.1
  return `<svg class="stretch ${cls}" viewBox="${-pad} ${-pad} ${width + pad * 2} ${h + pad * 2}" role="img" aria-label="${label ?? text}" data-text="${text}" data-h="${h}" data-s="${s}" data-w="${width}">${line(text, width, h, s, gain).map((g) => `<path d="${g.d}" transform="translate(${Math.round(g.x * 100) / 100} 0)"/>`).join('')}</svg>`
}
