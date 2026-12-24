/* rhine-lab-motion · 0.19.4 统一纸比（每页内部同一张纸：视效 16:10 / 门户 16:9 / 动效 2:1）+ 自适应适配
   A 档案册：8 个版面 ratio = 1.6，高度一致，内容不溢出（scrollHeight <= clientHeight+1）
   B 门户：首屏 scaffold + 4 张纸页 ratio = 1.6，内容不溢出，无横向溢出
   C 动效页：20 张纸页 ratio = 1.6，内容不溢出；小屏 zoom<1 且纸页完整落入导航下方
   D 每页内部：同页所有部分收敛到同一纸比（按内容密度选 16:10 / 16:9 / 2:1）
   E 4 个视口随机/固定抽样：缩放后比例不漂移
   run: NODE_PATH=... node tests/aspect-properties.test.js */
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AR_DOSSIER = 16 / 10;   /* 0.19.4: 视效页 16:10 */
const AR_PORTAL = 16 / 9;     /* 门户 16:9（首屏 1440×810 / 纸页 1144×643，z=1 不缩字） */
const AR_MOTION = 2;          /* 动效页 2:1（纸页 1140×570，减少留白） */
const TOL = 0.012;
let fails = 0;
function check(name, ok, detail) {
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -- ' + detail : ''));
}

const dossierProbe = () => {
  const fillOf = (el) => {
    const r = el.getBoundingClientRect();
    let top = Infinity, bottom = -Infinity;
    [...el.querySelectorAll('*')].forEach((c) => {
      const cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
      const q = c.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return;
      if (q.top < top) top = q.top; if (q.bottom > bottom) bottom = q.bottom;
    });
    return r.height ? Math.max(0, bottom - top) / r.height : 0;
  };
  const spreads = [...document.querySelectorAll('section.spread')];
  return {
    zoom: parseFloat(document.getElementById('doc')?.style.zoom || '1') || 1,
    parts: spreads.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id, w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight, fill: +fillOf(s).toFixed(2) };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
    coverH: spreads[0].getBoundingClientRect().height,
    pan: document.documentElement.classList.contains('rl-pan'),
  };
};
const portalProbe = () => {
  const fillOf = (el) => {
    const r = el.getBoundingClientRect();
    let top = Infinity, bottom = -Infinity;
    [...el.querySelectorAll('*')].forEach((c) => {
      const cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
      const q = c.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return;
      if (q.top < top) top = q.top; if (q.bottom > bottom) bottom = q.bottom;
    });
    return r.height ? Math.max(0, bottom - top) / r.height : 0;
  };
  const parts = [document.querySelector('.hero-scaffold'), ...document.querySelectorAll('main.page > section.sheet')].filter(Boolean);
  return {
    zoom: parseFloat(document.body.style.zoom || '1') || 1,
    parts: parts.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id || 'hero', w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight, fill: +fillOf(s).toFixed(2) };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
    firstBottom: Math.round(parts[0].getBoundingClientRect().bottom + scrollY),
    pan: document.documentElement.classList.contains('rl-pan'),
  };
};
const motionProbe = () => {
  const fillOf = (el) => {
    const r = el.getBoundingClientRect();
    let top = Infinity, bottom = -Infinity;
    [...el.querySelectorAll('*')].forEach((c) => {
      const cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
      const q = c.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return;
      if (q.top < top) top = q.top; if (q.bottom > bottom) bottom = q.bottom;
    });
    return r.height ? Math.max(0, bottom - top) / r.height : 0;
  };
  const page = document.querySelector('.page');
  const parts = [...document.querySelectorAll('.page > section[id], .page > .mark-wrap')];
  return {
    zoom: parseFloat(page?.style.zoom || '1') || 1,
    parts: parts.map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id, w: r.width, h: r.height, ratio: r.width / r.height, over: s.scrollHeight - s.clientHeight, fill: +fillOf(s).toFixed(2) };
    }),
    sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight,
    pan: document.documentElement.classList.contains('rl-pan'),
  };
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const allRatios = { dossier: [], portal: [], motion: [] };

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
    check('A1 档案册 9 个版面全部存在', s.parts.length === 9, 'n=' + s.parts.length);
    const hs = s.parts.map((x) => x.h);
    check('A2 9 版面高度一致（同一张纸）', Math.max(...hs) - Math.min(...hs) <= 1.5, hs.map((h) => Math.round(h)).join(', '));
    check('A3 视效页每个版面 ratio = 16:10（±0.012）', s.parts.every((x) => Math.abs(x.ratio - AR_DOSSIER) <= TOL), s.parts.map((x) => x.ratio.toFixed(3)).join(', '));
    check('A4 每个版面内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.map((x) => x.id + ':' + x.over).join(' '));
    check('A5 1440×900 无横向溢出且不缩', s.sw <= s.iw + 1 && s.zoom === 1, `sw=${s.sw}/${s.iw} z=${s.zoom}`);
    allRatios.dossier.push(...s.parts.map((x) => x.ratio));
    // E: 视口抽样
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080], [1536, 864]]) {
      await p.setViewport({ width: w, height: h }); await sleep(300);
      const r = await p.evaluate(dossierProbe);
      const ok = r.parts.every((x) => Math.abs(x.ratio - AR_DOSSIER) <= TOL && x.over <= 1) && r.zoom <= 1 && r.zoom >= 0.9 && (r.sw <= r.iw + 1 || r.pan);
      check(`A6.[${w}×${h}] 缩放 ${r.zoom}（≥0.9）下比例不漂移、版心不挤压、无内部溢出`, ok, `z=${r.zoom} cover=${Math.round(r.coverH)} pan=${r.pan}`);
    }
    check('A8 视效页 8 版面均无大片空白（内容填充率 ≥ 0.68）', s.parts.every((x) => x.fill >= 0.68), s.parts.map((x) => x.id + ':' + x.fill).join(' '));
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
    check('B2 门户 5 部分 ratio 均为 16:9（±0.012）', s.parts.every((x) => Math.abs(x.ratio - AR_PORTAL) <= TOL), s.parts.map((x) => x.id + ':' + x.ratio.toFixed(3)).join(' '));
    check('B3 纸页内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.map((x) => x.id + ':' + x.over).join(' '));
    check('B4 1440×900 无横向溢出且不缩', s.sw <= s.iw + 1 && s.zoom === 1, `sw=${s.sw}/${s.iw} z=${s.zoom}`);
    allRatios.portal.push(...s.parts.map((x) => x.ratio));
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080]]) {
      await p.setViewport({ width: w, height: h }); await sleep(300);
      const r = await p.evaluate(portalProbe);
      const ok = r.parts.every((x) => Math.abs(x.ratio - AR_PORTAL) <= TOL && x.over <= 1) && r.zoom <= 1 && r.zoom >= 0.9 && (r.sw <= r.iw + 1 || r.pan);
      check(`B5.[${w}×${h}] 缩放 ${r.zoom}（≥0.9）下五部分同为 16:9、无内部溢出`, ok, `z=${r.zoom} pan=${r.pan}`);
    }
    check('B6 门户 5 部分均无大片空白（填充率 ≥ 0.70）', s.parts.every((x) => x.fill >= 0.70), s.parts.map((x) => x.id + ':' + x.fill).join(' '));
    check('B7 无 pageerror', errs.length === 0, errs.join(' | '));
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
    check('C1 动效页 21 张纸页全部存在', s.parts.length === 21, 'n=' + s.parts.length);
    check('C2 动效页 20 张纸页 ratio 均为 2:1（±0.012）', s.parts.every((x) => Math.abs(x.ratio - AR_MOTION) <= TOL), s.parts.slice(0, 4).map((x) => x.id + ':' + x.ratio.toFixed(3)).join(' ') + ' …');
    check('C3 每张纸页内容不溢出固定纸页', s.parts.every((x) => x.over <= 1), s.parts.filter((x) => x.over > 1).map((x) => x.id + ':' + x.over).join(' ') || 'all 0');
    allRatios.motion.push(...s.parts.map((x) => x.ratio));
    for (const [w, h] of [[1280, 760], [1080, 620], [1920, 1080]]) {
      await p.setViewport({ width: w, height: h }); await sleep(350);
      const r = await p.evaluate(motionProbe);
      const maxH = Math.max(...r.parts.map((x) => x.h));
      const ok = r.parts.every((x) => Math.abs(x.ratio - AR_MOTION) <= TOL && x.over <= 1) && r.zoom >= 0.9 && (r.sw <= r.iw + 1 || r.pan);
      check(`C4.[${w}×${h}] 缩放 ${r.zoom}（≥0.9）下比例不漂移、无内部溢出`, ok, `z=${r.zoom} maxPartH=${Math.round(maxH)} pan=${r.pan}`);
    }
    check('C6 动效页 20 节均无大片空白（SPEC 面板吸收留白，填充率 ≥ 0.68）', s.parts.every((x) => x.fill >= 0.68), s.parts.map((x) => x.id + ':' + x.fill).join(' '));
    check('C5 无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* ── D. 每页内部统一（同页各部分同一张纸，比例按内容密度选取） ── */
  {
    const mm = (arr) => [Math.min(...arr), Math.max(...arr)];
    const d = mm(allRatios.dossier), p = mm(allRatios.portal), m = mm(allRatios.motion);
    check('D1 每页内部纸比统一：视效 9×16:10 / 门户 5×16:9 / 动效 21×2:1',
      allRatios.dossier.length === 9 && d[0] >= AR_DOSSIER - TOL && d[1] <= AR_DOSSIER + TOL &&
      allRatios.portal.length === 5 && p[0] >= AR_PORTAL - TOL && p[1] <= AR_PORTAL + TOL &&
      allRatios.motion.length === 21 && m[0] >= AR_MOTION - TOL && m[1] <= AR_MOTION + TOL,
      `dossier ${d.map((x) => x.toFixed(3))} · portal ${p.map((x) => x.toFixed(3))} · motion ${m.map((x) => x.toFixed(3))}`);
  }

  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
