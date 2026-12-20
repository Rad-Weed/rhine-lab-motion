/* rhine-lab-motion · 0.19.3 统一纸比（每页每部分都是 16:10）+ 自适应适配
   A 档案册：8 个版面 ratio = 1.6，高度一致，内容不溢出（scrollHeight <= clientHeight+1）
   B 门户：首屏 scaffold + 4 张纸页 ratio = 1.6，内容不溢出，无横向溢出
   C 动效页：20 张纸页 ratio = 1.6，内容不溢出；小屏 zoom<1 且纸页完整落入导航下方
   D 跨页：三页所有部分比例都收敛到同一张纸 16:10（±0.01）
   E 4 个视口随机/固定抽样：缩放后比例不漂移
   run: NODE_PATH=... node tests/aspect-properties.test.js */
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TARGET = 16 / 10;
const TOL = 0.012;
let fails = 0;
function check(name, ok, detail) {
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -- ' + detail : ''));
}

const dossierProbe = () => {
  const spreads = [...document.querySelectorAll('section.spread')];
  return {
    zoom: parseFloat(document.getElementById('doc')?.style.zoom || '1') || 1,
    parts: spreads.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id, w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
    coverH: spreads[0].getBoundingClientRect().height,
  };
};
const portalProbe = () => {
  const parts = [document.querySelector('.hero-scaffold'), ...document.querySelectorAll('main.page > section.sheet')].filter(Boolean);
  return {
    zoom: parseFloat(document.body.style.zoom || '1') || 1,
    parts: parts.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id || 'hero', w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
    firstBottom: Math.round(parts[0].getBoundingClientRect().bottom + scrollY),
  };
};
const motionProbe = () => {
  const page = document.querySelector('.page');
  const parts = [...document.querySelectorAll('.page > section[id], .page > .mark-wrap')];
  return {
    zoom: parseFloat(page?.style.zoom || '1') || 1,
    parts: parts.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id, w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
  };
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const allRatios = [];

  /* ── A. 档案册 ─────────────────────────────────────────────── */
  {
    const p = await browser.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE('assets/starter/index.html'), { waitUntil: 'domcontentloaded' });
    await sleep(2300);
    await p.evaluate(() => {
      document.getElementById('unseal')?.classList.add('off');
      document.body.classList.remove('locked'); window._unsealed = true;
      document.querySelectorAll('[data-rev]').forEach((e) => e.classList.add('in'));
    });
    await sleep(450);
    const s = await p.evaluate(dossierProbe);
    check('A1 档案册 8 个版面全部存在', s.parts.length === 8, 'n=' + s.parts.length);
    const hs = s.parts.map((x) => x.h);
    check('A2 8 版面高度一致（同一张纸）', Math.max(...hs) - Math.min(...hs) <= 1.5, hs.map((h) => Math.round(h)).join(', '));
    check('A3 每个版面 ratio = 16:10（±0.012）', s.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL), s.parts.map((x) => x.ratio.toFixed(3)).join(', '));
    check('A4 每个版面内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.map((x) => x.id + ':' + x.over).join(' '));
    check('A5 1440×900 无横向溢出且不缩', s.sw <= s.iw + 1 && s.zoom === 1, `sw=${s.sw}/${s.iw} z=${s.zoom}`);
    allRatios.push(...s.parts.map((x) => x.ratio));
    // E: 视口抽样
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080], [1536, 864]]) {
      await p.setViewport({ width: w, height: h }); await sleep(300);
      const r = await p.evaluate(dossierProbe);
      const ok = r.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL && x.over <= 1) && r.zoom <= 1 && r.coverH <= r.vh + 1 && r.sw <= r.iw + 1;
      check(`A6.[${w}×${h}] 缩放 ${r.zoom} 下比例不漂移、封面入屏、无溢出`, ok, `z=${r.zoom} cover=${Math.round(r.coverH)}/${r.vh}`);
    }
    check('A7 无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* ── B. 门户 ───────────────────────────────────────────────── */
  {
    const p = await browser.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE('index.html'), { waitUntil: 'domcontentloaded' });
    await sleep(1800);
    const s = await p.evaluate(portalProbe);
    check('B1 门户 5 部分（首屏 + 4 纸页）', s.parts.length === 5, s.parts.map((x) => x.id).join(','));
    check('B2 首屏与纸页 ratio 均为 16:10（±0.012）', s.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL), s.parts.map((x) => x.id + ':' + x.ratio.toFixed(3)).join(' '));
    check('B3 纸页内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.map((x) => x.id + ':' + x.over).join(' '));
    check('B4 1440×900 无横向溢出、首屏完整入屏', s.sw <= s.iw + 1 && s.firstBottom <= s.vh + 1, `sw=${s.sw}/${s.iw} heroBottom=${s.firstBottom}/${s.vh}`);
    allRatios.push(...s.parts.map((x) => x.ratio));
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080]]) {
      await p.setViewport({ width: w, height: h }); await sleep(300);
      const r = await p.evaluate(portalProbe);
      const ok = r.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL && x.over <= 1) && r.zoom <= 1 && r.firstBottom <= r.vh + 1 && r.sw <= r.iw + 1;
      check(`B5.[${w}×${h}] 缩放 ${r.zoom} 下五部分同为 16:10、首屏入屏`, ok, `z=${r.zoom} heroBottom=${r.firstBottom}/${r.vh}`);
    }
    check('B6 无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* ── C. 动效页 ─────────────────────────────────────────────── */
  {
    const p = await browser.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE('assets/starter/motion-lab.html'), { waitUntil: 'domcontentloaded' });
    await sleep(3200);
    await p.evaluate(() => {
      document.querySelectorAll('.boot,.gate').forEach((e) => e.classList.add('off'));
      document.body.classList.remove('locked');
    });
    await sleep(450);
    const s = await p.evaluate(motionProbe);
    check('C1 动效页 20 张纸页全部存在', s.parts.length === 20, 'n=' + s.parts.length);
    check('C2 20 张纸页 ratio 均为 16:10（±0.012）', s.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL), s.parts.slice(0, 4).map((x) => x.id + ':' + x.ratio.toFixed(3)).join(' ') + ' …');
    check('C3 每张纸页内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.filter((x) => x.over > 1).map((x) => x.id + ':' + x.over).join(' ') || 'all 0');
    allRatios.push(...s.parts.map((x) => x.ratio));
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080]]) {
      await p.setViewport({ width: w, height: h }); await sleep(350);
      const r = await p.evaluate(motionProbe);
      const maxH = Math.max(...r.parts.map((x) => x.h));
      const ok = r.parts.every((x) => Math.abs(x.ratio - TARGET) <= TOL && x.over <= 1) && r.sw <= r.iw + 1 && maxH <= r.vh - 90;
      check(`C4.[${w}×${h}] 缩放 ${r.zoom} 下比例不漂移、单页可整屏读完`, ok, `z=${r.zoom} maxPartH=${Math.round(maxH)}/${r.vh}`);
    }
    check('C5 无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* ── D. 跨页同一张纸 ───────────────────────────────────────── */
  {
    const min = Math.min(...allRatios), max = Math.max(...allRatios);
    check('D1 三页所有部分（8+5+20=33）共用同一张 16:10 纸', allRatios.length === 33 && min >= TARGET - TOL && max <= TARGET + TOL, `n=${allRatios.length} min=${min.toFixed(4)} max=${max.toFixed(4)}`);
  }

  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
