/* rhine-lab-motion · 0.19.4 无穷号唯一规范（canonical ∞ mark）
   规范几何：viewBox 120×60，双等圆环（交叉于 60,30），左环内 +（currentColor）、右环内 −（#e9521c）。
   全站 16 处图形 ∞ 必须使用完全相同的 path d / class / stroke；画布纹理用同几何的 drawInfMark。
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
const PLUS = 'M35 20V40M25 30H45';
const MINUS = 'M75 30H95';

const FILES = {
  'index.html': 4,
  'assets/starter/index.html': 5,
  'assets/starter/motion-lab.html': 6,
  'assets/starter/scene3d.html': 1,
};
const OLD_SIGNATURES = [
  'cx="29" cy="20" r="14"', 'cx="83" cy="10"', 'cx="82" cy="56" r="31"',
  'cx="268" cy="36"', 'cx="38" cy="22" r="14"', 'cx="9.5"', 'cx="15" cy="11"', 'cx="38" cy="9"',
  'data-inf-1', 'data-inf-2',
  '＋<tspan fill="#e9521c">−</tspan>＝∞',
];

const allMarks = [];
for (const [rel, expected] of Object.entries(FILES)) {
  const s = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const groups = [...s.matchAll(/<g\b[^>]*\bdata-rl-inf="1"[^>]*>([\s\S]*?)<\/g>/g)].map((m) => m[0] + '\u0000' + m[1]);
  check(`${rel}: canonical ∞ 标记数量 = ${expected}`, groups.length === expected, 'got ' + groups.length);
  for (const g of groups) {
    const html = g.split('\u0000')[0];
    const body = g.split('\u0000')[1];
    const paths = [...body.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
    const byCls = {};
    for (const p of paths) {
      const cls = (p.match(/class="([^"]+)"/) || [])[1] || '';
      byCls[cls] = p;
    }
    const loopOk = byCls['inf-loop'] && byCls['inf-loop'].includes(`d="${LOOP}"`);
    const plusOk = byCls['inf-plus'] && byCls['inf-plus'].includes(`d="${PLUS}"`);
    const minusOk = byCls['inf-minus'] && byCls['inf-minus'].includes(`d="${MINUS}"`) && /stroke="#e9521c"/.test(byCls['inf-minus']);
    allMarks.push({ rel, n: paths.length, ok: paths.length === 3 && loopOk && plusOk && minusOk, html: html.slice(0, 70) });
  }
  const stale = OLD_SIGNATURES.filter((sig) => s.includes(sig));
  check(`${rel}: 旧 ∞ 画法（O 形/双圆/圆点/文字 ∞ 四件套）已清零`, stale.length === 0, stale.join(' | ') || 'clean');
}
const bad = allMarks.filter((m) => !m.ok);
check('全部图形 ∞：恰好 3 条 path（inf-loop / inf-plus / inf-minus），d 完全相同，− 为橙色', bad.length === 0 && allMarks.length === 16, bad.map((m) => m.rel + ' ' + m.html).join(' ; ') || `marks=${allMarks.length}`);

{
  const s = fs.readFileSync(path.join(ROOT, 'assets/starter/scene3d.html'), 'utf8');
  check('3D 画布纹理 drawInfMark：与 SVG 同几何（bezierCurveTo(-50,-26,-12,-26,0,0) / + - 坐标）',
    s.includes('function drawInfMark(c, cx, cy, s, ink, accent)') &&
    s.includes('bezierCurveTo(-50, -26, -12, -26, 0, 0)') &&
    s.includes('c.moveTo(-25, -10); c.lineTo(-25, 10);') &&
    s.includes('c.moveTo(15, 0); c.lineTo(35, 0);') &&
    s.includes('drawInfMark(x, W - 74, 224, 0.7,') &&
    s.includes('drawInfMark(x, T - 66, T - 68, 0.46,'));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const pages = [
    ['portal', 'index.html', 0, 4],
    ['dossier', 'assets/starter/index.html', 2400, 4],
    ['motion', 'assets/starter/motion-lab.html', 3200, 5],
    ['scene3d', 'assets/starter/scene3d.html', 4000, 1],
  ];
  for (const [name, rel, wait, minVisible] of pages) {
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
      const all = [...document.querySelectorAll('[data-rl-inf]')];
      const vis = all.filter((g) => { const r = g.getBoundingClientRect(); return r.width > 8 && r.height > 4; }).map((g) => { const r = g.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      const minus = all[0]?.querySelector('.inf-minus');
      return { total: all.length, visible: vis.length, dims: vis.slice(0, 3), minusColor: minus ? getComputedStyle(minus).stroke : '' };
    });
    check(`${name}: ∞ 标记存在且可见（${st.visible}/${minVisible}+，共 ${st.total}）`, st.total >= minVisible && st.visible >= minVisible && errs.length === 0, JSON.stringify(st.dims) + ' ' + errs.join('|'));
    await p.close();
  }
  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
