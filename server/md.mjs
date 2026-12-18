/* A small Markdown renderer for text written by strangers: everything is escaped first, only http(s) and mailto become links. */
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>`
function inline(x) {
  const held = [], hold = (h) => `\u0000${held.push(h) - 1}\u0000`
  x = esc(x).replace(/\u0000/g, '')
    .replace(/(`+)(.+?)\1/g, (_, __, c) => hold(`<code>${c.trim()}</code>`))
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, a) => hold(`<span class="img">${a || 'image'}</span>`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, (_, t, h) => hold(link(h, t)))
    .replace(/\[([^\]]+)\]\((\/[^)]*|file:[^)]*)\)/g, (_, t, h) => hold(`<span class="path" title="${h}">${t}</span>`))
    .replace(/https?:\/\/[^\s<>"'，。；）)\]]+/g, (h) => hold(link(h, h.replace(/^https?:\/\//, '').slice(0, 60))))
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s（(])\*(?=\S)([^*]+?)(?<=\S)\*(?=$|[\s，。,.）)])/g, '$1<em>$2</em>')
  for (let i = 0; i < 3 && x.includes('\u0000'); i++) x = x.replace(/\u0000(\d+)\u0000/g, (_, n) => held[n])
  return x
}
export function md(src, shift = 2) {
  const L = String(src ?? '').replace(/\r/g, '').split('\n'), out = []; let i = 0
  const cells = (r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim())
  while (i < L.length) {
    const l = L[i], f = l.match(/^\s*(`{3,}|~{3,})/)
    if (f) { const b = []; i++; while (i < L.length && !L[i].trim().startsWith(f[1])) b.push(L[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue }
    const h = l.match(/^(#{1,6})\s+(.+?)\s*#*$/)
    if (h) { const n = Math.min(6, h[1].length + shift); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue }
    if (/\|/.test(l) && /^\s*\|?\s*:?-{2,}/.test(L[i + 1] || '')) {
      const head = cells(l); i += 2; const rows = []; while (i < L.length && /\|/.test(L[i]) && L[i].trim()) rows.push(cells(L[i++]))
      out.push(`<div class="scroll"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, k) => `<td>${inline(r[k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue
    }
    if (/^\s*>\s?/.test(l)) { const b = []; while (i < L.length && /^\s*>\s?/.test(L[i])) b.push(L[i++].replace(/^\s*>\s?/, '')); out.push(`<blockquote>${md(b.join('\n'), shift)}</blockquote>`); continue }
    const it = /^(\s*)([-*+•]|\d{1,3}[.)、])\s+(.*)$/
    if (it.test(l)) {
      const ol = /^\s*\d/.test(l), b = []; while (i < L.length && (it.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && b.length))) { const m = L[i].match(it); if (m) b.push({ d: m[1].length, x: m[3] }); else b[b.length - 1].x += `\n${L[i].trim()}`; i++ }
      const base = b[0].d; out.push(`<${ol ? 'ol' : 'ul'}>${b.map((e) => `<li${e.d > base ? ' class="in"' : ''}>${inline(e.x).replace(/\n/g, '<br>')}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`); continue
    }
    if (!l.trim()) { i++; continue }
    const b = []; while (i < L.length && L[i].trim() && !/^\s*(`{3,}|~{3,}|#{1,6}\s|>)/.test(L[i]) && !(it.test(L[i]) && b.length) && !(/\|/.test(L[i]) && /^\s*\|?\s*:?-{2,}/.test(L[i + 1] || ''))) b.push(L[i++])
    if (!b.length) b.push(L[i++])
    out.push(`<p>${b.map(inline).join('<br>')}</p>`)
  }
  return out.join('\n')
}
