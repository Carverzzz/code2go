/* Makes the two pieces of type the site uses, from two open-licence variable fonts:
     server/glyphs.json.gz   heavy outlines of 6,763 Chinese characters, so the server can set any title as drawing
     public/mono-*.ttf       a small monospaced font for labels, Latin only
   node type/make.mjs <NotoSansSC-VF.ttf> <JetBrainsMono-VF.ttf> */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { Font, svgPath } from './sfnt.mjs'
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), [noto, mono] = process.argv.slice(2)

// ---- Chinese, at one heavy weight. A character is drawn in a box 500 wide and 460 tall.
{
  const f = new Font(noto), gb = new TextDecoder('gbk'), set = new Set('，。、：；！？（）《》「」『』“”‘’—…·％＋－／～＆＃'), out = {}
  for (let a = 0xb0; a <= 0xf7; a++) for (let b = 0xa1; b <= 0xfe; b++) { const c = gb.decode(Uint8Array.of(a, b)); if (c.length === 1 && c !== '�' && c >= '一') set.add(c) }
  for (const c of '!"#$%&\'()*;<=>?[]_{}|~') set.add(c); for (let c = 0xc0; c < 0x180; c++) set.add(String.fromCodePoint(c))
  for (const c of set) { // punctuation gives up its empty half, so a title has no holes in it
    const g = f.char(c, 780); if (!g?.contours.length) continue
    if (c < '\u4e00') { const xs = g.contours.flat().map((p) => p[0]), x0 = Math.min(...xs) - 40; for (const k of g.contours) for (const p of k) p[0] -= x0; g.adv = Math.max(...xs) - x0 + 40 }
    out[c] = [Math.round(g.adv / 2), svgPath(g.contours, 852, 0.5)]
  }
  const gz = zlib.gzipSync(JSON.stringify(out), { level: 9 }); fs.writeFileSync(path.join(ROOT, 'server/glyphs.json.gz'), gz); console.log(Object.keys(out).length, 'characters', gz.length)
}

// ---- a TrueType file from scratch: only the tables a browser needs
function build(font, wght, chars, family, sub) {
  const glyphs = [font.outline(0, font.norm(wght))], map = []
  for (const c of chars) { const g = font.char(c, wght); if (!g) continue; map.push([c.codePointAt(0), glyphs.length]); glyphs.push(g) }
  const u16 = (...a) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeUInt16BE(v & 0xffff, i * 2)); return b }, u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b }
  let xMin = 0, yMin = 0, xMax = 0, yMax = 0, maxP = 0, maxC = 0; const glyf = [], loca = [0], hmtx = []; let at = 0
  for (const g of glyphs) {
    const cs = g.contours.map((c) => c.map(([x, y, on]) => [Math.round(x), Math.round(y), on])).filter((c) => c.length > 2), pts = cs.flat(); let b = Buffer.alloc(0), lsb = 0
    if (pts.length) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), bx = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; lsb = bx[0]; xMin = Math.min(xMin, bx[0]); yMin = Math.min(yMin, bx[1]); xMax = Math.max(xMax, bx[2]); yMax = Math.max(yMax, bx[3]); maxP = Math.max(maxP, pts.length); maxC = Math.max(maxC, cs.length)
      let e = -1; const ends = cs.map((c) => (e += c.length)), fl = [], X = [], Y = []; let px = 0, py = 0
      for (const [x, y, on] of pts) { const dx = x - px, dy = y - py; let f = on ? 1 : 0; if (!dx) f |= 16; else if (Math.abs(dx) < 256) { f |= 2 | (dx > 0 ? 16 : 0); X.push(Buffer.of(Math.abs(dx))) } else X.push(u16(dx)); if (!dy) f |= 32; else if (Math.abs(dy) < 256) { f |= 4 | (dy > 0 ? 32 : 0); Y.push(Buffer.of(Math.abs(dy))) } else Y.push(u16(dy)); fl.push(f); px = x; py = y }
      b = Buffer.concat([u16(cs.length, ...bx, ...ends, 0), Buffer.from(fl), ...X, ...Y]); if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))])
    }
    glyf.push(b); at += b.length; loca.push(at); hmtx.push(u16(Math.round(g.adv), lsb))
  }
  map.sort((a, b) => a[0] - b[0]); const seg = []; for (const [c, g] of map) { const s = seg.at(-1); if (s && s[1] === c - 1 && s[2] + c - s[0] === g) s[1] = c; else seg.push([c, c, g]) } seg.push([0xffff, 0xffff, 0])
  const n = seg.length, p2 = 2 ** Math.floor(Math.log2(n)), c4 = Buffer.concat([u16(4, 16 + 8 * n, 0, 2 * n, 2 * p2, Math.log2(p2), 2 * (n - p2)), u16(...seg.map((s) => s[1])), u16(0), u16(...seg.map((s) => s[0])), u16(...seg.map((s) => (s[0] === 0xffff ? 1 : s[2] - s[0]))), u16(...seg.map(() => 0))])
  const names = [[1, family], [2, sub], [4, `${family} ${sub}`], [5, 'Version 1.0'], [6, `${family.replace(/ /g, '')}-${sub}`], [13, 'SIL Open Font License 1.1. Subset of JetBrains Mono, Copyright 2020 The JetBrains Mono Project Authors.'], [14, 'https://scripts.sil.org/OFL']].map(([i, s]) => [i, Buffer.from(s, 'utf16le').swap16()]); let no = 0
  const name = Buffer.concat([u16(0, names.length, 6 + 12 * names.length), ...names.map(([i, s]) => { const r = u16(3, 1, 0x409, i, s.length, no); no += s.length; return r }), ...names.map((x) => x[1])])
  const asc = font.asc, desc = font.desc, T = {
    'OS/2': Buffer.concat([u16(4, 600, wght, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 320, 0), Buffer.alloc(10), u32(0x8000002f), u32(0), u32(0), u32(0), Buffer.from('C2GO'), u16(wght >= 700 ? 0x20 : 0x40, map[0][0], map.at(-1)[0], asc, desc, 0, asc, -desc), u32(1), u32(0), u16(550, 730, 0, 32, 1)]),
    cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), c4]), glyf: Buffer.concat(glyf), head: Buffer.concat([u16(1, 0, 1, 0), u32(0), u32(0x5f0f3cf5), u16(3, font.upem), Buffer.alloc(16), u16(xMin, yMin, xMax, yMax, wght >= 700 ? 1 : 0, 8, 2, 1, 0)]),
    hhea: u16(1, 0, asc, desc, 0, 600, xMin, 0, xMax, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length), hmtx: Buffer.concat(hmtx), loca: Buffer.concat(loca.map(u32)), maxp: Buffer.concat([u16(1, 0, glyphs.length, maxP, maxC, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]), name, post: Buffer.concat([u16(3, 0, 0, 0), u16(-100, 50), u32(1), Buffer.alloc(16)])
  }
  const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (b.readUInt8(i) * 0x1000000 + ((b[i + 1] || 0) << 16) + ((b[i + 2] || 0) << 8) + (b[i + 3] || 0))) >>> 0; return s }, pad = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b)
  const tags = Object.keys(T).sort(), k = tags.length, e2 = 2 ** Math.floor(Math.log2(k)); let off = 12 + 16 * k; const dir = [], body = []
  for (const t of tags) { const b = pad(T[t]); dir.push(Buffer.concat([Buffer.from(t), u32(sum(b)), u32(off), u32(T[t].length)])); body.push(b); off += b.length }
  const file = Buffer.concat([u16(1, 0, k, 16 * e2, Math.log2(e2), 16 * (k - e2)), ...dir, ...body]), ho = 12 + 16 * k + tags.slice(0, tags.indexOf('head')).reduce((a, t) => a + pad(T[t]).length, 0); file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, ho + 8); return file
}
{
  const f = new Font(mono), chars = []; for (let c = 32; c < 127; c++) chars.push(String.fromCodePoint(c)); for (let c = 0xa1; c < 0x180; c++) if (c !== 0xad) chars.push(String.fromCodePoint(c)); chars.push(...'–—‘’“”•…‹›€™←↑→↓↔↗↘−×≈≤≥✓■□▲▶▼◀◆●○')
  for (const [w, n] of [[400, 'Regular'], [700, 'Bold']]) { const b = build(f, w, [...new Set(chars)], 'Code2go Mono', n); fs.writeFileSync(path.join(ROOT, `public/mono-${w}.ttf`), b); console.log('mono', w, b.length, zlib.gzipSync(b).length) }
}
