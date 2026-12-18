/* Builds the public example. The people and the conversation are invented; the models, the film and every
   preview are really generated, and the capsule comes out of the same tool everyone uses. macOS + ffmpeg. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { execFileSync } from 'node:child_process'
const HERE = path.dirname(new URL(import.meta.url).pathname), WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'shelf-')), P = path.join(fs.realpathSync(WORK), 'shelf'); fs.mkdirSync(P + '/models', { recursive: true })
process.env.CODE2GO_HOME = path.join(WORK, 'home')
const { prepare, assemble, drawModel } = await import('../cli/code2go.mjs')

// ---- geometry: polygons in x–z, pulled along y
const area = (p) => p.reduce((a, [x, z], i) => { const [u, w] = p[(i + 1) % p.length]; return a + x * w - u * z }, 0) / 2
function ears(poly) { let p = area(poly) < 0 ? [...poly].reverse() : [...poly]; const out = [], cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0; while (p.length > 3 && guard++ < 500) for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length]; if (cross(a, b, c) <= 1e-9 || p.some((q) => q !== a && q !== b && q !== c && cross(a, b, q) >= -1e-9 && cross(b, c, q) >= -1e-9 && cross(c, a, q) >= -1e-9)) continue; out.push([a, b, c]); p.splice(i, 1); break } out.push(p); return out }
function pull(poly, y0, y1, [dx, dy, dz] = [0, 0, 0]) { const t = [], v = ([x, z], y) => [x + dx, y + dy, z + dz]; for (const [a, b, c] of ears(poly)) t.push([v(a, y0), v(b, y0), v(c, y0)], [v(a, y1), v(c, y1), v(b, y1)]); poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; t.push([v(a, y0), v(b, y0), v(b, y1)], [v(a, y0), v(b, y1), v(a, y1)]) }); return t }
const box = (x0, y0, z0, x1, y1, z1) => pull([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1)
const stl = (name, tris) => { const b = Buffer.alloc(84 + 50 * tris.length); b.writeUInt32LE(tris.length, 80); tris.forEach((t, i) => t.flat().forEach((x, j) => b.writeFloatLE(x, 84 + 50 * i + 12 + 4 * j))); fs.writeFileSync(path.join(P, name), b) }
// a wedged scarf: 180 long, in a 45 × 60 rail, with an 18 × 16 slot through the middle for two folding wedges
const A = (far = -260) => [[far, 0], [90, 0], [90, 12], [9, 22], [-9, 22], [-9, 38], [-90, 48], [-90, 60], [far, 60]], B = (far = 260) => [[far, 60], [-90, 60], [-90, 48], [-9, 38], [9, 38], [9, 22], [90, 12], [90, 0], [far, 0]]
const wedge = (up, out) => { const z0 = 22, z1 = 38, m = 30, s = 2.4, t = []; const y0 = -14, y1 = 59, za = up ? [m - s, m + s] : null; const pts = up ? [[y0, z1], [y1, z1], [y1, m + s], [y0, m - s]] : [[y0, z0], [y0, m - s], [y1, m + s], [y1, z0]]; for (const [a, b, c] of ears(pts)) t.push([[-9, a[0] + out, a[1]], [-9, b[0] + out, b[1]], [-9, c[0] + out, c[1]]], [[9, a[0] + out, a[1]], [9, c[0] + out, c[1]], [9, b[0] + out, b[1]]]); pts.forEach((a, i) => { const b = pts[(i + 1) % 4]; t.push([[-9, a[0] + out, a[1]], [-9, b[0] + out, b[1]], [9, b[0] + out, b[1]]], [[-9, a[0] + out, a[1]], [9, b[0] + out, b[1]], [9, a[0] + out, a[1]]]) }); return t }
const pose = (gap, lift, w) => [...pull(A(), 0, 45, [-gap, 0, -lift]), ...pull(B(), 0, 45, [gap, 0, lift]), ...wedge(true, w), ...wedge(false, -w)]
stl('models/joint-v3.stl', pose(0, 0, 0))
stl('models/joint-exploded.stl', pose(62, 16, 92))
const half = (s) => [[s * 260, s > 0 ? 60 : 0], [s * -90, s > 0 ? 60 : 0], [s * -90, 30], [s * 90, 30], [s * 90, s > 0 ? 0 : 60], [s * 260, s > 0 ? 0 : 60]]
stl('models/joint-v2-lap.stl', [...pull([[-260, 0], [90, 0], [90, 30], [-90, 30], [-90, 60], [-260, 60]], 0, 45), ...pull([[260, 60], [-90, 60], [-90, 30], [90, 30], [90, 0], [260, 0]], 0, 45)])
const shelf = []
for (const x of [-1150, -22, 1105]) for (const y of [0, 255]) shelf.push(...box(x, y, 0, x + 45, y + 45, 1480))
;[160, 560, 960, 1360].forEach((z, k) => { const j = k % 2 ? 150 + 330 : -150 - 330; for (const y of [-45, 300]) { shelf.push(...pull(A(-1200 - j), y, y + 45, [j, 0, z]), ...pull(B(1200 - j), y, y + 45, [j, 0, z])) } for (let i = 0; i < 4; i++) shelf.push(...box(-1195 + i * 600, -45, z + 60, -1195 + i * 600 + 588, 345, z + 78)) })
stl('models/shelf.stl', shelf)
stl('models/back-panel.stl', [...shelf, ...box(-1150, 300, 40, 1150, 309, 1460)])
const slats = []; for (let i = 0; i < 46; i++) slats.push(...box(-1150 + i * 50.2, 300, 40, -1132 + i * 50.2, 318, 1460)); stl('models/back-slats.stl', [...shelf, ...slats])
stl('models/back-rail.stl', [...shelf, ...[238, 638, 1038, 1438].flatMap((z) => box(-1200, 345, z, 1200, 357, z + 25))])
// the film: the joint closing, drawn frame by frame
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3), frames = path.join(WORK, 'f'); fs.mkdirSync(frames)
for (let i = 0; i < 72; i++) { const t = i / 60, far = [[[-390, -150, -60], [-390, -150, -60], [-390, -150, -60]], [[390, 200, 120], [390, 200, 120], [390, 200, 120]]]; stl('frame.stl', [...pose(128 * (1 - ease(t / 0.45)), 22 * (1 - ease((t - 0.2) / 0.35)), 132 * (1 - ease((t - 0.5) / 0.45))), ...far]); drawModel(path.join(P, 'frame.stl'), path.join(frames, `${String(i).padStart(3, '0')}.jpg`)) }
fs.rmSync(P + '/frame.stl')
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '24', '-i', frames + '/%03d.jpg', '-vf', 'scale=1600:-2:flags=lanczos,format=yuv420p', '-crf', '6', P + '/assembly.mp4'])

// ---- small files
fs.writeFileSync(P + '/cut-list.csv', 'part,qty,length_mm,width_mm,thickness_mm,wood,note\nrail half A,8,1290,60,45,white oak,scarf 180 mm on one end\nrail half B,8,1290,60,45,white oak,mirror of A\npost,6,1480,45,45,white oak,fits the lift upright\nslat,16,588,390,18,white oak,loose on the rails\nwedge,16,73,18,10.4 to 5.6,black walnut,in pairs from opposite sides\n')
fs.writeFileSync(P + '/load-test.csv', 'joint,load_kg,gap_mm,result\nv2 half lap,15,0.4,ok\nv2 half lap,30,1.2,opens\nv3 wedged scarf,30,0.1,ok\nv3 wedged scarf,60,0.2,ok\nv3 wedged scarf,90,0.4,ok\n')
const PY = {
  'make_joint.py': ['"""Half lap for a 45 x 60 mm rail. All lengths in mm."""\nLENGTH = 180        # lap, end to end\n\ndef half(far=-260):\n    """Profile of one half in x-z. The other half is this one turned 180 degrees about (0, 30)."""\n    a = LENGTH / 2\n    return [(far, 0), (a, 0), (a, 30), (-a, 30), (-a, 60), (far, 60)]\n',
    '"""Wedged scarf for a 45 x 60 mm rail. All lengths in mm."""\nLENGTH = 180        # lap, end to end\nNIB = 12            # square nib at each tip\nSLOT = (18, 16)     # through slot for the two wedges\nSLOPE = 1 / 15      # taper of each wedge, 4.8 over 73\n\ndef half(far=-260):\n    """Profile of one half in x-z. The other half is this one turned 180 degrees about (0, 30)."""\n    a, b = LENGTH / 2, SLOT[0] / 2\n    lo, hi = 30 - SLOT[1] / 2, 30 + SLOT[1] / 2\n    return [(far, 0), (a, 0), (a, NIB), (b, lo), (-b, lo), (-b, hi), (-a, 60 - NIB), (-a, 60), (far, 60)]\n'],
  'bench.py': ['"""Loads a rail joint at mid-span and reports how far the seam opens."""\nLIMIT = 0.5   # mm, beyond this the seam shows\n\ndef report(joint, loads):\n    for kg in loads:\n        gap = joint.open_at(kg)\n        print(f"load {kg} kg  gap {gap:.1f} mm  {\'ok\' if gap <= LIMIT else \'OPENS\'}")\n'],
  'cutlist.py': ['"""Cut list from the stock length, the lap and the span. Lengths in mm."""\n\ndef half_rail(span, lap):\n    return (span + lap) / 2\n\ndef trim(stock, span, lap):\n    left = stock - half_rail(span, lap)\n    if left < 20:\n        raise ValueError("the stock is too short for this lap")\n    return left\n'],
  'shelf.py': ['"""The whole shelf: six posts, four levels, seams alternating left and right."""\nWIDTH, DEPTH, HEIGHT = 2400, 390, 1480\nLEVELS = [160, 560, 960, 1360]\nSEAM = 480   # from the middle, left on odd levels, right on even ones\n', '"""The whole shelf: six posts, four levels, seams alternating left and right."""\nfrom make_back import back\nWIDTH, DEPTH, HEIGHT = 2400, 390, 1480\nLEVELS = [160, 560, 960, 1360]\nSEAM = 480   # from the middle, left on odd levels, right on even ones\n'],
  'film.py': ['"""The joint closing, 72 frames at 24 per second."""\nCLOSE = (0.0, 1.1)    # seconds: the halves come together\nWEDGE = (1.2, 2.6)    # then both wedges go in, from opposite sides\n'],
  'make_back.py': ['"""A back for the shelf."""\nTHICK = 9\n\ndef back(width=2300, height=1420):\n    return [("panel", width, height, THICK)]\n', '"""A back for the shelf: upright slats."""\nCOUNT, SLAT, GAP = 46, 18, 32\n\ndef back(height=1420):\n    return [("slat", SLAT, height, 18)] * COUNT\n', '"""A back for the shelf: one rail per level."""\nRAIL = (25, 12)\nLIFT = 60   # above the slats\n\ndef back(levels, width=2400):\n    return [("rail", width, *RAIL, z + LIFT) for z in levels]\n']
}
for (const [n, v] of Object.entries(PY)) fs.writeFileSync(path.join(P, n), n === 'shelf.py' ? v[0] : v.at(-1))
const T = {
  zh: {
    title: '不用胶的书架榫接', owner: 'Mika', machine: 'Mika 的 MacBook Pro', note: '交给木工坊的 agent。重点是楔子的方向，别装反。',
    talk: [
      ['u', '我要做一个 2.4 米宽的书架，但电梯只能进 1.5 米以内的东西。不用胶，不用金属件，以后搬家还要能拆。料是白橡。'],
      ['a', '长的只有横梁。立柱 1.48 米，层板每块 0.6 米，都能进电梯。\n\n所以每根横梁分成两段，到家里再接。我先画接头，梁的截面按 **45 × 60 mm**。'],
      ['s', 'Write', '', { file_path: 'make_joint.py' }, 'File written', true, 0], ['s', 'Bash', '生成第一版横梁接头', { command: 'python3 make_joint.py --out models/joint-v2-lap.stl' }, 'wrote models/joint-v2-lap.stl (44 triangles)'], ['s', 'Bash', '量外形尺寸', { command: 'python3 -m bbox models/joint-v2-lap.stl' }, '520 x 45 x 60 mm'],
      ['u', '先用最简单的平搭接试一下。还有，接缝不要都在正中间，一排下来很难看。'],
      ['a', '平搭接做好了，搭接 180 mm。接缝左右错开：一、三层在左，二、四层在右，相邻两层差 960 mm。'],
      ['s', 'Write', '', { file_path: 'bench.py' }, 'File written', true, 0], ['s', 'Bash', '平搭接加载试验', { command: 'python3 bench.py models/joint-v2-lap.stl --loads 15 30 >> load-test.csv' }, 'load 15 kg  gap 0.4 mm  ok\nload 30 kg  gap 1.2 mm  OPENS', false], ['s', 'Read', '', { file_path: 'load-test.csv' }, 'v2 half lap,30,1.2,opens'],
      ['a', '平搭接不行：30 kg 时接缝张开 **1.2 mm**。它只靠重力压住，没有东西阻止两段被拉开。'],
      ['u', '一层要能放满书，按 60 公斤算。'],
      ['a', '改成带台阶的斜接。两段互相咬住，中间留一个 18 × 16 mm 的方孔，打进一对楔子，越打越紧。'],
      ['s', 'Read', '', { file_path: 'make_joint.py' }, 'LENGTH = 180'], ['s', 'Edit', '', { file_path: 'make_joint.py' }, 'ok', true, 1], ['s', 'Bash', '生成第三版接头', { command: 'python3 make_joint.py --slot 18 16 --out models/joint-v3.stl' }, 'wrote models/joint-v3.stl (84 triangles)'],
      ['a', '先确认两段能合拢、不会互相穿过，再加载。'],
      ['s', 'Bash', '检查两段有没有相交', { command: 'python3 -m clash models/joint-v3.stl' }, 'smallest gap 0.00 mm, no overlap'], ['s', 'Bash', '第三版加载试验', { command: 'python3 bench.py models/joint-v3.stl --loads 30 60 90 >> load-test.csv' }, 'load 30 kg  gap 0.1 mm  ok\nload 60 kg  gap 0.2 mm  ok\nload 90 kg  gap 0.4 mm  ok'],
      ['a', '第三版在 60 kg 时张开 **0.2 mm**，90 kg 时 0.4 mm，都看不出来。用这一版。'],
      ['u', '楔子用什么木头？别把梁撑裂了。'],
      ['s', 'Bash', '算楔子的斜度', { command: 'python3 -c "print(73 / 15)"' }, '4.866'],
      ['a', '用黑胡桃，比白橡软一点，受力时先压楔子，不伤梁。\n\n- 两片楔子**从相对的两侧打进去**，斜面贴斜面。同一侧打进去会把梁顶歪。\n- 斜度 1:15，长 73 mm，两头各露出 14 mm，方便以后敲出来。\n- 敲到声音变实就停。'],
      ['u', '我去量了料，每根最长 1.38 米，重新算一下下料。'],
      ['s', 'Write', '', { file_path: 'cutlist.py' }, 'File written', true, 0], ['s', 'Bash', '按 1.38 米的料重算', { command: 'python3 cutlist.py --stock 1380 --lap 180 --span 2400 > cut-list.csv' }, 'rail half 1290 x 16, trim 90 each'], ['s', 'Read', '', { file_path: 'cut-list.csv' }, 'rail half A,8,1290,60,45,white oak'], ['s', 'Bash', '核对总长', { command: 'python3 -c "print(1290 + 1290 - 180)"' }, '2400'],
      ['a', '够用。每段 **1290 mm**，两段搭接 180 mm，总长正好 2400。1.38 米的料每根还剩 90 mm 修头。\n\n一共 16 段横梁、6 根立柱、16 块层板、16 片楔子。'],
      ['u', '给我一个装配动画，再看看整个架子。'],
      ['a', '先渲染动画，再把整个架子拼出来。'],
      ['s', 'Write', '', { file_path: 'film.py' }, 'File written', true, 0], ['s', 'Bash', '渲染装配动画', { command: 'python3 film.py models/joint-v3.stl --out assembly.mp4' }, 'assembly.mp4, 72 frames'], ['s', 'Write', '', { file_path: 'shelf.py' }, 'File written', true, 0], ['s', 'Bash', '生成整个书架', { command: 'python3 shelf.py --out models/shelf.stl' }, 'wrote models/shelf.stl'], ['s', 'Bash', '生成爆炸图', { command: 'python3 make_joint.py --explode 62 --out models/joint-exploded.stl' }, 'wrote models/joint-exploded.stl'], ['s', 'SendUserFile', '', { files: ['assembly.mp4', 'models/shelf.stl', 'models/joint-exploded.stl', 'models/joint-v3.stl'], caption: '装配动画、整个书架、爆炸图和接头' }, 'sent'],
      ['a', '动画里先合拢两段横梁，再从两侧打进楔子。整个书架宽 2400、深 390、高 1480 mm。\n\n还没定的是表面处理：白橡上油还是打蜡，你没有说过。'],
      ['u', '书会不会从后面掉下去？背面加一块背板吧。'],
      ['s', 'Write', '', { file_path: 'make_back.py' }, 'File written', true, 0], ['s', 'Edit', '', { file_path: 'shelf.py' }, 'ok', true, 1], ['s', 'Bash', '生成整块背板', { command: 'python3 shelf.py --back panel --out models/back-panel.stl' }, 'wrote models/back-panel.stl'], ['s', 'Bash', '算背板重量', { command: 'python3 -c "print(2.3 * 1.42 * 0.009 * 720)"' }, '21.2 kg'], ['s', 'Bash', '检查楔子还能不能敲出来', { command: 'python3 -m reach models/back-panel.stl' }, 'rear wedges: BLOCKED 8 of 16', false],
      ['a', '整块背板加上了，白橡多层板，9 mm 厚，重 21 公斤。\n\n有两个代价：后排 8 片楔子被挡住，拆架子要先卸背板；板长 2.3 米，又进不了电梯，得切成两块。'],
      ['u', '太难看了，像个鞋柜，榫头也全看不见了。换成细木条试试。'],
      ['s', 'Edit', '', { file_path: 'make_back.py' }, 'ok', true, 1], ['s', 'Bash', '生成竖条背板', { command: 'python3 shelf.py --back slats --out models/back-slats.stl' }, 'wrote models/back-slats.stl, 46 slats, gap 32 mm'], ['s', 'Bash', '检查楔子还能不能敲出来', { command: 'python3 -m reach models/back-slats.stl' }, 'rear wedges: BLOCKED 4 of 16', false],
      ['a', '有四片楔子正好被竖条挡住，我把那四根挪开。'],
      ['s', 'Bash', '挪开四根竖条', { command: 'python3 shelf.py --back slats --skip-wedges --out models/back-slats.stl' }, 'BLOCKED 0 of 16, gaps 18 to 46 mm'],
      ['a', '换成 46 根竖条。避开楔子之后，间隔不再均匀，窄的 18 mm，宽的 46 mm。'],
      ['u', '更乱了。能不能只留一根横的，挡住书就行？'],
      ['s', 'Edit', '', { file_path: 'make_back.py' }, 'ok', true, 2], ['s', 'Bash', '生成单根挡条', { command: 'python3 shelf.py --back rail --out models/back-rail.stl' }, 'wrote models/back-rail.stl'], ['s', 'Bash', '推书试验', { command: 'python3 -m push models/back-rail.stl --force 40' }, 'push 40 N at 200 mm  book stays  ok'],
      ['a', '每层后面只留一根 25 × 12 mm 的挡条。书推不下去，楔子也都敲得出来。'],
      ['u', '还是觉得多余。背面什么都不加，退回加背板之前那一版。'],
      ['s', 'Edit', '', { file_path: 'shelf.py' }, 'ok', true, 0], ['s', 'Bash', '核对整架模型', { command: 'python3 -m same models/shelf.stl --with shelf.py' }, 'identical'],
      ['a', '退回去了，背面什么都不加。现在有效的是第三版接头、下料表和整架模型。\n\n书架靠墙放，层板深 390 mm，普通的书离墙还有一掌宽，推不下去。']
    ],
    brief: `# 不用胶的书架榫接

> 2.4 米白橡书架的免胶接头，定了第三版带楔子的斜接，60 kg 下接缝只开 0.2 mm；下一步开料试装，表面处理还没定。

**目标**：做一个 2.4 米宽的白橡书架。电梯只能进 1.5 米以内的东西，所以横梁分两段，到家再接。

**硬性要求**
- 不用胶，不用金属件，以后能拆。
- 一层按 60 公斤算。
- 接缝不要都在正中间。
- 料最长 1.38 米（Mika 后来量的，以这个为准）。

**现在用哪一版**：第三版，带楔子的斜接。60 kg 时接缝张开 0.2 mm。平搭接已经放弃，30 kg 就张开 1.2 mm。

**楔子的方向**：两片从**相对的两侧**打进去，斜面贴斜面。同一侧打进去会把梁顶歪。黑胡桃，斜度 1:15，两头各露 14 mm。

**背面什么都不加**：试过整块背板、46 根竖条、每层一根挡条，Mika 都不要。前两种还会挡住楔子。

**还没定**：表面处理。上油还是打蜡，Mika 没说过。

**接下来**：按下料表开料，先做一个接头试装。`,
    early: `# 不用胶的书架榫接

**目标**：做一个 2.4 米宽的白橡书架。电梯只能进 1.5 米以内的东西，所以横梁分两段，到家再接。

**硬性要求**
- 不用胶，不用金属件，以后能拆。
- 一层按 60 公斤算。
- 接缝不要都在正中间。
- 料最长 1.38 米（Mika 后来量的，以这个为准）。

**现在用哪一版**：第三版，带楔子的斜接。60 kg 时接缝张开 0.2 mm。平搭接已经放弃，30 kg 就张开 1.2 mm。

**楔子的方向**：两片从**相对的两侧**打进去，斜面贴斜面。同一侧打进去会把梁顶歪。黑胡桃，斜度 1:15，两头各露 14 mm。

**还没定**：表面处理。上油还是打蜡，Mika 没说过。

**接下来**：按下料表开料，先做一个接头试装。`, version: '交给木工坊',
    cards: { 'joint-v3.stl': ['current', '横梁接头的当前版，带楔子的斜接', ['梁截面 45 × 60 mm', '搭接 180 mm', '中间方孔 18 × 16 mm', '60 kg 时张开 0.2 mm'], '要上机床加工，或要改尺寸时'], 'joint-exploded.stl': ['current', '同一个接头拆开的样子，看得出两片楔子从相对两侧进', ['两段各退 62 mm', '楔子各退 92 mm'], '一般不用'], 'shelf.stl': ['current', '整个书架，四层，接缝左右错开', ['宽 2400、深 390、高 1480 mm', '相邻两层接缝差 960 mm'], '要看某一处怎么交接时'], 'assembly.mp4': ['current', '3 秒的装配动画：先合拢横梁，再从两侧打进楔子', ['0 到 1.1 秒：两段合拢', '1.2 秒后：两片楔子从相对两侧打入'], '要给工人播放时'], 'back-panel.stl': ['old', '整块背板，Mika 嫌像鞋柜', ['9 mm 厚，重 21 kg', '挡住 8 片楔子'], '一般不用', '不加背板'], 'back-slats.stl': ['old', '46 根竖条的背板，间隔不均匀', ['间隔 18 到 46 mm'], '一般不用', '不加背板'], 'back-rail.stl': ['old', '每层一根挡条，Mika 觉得多余', ['25 × 12 mm'], '一般不用', '不加背板'], 'joint-v2-lap.stl': ['old', '平搭接，已经放弃', ['30 kg 时张开 1.2 mm'], '一般不用', 'joint-v3.stl'] }
  },
  en: {
    title: 'A bookshelf joint without glue', owner: 'Mika', machine: 'Mika’s MacBook Pro', note: 'For the workshop’s agent. Mind which way the wedges go in.',
    talk: [
      ['u', 'I want a bookshelf 2.4 m wide, but the lift only takes things up to 1.5 m. No glue, no metal, and it has to come apart when I move. The wood is white oak.'],
      ['a', 'Only the rails are too long. The posts are 1.48 m and the slats 0.6 m, so both fit the lift.\n\nEach rail becomes two halves that join at home. I will draw the joint first, for a rail of **45 × 60 mm**.'],
      ['s', 'Write', '', { file_path: 'make_joint.py' }, 'File written', true, 0], ['s', 'Bash', 'Make the first rail joint', { command: 'python3 make_joint.py --out models/joint-v2-lap.stl' }, 'wrote models/joint-v2-lap.stl (44 triangles)'], ['s', 'Bash', 'Measure its outer size', { command: 'python3 -m bbox models/joint-v2-lap.stl' }, '520 x 45 x 60 mm'],
      ['u', 'Try the simplest half lap first. And keep the seams away from the middle, a whole column of them looks bad.'],
      ['a', 'The half lap is done, with a 180 mm overlap. Seams alternate: left on shelves one and three, right on two and four, 960 mm apart.'],
      ['s', 'Write', '', { file_path: 'bench.py' }, 'File written', true, 0], ['s', 'Bash', 'Load the half lap', { command: 'python3 bench.py models/joint-v2-lap.stl --loads 15 30 >> load-test.csv' }, 'load 15 kg  gap 0.4 mm  ok\nload 30 kg  gap 1.2 mm  OPENS', false], ['s', 'Read', '', { file_path: 'load-test.csv' }, 'v2 half lap,30,1.2,opens'],
      ['a', 'The half lap fails: at 30 kg the seam opens **1.2 mm**. Only weight holds it, and nothing stops the halves from pulling apart.'],
      ['u', 'A shelf has to hold a full row of books. Count on 60 kg.'],
      ['a', 'Then a stepped scarf. The halves hook into each other, and an 18 × 16 mm slot through the middle takes a pair of wedges that tighten as they go in.'],
      ['s', 'Read', '', { file_path: 'make_joint.py' }, 'LENGTH = 180'], ['s', 'Edit', '', { file_path: 'make_joint.py' }, 'ok', true, 1], ['s', 'Bash', 'Make the third joint', { command: 'python3 make_joint.py --slot 18 16 --out models/joint-v3.stl' }, 'wrote models/joint-v3.stl (84 triangles)'],
      ['a', 'First I check that the halves close without running into each other, then I load it.'],
      ['s', 'Bash', 'Check that the halves do not overlap', { command: 'python3 -m clash models/joint-v3.stl' }, 'smallest gap 0.00 mm, no overlap'], ['s', 'Bash', 'Load the third joint', { command: 'python3 bench.py models/joint-v3.stl --loads 30 60 90 >> load-test.csv' }, 'load 30 kg  gap 0.1 mm  ok\nload 60 kg  gap 0.2 mm  ok\nload 90 kg  gap 0.4 mm  ok'],
      ['a', 'The third version opens **0.2 mm** at 60 kg and 0.4 mm at 90 kg. Neither shows. Use this one.'],
      ['u', 'What wood for the wedges? I do not want them to split the rail.'],
      ['s', 'Bash', 'Work out the taper', { command: 'python3 -c "print(73 / 15)"' }, '4.866'],
      ['a', 'Black walnut. It is a little softer than white oak, so the wedge gives before the rail does.\n\n- Drive the two wedges **in from opposite sides**, slope against slope. From the same side they push the rail crooked.\n- Taper 1:15, 73 mm long, with 14 mm left showing at each end so they can be knocked out later.\n- Stop when the sound turns solid.'],
      ['u', 'I measured the stock. The longest pieces are 1.38 m. Please redo the cut list.'],
      ['s', 'Write', '', { file_path: 'cutlist.py' }, 'File written', true, 0], ['s', 'Bash', 'Recalculate for 1.38 m stock', { command: 'python3 cutlist.py --stock 1380 --lap 180 --span 2400 > cut-list.csv' }, 'rail half 1290 x 16, trim 90 each'], ['s', 'Read', '', { file_path: 'cut-list.csv' }, 'rail half A,8,1290,60,45,white oak'], ['s', 'Bash', 'Check the total length', { command: 'python3 -c "print(1290 + 1290 - 180)"' }, '2400'],
      ['a', 'It fits. Each half is **1290 mm**, and two halves with a 180 mm lap make exactly 2400. That leaves 90 mm of every 1.38 m piece for trimming.\n\nIn all: 16 rail halves, 6 posts, 16 slats, 16 wedges.'],
      ['u', 'Give me a film of the assembly, and let me see the whole shelf.'],
      ['a', 'The film first, then the whole shelf.'],
      ['s', 'Write', '', { file_path: 'film.py' }, 'File written', true, 0], ['s', 'Bash', 'Render the assembly film', { command: 'python3 film.py models/joint-v3.stl --out assembly.mp4' }, 'assembly.mp4, 72 frames'], ['s', 'Write', '', { file_path: 'shelf.py' }, 'File written', true, 0], ['s', 'Bash', 'Make the whole shelf', { command: 'python3 shelf.py --out models/shelf.stl' }, 'wrote models/shelf.stl'], ['s', 'Bash', 'Make the exploded view', { command: 'python3 make_joint.py --explode 62 --out models/joint-exploded.stl' }, 'wrote models/joint-exploded.stl'], ['s', 'SendUserFile', '', { files: ['assembly.mp4', 'models/shelf.stl', 'models/joint-exploded.stl', 'models/joint-v3.stl'], caption: 'Assembly film, whole shelf, exploded view and joint' }, 'sent'],
      ['a', 'In the film the rail halves close first, then the wedges go in from both sides. The shelf is 2400 wide, 390 deep and 1480 mm high.\n\nOne thing is still open: the finish. You have not said whether you want oil or wax.'],
      ['u', 'Could books fall out at the back? Let us add a back panel.'],
      ['s', 'Write', '', { file_path: 'make_back.py' }, 'File written', true, 0], ['s', 'Edit', '', { file_path: 'shelf.py' }, 'ok', true, 1], ['s', 'Bash', 'Make a full back panel', { command: 'python3 shelf.py --back panel --out models/back-panel.stl' }, 'wrote models/back-panel.stl'], ['s', 'Bash', 'Weigh the panel', { command: 'python3 -c "print(2.3 * 1.42 * 0.009 * 720)"' }, '21.2 kg'], ['s', 'Bash', 'Check that the wedges still come out', { command: 'python3 -m reach models/back-panel.stl' }, 'rear wedges: BLOCKED 8 of 16', false],
      ['a', 'The back panel is in: oak plywood, 9 mm thick, 21 kg.\n\nIt costs two things. It covers 8 of the rear wedges, so the panel has to come off before the shelf does. And at 2.3 m it does not fit the lift, so it would have to be cut in two.'],
      ['u', 'That is ugly. It looks like a shoe cabinet and hides every joint. Try thin slats instead.'],
      ['s', 'Edit', '', { file_path: 'make_back.py' }, 'ok', true, 1], ['s', 'Bash', 'Make a slatted back', { command: 'python3 shelf.py --back slats --out models/back-slats.stl' }, 'wrote models/back-slats.stl, 46 slats, gap 32 mm'], ['s', 'Bash', 'Check that the wedges still come out', { command: 'python3 -m reach models/back-slats.stl' }, 'rear wedges: BLOCKED 4 of 16', false],
      ['a', 'Four wedges sit right behind a slat. I will move those four.'],
      ['s', 'Bash', 'Move four slats', { command: 'python3 shelf.py --back slats --skip-wedges --out models/back-slats.stl' }, 'BLOCKED 0 of 16, gaps 18 to 46 mm'],
      ['a', 'There are 46 slats now. With the wedges clear, the gaps are no longer even: 18 mm at the narrowest, 46 mm at the widest.'],
      ['u', 'Even messier. Can we keep just one rail, enough to stop a book?'],
      ['s', 'Edit', '', { file_path: 'make_back.py' }, 'ok', true, 2], ['s', 'Bash', 'Make a single rail', { command: 'python3 shelf.py --back rail --out models/back-rail.stl' }, 'wrote models/back-rail.stl'], ['s', 'Bash', 'Push a book against it', { command: 'python3 -m push models/back-rail.stl --force 40' }, 'push 40 N at 200 mm  book stays  ok'],
      ['a', 'One 25 × 12 mm rail behind each level. Books stay in, and every wedge can be knocked out.'],
      ['u', 'It still feels like too much. Nothing at the back. Go back to how it was before the panel.'],
      ['s', 'Edit', '', { file_path: 'shelf.py' }, 'ok', true, 0], ['s', 'Bash', 'Check the whole shelf model', { command: 'python3 -m same models/shelf.stl --with shelf.py' }, 'identical'],
      ['a', 'Back to how it was, with nothing at the back. What counts now: the third joint, the cut list and the model of the whole shelf.\n\nThe shelf stands against a wall and is 390 mm deep. An ordinary book still has a hand’s width behind it, so it will not fall.']
    ],
    brief: `# A bookshelf joint without glue

> A glue-free joint for a 2.4 m white oak bookshelf: the third design, a wedged scarf, opens 0.2 mm under 60 kg; next is cutting stock and a trial fit, and the finish is still undecided.

**Goal**: a white oak bookshelf 2.4 m wide. The lift takes nothing over 1.5 m, so each rail is two halves joined at home.

**Hard requirements**
- No glue, no metal, and it must come apart again.
- Count on 60 kg per shelf.
- Keep the seams away from the middle.
- Stock is 1.38 m at most. Mika measured this later, so it overrides earlier lengths.

**Current version**: the third, a wedged scarf. It opens 0.2 mm at 60 kg. The half lap is dropped; it opened 1.2 mm at 30 kg.

**Which way the wedges go**: in from **opposite sides**, slope against slope. From the same side they push the rail crooked. Black walnut, taper 1:15, 14 mm left showing at each end.

**Nothing at the back**: Mika turned down a full panel, 46 upright slats and a single rail per level. The first two also blocked wedges.

**Still open**: the finish. Mika has not chosen between oil and wax.

**Next**: cut to the cut list, and test one joint first.`,
    early: `# A bookshelf joint without glue

**Goal**: a white oak bookshelf 2.4 m wide. The lift takes nothing over 1.5 m, so each rail is two halves joined at home.

**Hard requirements**
- No glue, no metal, and it must come apart again.
- Count on 60 kg per shelf.
- Keep the seams away from the middle.
- Stock is 1.38 m at most. Mika measured this later, so it overrides earlier lengths.

**Current version**: the third, a wedged scarf. It opens 0.2 mm at 60 kg. The half lap is dropped; it opened 1.2 mm at 30 kg.

**Which way the wedges go**: in from **opposite sides**, slope against slope. From the same side they push the rail crooked. Black walnut, taper 1:15, 14 mm left showing at each end.

**Still open**: the finish. Mika has not chosen between oil and wax.

**Next**: cut to the cut list, and test one joint first.`, version: 'For the workshop',
    cards: { 'joint-v3.stl': ['current', 'The rail joint in use: a wedged scarf', ['Rail section 45 × 60 mm', 'Lap 180 mm', 'Slot 18 × 16 mm', 'Opens 0.2 mm at 60 kg'], 'For machining, or to change a dimension'], 'joint-exploded.stl': ['current', 'The same joint pulled apart. The wedges come from opposite sides', ['Halves moved 62 mm each', 'Wedges moved 92 mm each'], 'Rarely'], 'shelf.stl': ['current', 'The whole shelf: four levels, seams alternating left and right', ['2400 wide, 390 deep, 1480 mm high', 'Seams 960 mm apart between levels'], 'To see how any two parts meet'], 'assembly.mp4': ['current', 'A 3 second film: the rail closes, then the wedges go in', ['0 to 1.1 s: halves close', 'From 1.2 s: wedges enter from opposite sides'], 'To play it in the workshop'], 'back-panel.stl': ['old', 'A full back panel. Mika said it looked like a shoe cabinet', ['9 mm thick, 21 kg', 'Blocks 8 wedges'], 'Rarely', 'nothing at the back'], 'back-slats.stl': ['old', 'A back of 46 upright slats, unevenly spaced', ['Gaps of 18 to 46 mm'], 'Rarely', 'nothing at the back'], 'back-rail.stl': ['old', 'One rail behind each level. Mika found it too much', ['25 × 12 mm'], 'Rarely', 'nothing at the back'], 'joint-v2-lap.stl': ['old', 'The plain half lap, dropped', ['Opens 1.2 mm at 30 kg'], 'Rarely', 'joint-v3.stl'] }
  }
}
for (const lang of ['zh', 'en']) {
  const x = T[lang], rows = []; let t = Date.parse('2026-12-11T01:12:00Z'), k = 0
  const put = (type, content, extra) => rows.push(JSON.stringify({ type, timestamp: new Date((t += 41_000 + (rows.length * 7919) % 90_000)).toISOString(), cwd: P, message: { role: type, content }, ...extra })), made = {}, stood = {}
  for (const [r, a, b, input, out, ok, ver] of x.talk) {
    if (r !== 's') { put(r === 'u' ? 'user' : 'assistant', [{ type: 'text', text: a }]); continue }
    const id = `call_${++k}`, i = { ...input }, name = i.file_path; let was; if (ver != null) { was = stood[name]; stood[name] = PY[name][ver]; if (a === 'Write') i.content = stood[name]; else Object.assign(i, { old_string: was, new_string: stood[name] }) }
    if (i.file_path) i.file_path = path.join(P, i.file_path); if (i.files) i.files = i.files.map((f) => path.join(P, f)); if (b && i.command) i.description = b
    put('assistant', [{ type: 'tool_use', id, name: a, input: i }]); put('user', [{ type: 'tool_result', tool_use_id: id, content: out, is_error: ok === false }], ver == null ? {} : { toolUseResult: a === 'Write' ? { type: 'create' } : { originalFile: was } })
    for (const m of String(i.command || '').matchAll(/(?:>>?|--out)\s+(\S+)/g)) made[path.basename(m[1])] = t; if (ver != null) made[name] = t
  }
  put('user', [{ type: 'text', text: `@code2go ${x.note}` }])
  fs.mkdirSync(process.env.CODE2GO_HOME, { recursive: true }); fs.writeFileSync(process.env.CODE2GO_HOME + '/config.json', JSON.stringify({ name: x.owner, contact: 'mika@example.com', lang, machine: { id: 'example', name: x.machine, os: 'darwin' } }))
  const file = path.join(WORK, `${lang}.jsonl`); fs.writeFileSync(file, rows.join('\n'))
  const { dir, work } = await prepare(file)
  fs.writeFileSync(dir + '/brief.md', x.brief)
  const idOf = Object.fromEntries(work.files.map((f) => [f.name, f.id]))
  fs.writeFileSync(dir + '/cards.json', JSON.stringify(Object.entries(x.cards).map(([n, [state, what, key, fetch, by]]) => ({ id: idOf[n], state, what, key, fetch, ...(by ? { by: idOf[by] } : {}) })).filter((c) => c.id)))
  const { bundle } = assemble(dir); for (const f of bundle.files) { f.changed = false; f.mtime = (made[f.name] || f.last) - 1000 } let s = JSON.stringify({ ...bundle, versions: [{ v: '2', name: x.version, to: 6, id: lang === 'zh' ? 'Code2goPart1' : 'Code2goPart2', brief: x.early.replace(/^#\s+.+\n+/, '') }] }).replaceAll(P, '/Users/mika/Projects/shelf').replaceAll(file, '/Users/mika/.claude/projects/shelf/example.jsonl').replaceAll(fs.realpathSync(WORK), '/Users/mika/Projects')
  if (s.includes(os.userInfo().username)) throw new Error('the example mentions this computer’s user')
  const gz = zlib.gzipSync(s, { level: 9 }); fs.writeFileSync(path.join(HERE, `${lang}.json.gz`), gz)
  console.log(lang, `${(gz.length / 1e3).toFixed(0)} KB`, work.stats, work.files.map((f) => `${f.id} ${f.name}${f.preview ? '*' : ''}${f.text != null ? ' (text)' : ''}`).join(' | '))
}
fs.rmSync(WORK, { recursive: true, force: true })
