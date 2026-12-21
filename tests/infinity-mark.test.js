/* rhine-lab-motion · 0.20.0 无穷号唯一规范（官方标几何 canonical + 文字内联小徽记）
   规范几何（viewBox 0 0 120 55.32）：两正圆（Rc 22.2，圆心 (27.28,27.54) / (92.45,27.54)）+ 两条 42.63° 斜臂交叉于 (59.87,27.54)
   + 右上开口（两端圆头）；环内 + / − 的重心 = 所在环圆心；符号为圆头。
   图形 ∞（data-rl-inf）共 16 处，文字 ∞（data-rl-glyph）共 20 处，全部使用完全相同的 path d；画布纹理用同几何的 drawInfMark。
   run: NODE_PATH=... node tests/infinity-mark.test.js */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
function check(name, ok, detail) {
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -- ' + detail : ''));
}

const VB = '0 0 120 55.32';
const LOOP = 'M78.54 10.24A22.2 22.2 0 1 1 75.73 42.15L44 12.94A22.2 22.2 0 1 0 44 42.15L65.96 21.94';
const PLUS = 'M27.28 20.99V34.09M20.73 27.54H33.83';
const MINUS = 'M86.7 27.54H98.2';
const RING_SW = 10.57, SYM_SW = 5.35;

const FILES = {
  'index.html': { marks: 4, glyphs: 4 },
  'assets/starter/index.html': { marks: 5, glyphs: 3 },
  'assets/starter/motion-lab.html': { marks: 6, glyphs: 12 },
  'assets/starter/scene3d.html': { marks: 1, glyphs: 1 },
};
const OLD_SIGNATURES = [
  'cx="29" cy="20" r="14"', 'cx="83" cy="10"', 'cx="82" cy="56" r="31"',
  'cx="268" cy="36"', 'cx="38" cy="22" r="14"', 'cx="9.5"', 'cx="15" cy="11"', 'cx="38" cy="9"',
  'data-inf-1', 'data-inf-2',
  'M10 30C10 4 48 4 60 30',            /* 0.19.x 双纽线环（已废弃） */
  'M35 20V40M25 30H45', 'M75 30H95',    /* 0.19.4 */
  'M30 20V40M21 30H39', 'M81 30H99',    /* 0.19.5 */
  'M35 20V40M26 30H44', 'M76 30H94',    /* 0.19.6 */
  '＋<tspan fill="#e9521c">−</tspan>＝∞',
];

const allMarks = [];
const allGlyphs = [];
for (const [rel, expected] of Object.entries(FILES)) {
  const s = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const groups = [...s.matchAll(/<g\b[^>]*\bdata-rl-inf="1"[^>]*>([\s\S]*?)<\/g>/g)].map((m) => m[0] + '\u0000' + m[1]);
  check(`${rel}: 图形 ∞ 标记数量 = ${expected.marks}`, groups.length === expected.marks, 'got ' + groups.length);
  for (const g of groups) {
    const html = g.split('\u0000')[0];
    const body = g.split('\u0000')[1];
    const paths = [...body.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
    const byCls = {};
    for (const p of paths) {
      const cls = (p.match(/class="([^"]+)"/) || [])[1] || '';
      byCls[cls] = p;
    }
    const ok = paths.length === 3 &&
      byCls['inf-loop'] && byCls['inf-loop'].includes(`d="${LOOP}"`) &&
      byCls['inf-plus'] && byCls['inf-plus'].includes(`d="${PLUS}"`) &&
      byCls['inf-minus'] && byCls['inf-minus'].includes(`d="${MINUS}"`) &&
      /stroke="#e9521c"/.test(byCls['inf-minus']) &&
      /stroke-linecap="round"/.test(byCls['inf-loop']) && /stroke-linejoin="round"/.test(byCls['inf-loop']) &&
      /stroke-linecap="round"/.test(byCls['inf-plus']) && /stroke-linecap="round"/.test(byCls['inf-minus']) &&
      !/d="[^"]*Z"/.test(byCls['inf-loop']);
    allMarks.push({ rel, ok, html: html.slice(0, 70) });
  }

  const glyphs = [...s.matchAll(/<svg\b[^>]*\bdata-rl-glyph="1"[^>]*>([\s\S]*?)<\/svg>/g)].map((m) => m[0] + '\u0000' + m[1]);
  check(`${rel}: 文字内联 ∞ 小徽记数量 = ${expected.glyphs}`, glyphs.length === expected.glyphs, 'got ' + glyphs.length);
  for (const g of glyphs) {
    const head = g.split('\u0000')[0];
    const body = g.split('\u0000')[1];
    const ok = body.includes(`d="${LOOP}"`) && body.includes(`d="${PLUS}"`) && body.includes(`d="${MINUS}"`) &&
      /stroke="#e9521c"/.test(body) && head.includes(`viewBox="${VB}"`);
    allGlyphs.push({ rel, ok });
  }

  const masked = s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title[\s\S]*?<\/title>/g, '');
  const textInf = [...masked.matchAll(/>([^<>]*)</g)].filter((m) => m[1].includes('\u221e')).map((m) => m[1].trim().slice(0, 40));
  check(`${rel}: 可见文本中已无 unicode ∞ 字符`, textInf.length === 0, textInf.join(' | ') || 'clean');

  const stale = OLD_SIGNATURES.filter((sig) => s.includes(sig));
  check(`${rel}: 旧 ∞ 画法（O 形/双圆/圆点/双纽线环/旧 d/文字 ∞ 四件套）已清零`, stale.length === 0, stale.join(' | ') || 'clean');
}
const badMarks = allMarks.filter((m) => !m.ok);
const badGlyphs = allGlyphs.filter((m) => !m.ok);
check('16 处图形 ∞：恰好 3 条 path（inf-loop / inf-plus / inf-minus），d 完全相同，圆头、开口、− 为橙色',
  badMarks.length === 0 && allMarks.length === 16, badMarks.map((m) => m.rel).join(',') || `marks=${allMarks.length}`);
check('20 处文字小徽记：三条 d 与图形 canonical 完全一致，viewBox 为 0 0 120 55.32',
  badGlyphs.length === 0 && allGlyphs.length === 20, badGlyphs.map((m) => m.rel).join(',') || `glyphs=${allGlyphs.length}`);

{
  const s = fs.readFileSync(path.join(ROOT, 'assets/starter/scene3d.html'), 'utf8');
  check('3D 画布纹理 drawInfMark：与 SVG 同几何（两正圆弧 + 斜臂 + 开口 + 圆心符号）',
    s.includes('function drawInfMark(c, cx, cy, s, ink, accent)') &&
    s.includes('c.arc(CX_R, CY, R, A_START, A_JR, false);') &&
    s.includes('c.arc(CX_L, CY, R, A_JL, A_JL2, true);') &&
    s.includes('c.lineTo(44, 12.94);') &&
    s.includes('c.lineTo(65.96, 21.94);') &&
    s.includes('c.moveTo(27.28, 20.99); c.lineTo(27.28, 34.09);') &&
    s.includes('c.moveTo(86.7, 27.54); c.lineTo(98.2, 27.54);') &&
    s.includes('drawInfMark(x, W - 74, 224, 0.7,') &&
    s.includes('drawInfMark(x, T - 66, T - 68, 0.46,'));
}

/* E. 几何定义（0.20.0）：由 path 现算，不抄常量
   两正圆（半径相等）+ 两条过中心的斜臂 + 右上开口；+ / − 重心 = 所在环圆心；符号不压环；开口可见。 */
{
  const tok = LOOP.match(/[MLAZ]|-?\d+(\.\d+)?/g);
  const nums = (i, n) => tok.slice(i, i + n).map(Number);
  const P0 = nums(1, 2);              // 起点（右环弧上）
  const A1 = nums(4, 7);              // rx ry rot laf sf x y
  const jR = [A1[5], A1[6]];          // 右环弧终点 = 斜臂 1 起点
  const jL = nums(12, 2);             // 斜臂 1 终点 = 左环弧起点
  const A2 = nums(15, 7);
  const jL2 = [A2[5], A2[6]];         // 左环弧终点 = 斜臂 2 起点
  const pB = nums(23, 2);             // 斜臂 2 终点（断点）
  const r1 = A1[0], r2 = A2[0];
  const cands = (a, b, r) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
    const h = Math.sqrt(Math.max(r * r - (d / 2) ** 2, 0)), ux = -dy / d, uy = dx / d;
    return [[mx + ux * h, my + uy * h], [mx - ux * h, my - uy * h]];
  };
  const near = (c, e) => Math.abs(c[0] - e[0]) < 0.05 && Math.abs(c[1] - e[1]) < 0.05;
  const EXP_L = [27.28, 27.54], EXP_R = [92.45, 27.54];
  const cR = cands(P0, jR, r1).find((c) => near(c, EXP_R));
  const cL = cands(jL, jL2, r2).find((c) => near(c, EXP_L));
  check('E1 环为两段等半径圆弧（Rc=22.2），由弦解出的圆心 = (27.28,27.54) / (92.45,27.54)',
    Math.abs(r1 - r2) < 0.01 && Math.abs(r1 - 22.2) < 0.01 && !!cL && !!cR,
    `Rc=${r1} L=${cL ? cL.map((v) => v.toFixed(2)) : 'n/a'} R=${cR ? cR.map((v) => v.toFixed(2)) : 'n/a'}`);
  const glyphBox = (d) => {
    const t = d.match(/[MLHV]|-?\d+(\.\d+)?/g);
    let x = 0, y = 0; const pts = [];
    for (let i = 0; i < t.length; i++) {
      const k = t[i];
      if (k === 'M' || k === 'L') { x = +t[++i]; y = +t[++i]; pts.push([x, y]); }
      else if (k === 'H') { x = +t[++i]; pts.push([x, y]); }
      else if (k === 'V') { y = +t[++i]; pts.push([x, y]); }
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { c: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };
  const pc = glyphBox(PLUS), mc = glyphBox(MINUS);
  check('E2 + 的重心 = 左环圆心；− 的重心 = 右环圆心（±0.05）',
    !!cL && !!cR && Math.abs(pc.c[0] - cL[0]) < 0.05 && Math.abs(pc.c[1] - cL[1]) < 0.05 &&
    Math.abs(mc.c[0] - cR[0]) < 0.05 && Math.abs(mc.c[1] - cR[1]) < 0.05,
    `plus=(${pc.c}) minus=(${mc.c})`);
  const mid = [(EXP_L[0] + EXP_R[0]) / 2, EXP_L[1]];
  check('E3 环是开口路径：两端点都在右上（x>中心、y<中心），且不闭合',
    !/Z/.test(LOOP) && P0[0] > mid[0] && P0[1] < mid[1] && pB[0] > mid[0] && pB[1] < mid[1],
    `start=(${P0}) end=(${pB}) mid=(${mid[0].toFixed(2)},${mid[1].toFixed(2)})`);
  const armAngle = (a, b) => Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180 / Math.PI;
  check('E4 两条斜臂角度一致（≈42.63°）',
    Math.abs(armAngle(jR, jL) - 42.63) < 0.3 && Math.abs(armAngle(jL2, pB) - 42.63) < 0.3,
    `arm1=${armAngle(jR, jL).toFixed(2)}° arm2=${armAngle(jL2, pB).toFixed(2)}°`);
  const gap = Math.hypot(P0[0] - pB[0], P0[1] - pB[1]) - RING_SW;
  check('E5 开口可见：两端圆头不重叠（净开口 > 0）', gap > 1, `cap 中心距=${Math.hypot(P0[0] - pB[0], P0[1] - pB[1]).toFixed(2)} 净开口=${gap.toFixed(2)}`);
  const inner = r1 - RING_SW / 2;
  const plusReach = Math.max(pc.w, pc.h) / 2 + SYM_SW / 2;
  const minusReach = mc.w / 2 + SYM_SW / 2;
  check('E6 符号完全落在环内腔，不压环（净空 ≥ 3）',
    inner - plusReach >= 3 && inner - minusReach >= 3,
    `内腔半径=${inner.toFixed(2)} +外沿=${plusReach.toFixed(2)} −外沿=${minusReach.toFixed(2)}`);
  const vb = VB.split(' ').map(Number);
  check('E7 整体比例 = 官方标长宽比（≈2.169）', Math.abs(vb[2] / vb[3] - 2.169) < 0.01, `aspect=${(vb[2] / vb[3]).toFixed(3)}`);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const pages = [
    ['portal', 'index.html', 0, 4, 4],
    ['dossier', 'assets/starter/index.html', 2400, 4, 3],
    ['motion', 'assets/starter/motion-lab.html', 3200, 5, 12],
    ['scene3d', 'assets/starter/scene3d.html', 4000, 1, 1],
  ];
  for (const [name, rel, wait, minMarks, minGlyphs] of pages) {
    const p = await browser.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE(rel), { waitUntil: 'domcontentloaded' });
    await sleep(wait);
    await p.evaluate(() => {
      document.querySelectorAll('.boot,.gate,.unseal').forEach((e) => e.classList.add('off'));
      document.body.classList.remove('locked'); window._unsealed = true;
      document.querySelectorAll('[data-rev]').forEach((e) => e.classList.add('in'));
    });
    await sleep(400);
    const st = await p.evaluate(() => {
      const vis = (sel) => [...document.querySelectorAll(sel)].filter((g) => { const r = g.getBoundingClientRect(); return r.width > 6 && r.height > 3; });
      const m = vis('[data-rl-inf]'); const g = vis('[data-rl-glyph]');
      return { marks: m.length, glyphs: g.length, gdim: g.slice(0, 2).map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }) };
    });
    check(`${name}: 图形 ∞ ${st.marks}/${minMarks}+ 与文字小徽记 ${st.glyphs}/${minGlyphs}+ 均存在可见，无 pageerror`,
      st.marks >= minMarks && st.glyphs >= minGlyphs && errs.length === 0, JSON.stringify(st.gdim) + ' ' + errs.join('|'));
    await p.close();
  }
  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
