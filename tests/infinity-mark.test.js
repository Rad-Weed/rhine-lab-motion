/* rhine-lab-motion · 0.19.6 无穷号唯一规范（canonical ∞ mark + 文字内联小徽记 + 空隙几何断言）
   规范几何：viewBox 120×60，双等圆环（交叉于 60,30），左环内 +（currentColor）、右环内 −（#e9521c）。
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

const LOOP = 'M10 30C10 4 48 4 60 30C72 56 110 56 110 30C110 4 72 4 60 30C48 56 10 56 10 30Z';
const PLUS = 'M35 20V40M26 30H44';
const MINUS = 'M76 30H94';

const FILES = {
  'index.html': { marks: 4, glyphs: 4 },
  'assets/starter/index.html': { marks: 5, glyphs: 3 },
  'assets/starter/motion-lab.html': { marks: 6, glyphs: 12 },
  'assets/starter/scene3d.html': { marks: 1, glyphs: 1 },
};
const OLD_SIGNATURES = [
  'cx="29" cy="20" r="14"', 'cx="83" cy="10"', 'cx="82" cy="56" r="31"',
  'cx="268" cy="36"', 'cx="38" cy="22" r="14"', 'cx="9.5"', 'cx="15" cy="11"', 'cx="38" cy="9"',
  'data-inf-1', 'data-inf-2', 'M35 20V40M25 30H45', 'M75 30H95',
  'M30 20V40M21 30H39', 'M81 30H99',  // 0.19.6 贴环壁过开，已废弃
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
      byCls['inf-minus'] && byCls['inf-minus'].includes(`d="${MINUS}"`) && /stroke="#e9521c"/.test(byCls['inf-minus']);
    allMarks.push({ rel, ok, html: html.slice(0, 70) });
  }

  const glyphs = [...s.matchAll(/<svg\b[^>]*\bdata-rl-glyph="1"[^>]*>([\s\S]*?)<\/svg>/g)].map((m) => m[1]);
  check(`${rel}: 文字内联 ∞ 小徽记数量 = ${expected.glyphs}`, glyphs.length === expected.glyphs, 'got ' + glyphs.length);
  for (const body of glyphs) {
    const ok = body.includes(`d="${LOOP}"`) && body.includes(`d="${PLUS}"`) && body.includes(`d="${MINUS}"`) && /stroke="#e9521c"/.test(body);
    allGlyphs.push({ rel, ok });
  }

  const masked = s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title[\s\S]*?<\/title>/g, '');
  const textInf = [...masked.matchAll(/>([^<>]*)</g)].filter((m) => m[1].includes('\u221e')).map((m) => m[1].trim().slice(0, 40));
  check(`${rel}: 可见文本中已无 unicode ∞ 字符`, textInf.length === 0, textInf.join(' | ') || 'clean');

  const stale = OLD_SIGNATURES.filter((sig) => s.includes(sig));
  check(`${rel}: 旧 ∞ 画法（O 形/双圆/圆点/旧 d/文字 ∞ 四件套）已清零`, stale.length === 0, stale.join(' | ') || 'clean');
}
const badMarks = allMarks.filter((m) => !m.ok);
const badGlyphs = allGlyphs.filter((m) => !m.ok);
check('16 处图形 ∞：恰好 3 条 path（inf-loop / inf-plus / inf-minus），d 完全相同，− 为橙色', badMarks.length === 0 && allMarks.length === 16, badMarks.map((m) => m.rel + ' ' + m.html).join(' ; ') || `marks=${allMarks.length}`);
check('20 处文字小徽记：三条 d 与图形 canonical 完全一致', badGlyphs.length === 0 && allGlyphs.length === 20, badGlyphs.map((m) => m.rel).join(',') || `glyphs=${allGlyphs.length}`);

{
  const s = fs.readFileSync(path.join(ROOT, 'assets/starter/scene3d.html'), 'utf8');
  check('3D 画布纹理 drawInfMark：与 SVG 同几何（环 bezier + 空隙最长轴中点 ±25 处符号）',
    s.includes('function drawInfMark(c, cx, cy, s, ink, accent)') &&
    s.includes('bezierCurveTo(-50, -26, -12, -26, 0, 0)') &&
    s.includes('c.moveTo(-25, -10); c.lineTo(-25, 10);') &&
    s.includes('c.moveTo(-34, 0); c.lineTo(-16, 0);') &&
    s.includes('c.moveTo(16, 0); c.lineTo(34, 0);') &&
    s.includes('drawInfMark(x, W - 74, 224, 0.7,') &&
    s.includes('drawInfMark(x, T - 66, T - 68, 0.46,'));
}

/* E. 几何定义（0.19.6）：+ / − 的重心 = 该环「水滴状空隙」最长轴的中点
   做法：把环的两段贝塞尔内缩半个描边（6/2=3）得到内腔边界 → 找尖端（两条内缩线在 y=30 的交点）
   → 求内腔点集的直径（最长轴）及其两端 → 断言符号重心与之重合（±1），且墨迹完全落在空隙内。 */
{
  const HALF = 3;
  const TOP = [[10, 30], [10, 4], [48, 4], [60, 30]];
  const BOT = [[60, 30], [48, 56], [10, 56], [10, 30]];
  const bez = (P, t) => { const u = 1 - t; return [
    u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
    u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]; };
  const dbez = (P, t) => { const u = 1 - t; return [
    3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]),
    3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1])]; };
  const C = [35, 30];
  const inner = (P, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n; const [x, y] = bez(P, t); const [dx, dy] = dbez(P, t);
      const L = Math.hypot(dx, dy) || 1e-9; const nx = -dy / L, ny = dx / L;
      let cx = x + nx * HALF, cy = y + ny * HALF;
      if (Math.hypot(cx - C[0], cy - C[1]) > Math.hypot(x - C[0], y - C[1])) { cx = x - nx * HALF; cy = y - ny * HALF; }
      pts.push([cx, cy]);
    }
    return pts;
  };
  const top = inner(TOP, 600), bot = inner(BOT, 600);
  const crossY = (pts) => {
    const xs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if ((y1 - 30) * (y2 - 30) <= 0 && y1 !== y2) xs.push(x1 + (30 - y1) / (y2 - y1) * (x2 - x1));
    }
    return xs;
  };
  const tipX = Math.max(...crossY(top).filter((x) => x > 40));
  const poly = top.filter((p) => p[0] <= tipX).concat(bot.filter((p) => p[0] <= tipX));
  let best = { d: 0, a: null, b: null };
  for (let i = 0; i < poly.length; i += 2) {
    for (let j = i; j < poly.length; j += 2) {
      const d = (poly[i][0] - poly[j][0]) ** 2 + (poly[i][1] - poly[j][1]) ** 2;
      if (d > best.d) best = { d, a: poly[i], b: poly[j] };
    }
  }
  const len = Math.sqrt(best.d);
  const mid = [(best.a[0] + best.b[0]) / 2, (best.a[1] + best.b[1]) / 2];
  const inside = (pt, P) => {
    let c = false;
    for (let i = 0, n = P.length; i < n; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n];
      if (((y1 > pt[1]) !== (y2 > pt[1])) && (pt[0] < ((x2 - x1) * (pt[1] - y1)) / (y2 - y1) + x1)) c = !c;
    }
    return c;
  };
  const clearance = (pt, P) => {
    let m = Infinity;
    for (let i = 0, n = P.length; i < n; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n];
      const dx = x2 - x1, dy = y2 - y1; const L2 = dx * dx + dy * dy || 1e-12;
      const t = Math.max(0, Math.min(1, ((pt[0] - x1) * dx + (pt[1] - y1) * dy) / L2));
      m = Math.min(m, Math.hypot(pt[0] - (x1 + t * dx), pt[1] - (y1 + t * dy)));
    }
    return m;
  };
  const segs = (d) => {
    const toks = d.match(/[MLHVZ]|-?\d+(\.\d+)?/g) || [];
    let x = 0, y = 0, cur = null; const out = [];
    for (let i = 0; i < toks.length; i++) {
      const k = toks[i];
      if (k === 'M' || k === 'L') { const nx = +toks[++i], ny = +toks[++i]; if (k === 'L' && cur) out.push([cur, [nx, ny]]); cur = [nx, ny]; x = nx; y = ny; }
      else if (k === 'H') { const nx = +toks[++i]; if (cur) out.push([cur, [nx, y]]); cur = [nx, y]; x = nx; }
      else if (k === 'V') { const ny = +toks[++i]; if (cur) out.push([cur, [x, ny]]); cur = [x, ny]; y = ny; }
    }
    return out;
  };
  const center = (d) => {
    const p = segs(d).flat(); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  const pc = center(PLUS), mc = center(MINUS);
  check('E1 左环水滴空隙最长轴中点 ≈ (34.8, 30)，+ 的重心落在其上（±1）',
    Math.abs(pc[0] - mid[0]) <= 1 && Math.abs(pc[1] - mid[1]) <= 1,
    `mid=(${mid[0].toFixed(2)},${mid[1].toFixed(2)}) plus=(${pc[0]},${pc[1]})`);
  check('E2 − 的重心 = 右环镜像中点（120 − x）',
    Math.abs(mc[0] - (120 - mid[0])) <= 1 && Math.abs(mc[1] - mid[1]) <= 1,
    `mirror=(${(120 - mid[0]).toFixed(2)},${mid[1].toFixed(2)}) minus=(${mc[0]},${mc[1]})`);
  const mirrorPoly = poly.map((p) => [120 - p[0], p[1]]);
  const rectsOf = (d, P) => segs(d).map(([a, b]) => {
    const vertical = Math.abs(a[0] - b[0]) < 1e-6;
    const x1 = Math.min(a[0], b[0]) - (vertical ? 2.5 : 0), x2 = Math.max(a[0], b[0]) + (vertical ? 2.5 : 0);
    const y1 = Math.min(a[1], b[1]) - (vertical ? 0 : 2.5), y2 = Math.max(a[1], b[1]) + (vertical ? 0 : 2.5);
    return [[x1, y1], [x2, y1], [x1, y2], [x2, y2]].map((c) => ({ c, in: inside(c, P), cl: clearance(c, P) }));
  }).flat();
  const all = rectsOf(PLUS, poly).concat(rectsOf(MINUS, mirrorPoly));
  const okAll = all.every((r) => r.in);
  const minCl = Math.min(...all.map((r) => r.cl));
  check('E3 + / − 墨迹（含 5 宽描边）完全落在各自空隙内，不压环', okAll,
    all.map((r) => r.cl.toFixed(1)).join(','));
  check('E4 符号与环内壁最小净空 ≥ 3', minCl >= 3, 'min clearance=' + minCl.toFixed(2));
  check('E5 最长轴水平、两端在 y≈30，长度 ≈ 43.6',
    Math.abs(best.a[1] - 30) < 0.5 && Math.abs(best.b[1] - 30) < 0.5 && Math.abs(len - 43.6) < 0.6,
    `len=${len.toFixed(2)} ends=(${best.a[0].toFixed(1)},${best.a[1].toFixed(1)})/(${best.b[0].toFixed(1)},${best.b[1].toFixed(1)})`);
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
      const minus = document.querySelector('[data-rl-inf] .inf-minus');
      return { marks: m.length, glyphs: g.length, gdim: g.slice(0, 2).map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }), minusColor: minus ? getComputedStyle(minus).stroke : '' };
    });
    check(`${name}: 图形 ∞ ${st.marks}/${minMarks}+ 与文字小徽记 ${st.glyphs}/${minGlyphs}+ 均存在可见，无 pageerror`,
      st.marks >= minMarks && st.glyphs >= minGlyphs && errs.length === 0, JSON.stringify(st.gdim) + ' ' + errs.join('|'));
    await p.close();
  }
  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
