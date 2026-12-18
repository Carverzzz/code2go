/* Draws the README's diagrams in the site's own hand: the same stroke letters, black, white and one blue.
   Solid means it travels, dashed means it stays or is asked for.   node docs/make.mjs */
import fs from 'node:fs'
import path from 'node:path'
import { line } from '../public/type.js'

const HERE = path.dirname(new URL(import.meta.url).pathname), INK = '#0b0b0b', BLUE = '#1433e6', MUTE = '#6b6b6b', W = 1200
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
/** A word in stroke letters, pulled to an exact width. */
const word = (t, x, y, w, h, s, color = INK) => `<g transform="translate(${x} ${y})" fill="none" stroke="${color}" stroke-width="${s}">${line([...t.toUpperCase()].map((c) => ({ c })), w, h, s).map((p) => `<path d="${p.d}" transform="translate(${Math.round(p.x * 100) / 100} 0)"/>`).join('')}</g>`
const text = (lines, x, y, { size = 15, color = INK, weight = 400, gap = 1.5, anchor = 'start' } = {}) => `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${[].concat(lines).map((l, i) => `<tspan x="${x}" dy="${i ? size * gap : 0}">${esc(l) || '\u00a0'}</tspan>`).join('')}</text>`
const box = (x, y, w, h, { fill = 'none', stroke = INK, dash = false, sw = 1.5 } = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ' stroke-dasharray="6 5"' : ''}/>`
const arrow = (x1, y1, x2, y2, { color = INK, dash = false } = {}) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d, o) => `${(x2 - 12 * Math.cos(a) + o * 6 * Math.sin(a)).toFixed(1)} ${(y2 - 12 * Math.sin(a) - o * 6 * Math.cos(a)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="1.5" fill="none"${dash ? ' stroke-dasharray="6 5"' : ''}/><path d="M${x2} ${y2}L${p(0, 1)}L${p(0, -1)}Z" fill="${color}"/>` }
const sheet = (x, base, h, { fill = '#fff', stroke = '#fff', dash = false, w = 9 } = {}) => `<path d="M${x} ${base}V${base - h + 5}l${w} -5V${base - 5}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"${dash ? ' stroke-dasharray="3 3"' : ''}/>`
const svg = (h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img"><rect width="${W}" height="${h}" fill="#fff"/>${body}</svg>\n`
const save = (name, s) => { fs.writeFileSync(path.join(HERE, name), s); console.log(name, s.length) }

// ---------------------------------------------------------------- the name
save('banner.svg', svg(330, `${word('CODE2GO', 40, 36, 1120, 170, 26)}
<rect x="0" y="236" width="${W}" height="94" fill="${BLUE}"/>
${text('Tag a conversation in any agent. Get a link. Another agent carries on.', 40, 292, { size: 22, color: '#fff', weight: 700 })}`))

// ---------------------------------------------------------------- how it works
{
  const col = (x, title, lines, extra = '') => `${box(x, 96, 320, 300)}<rect x="${x}" y="96" width="320" height="40" fill="${INK}"/>${text(title, x + 16, 122, { size: 14, color: '#fff', weight: 700 })}${text(lines, x + 16, 168, { size: 14 })}${extra}`
  const files = (x, y) => [0, 1, 2].map((i) => box(x + i * 46, y, 36, 36, { dash: true })).join('') + text('originals stay here', x + 150, y + 23, { size: 13, color: MUTE })
  save('how.svg', svg(470, `${word('HOW IT WORKS', 40, 30, 430, 34, 5.4)}
${col(40, 'YOUR COMPUTER', ['You say @code2go in', 'Claude Code or Codex.', '', 'The tool reads the session,', 'writes an index card per file,', 'strips keys, and packs it.'], files(56, 330))}
${col(440, 'THE SERVER', ['Keeps one encrypted capsule,', '5 MB at most: every word,', 'one line per step, the cards,', 'small previews.', '', 'The link is the key. The', 'server stores no link IDs.'])}
${col(840, 'ANOTHER AGENT', ['Opens the link, on any', 'machine, in any agent.', '', 'Reads the brief, then the', 'conversation, then the index,', 'and carries on from there.'], text('needs an original? it asks', 856, 352, { size: 13, color: MUTE }))}
${arrow(360, 200, 440, 200, { color: BLUE })}${text('capsule', 400, 190, { size: 12, color: BLUE, anchor: 'middle' })}
${arrow(760, 200, 840, 200, { color: BLUE })}${text('short link', 800, 190, { size: 12, color: BLUE, anchor: 'middle' })}
<path d="M1000 396V434H200V396" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="6 5"/><path d="M200 396l-6 12h12Z" fill="${INK}"/>
${text('a request for one file goes back to its owner, who agrees or declines', 600, 456, { size: 13, color: MUTE, anchor: 'middle' })}`))
}

// ---------------------------------------------------------------- how much to give
{
  const cw = 176, x0 = 40, top = 96, ph = 150
  const cells = [
    ['EVERYTHING', ['The whole talk, every', 'step, the file index.'], '@code2go', 'all'],
    ['UP TO A POINT', ['Stops at a turn you', 'pick. Later work and', 'later files stay.'], '--to 6', 'cut'],
    ['WITHOUT MY WORDS', ['Your messages become', 'one neutral line', 'each.'], '--hide mine', 'mine'],
    ['WITHOUT DETAILS', ['Names, amounts, mail', 'become [person 1],', '[amount 1] ...'], '--hide sensitive', 'terms'],
    ['TASK BOX', ['A task brief and the', 'few files it needs.', 'No conversation.'], '--box task', 'task'],
    ['SEALED BOX', ['Nothing to read.', 'People can only ask.'], '--box sealed', 'sealed']
  ]
  const picture = (kind, x) => {
    const base = top + ph - 18, sheets = [[14, 78], [32, 44], [50, 86], [68, 40], [86, 80], [104, 46], [122, 84], [140, 42]] // tall: said by the person; short: by the agent
    if (kind === 'task') return `${box(x + 30, top + 34, 44, 58, { fill: '#fff', stroke: '#fff' })}<path d="M${x + 38} ${top + 50}h28M${x + 38} ${top + 62}h28M${x + 38} ${top + 74}h18" stroke="${BLUE}" stroke-width="2"/>${box(x + 90, top + 34, 26, 26, { fill: '#fff', stroke: '#fff' })}${box(x + 90, top + 66, 26, 26, { fill: '#fff', stroke: '#fff' })}${text('?', x + 138, top + 80, { size: 34, color: '#fff', weight: 700 })}`
    if (kind === 'sealed') return `${box(x + 52, top + 30, 70, 70, { fill: INK, stroke: INK })}${text('?', x + 87, top + 80, { size: 40, color: '#fff', weight: 700, anchor: 'middle' })}`
    return sheets.map(([dx, h], i) => { const tall = h > 60, out = (kind === 'cut' && i > 4) || (kind === 'mine' && tall); return sheet(x + dx, base, h, out ? { fill: 'none', dash: true } : {}) }).join('') + (kind === 'terms' ? [[32, 20], [68, 16], [104, 24], [140, 18]].map(([dx, dy]) => `<rect x="${x + dx - 2}" y="${base - dy - 8}" width="13" height="6" fill="${INK}"/>`).join('') : '')
  }
  save('dial.svg', svg(440, `${word('HOW MUCH TO GIVE', 40, 30, 560, 34, 5.4)}
${text('solid: travels  /  dashed: stays on your computer', W - 40, 54, { size: 13, color: MUTE, anchor: 'end' })}
<rect x="${x0}" y="${top}" width="${cw * 6 + 64}" height="${ph}" fill="${BLUE}"/>
${cells.map(([name, what, cmd, kind], i) => { const x = x0 + i * (cw + 12.8); return `${picture(kind, x)}<line x1="${x}" y1="${top + ph + 14}" x2="${x + cw}" y2="${top + ph + 14}" stroke="${INK}" stroke-width="3"/>${text(name, x, top + ph + 42, { size: 14, weight: 700 })}${text(what, x, top + ph + 66, { size: 12.5, color: '#333' })}${text(cmd, x, top + ph + 142, { size: 13, color: BLUE, weight: 700 })}` }).join('')}
${arrow(40, 418, 1160, 418, { color: MUTE })}${text('less and less leaves your computer', 600, 410, { size: 12, color: MUTE, anchor: 'middle' })}`))
}

// ---------------------------------------------------------------- the black box
save('box.svg', svg(430, `${word('THE BLACK BOX', 40, 30, 450, 34, 5.4)}
${box(40, 110, 250, 150)}${text('ANYONE WITH THE LINK', 56, 138, { size: 13, weight: 700 })}${text(['sees a title and a', 'question field, nothing else', '', '"Which port does it use?"'], 56, 166, { size: 13 })}
${box(440, 96, 320, 178, { fill: INK })}${text('THE BOX', 456, 124, { size: 13, weight: 700, color: '#fff' })}${text(['holds only notes the owner', 'approved for telling', '', 'a model answers from the', 'notes and from nothing else'], 456, 152, { size: 13, color: '#fff' })}
${box(910, 110, 250, 150)}${text('THE OWNER', 926, 138, { size: 13, weight: 700 })}${text(['gets what the notes cannot', 'answer, replies, and may', 'let the box remember it'], 926, 166, { size: 13 })}
${arrow(290, 160, 440, 160, { color: BLUE })}${text('asks', 365, 150, { size: 12, color: BLUE, anchor: 'middle' })}
${arrow(440, 216, 290, 216, { color: BLUE })}${text('answer', 365, 236, { size: 12, color: BLUE, anchor: 'middle' })}
${arrow(760, 160, 910, 160, { dash: true })}${text('not in the notes', 835, 150, { size: 12, color: MUTE, anchor: 'middle' })}
${arrow(910, 216, 760, 216, { dash: true })}${text('reply', 835, 236, { size: 12, color: MUTE, anchor: 'middle' })}
${box(40, 320, 1120, 70, { dash: true })}${text('NEVER UPLOADED', 60, 350, { size: 13, weight: 700 })}${text('the conversation, the steps, every file not named. A question cannot draw out what the server does not have.', 60, 374, { size: 13, color: '#333' })}`))
