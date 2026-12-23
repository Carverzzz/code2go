import fs from 'node:fs'
import zlib from 'node:zlib'
import { type, compose, svg, measure } from '../public/type.js'
import { md, esc } from './md.mjs'
import { size, num, STATE, KIND, shareName, strip, near, outline, tagged, codeLine } from './text.mjs'
import { partName } from '../cli/code2go.mjs'
import { COPY, fill } from './words.mjs'

// Three real hand-offs, measured with the tool itself. Only sizes and counts; nothing from their content.
export const MEASURED = [
  { steps: 873, files: 1140, stay: 13_625_009_617, sent: 1_437_000 },
  { steps: 492, files: 154, stay: 224_467_589, sent: 770_000 },
  { steps: 598, files: 188, stay: 117_422_085, sent: 978_000 }
]
const J = (o) => esc(JSON.stringify(o))
/** Data for the page's script. A "<" never appears, so nothing in it can end the element early. */
const data = (o) => `<script type="application/json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
/** No "?" in the address: zsh takes an unquoted one for a pattern and stops. */
const installLine = (origin, lang) => `curl -fsSL ${origin}/install${lang === 'zh' ? '/zh' : ''} | sh`

// ---------------------------------------------------------------- icons: one 20 × 20 grid, one line weight
const ICON = {
  chat: 'M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3.1A2.5 2.5 0 0 1 3 11.5z',
  box: 'M10 2.5 16.5 6v8L10 17.5 3.5 14V6zM3.7 6.1 10 9.6l6.3-3.5M10 9.6v7.7',
  link: 'M8.5 11.5a3 3 0 0 0 4.3 0l2.6-2.6a3 3 0 0 0-4.3-4.3L10 5.7M11.5 8.5a3 3 0 0 0-4.3 0l-2.6 2.6a3 3 0 0 0 4.3 4.3l1.1-1.1',
  copy: 'M7 7V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5v7a1.5 1.5 0 0 1-1.5 1.500H13M4.500 7h7A1.500 1.500 0 0 1 13 8.500v7a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 3 15.500v-7A1.500 1.500 0 0 1 4.500 7z',
  grid: 'M3.500 3.500h5v5h-5zM11.500 3.500h5v5h-5zM3.500 11.500h5v5h-5zM11.500 11.500h5v5h-5z',
  laptop: 'M4.500 4.500h11a1 1 0 0 1 1 1v7h-13v-7a1 1 0 0 1 1-1zM2 15.500h16',
  server: 'M3.500 3.500h13v5h-13zM3.500 11.500h13v5h-13zM6.200 6h.01M6.200 14h.01',
  clock: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 6v4.200l2.800 1.600',
  check: 'M4 10.500l4 4 8-9', plus: 'M10 4v12M4 10h12', arrow: 'M4 10h12M11 5l5 5-5 5',
  up: 'M10 12.500V3.500M6.500 7 10 3.500 13.500 7M3.500 11.500v4a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4',
  down: 'M10 3.500v9M6.500 9l3.500 3.500L13.500 9M3.500 11.500v4a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4',
  pin: 'M10 17.500s5.500-5 5.500-9.300a5.500 5.500 0 0 0-11 0c0 4.300 5.500 9.300 5.500 9.300zM10 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  image: 'M3.500 4h13v12h-13zM3.500 13l4-4 3.500 3.500 2-2 3.500 3.500M12.500 7.500h.01', video: 'M3 5h10v10H3zM13 8.500l4-2.500v8l-4-2.500', pdf: 'M5 2.500h6.500l4 4v11H5zM11.500 2.500v4h4M7.500 10.500h5M7.500 13.500h5',
  archive: 'M4.500 2.500h11v15h-11zM10 2.500v8M8.500 10.500h3v3h-3z', data: 'M3.500 4h13v12h-13zM3.500 8h13M3.500 12h13M8 4v12', text: 'M7 6l-4 4 4 4M13 6l4 4-4 4', audio: 'M4 8v4M7 5.500v9M10 3.500v13M13 6.500v7M16 8.500v3', steps: 'M4 5l5 5-5 5M11 15h5', shield: 'M10 2.800 16 5v4.800c0 3.700-2.600 6.200-6 7.400-3.400-1.200-6-3.700-6-7.400V5zM7.300 10l2 2 3.600-3.800', lock: 'M5 9h10v7.500H5zM7 9V6.500a3 3 0 0 1 6 0V9'
}
ICON.model = ICON.box; ICON.office = ICON.pdf
export const icon = (n) => `<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[n] || ICON.text}"/></svg>`

// ---------------------------------------------------------------- big type, set on the server
const GLYPHS = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('./glyphs.json.gz', import.meta.url))).toString('utf8')), drawn = (c) => GLYPHS[c]
const letters = (rows, o) => type(rows.map((r) => (Array.isArray(r) ? { t: r[0], h: r[1] } : r)), { outline: drawn, ...o })
const word = (t, o) => svg(t, { outline: drawn, ...o })
/** Both settings of one headline: lines that fill a wide page, and shorter ones for a phone. */
const headline = (wide, tall, label, weight) => `${letters(wide, { width: 1344, gap: 14, cls: 'live wide', label, weight })}${letters(tall, { width: 343, gap: 8, cls: 'live tall', weight })}`
/** A section's name: one line at its own width, or a few on a phone. */
function heading(text, tag = 'h2') { const w = Math.min(1344, Math.round(measure(text) * 46 * 1.16)), weight = /[\u3400-\u9fff]/.test(text) ? 0.15 : 0.165; return `<${tag} class="heading">${letters([{ t: text, h: 46 }], { width: w, cls: 'live wide', label: text, weight })}${letters(compose(text, 343, { want: 74, max: 46, min: 26, most: 4, pull: 1.12 }), { width: 343, gap: 7, cls: 'live tall', weight })}</${tag}>` }
/** Any title, pulled to the full width of the page. Very long ones stay ordinary text. */
function title(text) {
  const han = /[\u3400-\u9fff]/.test(text), weight = han ? 0.15 : 0.17, wide = compose(text, 1344, { want: 118, max: 128, min: 60, most: 2, limit: 158 }), tall = compose(text, 343, { want: 150, max: 84, min: 30, most: 4 })
  if (!wide.length || wide.some((r) => r.h < 40) || [...text].some((c) => !/[\x20-\x7e]/.test(c) && !drawn(c) && !drawn(c.toLowerCase()))) return `<h1 class="plain">${esc(text)}</h1>`
  return `<h1 style="--head: ${wide.reduce((a, r) => a + r.h + 14, -14)}">${headline(wide, tall, text, weight)}</h1>`
}

// ---------------------------------------------------------------- the frame every page shares
function shell({ lang, title: name, desc, body, cls = '', robots = false, head = '', v, here = '', account = {} }) {
  const c = COPY[lang], n = c.nav, me = account.me, who = me ? `<details class="who-am-i"><summary aria-label="${esc(me.name)}">${esc([...me.name][0]?.toUpperCase() || '·')}</summary><div><b>${esc(me.name)}</b><small>${esc(me.email)}</small><a href="/login">${c.acc.accTitle}</a><button type="button" data-logout>${c.acc.out}</button></div></details>` : account.on ? `<a href="/login" data-login>${c.acc.in}</a>` : ''
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-Hans' : 'en'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(name)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light">
${robots ? '<meta name="robots" content="noindex, nofollow">' : ''}<meta property="og:site_name" content="Code2go"><meta property="og:title" content="${esc(name)}"><meta property="og:description" content="${esc(desc)}">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="preload" href="/mono-400.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/style.css?${v}"><script type="module" src="/app.js?${v}"></script>${head}
</head>
<body class="${cls}" data-copied="${esc(c.copied)}">
<header class="rail"><a class="mark" href="/" aria-label="Code2go">${svg('CODE2GO', { width: 236, h: 22, s: 3.6, gain: [1.05, 1.15, 1, 0.82, 0.86, 1.05, 1.15], cls: 'live', label: 'Code2go' })}</a><nav>${who}<a class="lang" href="?lang=${c.otherLang}" hreflang="${c.otherLang}">${c.other}</a><a href="/new" aria-label="${n.add}" title="${n.add}"${here === 'new' ? ' aria-current="page"' : ''}>${icon('plus')}</a><button type="button" data-dialog="open" aria-label="${n.open}" title="${n.open}">${icon('link')}</button><a class="index" href="/projects"${here === 'projects' ? ' aria-current="page"' : ''}>${n.projects}</a></nav></header>
${body}
<dialog class="sheet small" id="open"><button type="button" class="x" data-close>${c.close}</button><form class="opener" data-bad="${esc(c.badLink)}"><label for="open-link">${c.openLabel}</label><input id="open-link" name="link" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…/c/…"><div class="row"><button type="submit" class="btn blue">${c.openBtn}</button><output></output></div></form></dialog>
</body></html>`
}
/** Browsers keep pictures for a day; a changed project gets new addresses for them. */
export const stamp = (b) => (b.created || 0).toString(36)
/** A date the browser puts into the reader's own time zone. */
const dated = (t, lang, long) => `<time datetime="${new Date(t).toISOString()}" data-day="${long ? 'long' : 'full'}">${new Date(t).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', long ? { month: 'long', day: 'numeric' } : { year: 'numeric', month: lang === 'zh' ? 'numeric' : 'short', day: 'numeric' })}</time>`
/** The timeline: an empty frame with its data, filled in by drawer.js. */
const drawer = (line, words, { cls = '', inner = '', attrs = '' } = {}) => `<section class="drawer ${cls}" style="--rows:${line.v.length + 1}"${attrs}>${data({ line, words })}<canvas role="application" aria-label="${esc(words.label)}"></canvas>${inner}<div class="hang"></div><div class="rows"></div><div class="note" role="status"></div></section>`
/** A small still drawing of a conversation. `cut` marks the part that travels, in letters of the outline. */
const still = (line, cut) => `<canvas class="still" data-still="${esc(line)}"${cut ? ` data-cut="${cut.join(',')}"` : ''} aria-hidden="true"></canvas>`
const cmdTile = (cmd, c) => `<div class="cmd"><code>${esc(cmd)}</code><button type="button" data-copy="${esc(cmd)}">${c.copy}</button></div>`

// ---------------------------------------------------------------- pasting and uploading: the same form on the home page and on its own
const picker = (c, id) => `<ul class="picked"></ul><div class="row pickrow"><label class="btn line pick" for="${id}"><input id="${id}" type="file" multiple>${c.f.pick}</label><small class="dim">${c.f.limit}</small></div>`
const codeField = (c, id) => `<div class="codebox"><input id="${id}" name="code" type="text" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${c.f.code}"><button type="button" class="btn line" data-fresh>${c.f.fresh}</button></div>`
const pasteForm = (c) => `<form class="paste" data-text="${J({ making: c.making, made: c.made, big: c.tooBig, empty: c.empty, make: c.make, ...c.f })}"><label for="paste-text">${c.text}</label><div class="well"><textarea id="paste-text" name="text" rows="8" placeholder="${esc(c.textHint)}"></textarea>${picker(c, 'paste-files')}</div><label for="paste-title">${c.title}</label><input id="paste-title" name="title" type="text" maxlength="80" placeholder="${esc(c.titleHint)}" autocomplete="off">
<div class="opts"><label for="paste-days">${c.f.keep}</label><select id="paste-days" name="days">${c.f.days.map(([n, t]) => `<option value="${n}"${n === 7 ? ' selected' : ''}>${t}</option>`).join('')}</select><label class="tick"><input type="checkbox" name="lock">${c.f.lock}</label></div><div class="locking" hidden>${codeField(c, 'paste-code')}<p class="dim">${c.f.lockNote}</p></div><div class="row"><button type="submit" class="btn blue">${c.make}</button><output></output></div></form><div class="handed" hidden></div>`
export function drop({ lang, v, account }) {
  const c = COPY[lang], d = c.drop
  return shell({ lang, v, account, cls: 'door dropin', here: 'new', title: `${d.title} · Code2go`, desc: d.lead, body: `<main><div class="sign" aria-hidden="true">${letters(compose(d.sign, 560, { want: 260, max: 190, min: 70, most: 3, pull: 1.25 }), { width: 560, gap: 16, cls: 'live', weight: lang === 'zh' ? 0.15 : 0.17 })}</div><section class="slip"><h1>${d.title}</h1><p>${d.lead}</p>${pasteForm(c)}</section></main>` })
}
/** What a link shows before its access code is typed: nothing about what it holds. */
export function locked({ lang, v, id, wrong }) {
  const c = COPY[lang], l = c.locked
  return shell({ lang, v, cls: 'door', robots: true, title: `${l.title} · Code2go`, desc: c.desc, body: `<main><div class="sign" aria-hidden="true">${letters(compose(l.sign, 560, { want: 260, max: 190, min: 70, most: 3, pull: 1.25 }), { width: 560, gap: 16, cls: 'live', weight: lang === 'zh' ? 0.15 : 0.17 })}</div><section class="slip"><h1>${l.title}</h1><p>${l.lead}</p><form class="unlock" data-id="${esc(id)}"><label for="unlock-code">${c.f.code}</label><input id="unlock-code" name="code" type="text" required maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus><button type="submit" class="btn blue full">${l.go}</button><output role="alert">${wrong ? l.wrong : ''}</output></form></section></main>` })
}

// ---------------------------------------------------------------- home: the wall, and four floor plans
/** Areas are true to scale: the wall is the largest job, the dots are what travelled. */
function wall(c, W, H, at) {
  const k = (W * H) / MEASURED[0].stay, side = (b) => Math.sqrt(b * k), dot = (x, y, m) => { const d = side(m.sent); return `<rect class="dot" x="${(x - d / 2).toFixed(1)}" y="${(y - d / 2).toFixed(1)}" width="${d.toFixed(1)}" height="${d.toFixed(1)}"/>` }, [x, y] = at.dot
  const small = MEASURED.slice(1).map((m, i) => { const s = side(m.stay), [a, b] = at.box[i]; return `<rect class="box" x="${a}" y="${b}" width="${s.toFixed(1)}" height="${s.toFixed(1)}"/>${dot(a + s * 0.5, b + s * 0.5, m)}<text x="${(a + s + 12).toFixed(1)}" y="${b + 12}">${size(m.stay)}<tspan x="${(a + s + 12).toFixed(1)}" dy="19" class="dim">${size(m.sent)} ${c.weighSent}</tspan></text>` }).join('')
  return `<svg class="${at.cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${MEASURED.map((m) => `${size(m.stay)} ${c.weighLead}, ${size(m.sent)} ${c.weighSent}`).join('; ')}"><rect class="wall" width="${W}" height="${H}"/>${small}<path class="lead" d="M${x + 8} ${y}H${x + at.lead}"/>${dot(x, y, MEASURED[0])}<text class="big" x="${x + at.lead + 12}" y="${y + 9}">${c.weigh[1]} ${c.weighSent}</text></svg>`
}
/** Each room is a computer, the block is the file, A hands over, B picks up. */
function plan(i) {
  const room = (x, w, gaps = '') => `<path class="wallline" d="M${x} 24h${w}v152h${-w}z"/>${gaps}`, open = (x, y, h) => `<path class="gap" d="M${x} ${y}v${h}"/>`, who = (t, x, y) => `<text x="${x}" y="${y}">${t}</text>`, file = (x, y, cls = '') => `<path class="file ${cls}" d="M${x} ${y}h22l10 10v32h-32z"/>`
  return `<svg class="plan" viewBox="0 0 320 200" aria-hidden="true">${[
    `${room(8, 304)}${file(144, 78)}${who('A', 52, 106)}${who('B', 254, 106)}<path class="path" d="M76 100h58M244 100h-58"/>`,
    `${room(8, 304)}<path class="wallline" d="M160 24v48M160 128v48"/>${file(144, 78)}${who('A', 52, 106)}${who('B', 254, 106)}<path class="path" d="M76 100h58M244 100h-58"/>`,
    `${room(8, 120, open(128, 74, 52))}${room(192, 120, open(192, 74, 52))}${file(80, 79)}${file(204, 79, 'ghost')}${who('A', 34, 106)}${who('B', 272, 106)}<path class="go" d="M136 82h48M136 91h36M136 100h48M136 109h42M136 118h48"/>`,
    `${room(8, 120, open(128, 74, 52))}${room(192, 120, open(192, 74, 52))}<path class="door" d="M128 74h50M178 74a50 50 0 0 1-50 50"/>${file(62, 79, 'ghost')}${file(144, 79, 'moving')}${who('A', 34, 106)}${who('B', 260, 106)}<path class="go" d="M184 100h44m-9-8 9 8-9 8"/>`
  ][i]}</svg>`
}
export function home({ lang, origin, example, v, account }) {
  const c = COPY[lang], h = c.hero, cmd = installLine(origin, lang), x = example, ex = `/c/${x.id}`, line = strip(x.b, { steps: true, versions: x.versions }), mini = outline(x.b, 400), turn = (n) => { const i = x.b.log.findIndex((e) => e.r === 'u' && e.n === n); return i < 0 ? x.b.log.length : i }, host = origin.replace(/^https?:\/\//, '')
  const cuts = [null, [0, turn(7)], [turn(3), turn(6)]]
  return shell({
    lang, v, account, cls: 'home', title: c.tag, desc: c.desc, body: `<main>
<section class="hero"><h1>${headline(h.wide, h.tall, h.wide.map((r) => r[0]).join(lang === 'zh' ? '，' : ' '), lang === 'zh' ? 0.15 : 0.17)}</h1>
${drawer(line, c.v.line, { cls: 'demo', attrs: ` data-demo="${turn(7)}" data-pics="${ex}/p" data-stamp="${stamp(x.b)}"`, inner: `<div class="lead"><p>${h.lead}</p><div class="row"><a class="btn white" href="#start">${h.go}</a><a class="btn ghost" href="/new">${h.drop}</a><a class="btn ghost" href="${ex}">${h.see}</a></div></div>` })}</section>

<section class="three" id="start"><ol>${[cmdTile(cmd, c), `<div class="tag-tile">${word('@CODE2GO', { width: 400, h: 48, s: 8, gain: [1.3, 1, 1.1, 1, 0.8, 0.85, 1, 1.1], cls: 'live' })}</div>`, `<div class="link-tile"><span>${esc(host)}/c/7Kq2mX9pRt4N</span></div>`].map((tile, i) => `<li><div><b class="num">${word(String(i + 1), { width: 46, h: 66, s: 11 })}</b><h2>${c.steps[i][0]}</h2><p>${c.steps[i][1]}</p></div>${tile}</li>`).join('')}</ol></section>

<section class="split">${heading(c.split.title)}${c.split.rows.map((r, i) => `<article>${svg(`V${i + 1}`, { width: 74, h: 44, s: 7.5, label: `V${i + 1}` })}${still(mini, cuts[i] || [0, mini.length])}<div><h3>${r[0]}</h3><p>${r[1]}</p></div></article>`).join('')}<p class="foot">${c.split.foot}</p></section>

<section class="weigh"><div class="words"><div class="amount">${svg(c.weigh[0], { width: 620, h: 132, s: 21, gain: [1.25, 1, 1, 1.3, 0.6, 1.3, 1.2], cls: 'live', label: c.weigh[0] })}<p>${c.weighLead}</p></div><p class="why">${c.weighText}<small>${c.weighNote}</small></p></div>${wall(c, 1384, 560, { cls: 'wide', dot: [946, 452], lead: 96, box: [[946, 78], [1196, 78]] })}${wall(c, 375, 560, { cls: 'tall', dot: [120, 500], lead: 34, box: [[24, 286], [200, 286]] })}</section>

<section class="plans">${heading(c.near)}<ol>${c.rows.map((r, i) => `<li>${plan(i)}<h3>${r[0]}</h3><p>${r[1]}</p><b>${r[2]}</b></li>`).join('')}</ol></section>

<section class="web" id="web"><div class="words">${heading(c.web)}<p>${c.webLead}</p><button type="button" class="btn line" data-copy="${esc(c.askText)}">${c.ask}</button></div>
<div>${pasteForm(c)}</div></section>

<section class="trust">${c.trust.map((t) => `<div><h3>${t[0]}</h3><p>${t[1]}</p></div>`).join('')}</section>
</main><footer>${svg('@CODE2GO', { width: 1344, h: 184, s: 28, gain: [1.3, 1, 1.1, 1, 0.8, 0.85, 1, 1.1], cls: 'live', label: 'Code2go' })}<p>${c.old.map((t, i) => `<a href="/v${i + 1}">${t}</a>`).join('')}</p></footer>`
  })
}

// ---------------------------------------------------------------- the library: filled in by the browser, from its own list
export function projects({ lang, origin, example, v, account }) {
  const c = COPY[lang], l = c.lib, x = example, cmd = installLine(origin, lang), cover = x.b.files.find((f) => x.b.previews[f.id])
  const sample = { id: x.id, title: x.b.title, agent: x.b.source.agent, turns: x.b.stats.users, steps: x.b.stats.steps, files: x.b.files.length, line: outline(x.b), preview: cover ? `${cover.id}?${stamp(x.b)}` : null, versions: x.versions.filter((q) => q.id).length, v: '1', expires: Date.now() + 3650 * 864e5, machine: x.b.machine.name }
  return shell({
    lang, v, account, cls: 'lib', here: 'projects', title: `${l.title} · Code2go`, desc: l.lead, robots: true, body: `<main>${data({ l, a: c.acc, lang, in: !!account?.me, sample })}
<header class="libhead"><h1>${word(l.title, { width: lang === 'zh' ? 470 : 640, h: 112, s: 18, cls: 'live', label: l.title })}</h1><div class="tools"><input type="search" id="find" placeholder="${esc(l.find)}" aria-label="${esc(l.find)}"><button type="button" class="btn blue" data-dialog="add">${l.newOne}</button></div></header>
${account?.me ? '<nav class="spaces" aria-label="spaces"></nav><section class="team" hidden></section>' : ''}
<section class="rowof mine" hidden><h2>${l.mine}</h2><div class="cards"></div></section>
<section class="rowof got" hidden><h2>${l.got}</h2><div class="cards"></div></section>
<section class="rowof place" hidden><div class="cards"></div></section>
<p class="nothing" hidden>${l.nothing}</p>
<section class="none"><h2>${l.none}</h2><p>${l.noneText}</p>${cmdTile('~/.code2go/bin/code2go projects', c)}</section>
<section class="rowof sample"><h2>${l.sample}</h2><div class="cards"></div></section>
${account?.me ? '' : `<p class="local">${l.local}</p>`}</main>
<dialog class="sheet small" id="ask"><button type="button" class="x" data-close>${c.close}</button><div class="body"></div></dialog>
<dialog class="sheet" id="add"><button type="button" class="x" data-close>${c.close}</button><h2>${l.newOne}</h2><div class="two"><div><h3>${l.how1}</h3><p>${l.how1Text}</p><div class="tag-tile">${word('@CODE2GO', { width: 400, h: 44, s: 7.4, gain: [1.3, 1, 1.1, 1, 0.8, 0.85, 1, 1.1], cls: 'live' })}</div><p class="dim">${l.first}</p>${cmdTile(cmd, c)}</div><div><h3>${l.how2}</h3><p>${l.how2Text}</p><a class="btn line" href="/new">${l.how2Go}</a></div></div></dialog>`
  })
}

// ---------------------------------------------------------------- one project
function whereabouts(b, f, v, more) {
  const h = v.here, m = { m: b.machine.name }
  if (f.added) return h.added
  if (f.pasted) return h.pasted
  if (more[f.id]?.given) return h.got
  if (f.held) return h.held
  if (f.later) return h.later
  if (f.then) return h.then
  if (f.text != null) return h.full
  if (f.share || more[f.id]?.placed) return h.shared
  if (f.gone) return h.gone
  return fill(b.previews[f.id] ? h.card : h.none, m)
}
const address = (x, v) => x.kind === 'link' ? `${v.linked}<br><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.url.replace(/^https?:\/\//, '').slice(0, 70))}</a>` : `<b>${esc(shareName(x))}</b><br><button type="button" class="path" data-copy="${esc(x.url || x.rel)}">${esc(x.rel)}</button><br>${v.sharedNote}`
function asset(b, f, lang, v, base, more, marks) {
  const k = f.card, ext = (f.name.match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || 'FILE').toUpperCase(), face = b.previews[f.id] ? `<img src="${base}/p/${f.id}?${stamp(b)}" alt="" loading="lazy" decoding="async">` : svg(ext, { width: 70 + ext.length * 34, h: 46, s: 7.5, gain: [...ext].map((_, i) => (i === ext.length - 2 ? 1.4 : 1)), label: ext })
  return `<button type="button" class="asset ${near(f, more) ? 'here' : 'away'}" id="${f.id}" data-more="${f.id}" data-state="${k?.state || 'none'}" data-kind="${f.kind}" data-at="${marks.join(',')}"><span class="face">${face}</span><span class="cap"><b>${esc(f.name)}</b>${k?.what || f.hint ? `<span>${esc(k?.what || f.hint)}</span>` : ''}<small data-out="${v.notIn}">${k ? `<i class="${k.state}">${STATE[lang][k.state]}</i>` : ''}${esc(whereabouts(b, f, v, more))}</small></span></button>`
}
function details(b, f, lang, v, base, more) {
  const k = f.card, got = more[f.id]?.given, share = more[f.id]?.placed || f.share, body = f.text != null ? f.text : f.facts, row = (t, h) => h ? `<dt>${t}</dt><dd>${h}</dd>` : ''
  const cut = f.path ? f.path.lastIndexOf('/') + 1 : 0, last = f.refs.at(-1)
  return `<template id="more-${f.id}"><header><p>${KIND[lang][f.kind]}${k ? ` • <span class="state ${k.state}">${STATE[lang][k.state]}${k.by ? ` → ${/^[FI]\d+$/.test(k.by) ? `<a href="#${k.by}" data-more="${k.by}">${esc(b.files.find((q) => q.id === k.by)?.name || k.by)}</a>` : esc(k.by)}` : ''}</span>` : ''}</p><h3>${esc(f.name)}</h3>${k?.what ? `<p class="what">${esc(k.what)}</p>` : ''}</header>${b.previews[f.id] ? `<a class="big" href="${base}/p/${f.id}?${stamp(b)}" target="_blank"><img src="${base}/p/${f.id}?${stamp(b)}" alt="${esc(k?.what || f.name)}"></a>` : ''}
<div class="row">${got ? `<a class="btn" href="${base}/o/${f.id}">${v.get}${got.ok ? '' : ` (${v.differs})`}</a>` : !near(f, more) && !f.gone ? `<button type="button" class="btn blue" data-ask="${f.id}" data-name="${esc(f.name)}" data-size="${size(f.size)}">${v.ask}</button>` : ''}${last ? `<a class="btn line" href="#${last}" data-spot>${v.spot}</a>` : ''}</div>
<dl>${row(v.key, k?.key?.length ? `<ul>${k.key.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')}${row(v.need, k?.fetch ? esc(k.fetch) : '')}${row(v.at, f.pasted || !f.path ? `${f.added ? v.here.added : v.here.pasted} ${esc(f.refs[0] || '')}` : share ? address(share, v) : `${esc(b.machine.name)}${f.drive ? `, ${f.drive.external ? v.ext : v.drive} ${esc(f.drive.name)}` : ''}<br><button type="button" class="path" data-copy="${esc(f.path)}">${esc(f.path.slice(0, cut))}<b>${esc(f.path.slice(cut))}</b></button>${f.later ? `<br><i>${v.here.later}</i>` : f.then ? `<br><i>${v.here.then}</i>` : f.changed ? `<br><i>${v.changed}</i>` : ''}`)}${row(v.size, f.size == null ? '' : size(f.size))}${row(v.copies, (f.copies || []).map((x) => `<button type="button" class="path" data-copy="${esc(x)}">${esc(x)}</button>`).join('<br>'))}</dl>
${body ? `<h4>${f.text != null ? v.full : v.facts}</h4><pre>${esc(body)}</pre>` : ''}</template>`
}
/** The conversation, one row per turn. Every block knows its place in the log, so a chosen part can be shown here too. */
/** Files that came in on the page stand with the words they came with. */
function attached(b, e, base, v) {
  const list = b.files.filter((f) => f.added && f.refs.includes(`U${e.n}`)); if (!list.length) return ''
  return `<ul class="att">${list.map((f) => `<li>${b.previews[f.id] ? `<button type="button" data-more="${f.id}" class="pic"><img src="${base}/p/${f.id}?${stamp(b)}" alt="${esc(f.name)}" loading="lazy" decoding="async"></button>` : ''}<p><button type="button" data-more="${f.id}">${esc(f.name)}</button><small>${size(f.size)}</small><a href="${base}/o/${f.id}">${v.get1}</a></p></li>`).join('')}</ul>`
}
function talk(b, lang, v, base) {
  const out = [], uses = new Map(); for (const f of b.files) if (!f.added) for (const r of f.refs) uses.set(r, [...(uses.get(r) || []), f]); let hold = [], rows = null
  const day = (t) => (t ? new Date(t).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US', { timeZone: 'UTC', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '')
  const chips = (list) => list.length ? `<p class="used">${[...new Set(list)].slice(0, 6).map((f) => `<button type="button" data-more="${f.id}">${esc(f.name)}</button>`).join('')}</p>` : ''
  const flush = () => { if (!hold.length) return; const bad = hold.filter(([e]) => !e.ok).length; rows.push(`<details class="did" data-i="${hold[0][1]}"><summary>${fill(v.did, { n: hold.length })}${bad ? `<span>${fill(v.bad, { n: bad })}</span>` : ''}</summary>${hold.map(([e]) => `<button type="button" data-step="${e.id}" id="${e.id}"${e.ok ? '' : ' class="bad"'}><b>${esc(e.k)}</b> ${esc(e.x)}</button>`).join('')}</details>${chips(hold.flatMap(([e]) => uses.get(e.id) || []))}`); hold = [] }
  const close = (z) => { if (!rows) return; flush(); out.push(`${rows.head}<div class="said">${rows.join('')}</div></article>`.replace('%Z%', z)); rows = null }
  const begin = (i, e) => { rows = []; rows.head = e ? `<article class="turn" id="U${e.n}" data-i="${i}" data-z="%Z%"><aside>${svg(String(e.n), { width: 22 + 22 * String(e.n).length, h: 40, s: 6.6, label: fill(v.line.turn, { n: e.n }) })}<time${e.t ? ` datetime="${new Date(e.t).toISOString()}"` : ''}>${day(e.t)}</time><span class="cutters"><button type="button" data-start>${v.startHere}</button><button type="button" data-stop>${v.cutHere}</button></span></aside>` : `<article class="turn" data-i="${i}" data-z="%Z%"><aside></aside>` }
  b.log.forEach((e, i) => {
    if (e.r === 'u') { close(i); begin(i, e); if (e.add) rows.push(`<p class="addby"><b>${v.added}</b>${e.by ? ` ${esc(e.by)}` : ''}${e.note ? `<button type="button" class="plain" data-unnote="${esc(e.note)}" hidden>${v.unAdd}</button>` : ''}</p>`); const files = attached(b, e, base, v); if (!e.x && !e.h && files) { rows.push(files); return } rows.push(`<div class="you md${e.h ? ' held' : ''}${e.add ? ' add' : ''}" data-i="${i}">${e.h ? `<i class="held-tag">${e.x ? v.heldSum : v.heldMine}</i>` : ''}${md(e.x)}</div>${files}${chips(uses.get(`U${e.n}`) || [])}`); return }
    if (!rows) begin(i); if (e.r === 's') { hold.push([e, i]); return } flush()
    rows.push(e.r === 'c' ? `<p class="compact" data-i="${i}">${v.compact}</p>` : `<div class="it md" data-i="${i}">${md(e.x)}</div>`)
  })
  close(b.log.length); return out.join('\n')
}
export function viewer({ b, id, origin, lang, expires, extras = {}, versions = [], last = 0, code = '', example, v: ver, account }) {
  const c = COPY[lang], v = c.v, z = lang === 'zh', base = `/c/${id}`, url = `${origin}${base}`, day = dated(expires, lang, true), part = b.part && !b.part.whole ? b.part : null
  const states = ['current', 'spare', 'source', 'old', 'temp'].filter((s) => b.files.some((f) => f.card?.state === s)), later = Object.entries(extras).filter(([k]) => /^X/.test(k)), clip = b.kind === 'paste' && !b.brief, shelf = b.files.some((f) => !f.added), open = !example && !b.box, msgs = b.log.filter((e) => e.r === 'u' || e.r === 'a').length, line = strip(b, { extras, versions, last }), marks = new Map(line.f.map((f) => [f.id, f.i])), first = b.source.first ? dated(b.source.first, lang) : ''
  const head = title(b.title), facts = [part ? `<b class="tag">${fill(v.version, { v: b.part.v })}</b>${part.name ? `${esc(part.name)}, ` : ''}${partName(part, z)}` : '', esc(b.source.agent || ''), esc(b.machine.name || ''), first, example ? v.forever : fill(v.expires, { d: day })].filter(Boolean)
  return shell({
    lang, v: ver, account, cls: `proj${shelf ? '' : ' solo'}${clip ? ' clip' : ''}`, robots: !example, title: b.title, desc: b.gist || c.desc, head: `<link rel="alternate" type="text/markdown" href="${url}.md">`, body: `<main${/--head: \d+/.test(head) ? ` style="${head.match(/--head: \d+/)[0]}"` : ''} data-cap="${J({ id, url, title: b.title, gist: b.gist || '', say: tagged(b, lang), owner: b.owner, machine: b.machine.name, code, codeLine: code ? codeLine(code, lang) : '', example: !!example, v: b.part?.v || '1', t: { ...v, line: undefined } })}">
<header class="top">${head}${b.gist ? `<p class="gist">${esc(b.gist)}</p>` : ''}<p class="facts">${facts.join(' <i>•</i> ')}</p></header>
${b.log.length > 1 ? drawer(line, v.line, { inner: open ? `<button type="button" class="plus" data-dialog="adder" aria-label="${v.add}" title="${v.add}">${icon('plus')}</button>` : '', attrs: ` data-pics="${base}/p" data-stamp="${stamp(b)}"` }) : ''}
<section class="brief" id="brief">${clip ? '' : `<h2>${v.brief}</h2><div class="text md">${b.box ? `<p class="boxed"><b>${b.box.mode === 'task' ? v.boxTask : v.boxSealed}</b> ${b.box.mode === 'task' ? v.boxTaskText : v.boxSealedText}</p>${b.box.about && b.box.about !== b.gist ? `<p>${esc(b.box.about)}</p>` : ''}` : ''}${b.brief ? md(b.brief, 3) : b.box ? '' : `<p class="dim">${part ? v.noBriefPart : v.noBrief}</p>`}${b.note ? `<p class="remark"><span>${v.note}</span><br>${esc(b.note)}</p>` : ''}<button type="button" class="fold" data-more-text="${v.more}" data-less-text="${v.less}" hidden>${v.more}</button></div>`}
<aside><h3>${v.thisLink}</h3><ul><li>${code ? v.whoCode : v.who}</li>${example ? '' : `<li class="lock"${code ? '' : ' hidden'}>${code ? `<b>${v.code} ${esc(code)}</b> ` : ''}<button type="button" class="plain" data-dialog="locker" hidden>${code ? v.codeNew : v.codeAdd}</button></li>`}${b.stats.stay && b.files.length ? `<li>${esc(fill(v.sizes, { a: size(b.stats.sent), b: size(b.stats.stay), m: b.machine.name }))}</li>` : ''}<li><a href="${base}.md">${v.asAgent}</a></li></ul>${account?.me && !example ? `<div class="putin" data-a="${J(c.acc)}" hidden><label for="putin">${c.acc.putIn}</label><select id="putin"></select><output></output></div>` : ''}</aside></section>
${shelf ? `<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-tab="talk">${b.box ? v.boxTalk : v.talk}</button><button type="button" role="tab" aria-selected="false" data-tab="files">${v.files} ${b.files.length}</button></div>` : ''}
<section class="work"><div class="pane" id="talk"><header>${b.box ? `<h2>${v.boxTalk}</h2><small>${v.boxHint}</small></header><form class="askbox"><label for="ask-q">${v.boxAsk}</label><textarea id="ask-q" name="q" required minlength="2" maxlength="1000" rows="3"></textarea><input name="from" maxlength="60" autocomplete="name" placeholder="${esc(v.boxFrom)}" aria-label="${esc(v.boxFrom)}"><button type="submit" class="btn blue">${v.boxGo}</button><output></output></form><ol class="qa"></ol>` : `<h2>${clip ? c.text : v.talk}</h2>${clip ? '' : `<small>${fill(b.hide ? v.talkHid : v.talkHint, { n: num(msgs) })}</small>`}</header>${talk(b, lang, v, base)}${open ? `<button type="button" class="addrow" data-dialog="adder">${icon('plus')}<b>${v.add}</b><span>${v.addHint}</span></button>` : ''}`}</div>
${shelf ? `<div class="pane" id="files"><header><h2>${v.files}</h2><small>${fill(v.filesHint, { n: b.files.length })}</small><p class="legend"><span><i></i>${v.solid}</span><span><i class="dash"></i>${v.dashed}</span></p></header>${states.length > 1 ? `<div class="filter" role="group">${['', ...states].map((s, i) => `<button type="button" data-filter="${s}" aria-pressed="${!i}">${s ? STATE[lang][s] : v.all}</button>`).join('')}</div>` : ''}<div class="grid">${b.files.map((f) => asset(b, f, lang, v, base, extras, marks.get(f.id) || [])).join('')}</div>${later.length ? `<h3 class="sub">${v.later}</h3>${later.map(([k, x]) => `<p class="late">${x.given ? `<a href="${base}/o/${k}">${esc(x.given.name)}</a> ${size(x.given.bytes)}` : address(x.placed, v)}</p>`).join('')}` : ''}${b.folders.length ? `<details class="rest"><summary>${v.rest}<span>${b.folders.length}</span></summary><table><tbody>${b.folders.map((d) => `<tr><td>${esc(d.path)}</td><td>${num(d.count)}</td><td>${size(d.bytes)}</td></tr>`).join('')}</tbody></table></details>` : ''}</div>` : ''}${b.files.map((f) => details(b, f, lang, v, base, extras)).join('')}</section>
${b.subs.length ? `<section class="subs"><h2>${v.subs}<small>${b.subs.length}</small></h2>${b.subs.map((s) => `<details><summary>${esc(s.name)}<span>${num(s.steps)} ${v.steps}</span></summary><h4>${v.tmo}</h4><div class="md">${md(s.task)}</div><h4>${v.rep}</h4><div class="md">${md(s.report)}</div></details>`).join('')}</section>` : ''}
<div class="bar"><p class="what"><b>${fill(v.version, { v: b.part?.v || '1' })}</b><span>${part ? `${part.name ? `${esc(part.name)}, ` : ''}${partName(part, z)}` : b.box ? (b.box.mode === 'task' ? v.boxTask : v.boxSealed) : v.all}${b.hide ? `<em class="hid">${v.hid}</em>` : ''}</span><small></small></p><form class="new" hidden><input name="name" type="text" maxlength="60" autocomplete="off" placeholder="${esc(v.name)}" aria-label="${esc(v.name)}"><button type="submit" class="btn white">${v.make}</button><button type="button" class="plain" data-whole>${v.back}</button></form><div class="have"><button type="button" class="btn white" data-agent>${v.toAgent}</button><button type="button" class="btn ghost" data-link>${b.gist ? v.linkGist : v.linkOnly}</button><button type="button" class="plain" data-takeback hidden>${v.takeVer}</button><button type="button" class="plain" data-whole hidden>${v.back}</button></div><output role="status"></output></div>
</main>
<dialog class="sheet side" id="reader"><button type="button" class="x" data-close>${c.close}</button><div class="body"></div></dialog>
${open ? `<dialog class="sheet" id="adder"><button type="button" class="x" data-close>${c.close}</button><form class="adding" data-text="${J({ go: v.addGo, making: v.adding, empty: c.empty, ...c.f })}"><h3>${v.addTitle}</h3><p class="dim">${v.addLead}</p><label for="add-text">${v.addText}</label><div class="well"><textarea id="add-text" name="text" rows="7" placeholder="${esc(v.addTextHint)}"></textarea>${picker(c, 'add-files')}</div><label for="add-who">${v.addWho}</label><input id="add-who" name="from" type="text" maxlength="60" autocomplete="name"><div class="row"><button type="submit" class="btn blue">${v.addGo}</button><output></output></div></form></dialog>` : ''}
${example ? '' : `<dialog class="sheet small" id="locker"><button type="button" class="x" data-close>${c.close}</button><form class="locks"><h3>${code ? v.codeNew : v.codeAdd}</h3><p class="dim">${v.codeLead}</p><label for="lock-code">${v.code}</label>${codeField(c, 'lock-code')}<p class="dim">${v.codeNote}</p><div class="row"><button type="submit" class="btn blue">${v.codeSet}</button>${code ? `<button type="button" class="btn line" data-unlock>${v.codeOff}</button>` : ''}<output></output></div></form></dialog>`}
<dialog class="sheet small" id="asker"><button type="button" class="x" data-close>${c.close}</button><form class="one"><h3>${v.askTitle}</h3><p class="it-is"></p><p class="dim">${v.askLead}</p><label for="ask-who">${v.whoYou}</label><input id="ask-who" type="text" maxlength="160" placeholder="${esc(v.whoHint)}" autocomplete="name"><label for="ask-why">${v.why}</label><textarea id="ask-why" rows="3" maxlength="500"></textarea><div class="row"><button type="submit" class="btn blue">${v.make2}</button><output></output></div></form><div class="two-step" hidden><h3></h3><p class="dim">${v.readyNote}</p><pre class="msg"></pre><button type="button" class="btn blue full" data-msg>${v.copyMsg}</button><div class="row"><button type="button" class="btn line" data-page>${v.copyPage}</button><a class="btn line" data-mail>${v.mail}</a></div></div></dialog>`
  })
}

// ---------------------------------------------------------------- the page an owner opens when someone needs a file
export function request({ a, b, f, id, origin, lang, code = '', v: ver }) {
  const c = COPY[lang], v = c.v, t = v.r, url = `${origin}/c/${id}`, page = `${url}/r/${a.rid}`, name = f?.name || a.want.replace(/^.*\//, ''), big = f && f.size > 25e6, open = a.state === 'waiting', path = f?.path || (/^[/~]/.test(a.want || '') ? a.want : ''), cut = path.lastIndexOf('/') + 1, who = a.from || t.someone
  const cmd = `~/.code2go/bin/code2go give ${page}${code ? ` --code '${code.replace(/'/g, "'\\''")}'` : ''}`, paste = `<form class="addr"><label for="addr-1">${t.addr}</label><div class="join"><input id="addr-1" name="addr" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(t.addrHint)}"><button type="submit" class="btn">${t.done}</button></div></form>`
  return shell({
    lang, v: ver, cls: 'req', robots: true, title: fill(t.wants, { w: who }), desc: name, head: `<link rel="alternate" type="text/markdown" href="${page}.md">`, body: `<main data-req="${J({ api: `/api/capsules/${id}/requests/${a.rid}`, t })}">
<h1><span>${esc(who)}</span>${headline(t.need.wide, t.need.tall, t.need.say, lang === 'zh' ? 0.15 : 0.17)}</h1>
<div class="ask"><div class="file">${f && b.previews[f.id] ? `<img src="/c/${id}/p/${f.id}?${stamp(b)}" alt="">` : ''}<h2>${esc(name)}</h2><p>${f ? `${KIND[lang][f.kind]} • ${size(f.size)} • ` : ''}${t.about} <a href="/c/${id}${f ? `#${f.id}` : ''}">${esc(b.title)}</a></p>${a.note ? `<p class="why"><small>${t.because}</small>${esc(a.note)}</p>` : ''}${path ? `<p><small>${f ? `${t.yours}${f.drive ? `, ${f.drive.external ? v.ext : v.drive} ${esc(f.drive.name)}` : ''}` : t.unlisted}</small><button type="button" class="path" data-copy="${esc(path)}">${esc(path.slice(0, cut))}<b>${esc(path.slice(cut))}</b></button></p>` : `<p><small>${t.unlisted}</small>${esc(b.source.cwd)}</p>`}</div>
<div class="give"><p class="result" role="status"${open ? ' hidden' : ''}>${open ? '' : a.state === 'declined' ? t.nope : t.thanks}</p>
<div class="ways"${open ? '' : ' hidden'}>${big ? `<p class="toobig">${fill(t.big, { s: size(f.size) })}</p>` : `<label class="dropzone" for="pick"><input id="pick" type="file"><span class="fillbar" aria-hidden="true"></span><b class="mouse">${t.drop}</b><span class="mouse">${t.pick}</span><b class="touch">${t.tap}</b><small>${t.check}</small></label>`}
<details${big ? ' open' : ''}><summary>${t.other}</summary>${b.drop ? `<h3>${esc(fill(t.put, { n: b.drop.name }))}</h3><p>${t.putNote}</p>${b.drop.url ? `<p><button type="button" class="path" data-copy="${esc(b.drop.url)}">${esc(b.drop.url)}</button></p>` : ''}${b.drop.drive || b.drop.url ? `<a class="btn line" href="${esc(b.drop.drive || b.drop.url)}" target="_blank" rel="noopener noreferrer">${t.openIt}</a>` : ''}` : `<h3>${t.elsewhere}</h3><p>${t.elseNote}</p>`}${paste}<h3>${t.cmd}</h3>${cmdTile(cmd, c)}</details>
<button type="button" class="plain" data-decline>${t.no}</button></div></div></div></main>`
  })
}
// ---------------------------------------------------------------- the front door: signing in, joining, letting a terminal in
const NAMES = { google: 'Google', github: 'GitHub', azure: 'Microsoft', apple: 'Apple', slack_oidc: 'Slack' }
export function door({ lang, v, account, ways, mine, invite, device, next }) {
  const c = COPY[lang], a = c.acc, me = account.me, org = invite && !invite.dead ? (lang === 'zh' ? `「${invite.org}」` : invite.org) : '', team = invite?.team ? (lang === 'zh' ? `「${invite.team}」` : invite.team) : ''
  const own = me && mine ? `<p>${a.accLead}</p><ul class="mine">${ways.filter((w) => NAMES[w]).map((w) => `<li><b>${NAMES[w]}</b>${mine[w] ? `<span>${esc(mine[w])}</span><i>${a.linked}</i>` : `<a class="btn line" href="/api/login/${w}?link=1">${fill(a.linkWith, { p: NAMES[w] })}</a>`}</li>`).join('')}<li><b>${a.pass}</b>${mine.password ? `<span>${esc(mine.password)}</span><i>${a.pwSet}</i>` : `<span class="dim">${a.pwNone}</span>`}</li></ul><form class="setpw">${mine.password ? '' : `<label for="sp-name">${a.user}</label><input id="sp-name" name="name" required minlength="2" maxlength="32" autocomplete="username" autocapitalize="off" spellcheck="false">`}<label for="sp-pass">${mine.password ? a.pwChange : a.pass}</label><input id="sp-pass" name="password" type="password" required minlength="8" maxlength="200" autocomplete="new-password"><button type="submit" class="btn full">${mine.password ? a.pwChange : a.pwNew}</button><output></output></form><a class="btn blue full" href="/projects">${c.nav.projects}</a>` : ''
  const name = invite ? (invite.dead ? a.dead : team ? fill(a.joinTeam, { o: org, t: team }) : fill(a.join, { o: org })) : device ? a.device : me ? a.accTitle : a.title, sign = invite ? a.signs[1] : device ? a.signs[2] : a.signs[0]
  const form = `${ways.filter((w) => NAMES[w]).map((w) => `<a class="btn line full" href="/api/login/${w}">${fill(a.with, { p: NAMES[w] })}</a>`).join('')}${ways.some((w) => NAMES[w]) ? `<p class="or">${a.or}</p>` : ''}<form class="pw" data-mode="in"><label for="pw-name">${a.user}</label><input id="pw-name" name="name" required minlength="2" maxlength="32" autocomplete="username" autocapitalize="off" spellcheck="false"><label for="pw-pass">${a.pass}</label><input id="pw-pass" name="password" type="password" required minlength="8" maxlength="200" autocomplete="current-password"><p class="dim new-only" hidden>${a.passNote}</p><button type="submit" class="btn blue full">${a.enter}</button><button type="button" class="plain" data-flip>${a.toNew}</button><output></output></form>`
  return shell({
    lang, v, account, cls: 'door', robots: true, title: `${name} · Code2go`, desc: c.desc, body: `<main data-door="${J({ a, in: !!me, code: invite?.code || '', device, next: /^\/[\w/-]*$/.test(next) ? next : '' })}"><div class="sign" aria-hidden="true">${letters(compose(sign, 560, { want: 260, max: 190, min: 70, most: 3, pull: 1.25 }), { width: 560, gap: 16, cls: 'live', weight: lang === 'zh' ? 0.15 : 0.17 })}</div><section class="slip"><h1>${esc(name)}</h1>
${invite?.dead ? `<p>${a.deadText}</p><a class="btn" href="/">${c.home}</a>` : invite ? `<p>${esc(fill(a.invited, { n: invite.by }))}</p>${me ? `<button type="button" class="btn blue full" data-join>${a.joinGo}</button><output></output>` : `<p class="dim">${a.joinFirst}</p>${form}`}` : device && me ? `<p>${a.deviceLead}</p><p class="big-code">${esc(device)}</p><button type="button" class="btn blue full" data-allow>${a.deviceGo}</button><output></output>` : me ? own : `<p>${a.lead}</p>${form}`}</section></main>`
  })
}
export function gone({ lang, v }) { const c = COPY[lang]; return shell({ lang, v, robots: true, cls: 'gone', title: c.goneTitle, desc: c.goneText, body: `<main>${svg('404', { width: 1344, h: 300, s: 46, gain: [1, 1.8, 1], cls: 'live', label: '404' })}<h1>${c.goneTitle}</h1><p>${c.goneText}</p><a class="btn" href="/">${c.home}</a></main>` }) }

const CONTACT = /^[^\s@<>"']+@[^\s@<>"']+$/.test(process.env.CONTACT_EMAIL || '') ? process.env.CONTACT_EMAIL : '' // whoever runs a copy of this names their own address
const PRIVACY = {
  zh: ['隐私说明', [
    ['存什么', '你交出去的对话文字、文件索引卡和小预览，还有你在网页上贴的文字、放的文件，加密后存在我们的服务器上。agent 交出去时，原件留在你的电脑上，只有你同意给的那一个才会上传。'],
    ['谁能看', '拿到链接的人都能读这个链接的内容，所以只把链接发给要接手的人。服务器不保存链接编号，只拿到硬盘也读不出内容。加了提取码的链接，还要输入提取码才能读；提取码我们也不保存。'],
    ['账号', '用用户名和密码注册时，我们只存用户名和加盐处理后的密码。用 GitHub 或 Google 登录时，我们只读取名字、邮箱和账号编号，用来认出是你，不读取别的东西，也不代你做任何事。'],
    ['保留多久', '不登录的链接 7 天后删除，登录后 90 天，放进团队项目库保留一年。你随时可以撤回，撤回后立刻删除。'],
    ['不做的事', '不卖数据，不放广告，不拿你的内容训练模型。'],
    ['联系', CONTACT ? `有问题请写信给 ${CONTACT}。` : '有问题请联系运行这个网站的人。']]],
  en: ['Privacy', [
    ['What is kept', 'The words of a conversation you hand over, the index cards of its files and small previews, and the words and files you put in on this site, encrypted on our server. When an agent hands over, originals stay on your computer; only one you agree to send is uploaded.'],
    ['Who can read it', 'Anyone with a link can read what it holds, so give it only to whoever picks up the work. The server does not keep link IDs, so its disk alone cannot be read. A link with an access code also needs the code, which we do not keep either.'],
    ['Accounts', 'With a user name and password we keep the name and a salted hash of the password. With GitHub or Google we read only your name, email address and account number, to know it is you; nothing else, and we never act for you.'],
    ['How long', 'Links made without an account are deleted after 7 days, with an account after 90, in a team library after a year. You can take one back at any time, and it is deleted at once.'],
    ['What we do not do', 'We do not sell data, show ads, or train models on your content.'],
    ['Contact', CONTACT ? `Write to ${CONTACT}.` : 'Ask whoever runs this site.']]]
}
export function privacy({ lang, v, account }) { const [t, parts] = PRIVACY[lang]; return shell({ lang, v, account, robots: true, cls: 'gone', title: `${t} · Code2go`, desc: t, body: `<main><h1>${t}</h1>${parts.map(([h, x]) => `<h2>${esc(h)}</h2><p>${esc(x)}</p>`).join('')}<a class="btn" href="/">${COPY[lang].home}</a></main>` }) }
