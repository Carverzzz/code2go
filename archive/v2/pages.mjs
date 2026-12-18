import { svg } from '../public/type.js'
import { md, esc } from './md.mjs'
import { size, num, STATE, KIND, shareName } from './text.mjs'
import { COPY, fill } from './words.mjs'

// Three real hand-offs, measured with the tool itself. Only sizes and counts; nothing from their content.
export const MEASURED = [
  { steps: 873, files: 1140, stay: 13_625_009_617, sent: 1_437_000 },
  { steps: 492, files: 154, stay: 224_467_589, sent: 770_000 },
  { steps: 598, files: 188, stay: 117_422_085, sent: 978_000 }
]
const J = (o) => esc(JSON.stringify(o))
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
const mark = (cls = '') => svg('CODE2GO', { width: 250, h: 40, s: 5, gain: [1, 1.2, 0.95, 1.2, 0.8], cls: `live ${cls}`, label: 'Code2go' })

// ---------------------------------------------------------------- the frame every page shares
function shell({ lang, title, desc, body, cls = '', robots = false, head = '', v, here = '', example, account = {} }) {
  const c = COPY[lang], n = c.nav, me = account.me, who = me ? `<details class="who-am-i"><summary aria-label="${esc(me.name)}">${esc([...me.name][0]?.toUpperCase() || '·')}</summary><div class="glass"><b>${esc(me.name)}</b><small>${esc(me.email)}</small><a href="/projects">${n.projects}</a><button type="button" data-logout>${c.acc.out}</button></div></details>` : account.on ? `<a class="btn small" href="/login" data-login>${c.acc.in}</a>` : ''
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-Hans' : 'en'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#f3f2f0"><meta name="color-scheme" content="light">
${robots ? '<meta name="robots" content="noindex, nofollow">' : `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">`}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css?${v}"><script type="module" src="/app.js?${v}"></script>${head}
</head>
<body class="${cls}" data-copied="${esc(c.copied)}">
<header class="topbar glass"><a class="mark" href="/" aria-label="Code2go">${mark()}</a><nav><a href="/projects"${here === 'projects' ? ' aria-current="page"' : ''}>${icon('grid')}<span>${n.projects}</span></a>${example ? `<a class="wide" href="/c/${example}"${here === 'example' ? ' aria-current="page"' : ''}>${icon('box')}<span>${n.example}</span></a>` : ''}</nav><div class="right"><button type="button" class="text" data-dialog="open">${icon('link')}<span>${n.open}</span></button><a class="text" href="?lang=${c.otherLang}" hreflang="${c.otherLang}">${c.other}</a>${who}</div></header>
${body}
<dialog class="sheet small" id="open"><button type="button" class="x" data-close aria-label="${c.close}">${c.close}</button><form class="opener" data-bad="${esc(c.badLink)}"><label for="open-link">${c.openLabel}</label><input id="open-link" name="link" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…/c/…"><div class="row"><button type="submit" class="btn">${c.openBtn}</button><output></output></div></form></dialog>
</body></html>`
}
const bubble = (who, text, cls) => `<p class="b ${cls}">${text}</p>`
/** The three signs the whole site is read by: indigo block = conversation, yellow square = asset, red circle = link. */
const sign = (k) => `<i class="sign ${k}">${icon({ talk: 'chat', box: 'box', link: 'link' }[k])}</i>`
const kindIcon = (k) => icon(k === 'text' ? 'text' : k)

// ---------------------------------------------------------------- drawings
const beam = (side, x) => side ? `M${x} 8 V30 H${x + 46} V52 H${x} V74 H620 V8 Z` : `M0 8 H${x} V30 H${x + 46} V52 H${x} V74 H0 Z`
function joint(k) { // joined; joined by a bar that runs through both; close, with words crossing; apart, with one request between
  const gap = [0, 0, 34, 170][k], bar = k === 1
  return `<svg class="joint j${k}" viewBox="0 0 620 82" aria-hidden="true"><g class="a"><path d="${bar ? 'M0 8 H301 V74 H0 Z' : beam(0, 264 - gap / 2)}"/></g><g class="b"><path d="${bar ? 'M319 8 H620 V74 H319 Z' : beam(1, 264 + gap / 2)}"/></g>${bar ? '<g class="through"><path d="M150 31 H470 V51 H150 Z"/></g>' : k === 2 ? Array.from({ length: 7 }, (_, i) => `<path class="word" d="M${256 + (i > 2 && i < 5 ? 46 : 0)} ${13 + i * 9.4} h${26}"/>`).join('') : k === 3 ? '<path class="ask" d="M236 41 H342"/>' : ''}</svg>`
}
function scale(c) {
  const W = 1180, H = 600, k = 262 / Math.sqrt(MEASURED[0].stay), r = (b) => k * Math.sqrt(b), at = [[910, 300], [424, 216], [424, 414]]
  return `<svg class="circles" viewBox="0 0 ${W} ${H}" role="img" aria-label="${MEASURED.map((m) => `${size(m.sent)} ${c.sent}, ${size(m.stay)} ${c.stay}`).join('; ')}">${MEASURED.map((m, i) => {
    const [x, y] = at[i], R = r(m.stay), d = Math.max(2.4, r(m.sent)), tx = i ? x + 52 : x + 18
    return `<g class="m${i}"><circle class="stay" cx="${x}" cy="${y}" r="${R.toFixed(1)}" pathLength="1"/><circle class="sent" cx="${x}" cy="${y}" r="${d.toFixed(1)}"/><g class="lab" transform="translate(${tx} ${y - 14})"><text class="hot">${size(m.sent)} ${c.sent}</text><text y="21">${size(m.stay)} ${c.stay}</text><text class="dim" y="42">${num(m.steps)} ${c.stepsN}, ${num(m.files)} ${c.filesN}</text></g></g>`
  }).join('')}</svg>`
}

// ---------------------------------------------------------------- home
export function home({ lang, origin, example, v, account }) {
  const c = COPY[lang], s = c.scene, cmd = installLine(origin, lang), x = example, ex = `/c/${x.id}`
  const pic = (name) => { const f = x.b.files.find((q) => q.name === name); return f ? `<img src="${ex}/p/${f.id}" alt="${esc(f.card?.what || name)}" decoding="async">` : '' }
  return shell({
    lang, v, account, cls: 'home', title: c.tag, desc: c.desc, example: x.id, body: `<main>
<section class="hero"><div class="words"><h1>${c.hero[0]}</h1><p>${c.hero[1]}</p><div class="row"><a class="btn hot" href="#start">${c.hero[2]}</a><a class="btn line" href="${ex}">${c.hero[3]}</a></div></div>
<div class="scene" aria-hidden="true"><i class="plate talk"></i><i class="sun"></i><i class="plate box"></i>
<div class="card glass s1"><header>${sign('talk')}<b>${s.a}</b><em>1 ${s.one}</em></header>${bubble('u', s.aq, 'me')}${bubble('a', s.aa, 'it')}${bubble('u', s.tag, 'me tag')}</div>
<div class="card glass s2"><header>${sign('link')}<b>${s.link}</b><em>2 ${s.two}</em></header><span class="url">${esc(origin.replace(/^https?:\/\//, ''))}/c/7Kq2mX9p</span></div>
<div class="card glass s3"><header>${sign('box')}<b>${s.b}</b><em>3 ${s.three}</em></header>${bubble('a', s.ba, 'it')}<div class="thumbs">${pic('joint-v3.stl')}${pic('joint-exploded.stl')}${pic('shelf.stl')}</div></div></div></section>

<section class="start" id="start"><h2>${c.start}</h2><ol>
<li class="panel c1"><span class="n">1</span><h3>${c.steps[0][0]}</h3><p>${c.steps[0][1]}</p><div class="cmd"><code>${esc(cmd)}</code><button type="button" class="btn small" data-copy="${esc(cmd)}">${icon('copy')}${c.copy}</button></div></li>
<li class="panel c2"><span class="n">2</span><h3>${c.steps[1][0]}</h3><p>${c.steps[1][1]}</p><div class="demo"><p class="b me tag">@code2go</p></div></li>
<li class="panel c3"><span class="n">3</span><h3>${c.steps[2][0]}</h3><p>${c.steps[2][1]}</p><div class="demo"><span class="url">${icon('link')}${esc(origin.replace(/^https?:\/\//, ''))}/c/…</span></div></li></ol></section>

<section class="weigh panel"><div><h2>${c.weigh}</h2><p>${c.weighLead}</p><p class="key"><span class="dot"></span>${c.sent}<span class="ring"></span>${c.stay}</p><p class="dim">${c.weighNote}</p></div>${scale(c)}</section>

<section class="near"><h2>${c.near}</h2><div class="four">${c.rows.map((r, i) => `<article class="panel d${i}">${joint(i)}<h3>${r[0]}</h3><p>${r[1]}</p><b class="pill">${r[2]}</b></article>`).join('')}</div></section>

<section class="shelf"><div class="words"><h2>${c.shelf}</h2><p>${c.shelfLead}</p><a class="btn line" href="/projects">${icon('grid')}${c.shelfGo}</a></div>${projectCard({ c, href: ex, title: x.b.title, cover: `<img src="${ex}/p/${x.b.files[0].id}" alt="">`, talk: x.b.log.filter((e) => e.r === 'u' || e.r === 'a').length, files: x.b.files.length, foot: c.lib.sample, agent: x.b.source.agent })}</section>

<section class="web panel" id="web"><div class="words"><h2>${c.web}</h2><p>${c.webLead}</p><button type="button" class="btn line small" data-copy="${esc(c.askText)}">${icon('copy')}${c.ask}</button></div>
<form class="paste" data-text="${J({ making: c.making, made: c.made, big: c.tooBig, empty: c.empty, make: c.make })}"><label for="paste-title">${c.title}</label><input id="paste-title" name="title" type="text" maxlength="80" placeholder="${esc(c.titleHint)}" autocomplete="off"><label for="paste-text">${c.text}</label><textarea id="paste-text" name="text" rows="7" placeholder="${esc(c.textHint)}"></textarea><div class="row"><button type="submit" class="btn">${c.make}</button><output></output></div></form></section>

<section class="trust">${c.trust.map((t, i) => `<div>${icon(['clock', 'lock', 'shield'][i])}<h3>${t[0]}</h3><p>${t[1]}</p></div>`).join('')}</section>
</main><footer><div class="signoff">${svg('@CODE2GO', { width: 1340, h: 268, s: 15, gain: [1.2, 0.78, 1, 1.5, 1, 1.1], cls: 'live', label: 'Code2go' })}</div><p><a href="/v1">${c.old}</a></p></footer>`
  })
}
function projectCard({ c, href, title, cover, talk, files, foot, agent }) {
  return `<a class="project" href="${href}"><span class="cover">${cover}</span><span class="meta"><b>${esc(title)}</b><span>${sign('talk')}${talk} ${c.lib.talk}</span><span>${sign('box')}${files} ${c.lib.files}</span><small>${esc(agent)} · ${esc(foot)}</small><em>${c.lib.open}${icon('arrow')}</em></span></a>`
}

// ---------------------------------------------------------------- the library: filled in by the browser, from its own list
export function projects({ lang, origin, example, v, account }) {
  const c = COPY[lang], l = c.lib, x = example, cmd = installLine(origin, lang)
  return shell({
    lang, v, account, cls: 'lib', here: 'projects', title: `${l.title} · Code2go`, desc: l.lead, robots: true, example: x.id, body: `<main data-lib="${J({ l, a: c.acc, lang, in: !!account?.me })}">
<section class="libhead"><div><h1>${l.title}</h1><p>${l.lead}</p></div><button type="button" class="btn hot" data-dialog="add">${icon('plus')}${l.newOne}</button></section>
${account?.me ? '<nav class="spaces" aria-label="spaces"></nav><section class="team panel" hidden></section>' : ''}
<section class="rowof mine" hidden><h2>${icon('up')}${l.mine}</h2><div class="cards"></div></section>
<section class="rowof got" hidden><h2>${icon('down')}${l.got}</h2><div class="cards"></div></section>
<section class="rowof place" hidden><div class="cards"></div></section>
<section class="none panel"><div>${icon('laptop')}<h2>${l.none}</h2><p>${l.noneText}</p><div class="cmd"><code>~/.code2go/bin/code2go projects</code><button type="button" class="btn small" data-copy="~/.code2go/bin/code2go projects">${icon('copy')}${c.copy}</button></div></div></section>
<section class="rowof sample"><h2>${icon('box')}${l.sample}</h2><div class="cards">${projectCard({ c, href: `/c/${x.id}`, title: x.b.title, cover: `<img src="/c/${x.id}/p/${x.b.files[0].id}" alt="">`, talk: x.b.log.filter((e) => e.r === 'u' || e.r === 'a').length, files: x.b.files.length, foot: l.sample, agent: x.b.source.agent })}<button type="button" class="project new" data-dialog="add"><span class="cover">${icon('plus')}</span><span class="meta"><b>${l.newOne}</b><small>${l.newNote}</small></span></button></div></section>
${account?.me ? '' : `<p class="dim local">${icon('lock')}${l.local}</p>`}</main>
<dialog class="sheet small" id="ask"><button type="button" class="x" data-close>${c.close}</button><div class="body"></div></dialog>
<dialog class="sheet" id="add"><button type="button" class="x" data-close>${c.close}</button><h2>${l.newOne}</h2><div class="two"><div class="panel flat">${icon('chat')}<h3>${l.how1}</h3><p>${l.how1Text}</p><p class="b me tag">@code2go</p><p class="dim">${l.first}</p><div class="cmd"><code>${esc(cmd)}</code><button type="button" class="btn small" data-copy="${esc(cmd)}">${icon('copy')}${c.copy}</button></div></div><div class="panel flat">${icon('copy')}<h3>${l.how2}</h3><p>${l.how2Text}</p><a class="btn line" href="/#web">${l.how2Go}</a></div></div></dialog>`
  })
}

// ---------------------------------------------------------------- one project
/** The whole job on one line: words rise above it, files hang below where they were last touched. */
function overview(b, v, more) {
  const W = 1240, base = 74, n = b.log.length, at = new Map(), x = (i) => 8 + (i / Math.max(1, n - 1)) * (W - 16); let turn = 0
  const up = [], small = [], bad = []
  b.log.forEach((e, i) => {
    const X = x(i).toFixed(1)
    if (e.r === 'u') { turn = e.n; at.set(`U${e.n}`, i); up.push(`<a href="#U${e.n}"><path class="hit" d="M${X} 4V${base}"/><path class="u" d="M${X} ${base}v${-(16 + 50 * Math.min(1, Math.sqrt(e.x.length / 1600))).toFixed(1)}"/><title>${v.user}: ${esc(e.x.slice(0, 120))}</title></a>`) }
    else if (e.r === 'a') up.push(`<path class="a" d="M${X} ${base}v${-(5 + 36 * Math.min(1, Math.sqrt(e.x.length / 6000))).toFixed(1)}"/>`)
    else if (e.r === 's') { at.set(e.id, i); (e.ok ? small : bad).push(`M${X} ${base}v${e.ok ? 4 : 9}`) }
  })
  const lanes = [], drops = b.files.filter((f) => !f.pasted).map((f) => ({ f, i: at.get(f.refs.at(-1)) ?? n - 1 })).sort((p, q) => p.i - q.i).map(({ f, i }) => {
    const s = Math.max(8, Math.min(24, 2.1 * Math.log2(Math.max(2, (f.size || 1000) / 900)))), X = Math.min(W - s / 2 - 2, Math.max(s / 2 + 2, x(i))); let k = lanes.findIndex((e) => e < X - s / 2 - 3); if (k < 0) { k = lanes.length; lanes.push(0) } lanes[k] = X + s / 2
    const y = base + 16 + k * 28
    return { y: y + s, h: `<a href="#${f.id}"><path class="hang" d="M${X.toFixed(1)} ${base}V${y}"/><rect class="${near(b, f, more) ? 'full' : 'none'}" x="${(X - s / 2).toFixed(1)}" y="${y}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="2.5"/><title>${esc(f.name)}</title></a>` }
  })
  const H = Math.max(base + 24, ...drops.map((d) => d.y)) + 6
  return `<div class="scroll"><svg class="map" viewBox="0 0 ${W} ${H.toFixed(0)}" aria-hidden="true"><path class="base" d="M0 ${base}H${W}"/><path class="s" d="${small.join('')}"/><path class="bad" d="${bad.join('')}"/>${drops.map((d) => d.h).join('')}${up.join('')}</svg></div>`
}
/** Whether a file can be opened from here: it came along, sits on a shared drive, or its owner sent it. */
const near = (b, f, more) => f.text != null || f.share || f.pasted || more[f.id]?.given || more[f.id]?.placed
function whereabouts(b, f, v, more) {
  const h = v.here, m = { m: b.machine.name }
  if (f.pasted) return ['image', h.pasted]
  if (more[f.id]?.given) return ['down', h.got]
  if (f.text != null) return ['check', h.full]
  if (f.share || more[f.id]?.placed) return ['server', h.shared]
  if (f.gone) return ['clock', h.gone]
  return ['laptop', fill(b.previews[f.id] ? h.card : h.none, m)]
}
const address = (x, v) => x.kind === 'link' ? `${v.linked}<br><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.url.replace(/^https?:\/\//, '').slice(0, 70))}</a>` : `<b>${esc(shareName(x))}</b><br><button type="button" class="path" data-copy="${esc(x.url || x.rel)}">${esc(x.rel)}</button><br>${v.sharedNote}`
function asset(b, f, lang, v, base, more) {
  const k = f.card, ext = (f.name.match(/\.([A-Za-z0-9]{1,6})$/)?.[1] || 'FILE').toUpperCase(), [wi, wt] = whereabouts(b, f, v, more), here = near(b, f, more)
  const face = b.previews[f.id] ? `<img src="${base}/p/${f.id}" alt="" loading="lazy" decoding="async">` : `<span class="ext">${svg(ext, { width: 260, h: 74, s: 6, gain: [...ext].map((_, i) => (i === ext.length - 2 ? 1.5 : 1)), label: ext })}</span>`
  return `<button type="button" class="asset ${here ? 'here' : 'away'}" id="${f.id}" data-more="${f.id}" data-state="${k?.state || 'none'}" data-kind="${f.kind}"><span class="face">${face}<span class="kind">${kindIcon(f.kind)}${KIND[lang][f.kind]}</span>${k ? `<span class="state ${k.state}">${STATE[lang][k.state]}</span>` : ''}</span><b>${esc(f.name)}</b>${k?.what || f.hint ? `<span class="what">${esc(k?.what || f.hint)}</span>` : ''}<small>${icon(wi)}${esc(wt)}</small></button>`
}
function details(b, f, lang, v, base, more) {
  const k = f.card, got = more[f.id]?.given, share = more[f.id]?.placed || f.share, body = f.text != null ? f.text : f.facts, row = (t, h) => h ? `<dt>${t}</dt><dd>${h}</dd>` : ''
  const cut = f.path ? f.path.lastIndexOf('/') + 1 : 0, last = f.refs.at(-1)
  return `<template id="more-${f.id}"><header><span class="kind">${kindIcon(f.kind)}${KIND[lang][f.kind]}</span>${k ? `<span class="state ${k.state}">${STATE[lang][k.state]}${k.by ? ` → ${/^[FI]\d+$/.test(k.by) ? `<a href="#${k.by}" data-more="${k.by}">${esc(b.files.find((q) => q.id === k.by)?.name || k.by)}</a>` : esc(k.by)}` : ''}</span>` : ''}<h3>${esc(f.name)}</h3>${k?.what ? `<p>${esc(k.what)}</p>` : ''}</header>${b.previews[f.id] ? `<a class="big" href="${base}/p/${f.id}" target="_blank"><img src="${base}/p/${f.id}" alt="${esc(k?.what || f.name)}"></a>` : ''}
<div class="row">${got ? `<a class="btn" href="${base}/o/${f.id}">${icon('down')}${v.get}${got.ok ? '' : ` (${v.differs})`}</a>` : !near(b, f, more) && !f.gone ? `<button type="button" class="btn hot" data-ask="${f.id}" data-name="${esc(f.name)}" data-size="${size(f.size)}">${icon('up')}${v.ask}</button>` : ''}${last ? `<a class="btn line" href="#${last}" data-spot>${icon('pin')}${v.spot}</a>` : ''}</div>
<dl>${row(v.key, k?.key?.length ? `<ul>${k.key.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')}${row(v.need, k?.fetch ? esc(k.fetch) : '')}${row(v.at, f.pasted ? `${v.here.pasted} ${esc(f.refs[0] || '')}` : share ? address(share, v) : `${esc(b.machine.name)}${f.drive ? `, ${f.drive.external ? v.ext : v.drive} ${esc(f.drive.name)}` : ''}<br><button type="button" class="path" data-copy="${esc(f.path)}">${esc(f.path.slice(0, cut))}<b>${esc(f.path.slice(cut))}</b></button>${f.changed ? `<br><i>${v.changed}</i>` : ''}`)}${row(v.size, f.size == null ? '' : size(f.size))}${row(v.copies, (f.copies || []).map((x) => `<button type="button" class="path" data-copy="${esc(x)}">${esc(x)}</button>`).join('<br>'))}</dl>
${body ? `<h4>${f.text != null ? v.full : v.facts}</h4><pre>${esc(body)}</pre>` : ''}</template>`
}
function talk(b, v) {
  const out = []; let hold = [], who = ''
  const uses = new Map(); for (const f of b.files) for (const r of f.refs) uses.set(r, [...(uses.get(r) || []), f])
  const chips = (list) => list.length ? `<p class="used">${[...new Set(list)].slice(0, 6).map((f) => `<button type="button" data-more="${f.id}">${kindIcon(f.kind)}${esc(f.name)}</button>`).join('')}</p>` : ''
  const flush = () => { if (!hold.length) return; const bad = hold.filter((e) => !e.ok).length; out.push(`<details class="did"><summary>${icon('steps')}${fill(v.did, { n: hold.length })}${bad ? `<span>${fill(v.bad, { n: bad })}</span>` : ''}</summary>${hold.map((e) => `<button type="button" data-step="${e.id}" id="${e.id}"${e.ok ? '' : ' class="bad"'}><b>${esc(e.k)}</b> ${esc(e.x)}</button>`).join('')}</details>${chips(hold.flatMap((e) => uses.get(e.id) || []))}`); hold = [] }
  for (const e of b.log) {
    if (e.r === 's') { hold.push(e); continue }
    flush()
    if (e.r === 'c') { out.push(`<p class="compact">${v.compact}</p>`); continue }
    const me = e.r === 'u', name = me ? b.owner.name || v.user : b.source.agent || v.agent
    out.push(`${me ? `<p class="who r" id="U${e.n}">${esc(name)}</p>` : who !== 'a' ? `<p class="who">${esc(name)}</p>` : ''}<div class="b ${me ? 'me' : 'it'} md">${md(e.x)}</div>${me ? chips(uses.get(`U${e.n}`) || []) : ''}`); who = e.r
  }
  flush(); return out.join('\n')
}
export function viewer({ b, id, origin, lang, expires, extras = {}, example, v: ver, account }) {
  const c = COPY[lang], v = c.v, base = `/c/${id}`, url = `${origin}${base}`, day = new Date(expires).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', { month: 'long', day: 'numeric' })
  const states = ['current', 'spare', 'source', 'old', 'temp'].filter((s) => b.files.some((f) => f.card?.state === s)), later = Object.entries(extras).filter(([k]) => /^X/.test(k)), paste = b.kind === 'paste', msgs = b.log.filter((e) => e.r === 'u' || e.r === 'a').length
  const say = lang === 'zh' ? `@code2go ${url}\n\n（没有装 Code2go 的话，直接读这个链接：${url}.md ，然后接着做。）` : `@code2go ${url}\n\n(If Code2go is not installed, read ${url}.md and carry on from there.)`
  return shell({
    lang, v: ver, account, cls: `proj${b.files.length ? '' : ' solo'}`, robots: !example, title: b.title, desc: c.desc, head: `<link rel="alternate" type="text/markdown" href="${url}.md">`, here: example ? 'example' : '', body: `<main data-cap="${J({ id, url, title: b.title, owner: b.owner, machine: b.machine.name, example: !!example, t: v })}">
<section class="head"><div class="intro"><p class="crumb"><a href="/projects">${icon('grid')}${v.crumb}</a></p><h1>${esc(b.title)}</h1><p class="chips"><span>${icon('chat')}${esc(b.source.agent || '')}</span>${b.machine.name ? `<span>${icon('laptop')}${esc(b.machine.name)}</span>` : ''}<span>${icon('clock')}${example ? v.forever : fill(v.expires, { d: day })}</span></p>
${b.brief || !paste ? `<div class="panel brief" id="brief"><h2>${v.brief}<small>${v.briefHint}</small></h2><div class="md">${b.brief ? md(b.brief, 3) : `<p class="dim">${v.noBrief}</p>`}${b.note ? `<p class="note"><span>${v.note}</span><br>${esc(b.note)}</p>` : ''}</div><button type="button" class="fold" data-more-text="${v.more}" data-less-text="${v.less}" hidden>${v.more}</button></div>` : ''}</div>
<aside class="share"><i class="sun"></i><div class="glass"><h2>${sign('link')}${v.share}</h2><p>${v.shareLead}</p><button type="button" class="url" data-copy="${esc(url)}" title="${v.linkOnly}">${esc(url.replace(/^https?:\/\//, ''))}</button><button type="button" class="btn hot full" data-copy="${esc(say)}" data-done="${esc(v.done)}">${icon('copy')}${v.toAgent}</button><button type="button" class="btn line full" data-copy="${esc(url)}">${v.linkOnly}</button>${account?.me && !example ? `<div class="putin" data-a="${J(c.acc)}" hidden><label for="putin">${c.acc.putIn}</label><select id="putin"></select><output></output></div>` : ''}<p class="dim">${v.who}<br><a href="${base}.md">${v.asAgent}</a></p>${b.stats.stay && b.files.length ? `<p class="weight"><i style="--r:${Math.max(3, Math.min(34, 60 * Math.sqrt(b.stats.sent / Math.max(b.stats.stay, b.stats.sent)))).toFixed(1)}px"></i><span>${esc(fill(v.sizes, { a: size(b.stats.sent), b: size(b.stats.stay), m: b.machine.name }))}</span></p>` : ''}</div></aside></section>
${b.stats.steps || b.files.length > 1 ? `<section class="panel whole"><h2>${v.map}<small>${v.mapHint}</small></h2><div class="lanes"><span>${icon('chat')}${v.talk}</span><span>${icon('box')}${v.files}</span></div>${overview(b, v, extras)}</section>` : ''}
${b.files.length ? `<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-tab="talk">${sign('talk')}${v.talk}</button><button type="button" role="tab" aria-selected="false" data-tab="files">${sign('box')}${v.files} ${b.files.length}</button></div>` : ''}
<section class="work"><div class="pane chat" id="talk"><header>${sign('talk')}<h2>${v.talk}</h2><small>${fill(v.talkHint, { n: num(msgs) })}</small></header><div class="in">${talk(b, v)}</div></div>
${b.files.length ? `<div class="pane assets" id="files"><header>${sign('box')}<h2>${v.files}</h2><small>${fill(v.filesHint, { n: b.files.length })}</small>${states.length > 1 ? `<div class="filter" role="group">${['', ...states].map((s, i) => `<button type="button" data-filter="${s}" aria-pressed="${!i}">${s ? STATE[lang][s] : v.all}</button>`).join('')}</div>` : ''}</header><div class="in"><p class="legend"><span class="solid"></span>${v.solid}<span class="dash"></span>${v.dashed}</p><div class="grid">${b.files.map((f) => asset(b, f, lang, v, base, extras)).join('')}</div>${later.length ? `<h3 class="sub">${v.later}</h3>${later.map(([k, x]) => `<p class="late">${x.given ? `<a href="${base}/o/${k}">${icon('down')}${esc(x.given.name)}</a> ${size(x.given.bytes)}` : address(x.placed, v)}</p>`).join('')}` : ''}${b.folders.length ? `<details class="rest"><summary>${v.rest}<span>${b.folders.length}</span></summary><table><tbody>${b.folders.map((d) => `<tr><td>${esc(d.path)}</td><td>${num(d.count)}</td><td>${size(d.bytes)}</td></tr>`).join('')}</tbody></table></details>` : ''}</div>${b.files.map((f) => details(b, f, lang, v, base, extras)).join('')}</div>` : ''}</section>
${b.subs.length ? `<section class="panel subs"><h2>${v.subs}<small>${b.subs.length}</small></h2>${b.subs.map((s) => `<details><summary>${esc(s.name)}<span>${num(s.steps)} ${v.steps}</span></summary><h4>${v.tmo}</h4><div class="md">${md(s.task)}</div><h4>${v.rep}</h4><div class="md">${md(s.report)}</div></details>`).join('')}</section>` : ''}
</main>
<dialog class="sheet side" id="reader"><button type="button" class="x" data-close>${c.close}</button><div class="body"></div></dialog>
<dialog class="sheet small" id="asker"><button type="button" class="x" data-close>${c.close}</button><form class="one"><h3>${v.askTitle}</h3><p class="it-is"></p><p class="dim">${v.askLead}</p><label for="ask-who">${v.whoYou}</label><input id="ask-who" type="text" maxlength="160" placeholder="${esc(v.whoHint)}" autocomplete="name"><label for="ask-why">${v.why}</label><textarea id="ask-why" rows="3" maxlength="500"></textarea><div class="row"><button type="submit" class="btn hot">${v.make}</button><output></output></div></form><div class="two-step" hidden><h3></h3><p class="dim">${v.readyNote}</p><pre class="msg"></pre><button type="button" class="btn hot full" data-msg>${icon('copy')}${v.copyMsg}</button><div class="row"><button type="button" class="btn line" data-page>${v.copyPage}</button><a class="btn line" data-mail>${v.mail}</a></div></div></dialog>`
  })
}

// ---------------------------------------------------------------- the page an owner opens when someone needs a file
export function request({ a, b, f, id, origin, lang, v: ver }) {
  const c = COPY[lang], v = c.v, t = v.r, url = `${origin}/c/${id}`, page = `${url}/r/${a.rid}`, name = f?.name || a.want.replace(/^.*\//, ''), big = f && f.size > 25e6, open = a.state === 'waiting', path = f?.path || (/^[/~]/.test(a.want || '') ? a.want : ''), cut = path.lastIndexOf('/') + 1, who = a.from || t.someone
  const cmd = `~/.code2go/bin/code2go give ${page}`, paste = (k) => `<form class="addr"><label for="addr-${k}">${t.addr}</label><div class="join"><input id="addr-${k}" name="addr" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(t.addrHint)}"><button type="submit" class="btn">${t.done}</button></div></form>`
  return shell({
    lang, v: ver, cls: 'req', robots: true, title: fill(t.wants, { w: who }), desc: name, head: `<link rel="alternate" type="text/markdown" href="${page}.md">`, body: `<main data-req="${J({ api: `/api/capsules/${id}/requests/${a.rid}`, t })}"><i class="sun"></i><section class="glass slip">
<h1>${fill(t.wants, { w: `<span>${esc(who)}</span>` }).replace(/(<\/span>)\s*(.+)$/, '$1 <span>$2</span>')}</h1>
<div class="file">${f && b.previews[f.id] ? `<img src="/c/${id}/p/${f.id}" alt="">` : `<span class="doc">${kindIcon(f?.kind || 'text')}</span>`}<div><b>${esc(name)}</b><small>${f ? `${KIND[lang][f.kind]} · ${size(f.size)} · ` : ''}${t.about} <a href="/c/${id}${f ? `#${f.id}` : ''}">${esc(b.title)}</a></small>${path ? `<small>${f ? `${t.yours}${f.drive ? `, ${f.drive.external ? v.ext : v.drive} ${esc(f.drive.name)}` : ''}` : t.unlisted}</small><button type="button" class="path" data-copy="${esc(path)}">${esc(path.slice(0, cut))}<b>${esc(path.slice(cut))}</b></button>` : `<small>${t.unlisted} ${esc(b.source.cwd)}</small>`}</div></div>
${a.note ? `<p class="b it why"><small>${t.because}</small>${esc(a.note)}</p>` : ''}
<p class="result" role="status"${open ? ' hidden' : ''}>${open ? '' : a.state === 'declined' ? t.nope : t.thanks}</p>
<div class="ways"${open ? '' : ' hidden'}>${big ? `<p>${fill(t.big, { s: size(f.size) })}</p>` : `<label class="dropzone" for="pick"><input id="pick" type="file"><span class="bar" aria-hidden="true"></span>${icon('up')}<b class="mouse">${t.drop}</b><span class="mouse">${t.pick}</span><b class="touch">${t.tap}</b><small>${t.check}</small></label>`}
<details${big ? ' open' : ''}><summary>${t.other}</summary>${b.drop ? `<h3>${esc(fill(t.put, { n: b.drop.name }))}</h3><p>${t.putNote}</p>${b.drop.url ? `<p><button type="button" class="path" data-copy="${esc(b.drop.url)}">${esc(b.drop.url)}</button></p>` : ''}${b.drop.drive || b.drop.url ? `<a class="btn line" href="${esc(b.drop.drive || b.drop.url)}" target="_blank" rel="noopener noreferrer">${t.openIt}</a>` : ''}` : `<h3>${t.elsewhere}</h3><p>${t.elseNote}</p>`}${paste(1)}<h3>${t.cmd}</h3><div class="cmd"><code>${esc(cmd)}</code><button type="button" class="btn small" data-copy="${esc(cmd)}">${icon('copy')}${c.copy}</button></div></details>
<button type="button" class="quiet" data-decline>${t.no}</button></div></section></main>`
  })
}
// ---------------------------------------------------------------- the front door: signing in, joining, letting a terminal in
const NAMES = { google: 'Google', github: 'GitHub', azure: 'Microsoft', apple: 'Apple', slack_oidc: 'Slack' }
export function door({ lang, origin, v, account, ways, invite, device, next }) {
  const c = COPY[lang], a = c.acc, me = account.me, org = invite && !invite.dead ? (lang === 'zh' ? `「${invite.org}」` : invite.org) : '', team = invite?.team ? (lang === 'zh' ? `「${invite.team}」` : invite.team) : ''
  const title = invite ? (invite.dead ? a.dead : team ? fill(a.joinTeam, { o: org, t: team }) : fill(a.join, { o: org })) : device ? a.device : a.title
  const form = !account.on ? `<p>${a.off}</p><a class="btn" href="/">${c.home}</a>` : `${ways.filter((w) => NAMES[w]).map((w) => `<a class="btn line full" href="/api/login/${w}">${fill(a.with, { p: NAMES[w] })}</a>`).join('')}${ways.some((w) => NAMES[w]) && ways.includes('email') ? `<p class="or"><span>${a.or}</span></p>` : ''}${ways.includes('email') ? `<form class="mail"><label for="mail">${a.email}</label><input id="mail" name="email" type="email" required autocomplete="email" placeholder="${esc(a.emailHint)}"><button type="submit" class="btn hot full">${a.send}</button><output></output></form><form class="code" hidden><p class="sent"></p><label for="code">${a.code}</label><input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10"><button type="submit" class="btn hot full">${a.enter}</button><button type="button" class="quiet" data-again>${a.again}</button><output></output></form>` : ''}`
  return shell({
    lang, v, account, cls: 'req door', robots: true, title: `${title} · Code2go`, desc: c.desc, body: `<main data-door="${J({ a, in: !!me, code: invite?.code || '', device, next: /^\/[\w/-]*$/.test(next) ? next : '' })}"><i class="plate talk"></i><i class="sun"></i><i class="plate box"></i><section class="glass slip"><h1>${esc(title)}</h1>
${invite?.dead ? `<p>${a.deadText}</p><a class="btn" href="/">${c.home}</a>` : invite ? `<p>${esc(fill(a.invited, { n: invite.by }))}</p>${me ? `<button type="button" class="btn hot full" data-join>${a.joinGo}</button><output></output>` : `<p class="dim">${a.joinFirst}</p>${form}`}` : device && me ? `<p>${a.deviceLead}</p><p class="big-code">${esc(device)}</p><button type="button" class="btn hot full" data-allow>${a.deviceGo}</button><output></output>` : me ? `<p>${esc(me.email)}</p><a class="btn" href="/projects">${c.nav.projects}</a>` : `<p>${a.lead}</p>${form}`}</section></main>`
  })
}
export function gone({ lang, v }) { const c = COPY[lang]; return shell({ lang, v, robots: true, cls: 'gone', title: c.goneTitle, desc: c.goneText, body: `<main><section class="panel"><div>${svg('404', { width: 400, h: 110, s: 8, gain: [1, 2, 1], cls: 'live', label: '404' })}</div><h1>${c.goneTitle}</h1><p>${c.goneText}</p><a class="btn" href="/">${c.home}</a></section></main>` }) }
