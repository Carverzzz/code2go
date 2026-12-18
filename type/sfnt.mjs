/* Reads outlines from a variable TrueType font at any weight. No dependencies. */
import fs from 'node:fs'
export class Font {
  constructor(file) {
    const b = this.b = fs.readFileSync(file); this.t = {}
    for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const o = 12 + 16 * i; this.t[b.toString('latin1', o, o + 4)] = { o: b.readUInt32BE(o + 8), n: b.readUInt32BE(o + 12) } }
    const h = this.t.head.o; this.upem = b.readUInt16BE(h + 18); this.long = b.readInt16BE(h + 50); this.glyphs = b.readUInt16BE(this.t.maxp.o + 4); this.nh = b.readUInt16BE(this.t.hhea.o + 34)
    this.asc = b.readInt16BE(this.t.hhea.o + 4); this.desc = b.readInt16BE(this.t.hhea.o + 6)
    this.cmap = this.readCmap(); this.axis = this.readFvar(); this.gv = this.readGvar()
  }
  readCmap() {
    const b = this.b, o = this.t.cmap.o, n = b.readUInt16BE(o + 2), m = new Map(); let best = null
    for (let i = 0; i < n; i++) { const p = b.readUInt16BE(o + 4 + 8 * i), e = b.readUInt16BE(o + 6 + 8 * i), s = o + b.readUInt32BE(o + 8 + 8 * i), f = b.readUInt16BE(s); if (f === 12 || (f === 4 && !best)) best = { f, s } }
    const { f, s } = best
    if (f === 12) { const g = b.readUInt32BE(s + 12); for (let i = 0; i < g; i++) { const q = s + 16 + 12 * i, a = b.readUInt32BE(q), z = b.readUInt32BE(q + 4), k = b.readUInt32BE(q + 8); for (let c = a; c <= z; c++) m.set(c, k + c - a) } }
    else { const sc = b.readUInt16BE(s + 6) / 2; for (let i = 0; i < sc; i++) { const end = b.readUInt16BE(s + 14 + 2 * i), st = b.readUInt16BE(s + 16 + 2 * sc + 2 * i), d = b.readInt16BE(s + 16 + 4 * sc + 2 * i), ro = s + 16 + 6 * sc + 2 * i, r = b.readUInt16BE(ro); for (let c = st; c <= end && c < 0xffff; c++) { let g = r ? b.readUInt16BE(ro + r + 2 * (c - st)) : c; if (g || !r) g = (g + d) & 0xffff; if (g) m.set(c, g) } } }
    return m
  }
  readFvar() { const b = this.b, f = this.t.fvar; if (!f) return null; const o = f.o + b.readUInt16BE(f.o + 4), x = (p) => b.readInt32BE(p) / 65536; return { tag: b.toString('latin1', o, o + 4), min: x(o + 4), def: x(o + 8), max: x(o + 12), count: b.readUInt16BE(f.o + 8) } }
  norm(v) { // normalised coordinate, with avar
    const a = this.axis; let t = v < a.def ? -(a.def - v) / (a.def - a.min || 1) : (v - a.def) / (a.max - a.def || 1); const av = this.t.avar; if (!av) return t
    const b = this.b, n = b.readUInt16BE(av.o + 8), m = []; for (let i = 0; i < n; i++) m.push([b.readInt16BE(av.o + 10 + 4 * i) / 16384, b.readInt16BE(av.o + 12 + 4 * i) / 16384])
    for (let i = 1; i < m.length; i++) if (t <= m[i][0]) { const [x0, y0] = m[i - 1], [x1, y1] = m[i]; return y0 + (y1 - y0) * (x1 === x0 ? 0 : (t - x0) / (x1 - x0)) } return t
  }
  readGvar() { const g = this.t.gvar; if (!g) return null; const b = this.b, o = g.o, ax = b.readUInt16BE(o + 4), sh = b.readUInt16BE(o + 6), so = o + b.readUInt32BE(o + 8), n = b.readUInt16BE(o + 12), fl = b.readUInt16BE(o + 14), dz = o + b.readUInt32BE(o + 16); return { ax, sh, so, n, dz, off: (i) => fl & 1 ? b.readUInt32BE(o + 20 + 4 * i) : 2 * b.readUInt16BE(o + 20 + 2 * i) } }
  loc(g) { const b = this.b, o = this.t.loca.o; return this.long ? [b.readUInt32BE(o + 4 * g), b.readUInt32BE(o + 4 * g + 4)] : [2 * b.readUInt16BE(o + 2 * g), 2 * b.readUInt16BE(o + 2 * g + 2)] }
  adv(g) { return this.b.readUInt16BE(this.t.hmtx.o + 4 * Math.min(g, this.nh - 1)) }
  raw(g) {
    const b = this.b, [a, z] = this.loc(g); if (a === z) return { pts: [], ends: [] }; let o = this.t.glyf.o + a; const nc = b.readInt16BE(o); o += 10
    if (nc < 0) { const parts = []; let fl; do { fl = b.readUInt16BE(o); const gi = b.readUInt16BE(o + 2); o += 4; let dx, dy; if (fl & 1) { dx = b.readInt16BE(o); dy = b.readInt16BE(o + 2); o += 4 } else { dx = b.readInt8(o); dy = b.readInt8(o + 1); o += 2 } let m = [1, 0, 0, 1]; const f = () => { const v = b.readInt16BE(o) / 16384; o += 2; return v }; if (fl & 8) { const s = f(); m = [s, 0, 0, s] } else if (fl & 0x40) m = [f(), 0, 0, f()]; else if (fl & 0x80) m = [f(), f(), f(), f()]; parts.push({ g: gi, dx, dy, m }) } while (fl & 0x20); return { parts } }
    const ends = []; for (let i = 0; i < nc; i++) { ends.push(b.readUInt16BE(o)); o += 2 } o += 2 + b.readUInt16BE(o); const n = (ends.at(-1) ?? -1) + 1, fl = []
    while (fl.length < n) { const f = b[o++]; fl.push(f); if (f & 8) { let r = b[o++]; while (r--) fl.push(f) } }
    const xs = [], ys = []; let v = 0; for (const f of fl) { if (f & 2) v += f & 16 ? b[o++] : -b[o++]; else if (!(f & 16)) { v += b.readInt16BE(o); o += 2 } xs.push(v) } v = 0; for (const f of fl) { if (f & 4) v += f & 32 ? b[o++] : -b[o++]; else if (!(f & 32)) { v += b.readInt16BE(o); o += 2 } ys.push(v) }
    return { ends, pts: fl.map((f, i) => [xs[i], ys[i], f & 1]) }
  }
  /** Moves the points of one glyph to the wanted weight. Returns deltas for n points plus 4 phantom points. */
  deltas(g, n, at, ends, pts) {
    const gv = this.gv, b = this.b, out = Array.from({ length: n + 4 }, () => [0, 0]); if (!gv || !at) return out; const a = gv.off(g), z = gv.off(g + 1); if (a === z) return out
    const base = gv.dz + a, tc = b.readUInt16BE(base), cnt = tc & 0xfff; let hd = base + 4, d = base + b.readUInt16BE(base + 2)
    const points = () => { let c = b[d++]; if (!c) return null; if (c & 0x80) c = ((c & 0x7f) << 8) | b[d++]; const r = []; let p = 0; while (r.length < c) { const k = b[d++], m = (k & 0x7f) + 1; for (let i = 0; i < m; i++) { p += k & 0x80 ? (d += 2, b.readUInt16BE(d - 2)) : b[d++]; r.push(p) } } return r }
    const nums = (c) => { const r = []; while (r.length < c) { const k = b[d++], m = (k & 0x3f) + 1; for (let i = 0; i < m; i++) r.push(k & 0x80 ? 0 : k & 0x40 ? (d += 2, b.readInt16BE(d - 2)) : b.readInt8(d++)) } return r }
    const shared = tc & 0x8000 ? points() : null
    for (let i = 0; i < cnt; i++) {
      const size = b.readUInt16BE(hd), ti = b.readUInt16BE(hd + 2); hd += 4; const f2 = (p) => b.readInt16BE(p) / 16384; let peak, lo, hi
      if (ti & 0x8000) { peak = f2(hd); hd += 2 * gv.ax } else peak = f2(gv.so + 2 * gv.ax * (ti & 0xfff)); if (ti & 0x4000) { lo = f2(hd); hi = f2(hd + 2 * gv.ax); hd += 4 * gv.ax } else { lo = Math.min(0, peak); hi = Math.max(0, peak) }
      let k = peak === 0 ? 1 : at === peak ? 1 : at <= lo || at >= hi ? 0 : at < peak ? (at - lo) / (peak - lo) : (hi - at) / (hi - peak)
      const next = d + size; const ps = ti & 0x2000 ? points() : shared; if (!k) { d = next; continue }
      const c = ps ? ps.length : n + 4, dx = nums(c), dy = nums(c); d = next
      if (!ps) for (let j = 0; j < c; j++) { out[j][0] += k * dx[j]; out[j][1] += k * dy[j] }
      else { const t = new Map(); ps.forEach((p, j) => t.set(p, [dx[j], dy[j]])); const full = Array.from({ length: n + 4 }, (_, j) => t.get(j) || [0, 0]); if (pts) { let s = 0; for (const e of ends) { const on = []; for (let j = s; j <= e; j++) if (t.has(j)) on.push(j); if (on.length && on.length < e - s + 1) for (let q = 0; q < on.length; q++) { const p = on[q], r = on[(q + 1) % on.length]; for (let j = p === e ? s : p + 1; j !== r; j = j === e ? s : j + 1) { if (on.length === 1 && j === p) break; for (const x of [0, 1]) { const c1 = pts[p][x], c2 = pts[r][x], v = pts[j][x], d1 = t.get(p)[x], d2 = t.get(r)[x]; full[j][x] = full[j] === t.get(j) ? full[j][x] : c1 === c2 ? (d1 === d2 ? d1 : 0) : v <= Math.min(c1, c2) ? (c1 < c2 ? d1 : d2) : v >= Math.max(c1, c2) ? (c1 > c2 ? d1 : d2) : d1 + (d2 - d1) * (v - c1) / (c2 - c1) } } } s = e + 1 } } full.forEach((v, j) => { out[j][0] += k * v[0]; out[j][1] += k * v[1] }) }
    }
    return out
  }
  outline(g, at = 0, depth = 0) {
    const r = this.raw(g); if (r.parts) { const n = r.parts.length, dl = this.deltas(g, n, at); const cs = []; r.parts.forEach((p, i) => { const o = this.outline(p.g, at, depth + 1); for (const c of o.contours) cs.push(c.map(([x, y, on]) => [x * p.m[0] + y * p.m[2] + p.dx + dl[i][0], x * p.m[1] + y * p.m[3] + p.dy + dl[i][1], on])) }); return { adv: this.adv(g) + dl[n + 1][0] - dl[n][0], contours: cs } }
    const n = r.pts.length, dl = this.deltas(g, n, at, r.ends, r.pts), pts = r.pts.map(([x, y, on], i) => [x + dl[i][0], y + dl[i][1], on]), cs = []; let s = 0; for (const e of r.ends) { cs.push(pts.slice(s, e + 1)); s = e + 1 } return { adv: this.adv(g) + dl[n + 1][0] - dl[n][0], contours: cs }
  }
  char(c, wght) { const g = this.cmap.get(c.codePointAt(0)); return g == null ? null : this.outline(g, this.axis ? this.norm(wght) : 0) }
}
/** Quadratic contours as SVG path data, y pointing down from `top`. */
export function svgPath(cs, top, k = 1) {
  const R = (v) => Math.round(v * k), Y = (y) => R(top - y); let d = ''
  for (const c of cs) {
    if (c.length < 2) continue; let s = c.findIndex((p) => p[2]), pts; if (s < 0) { const a = c[0], z = c.at(-1); pts = [[(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, 1], ...c] } else pts = [...c.slice(s), ...c.slice(0, s)]
    let x = R(pts[0][0]), y = Y(pts[0][1]); d += `M${x} ${y}`; const L = (p) => { const X = R(p[0]), q = Y(p[1]); if (X === x && q === y) return; d += q === y ? `h${X - x}` : X === x ? `v${q - y}` : `l${X - x} ${q - y}`; x = X; y = q }, Q = (p, e) => { const a = R(p[0]), b = Y(p[1]), X = R(e[0]), q = Y(e[1]); d += `q${a - x} ${b - y} ${X - x} ${q - y}`; x = X; y = q }
    for (let i = 1; i <= pts.length; i++) { const p = pts[i % pts.length]; if (p[2]) { if (i < pts.length) L(p); continue } const n = pts[(i + 1) % pts.length]; if (n[2]) { Q(p, n); i++ } else Q(p, [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]) }
    d += 'z'
  }
  return d
}
