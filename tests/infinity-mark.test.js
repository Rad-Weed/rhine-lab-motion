/* rhine-lab-motion · 0.19.5 无穷号唯一规范（canonical ∞ mark + 文字内联小徽记）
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
const PLUS = 'M30 20V40M21 30H39';
const MINUS = 'M81 30H99';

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
  check('3D 画布纹理 drawInfMark：与 SVG 同几何（环 bezier + 两环中心 ±30 处符号）',
    s.includes('function drawInfMark(c, cx, cy, s, ink, accent)') &&
    s.includes('bezierCurveTo(-50, -26, -12, -26, 0, 0)') &&
    s.includes('c.moveTo(-30, -10); c.lineTo(-30, 10);') &&
    s.includes('c.moveTo(-39, 0); c.lineTo(-21, 0);') &&
    s.includes('c.moveTo(21, 0); c.lineTo(39, 0);') &&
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
