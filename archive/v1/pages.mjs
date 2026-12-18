import { svg } from '../public/type.js'
import { md, esc } from './md.mjs'
import { size, num, STATE, KIND, owner, shareName } from './text.mjs'

// Three real hand-offs, measured with the tool itself. Only sizes and counts; nothing from their content.
export const MEASURED = [
  { steps: 873, files: 1140, stay: 13_625_005_521, sent: 1_422_864 },
  { steps: 492, files: 154, stay: 224_467_589, sent: 346_878 },
  { steps: 598, files: 188, stay: 117_422_085, sent: 915_125 }
]

const COPY = {
  zh: {
    tag: 'Code2go：把一段对话交给另一个 agent', desc: '在任何 agent 里 @ 一下，得到一个链接。另一个 agent 打开它，接着做。',
    find: '打开链接', other: 'EN', otherLang: 'en', say: '在对话里 @ 一下，得到一个链接。<br>另一个 agent 打开它，接着做。', copy: '复制', copied: '已复制',
    runs: 'Claude Code、Codex，macOS 和 Linux。', see: '看一个例子',
    scale: ['过去的', '留下的'], scaleLead: '一段对话常常牵着几个 GB 的文件。<br>过去的只有文字、索引和小预览，原件留在原处。', scaleNote: '面积按真实比例。三段真实的工作，数字来自工具自己的测量。', steps: '步', files: '个文件', sent: '过去', stay: '留下',
    near: '四种距离',
    rows: [
      ['同一台电脑', '只给路径。', '另一个 agent 直接打开原来的文件和对话记录，什么都不复制。', '0', '不上传'],
      ['同一个服务器', '只给共用地址。', '文件本来就在团队的服务器或 Google 共享云端硬盘上，索引写的就是那个地址。对方连着同一个盘，直接打开。', '0', '不上传'],
      ['另一台电脑', '文字全部过去，文件变成索引。', '对话一字不落。每个文件一张索引卡：是什么、关键数字、在谁的哪台电脑、哪块硬盘、哪个路径。图片、PDF、视频和 3D 各配一张小预览。', '5MB', '上限'],
      ['原件', '向主人要。', '真的缺了它就做不下去时，才去要那一个。主人收到一个网页，把文件拖进去，或放进共用文件夹，就到了。几个 GB 的视频和旧版，默认不去要。', '25MB', '上限']
    ],
    how: '怎么用', howRows: [['交出去', '@code2go', '在对话里说。agent 会写好交接说明和索引卡，给你一个链接。'], ['只在本机', '@code2go local', '不上传，同一台电脑上的 agent 都能接。'], ['接过来', '@code2go 链接', '在另一个 agent 里说。没装工具的 agent 直接读链接也可以。']],
    example: '例子', exampleLead: '这段对话是虚构的，文件和预览都由工具真实生成。', openExample: '打开这个例子',
    web: '从网页聊天交出去', webLead: 'ChatGPT、Claude 等网页聊天不让外部工具读取整段对话。把文字复制过来，同样得到一个链接。', title: '标题', titleHint: '这是一件什么事', text: '对话或交接说明', textHint: '把文字贴在这里', ask: '先让它写一份交接说明', askText: '请把我们这段对话写成一份交接说明，给一个完全没看过这段对话的 agent 接着做。依次写：目标；我的硬性要求（后来改过的写明现在以哪个为准）；做到哪一步、当前有效的是哪一版；关键决定和理由；试过但放弃的路；还没解决的；我接下来最可能要什么。数字、尺寸、链接原样保留，拿不准的写“未确认”。', make: '生成链接', making: '正在生成', made: '链接好了，7 天后过期', openIt: '打开', tooBig: '文字超过 5 MB，请删减后再试', empty: '先贴一段文字', openLabel: 'Code2go 链接', openBtn: '打开', badLink: '这不像一个 Code2go 链接',
    foot: ['链接 7 天后过期，随时可以撤回。', '认得出的密钥和密码会自动去掉，但不保证全部认出，所以别把密码写进对话。', '服务器上只存密文，钥匙就是链接本身。拿到链接的人都能读，请只发给要接手的人。'],
    goneTitle: '这个链接打不开了', goneText: '它可能已经过期，被主人撤回，或者少复制了几个字符。', home: '回到首页',
    v: { from: '来自', expires: '过期', go: '复制给我的 agent', goDone: '已复制，去另一个 agent 里粘贴', brief: '交接说明', files: '文件', talk: '对话', note: '交出时特别说', of: '过去 {a}，留下 {b}', noBrief: '没有写交接说明，请直接看对话。', legend: ['用户', '助手', '步骤', '全文随链接，或能直接打开', '卡片和预览', '只有卡片，原件在原处'], all: '全部', grid: '图', list: '表', key: '关键内容', need: '何时要原件', at: '在', ext: '外接硬盘', drive: '硬盘', gone: '交接时已不在', changed: '会话用过之后又改过', copies: '同样的文件还在', read: '读全文', facts: '抽出的内容', ask: '向主人索取', get: '下载原件', rest: '其余文件，按文件夹', steps: '步', failed: '失败', out: '输出', excerpt: '摘录，完整输出 {n} 字符留在原处', compact: '这里发生过一次上下文压缩', subs: '子 agent', tmo: '任务', rep: '报告', pasted: '直接贴进对话', people: '条用户消息', words: '字', asAgent: '给 agent 读的版本', top: '回到开头', askTitle: '向 {o} 索取', askLead: '原件在「{m}」上。请只索取真的缺了就做不下去的文件。主人会收到一个网页，把文件拖进去就行。', who: '你是谁', whoHint: '名字或邮箱', why: '为什么需要', mail: '写信给主人', leave: '生成请求页', left: '请求页好了，把这个地址发给主人：', later: '后来补上的文件', shared: '共用盘', sharedNote: '连着这个盘就能直接打开', differs: '和交接时不一样', linked: '主人放在这里',
      r: { wants: '{w} 需要你的一个文件', someone: '接手的人', because: '原因', yours: '它在你的电脑上', unlisted: '它没有登记，需要你找一下。可能在这里', drop: '把文件拖到这里', pick: '或者点一下选择', check: '会和交接时的指纹核对。上限 25 MB。', big: '它有 {s}，太大了，请放进共用文件夹或云盘，再贴上地址。', put: '放进 {n}', putNote: '放好后，把文件的地址贴在下面。', openIt: '打开文件夹', elsewhere: '放在别处', elseNote: '服务器、Google Drive 或任何对方能打开的地方。贴上地址就行。', addr: '文件的地址', addrHint: 'https://… 或 smb://…', done: '放好了', cmd: '装了 Code2go 的话，也可以运行', no: '不给', nope: '已谢绝。对方会看到。', sending: '正在传', ok: '收到了，和交接时完全一致', differ: '收到了。它和交接时不一样，对方会看到提醒', placed: '记下了，对方可以去取了', thanks: '这个请求已经处理过了', about: '来自这段对话', badAddr: '地址要以 https:// 或 smb:// 开头' }, close: '关闭', noMail: '主人没有留联系方式，请自己把请求页的地址发给对方。', mailSub: '想要一个文件：{f}', mailBody: '你好 {o}，\n\n我在接手「{t}」，需要这个文件的原件：\n\n{i} {f}（{s}）\n位置：{w}\n指纹：{h}\n\n原因：{y}\n\n请打开这个网页，把文件拖进去就可以：\n{p}\n' }
  },
  en: {
    tag: 'Code2go: hand a conversation to another agent', desc: 'Tag it in any agent and get a link. Another agent opens the link and carries on.',
    find: 'open a link', other: '中', otherLang: 'zh', say: 'Tag it in a conversation and get a link.<br>Another agent opens the link and carries on.', copy: 'Copy', copied: 'Copied',
    runs: 'Claude Code and Codex, on macOS and Linux.', see: 'See an example',
    scale: ['Sent', 'Stays'], scaleLead: 'One conversation often drags gigabytes of files behind it.<br>Only the words, an index and small previews travel. The originals stay put.', scaleNote: 'Areas are true to scale. Three real pieces of work, measured by the tool itself.', steps: 'steps', files: 'files', sent: 'sent', stay: 'stays',
    near: 'Four distances',
    rows: [
      ['Same computer', 'Paths only.', 'The next agent opens the original files and transcript where they are. Nothing is copied.', '0', 'uploaded'],
      ['Same server', 'The shared address.', 'When a file already sits on the team’s server or a Google shared drive, the index gives that address. Anyone connected to the same drive opens it directly.', '0', 'uploaded'],
      ['Another computer', 'Every word travels. Files become an index.', 'The conversation goes in full. Each file gets a card: what it is, the numbers that matter, whose computer, which drive, which path. Images, PDFs, videos and 3D files get one small preview.', '5MB', 'at most'],
      ['The original', 'Ask its owner.', 'Asked for only when the work cannot go on without it. The owner gets a web page, drops the file in or puts it on the shared drive, and it arrives. Huge videos and old versions are left alone.', '25MB', 'at most']
    ],
    how: 'How to use it', howRows: [['Hand over', '@code2go', 'Say it in the conversation. The agent writes the brief and the cards, then gives you a link.'], ['This computer only', '@code2go local', 'Nothing is uploaded. Any agent on the same computer can pick it up.'], ['Pick up', '@code2go link', 'Say it in the other agent. An agent without the tool can simply read the link.']],
    example: 'Example', exampleLead: 'The conversation is invented. Its files and previews were made by the tool for real.', openExample: 'Open this example',
    web: 'From a web chat', webLead: 'ChatGPT, Claude and other web chats do not let outside tools read a whole conversation. Copy the text in and you get the same kind of link.', title: 'Title', titleHint: 'What is the job', text: 'Conversation or brief', textHint: 'Paste the text here', ask: 'Have it write a brief first', askText: 'Write a hand-off brief of this conversation for an agent that has never seen it. In this order: the goal; my hard requirements (where one changed, say which holds now); how far we got and which version is current; key decisions and why; what we tried and dropped; what is still open; what I will most likely want next. Keep numbers, dimensions and links exactly as they are, and mark anything uncertain as unconfirmed.', make: 'Make the link', making: 'Making it', made: 'Here it is. It expires in 7 days', openIt: 'Open', tooBig: 'That is over 5 MB of text. Trim it and try again', empty: 'Paste some text first', openLabel: 'Code2go link', openBtn: 'Open', badLink: 'That does not look like a Code2go link',
    foot: ['Links expire after 7 days. You can take one back at any time.', 'Keys and passwords the tool recognises are removed automatically. It cannot catch every one, so keep passwords out of conversations.', 'The server holds only ciphertext, and the link is the key. Anyone with the link can read it, so send it only to whoever is picking up the work.'],
    goneTitle: 'This link no longer opens', goneText: 'It may have expired, been taken back by its owner, or lost a few characters when it was copied.', home: 'Go to the home page',
    v: { from: 'From', expires: 'expires', go: 'Copy for my agent', goDone: 'Copied. Paste it into the other agent', brief: 'Brief', files: 'Files', talk: 'Conversation', note: 'Added when handing over', of: '{a} sent, {b} stays', noBrief: 'No brief was written. Read the conversation.', legend: ['user', 'agent', 'step', 'travels in full, or opens directly', 'card and preview', 'card only, original stays'], all: 'All', grid: 'Grid', list: 'List', key: 'Key facts', need: 'When you need the original', at: 'On', ext: 'external drive', drive: 'drive', gone: 'already gone at hand-off', changed: 'changed after this session used it', copies: 'The same file is also at', read: 'Read it', facts: 'Extracted', ask: 'Ask the owner', get: 'Download the original', rest: 'Everything else, by folder', steps: 'steps', failed: 'failed', out: 'output', excerpt: 'Excerpt. The full {n} characters stay with the owner', compact: 'Context was compacted here', subs: 'Sub-agents', tmo: 'Task', rep: 'Report', pasted: 'pasted into the chat', people: 'user messages', words: 'characters', asAgent: 'Version for agents', top: 'Back to the top', askTitle: 'Ask {o}', askLead: 'The original is on "{m}". Please ask only for what the work cannot go on without. The owner gets a web page and drops the file in.', who: 'Who you are', whoHint: 'Name or email', why: 'Why you need it', mail: 'Email the owner', leave: 'Make a request page', left: 'Here is the request page. Send this address to the owner:', later: 'Files added later', shared: 'Shared drive', sharedNote: 'opens wherever it is connected', differs: 'differs from the one at hand-off', linked: 'The owner put it here',
      r: { wants: '{w} needs one of your files', someone: 'The person picking up', because: 'Why', yours: 'It is on your computer', unlisted: 'It was not listed, so you will have to look for it. It may be here', drop: 'Drop the file here', pick: 'or press to choose it', check: 'It is checked against its fingerprint from the hand-off. 25 MB at most.', big: 'It is {s}, too large to send here. Put it on a shared drive and paste the address.', put: 'Put it on {n}', putNote: 'Then paste the address of the file below.', openIt: 'Open the folder', elsewhere: 'Put it somewhere else', elseNote: 'A server, Google Drive, or anywhere they can open. Just paste the address.', addr: 'Address of the file', addrHint: 'https://… or smb://…', done: 'It is there', cmd: 'If you have Code2go, you can also run', no: 'Decline', nope: 'Declined. They will see that.', sending: 'Sending', ok: 'Received. It is identical to the one at hand-off', differ: 'Received. It differs from the one at hand-off, and they will be told', placed: 'Noted. They can fetch it now', thanks: 'This request has been answered', about: 'From this conversation', badAddr: 'The address must start with https:// or smb://' }, close: 'Close', noMail: 'The owner left no contact, so send them the address of the request page yourself.', mailSub: 'Could I have a file: {f}', mailBody: 'Hi {o},\n\nI am picking up "{t}" and need the original of this file:\n\n{i} {f} ({s})\nLocation: {w}\nFingerprint: {h}\n\nWhy: {y}\n\nPlease open this page and drop the file in:\n{p}\n' }
  }
}
export const copyFor = (lang) => COPY[lang] || COPY.en
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '')
const J = (o) => esc(JSON.stringify(o))

function shell({ lang, title, desc, body, cls = '', rail = '', robots = false, lead = '', v }) {
  const c = COPY[lang]
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-Hans' : 'en'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light">
${robots ? '<meta name="robots" content="noindex, nofollow">' : `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">`}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css?${v}"><script type="module" src="/app.js?${v}"></script>${lead}
</head>
<body class="${cls}" data-copied="${esc(c.copied)}">
<header class="rail"><a class="mark" href="/" aria-label="Code2go">${svg('CODE2GO', { width: 250, h: 23, s: 2.6, gain: [1, 1.5, 0.8, 1.6, 0.8], cls: 'long' })}${svg('C', { width: 26, h: 23, s: 2.6, cls: 'short' })}</a><nav>${rail}<a class="find" href="/#open">${c.find}</a><a class="lang" href="?lang=${c.otherLang}" hreflang="${c.otherLang}">${c.other}</a></nav></header>
${body}
</body></html>`
}

// ---------------------------------------------------------------- the two halves of a joint
const beam = (side, x) => side ? `M${x} 8 V30 H${x + 46} V52 H${x} V74 H620 V8 Z` : `M0 8 H${x} V30 H${x + 46} V52 H${x} V74 H0 Z`
function joint(k) { // joined; joined by a bar that runs through both; close, with words crossing; apart, with one request between
  const gap = [0, 0, 34, 170][k], bar = k === 1
  return `<svg class="joint j${k}" viewBox="0 0 620 82" aria-hidden="true"><g class="a"><path d="${bar ? 'M0 8 H301 V74 H0 Z' : beam(0, 264 - gap / 2)}"/></g><g class="b"><path d="${bar ? 'M319 8 H620 V74 H319 Z' : beam(1, 264 + gap / 2)}"/></g>${bar ? '<g class="through"><path class="bed" d="M150 31 H470 V51 H150 Z"/><path d="M150 31 H470 M150 51 H470 M150 31 V51 M470 31 V51"/></g>' : k === 2 ? Array.from({ length: 7 }, (_, i) => `<path class="word" d="M${256 + (i > 2 && i < 5 ? 46 : 0)} ${13 + i * 9.4} h${26}"/>`).join('') : k === 3 ? '<path class="ask" d="M236 41 H342"/>' : ''}</svg>`
}

function scale(c) {
  const W = 1392, H = 1010, k = 500 / Math.sqrt(MEASURED[0].stay), r = (b) => k * Math.sqrt(b)
  const at = [[890, 505], [66, 690], [66, 905]]
  return `<svg class="circles" viewBox="0 0 ${W} ${H}" role="img" aria-label="${MEASURED.map((m) => `${size(m.sent)} ${c.sent}, ${size(m.stay)} ${c.stay}`).join('; ')}">${MEASURED.map((m, i) => {
    const [x, y] = at[i], R = r(m.stay), d = Math.max(2.2, r(m.sent)), tx = i ? 152 : x + 22
    return `<circle class="stay" cx="${x}" cy="${y}" r="${R.toFixed(1)}" pathLength="1"/><circle class="sent" cx="${x}" cy="${y}" r="${d.toFixed(1)}"/><g class="lab" transform="translate(${tx} ${i ? y - 22 : y - 10})"><text class="n hot">${size(m.sent)} ${c.sent}</text><text y="20">${size(m.stay)} ${c.stay}</text><text class="dim" y="44">${num(m.steps)} ${c.steps}</text><text class="dim" y="62">${num(m.files)} ${c.files}</text></g>`
  }).join('')}</svg>`
}

export function home({ lang, origin, example, v }) {
  const c = COPY[lang], cmd = `curl -fsSL ${origin}/install${lang === 'zh' ? '?lang=zh' : ''} | sh`, x = example
  const pic = (name, cls) => { const f = x.b.files.find((q) => q.name === name); return f && x.b.previews[f.id] ? `<a class="${cls}" href="/c/${x.id}#${f.id}"><img src="/c/${x.id}/p/${f.id}" alt="${esc(f.card?.what || name)}" decoding="async"><span>${esc(name)}</span></a>` : '' }
  return shell({
    lang, v, cls: 'home', title: c.tag, desc: c.desc, body: `<main>
<section class="hero">
  <h1>${svg('@CODE2GO', { width: 1340, h: 268, s: 15, gain: [1.2, 0.78, 1, 1.5, 1, 1.1], cls: 'live', label: 'Code2go' })}</h1>
  <div class="lead"><p class="say">${c.say}</p>
    <div class="black install"><code>${esc(cmd)}</code><button type="button" data-copy="${esc(cmd)}">${c.copy}</button><small>${c.runs}</small></div></div>
</section>
<section class="scale"><div class="cap"><h2>${c.scaleLead}</h2><p class="dim">${c.scaleNote}</p></div>${scale(c)}</section>
<section class="near"><h2 class="black">${c.near}</h2>${c.rows.map((r, i) => `<article class="d${i}">${joint(i)}<div class="what"><h3>${r[0]}</h3><p class="strong">${r[1]}</p><p>${r[2]}</p></div><div class="much">${svg(r[3], { width: [64, 64, 190, 260][i], h: 74, s: 5, label: r[3] })}<span>${r[4]}</span></div></article>`).join('')}</section>
${x ? `<section class="example"><div class="mosaic">${pic('joint-v3.stl', 'm1')}<a class="black m2" href="/c/${x.id}">${svg('JOINT', { width: 400, h: 92, s: 6.5, gain: [0.7, 1.5, 0.8, 1, 1.2], label: c.example })}</a>${pic('joint-exploded.stl', 'm3')}${pic('assembly.mp4', 'm4')}${pic('shelf.stl', 'm5')}<div class="m6"><p>${c.exampleLead}</p><a class="go" href="/c/${x.id}">${c.openExample}</a></div></div></section>` : ''}
<section class="how"><h2 class="black">${c.how}</h2><dl>${c.howRows.map((r) => `<div><dt>${r[0]}</dt><dd><button type="button" class="say-it" data-copy="${esc(r[1])}"><code>${esc(r[1])}</code></button><p>${r[2]}</p></dd></div>`).join('')}</dl></section>
<section class="web" id="open">
  <form class="opener" data-bad="${esc(c.badLink)}"><label for="open-link">${c.openLabel}</label><div><input id="open-link" name="link" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${origin.replace(/^https?:\/\//, '')}/c/…"><button type="submit">${c.openBtn}</button></div><output></output></form>
  <form class="paste" data-text="${J({ making: c.making, made: c.made, open: c.openIt, big: c.tooBig, empty: c.empty, make: c.make })}"><h2>${c.web}</h2><p>${c.webLead}</p>
    <label for="paste-title">${c.title}</label><input id="paste-title" name="title" type="text" maxlength="80" placeholder="${esc(c.titleHint)}" autocomplete="off">
    <label for="paste-text">${c.text}<button type="button" class="quiet" data-copy="${esc(c.askText)}">${c.ask}</button></label><textarea id="paste-text" name="text" rows="9" placeholder="${esc(c.textHint)}"></textarea>
    <div class="end"><button type="submit" class="solid">${c.make}</button><output></output></div></form>
</section>
</main><footer>${c.foot.map((f) => `<p>${f}</p>`).join('')}</footer>`
  })
}

// ---------------------------------------------------------------- one capsule
/** A section drawing of the session: words rise above the line, files hang below where they were last touched. */
function section(b, c, more) {
  const W = 1340, base = 118, n = b.log.length, at = new Map(), x = (i) => 6 + (i / Math.max(1, n - 1)) * (W - 12); let turn = 0
  const up = [], small = [], bad = [], gaps = []
  b.log.forEach((e, i) => {
    const X = x(i).toFixed(1)
    if (e.r === 'u') { turn = e.n; at.set(`U${e.n}`, i); up.push(`<a href="#U${e.n}"><path class="u" d="M${X} ${base}v${-(20 + 84 * Math.min(1, Math.sqrt(e.x.length / 1600))).toFixed(1)}"><title>U${e.n}  ${esc(e.x.slice(0, 120))}</title></path></a>`) }
    else if (e.r === 'a') up.push(`<path class="a" d="M${X} ${base}v${-(6 + 62 * Math.min(1, Math.sqrt(e.x.length / 6000))).toFixed(1)}"/>`)
    else if (e.r === 's') { at.set(e.id, i); (e.ok ? small : bad).push(`M${X} ${base}v${e.ok ? 5 : 11}`) } else gaps.push(`M${X} ${base - 108}v112`)
  })
  const lanes = [], drops = b.files.filter((f) => !f.pasted).map((f) => ({ f, i: at.get(f.refs.at(-1)) ?? n - 1 })).sort((p, q) => p.i - q.i).map(({ f, i }) => {
    const s = Math.max(5, Math.min(30, 2.6 * Math.log2(Math.max(2, (f.size || 1000) / 1500)))), X = x(i); let k = lanes.findIndex((e) => e < X - s / 2 - 2); if (k < 0) { k = lanes.length; lanes.push(0) } lanes[k] = X + s / 2
    const y = base + 24 + k * 34, cls = more[f.id]?.given || f.text != null || f.share || more[f.id]?.placed ? 'full' : b.previews[f.id] ? 'half' : 'none'
    return { y: y + s, h: `<a href="#${f.id}"><path class="hang" d="M${X.toFixed(1)} ${base}V${y}"/><rect class="${cls}" x="${(X - s / 2).toFixed(1)}" y="${y}" width="${s.toFixed(1)}" height="${s.toFixed(1)}"><title>${f.id}  ${esc(f.name)}  ${size(f.size)}</title></rect></a>` }
  })
  const H = Math.max(base + 30, ...drops.map((d) => d.y)) + 8
  return `<figure class="cut"><div class="scroll"><svg viewBox="0 0 ${W} ${H.toFixed(0)}" aria-hidden="true"><path class="base" d="M0 ${base}H${W}"/><path class="s" d="${small.join('')}"/><path class="bad" d="${bad.join('')}"/><path class="gap" d="${gaps.join('')}"/>${drops.map((d) => d.h).join('')}${up.join('')}</svg></div><figcaption>${[['u', 0], ['a', 1], ['s', 2], ['full', 3], ['half', 4], ['none', 5]].filter(([k]) => ['u', 'a', 's'].includes(k) || b.files.length).map(([k, i]) => `<span class="k ${k}">${c.v.legend[i]}</span>`).join('')}</figcaption></figure>`
}
const address = (x, v) => x.kind === 'link' ? `${v.linked}<br><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.url.replace(/^https?:\/\//, '').slice(0, 70))}</a>` : `${v.shared} <b>${esc(shareName(x))}</b><br><button type="button" class="where" data-copy="${esc(x.url || x.rel)}">${esc(x.rel).replace(/\//g, '/<wbr>')}</button><br>${v.sharedNote}`
function place(b, f, v, more) {
  if (f.pasted) return `<p class="at">${v.pasted} · ${esc(f.refs[0] || '')}</p>`
  const x = more[f.id]?.placed || f.share; if (x) return `<p class="at">${address(x, v)}</p>`
  const cut = f.path.lastIndexOf('/')
  return `<p class="at"><b>${esc(b.machine.name)}</b>${f.drive ? `<br>${f.drive.external ? v.ext : v.drive} <b>${esc(f.drive.name)}</b>` : ''}<br><button type="button" class="where" data-copy="${esc(f.path)}">${esc(f.path.slice(0, cut + 1)).replace(/\//g, '/<wbr>')}<b>${esc(f.path.slice(cut + 1))}</b></button>${f.gone ? `<br><i>${v.gone}</i>` : f.changed ? `<br><i>${v.changed}</i>` : ''}</p>`
}
function card(b, f, lang, v, base, more) {
  const got = more[f.id]?.given, shared = f.share || more[f.id]?.placed
  const k = f.card, ext = (f.name.match(/\.([A-Za-z0-9]{1,6})$/)?.[1] || 'FILE').toUpperCase(), body = f.text != null ? f.text : f.facts
  const face = b.previews[f.id] ? `<a class="face" href="${base}/p/${f.id}" target="_blank"><img src="${base}/p/${f.id}" alt="${esc(k?.what || f.name)}" loading="lazy" decoding="async"></a>` : `<div class="face black">${svg(ext, { width: 300, h: 74, s: 5.4, gain: [...ext].map((_, i) => (i === ext.length - 2 ? 1.6 : 1)), label: ext })}</div>`
  return `<article class="file" id="${f.id}" data-state="${k?.state || 'none'}">${face}<div class="txt"><h3><span>${f.id}</span> ${esc(f.name)}</h3><p class="dim">${[k ? `<b class="st">${STATE[lang][k.state]}${k.by ? (/^[FI]\d+$/.test(k.by) ? ` <a href="#${k.by}">${k.by}</a>` : ` (${esc(k.by)})`) : ''}</b>` : '', KIND[lang][f.kind], f.size == null ? '' : size(f.size)].filter(Boolean).join(' · ')}</p>${k?.what ? `<p>${esc(k.what)}</p>` : ''}${k?.key?.length ? `<ul>${k.key.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${k?.fetch ? `<p class="need"><span>${v.need}</span> ${esc(k.fetch)}</p>` : ''}${place(b, f, v, more)}${f.copies?.length ? `<p class="at">${v.copies} ${f.copies.map((x) => `<button type="button" class="where" data-copy="${esc(x)}">${esc(x)}</button>`).join(' ')}</p>` : ''}<p class="do">${body ? `<button type="button" class="quiet" data-read="${f.id}">${f.text != null ? v.read : v.facts}</button>` : ''}${got ? `<a class="quiet" href="${base}/o/${f.id}">${v.get}${got.ok ? '' : ` (${v.differs})`}</a>` : !f.pasted && !f.gone && !shared && f.text == null ? `<button type="button" class="hot" data-ask="${f.id}">${v.ask}</button>` : ''}</p></div>${body ? `<template id="body-${f.id}"><pre>${esc(body)}</pre></template>` : ''}</article>`
}
function talk(b, v) {
  const out = []; let hold = []
  const flush = () => { if (!hold.length) return; const bad = hold.filter((e) => !e.ok).length; out.push(`<details class="steps"><summary>${hold[0].id}${hold.length > 1 ? `–${hold.at(-1).id.slice(1)}` : ''} <span>${hold.length} ${v.steps}${bad ? `, ${bad} ${v.failed}` : ''}</span></summary>${hold.map((e) => `<button type="button" data-step="${e.id}" id="${e.id}"${e.ok ? '' : ' class="bad"'}><b>${e.id}</b> ${esc(e.k)} <span>${esc(e.x)}</span></button>`).join('')}</details>`); hold = [] }
  for (const e of b.log) {
    if (e.r === 's') { hold.push(e); continue }
    flush()
    if (e.r === 'c') out.push(`<p class="compact">${v.compact}</p>`)
    else out.push(`<div class="${e.r === 'u' ? 'me' : 'it'}"${e.r === 'u' ? ` id="U${e.n}"` : ''}>${e.r === 'u' ? `<a class="no" href="#U${e.n}">U${e.n}</a>` : ''}<div class="md">${md(e.x)}</div></div>`)
  }
  flush(); return out.join('\n')
}
const units = (t) => [...t].reduce((a, c) => a + (/[⺀-￯]/.test(c) ? 1 : /[A-Z0-9MW@]/.test(c) ? 0.68 : /[il.,:' ]/.test(c) ? 0.3 : 0.56), 0)

export function viewer({ b, id, origin, lang, expires, extras = {}, example, v: ver }) {
  const c = COPY[lang], v = c.v, base = `/c/${id}`, url = `${origin}${base}`, sent = b.stats.sent, u = Math.max(7, units(b.title)), two = u > 17, day = (t) => new Date(t).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', { month: lang === 'zh' ? 'numeric' : 'short', day: 'numeric' })
  const states = ['current', 'spare', 'source', 'old', 'temp'].filter((s) => b.files.some((f) => f.card?.state === s)), measure = b.files.length && b.stats.stay ? `${size(sent)} sent ${size(b.stats.stay)} stays`.replace(/ (?=[KMG]B)/g, '') : ''
  const say = lang === 'zh' ? `@code2go ${url}\n\n（没有装 Code2go 的话，直接读这个链接：${url}.md ，然后接着做。）` : `@code2go ${url}\n\n(If Code2go is not installed, read ${url}.md and carry on from there.)`
  return shell({
    lang, v: ver, cls: 'cap', robots: !example, title: b.title, desc: c.desc, lead: `<link rel="alternate" type="text/markdown" href="${url}.md">`,
    rail: `${[['brief', v.brief], ['files', v.files, b.files.length], ['talk', v.talk]].filter((x) => x[2] !== 0).map(([k, t]) => `<a class="sec" href="#${k}">${t}</a>`).join('')}`,
    body: `<main data-cap="${J({ id, url, title: b.title, owner: b.owner, machine: b.machine.name, t: v })}">
<header class="top" id="top"><h1 style="--u:${(two ? u / 2 + 0.6 : u).toFixed(2)}">${esc(b.title)}</h1>
  ${measure ? svg(measure.toUpperCase(), { width: 1340, h: 34, s: 3.4, gain: [...measure].map((_, i) => (i > measure.indexOf('sent') + 4 ? 1.7 : 0.8)), cls: 'live sub', label: fill(v.of, { a: size(sent), b: size(b.stats.stay) }) }) : ''}
  <div class="facts"><p>${v.from} ${esc(b.source.agent)}${b.machine.name ? `<br>${esc(b.machine.name)}` : ''}${b.owner.name ? `<br>${esc(b.owner.name)}` : ''}</p><p>${num(b.stats.users)} ${v.people}<br>${num(b.stats.words)} ${v.words}${b.stats.steps ? `<br>${num(b.stats.steps)} ${v.steps}` : ''}</p><p>${measure ? `${esc(fill(v.of, { a: size(sent), b: size(b.stats.stay) }))}<br>` : ''}${day(b.created)}${example ? '' : `, ${day(expires)} ${v.expires}`}<br><a href="${base}.md">${v.asAgent}</a></p><button type="button" class="solid" data-copy="${esc(say)}" data-done="${esc(v.goDone)}">${v.go}</button></div></header>
${b.stats.steps || b.files.length ? section(b, c, extras) : ''}
${b.brief || b.kind !== 'paste' ? `<section class="brief" id="brief"><h2 class="black">${v.brief}</h2><div class="md">${b.brief ? md(b.brief) : `<p class="dim">${v.noBrief}</p>`}${b.note ? `<p class="note"><span>${v.note}</span><br>${esc(b.note)}</p>` : ''}</div></section>` : ''}
${b.files.length ? `<section class="files" id="files"><h2 class="black">${v.files}</h2><div class="bar"><div role="group">${['', ...states].length > 2 ? ['', ...states].map((s, i) => `<button type="button" data-filter="${s}" aria-pressed="${!i}">${s ? STATE[lang][s] : v.all}</button>`).join('') : ''}</div><div role="group"><button type="button" data-view="grid" aria-pressed="true">${v.grid}</button><button type="button" data-view="list" aria-pressed="false">${v.list}</button></div></div><div class="sheet">${b.files.map((f) => card(b, f, lang, v, base, extras)).join('')}</div>${Object.keys(extras).some((k) => /^X/.test(k)) ? `<div class="later"><h3>${v.later}</h3>${Object.entries(extras).filter(([k]) => /^X/.test(k)).map(([k, x]) => `<p><b>${k}</b> ${x.given ? `<a href="${base}/o/${k}">${esc(x.given.name)}</a> ${size(x.given.bytes)}` : address(x.placed, v)}</p>`).join('')}</div>` : ''}${b.folders.length ? `<details class="rest"><summary>${v.rest} <span>${b.folders.length}</span></summary><table><tbody>${b.folders.map((d) => `<tr><td>${esc(d.path).replace(/\//g, '/<wbr>')}</td><td>${num(d.count)}</td><td>${size(d.bytes)}</td></tr>`).join('')}</tbody></table></details>` : ''}</section>` : ''}
<section class="talk" id="talk"><h2 class="black">${v.talk}</h2><div class="run">${talk(b, v)}</div></section>
${b.subs.length ? `<section class="subs"><h2 class="black">${v.subs}</h2><div>${b.subs.map((s, i) => `<details><summary>S${i + 1} ${esc(s.name)} <span>${num(s.steps)} ${v.steps}</span></summary><h4>${v.tmo}</h4><div class="md">${md(s.task)}</div><h4>${v.rep}</h4><div class="md">${md(s.report)}</div></details>`).join('')}</div></section>` : ''}
<p class="back"><a href="#top">${v.top}</a></p></main>
<dialog class="reader"><button type="button" class="x" data-close>${v.close}</button><h3></h3><div></div></dialog>
<dialog class="asker"><button type="button" class="x" data-close>${v.close}</button><h3></h3><p class="lead"></p><form method="dialog"><label for="ask-who">${v.who}</label><input id="ask-who" type="text" maxlength="160" placeholder="${esc(v.whoHint)}" autocomplete="email"><label for="ask-why">${v.why}</label><textarea id="ask-why" rows="3" maxlength="500"></textarea><div class="end"><button type="button" class="solid" data-mail>${v.mail}</button><button type="button" class="quiet" data-leave>${v.leave}</button><output></output></div></form></dialog>`
  })
}
export function request({ a, b, f, id, origin, lang, extras, v: ver }) {
  const v = COPY[lang].v, t = v.r, url = `${origin}/c/${id}`, name = f?.name || a.want.replace(/^.*\//, ''), u = Math.max(7, units(name)), two = u > 17, big = f && f.size > 25e6, open = a.state === 'waiting', path = f?.path || (/^[/~]/.test(a.want || '') ? a.want : ''), cut = path.lastIndexOf('/')
  const api = `/api/capsules/${id}/requests/${a.rid}`, way = (n, title, body) => `<section class="way"><h2 class="black">${title}</h2><div>${body}</div></section>`
  const paste = (k) => `<form class="addr"><label for="addr-${k}">${t.addr}</label><div class="join"><input id="addr-${k}" name="addr" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(t.addrHint)}"><button type="submit">${t.done}</button></div></form>`
  return shell({
    lang, v: ver, cls: 'req', robots: true, title: fill(t.wants, { w: a.from || t.someone }), desc: name, body: `<main data-req="${J({ api, t, big })}">
<header class="top"><p class="ask-line">${esc(fill(t.wants, { w: a.from || t.someone }))}</p><h1 style="--u:${(two ? u / 2 + 0.6 : u).toFixed(2)}">${esc(name)}</h1>
<div class="facts"><p>${path ? `${f ? t.yours : t.unlisted}<br><button type="button" class="where" data-copy="${esc(path)}">${esc(path.slice(0, cut + 1)).replace(/\//g, '/<wbr>')}<b>${esc(path.slice(cut + 1))}</b></button>` : `${t.unlisted}<br>${esc(b.source.cwd)}`}${f?.drive ? `<br>${f.drive.external ? v.ext : v.drive} <b>${esc(f.drive.name)}</b>` : ''}</p><p>${a.note ? `${t.because}<br><b>${esc(a.note)}</b>` : ''}</p><p>${f ? `${f.id} · ${KIND[lang][f.kind]} · ${size(f.size)}<br>` : ''}${t.about}<br><a href="/c/${id}${f ? `#${f.id}` : ''}">${esc(b.title)}</a></p></div></header>
<p class="result" role="status"${open ? ' hidden' : ''}>${open ? '' : a.state === 'declined' ? t.nope : t.thanks}</p>
<div class="ways"${open ? '' : ' hidden'}>
${big ? `<p class="say">${fill(t.big, { s: size(f.size) })}</p>` : `<label class="dropzone" for="pick"><input id="pick" type="file"><span class="bar" aria-hidden="true"></span><span class="say">${t.drop}</span><span>${t.pick}</span><small>${t.check}</small></label>`}
${b.drop ? way(1, esc(fill(t.put, { n: b.drop.name })), `<p>${t.putNote}</p>${b.drop.url ? `<p><button type="button" class="where" data-copy="${esc(b.drop.url)}">${esc(b.drop.url)}</button></p>` : ''}${b.drop.drive || b.drop.url ? `<p><a class="go" href="${esc(b.drop.drive || b.drop.url)}" target="_blank" rel="noopener noreferrer">${t.openIt}</a></p>` : ''}${paste(1)}`) : way(1, t.elsewhere, `<p>${t.elseNote}</p>${paste(1)}`)}
<section class="way"><h2 class="dim">${t.cmd}</h2><div><button type="button" class="say-it" data-copy="${esc(`~/.code2go/bin/code2go give ${url} ${f?.id || path || name}`)}"><code>~/.code2go/bin/code2go give ${esc(url)} ${esc(f?.id || path || name)}</code></button><p><button type="button" class="quiet" data-decline>${t.no}</button></p></div></section>
</div></main>`
  })
}
export function gone({ lang, v }) { const c = COPY[lang]; return shell({ lang, v, robots: true, cls: 'gone', title: c.goneTitle, desc: c.goneText, body: `<main><h1>${svg('404', { width: 1340, h: 268, s: 15, gain: [1, 2, 1], cls: 'live', label: '404' })}</h1><p class="say">${c.goneTitle}</p><p>${c.goneText}</p><p><a class="go" href="/">${c.home}</a></p></main>` }) }
