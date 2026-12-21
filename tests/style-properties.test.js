/* rhine-lab-motion · 0.19.0 风格断言 + 动效探针 + 等比适配
   D1 反模式静态扫描（emoji / 单边彩色粗边框 / 圆角 >2px）+ 样式源文件同步
   D2 档案册视口适配（doc zoom 随屏，封面 <= 视口高；导航高亮准确）
   D3 文字入场探针（门户副标 scramble / 3D HUD 解码：中途变化、终态收敛）
   运行：NODE_PATH=... node tests/style-properties.test.js */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(name, cond, detail) {
  const ok = !!cond;
  if (!ok) failures++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -- ' + detail : ''));
}

/* D1 static scan */
(function d1() {
  const htmls = ['index.html', 'assets/starter/index.html', 'assets/starter/motion-lab.html', 'assets/starter/scene3d.html', 'assets/starter/pattern-board.html'];
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;
  const emojiHits = [], barHits = [], radiusHits = [];
  for (const rel of htmls) {
    const s = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const body = s.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    const em = body.match(emojiRe);
    if (em) emojiHits.push(rel + ':' + em.join(''));
    const css = (s.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join('\n');
    const rules = css.match(/[^{}]+\{[^{}]*\}/g) || [];
    for (const r of rules) {
      const sel = r.slice(0, r.indexOf('{')).trim();
      const decl = r.slice(r.indexOf('{') + 1);
      if (!/bracket-bar|\.tri\b|@keyframes|@media/.test(sel)) {
        const bm = decl.match(/border-(?:left|right|top|bottom)\s*:\s*(\d+)px\s+solid\s+([^;}]+)/g);
        if (bm) bm.forEach((one) => {
          const p = one.match(/(\d+)px/);
          const col = one.split(/\s+/).pop();
          if (p && +p[1] >= 3 && !/transparent/i.test(col)) barHits.push(rel + ' ' + sel.slice(-36) + ' -> ' + one);
        });
      }
      const rm = decl.match(/border-radius\s*:\s*([^;}]+)/g) || [];
      rm.forEach((one) => {
        const vals = (one.match(/(\d+(?:\.\d+)?)px/g) || []).map((x) => parseFloat(x));
        if (vals.some((v) => v > 2)) radiusHits.push(rel + ' ' + sel.slice(-36) + ' -> ' + one);
      });
    }
  }
  check('D1a visible text has no emoji/dingbat', emojiHits.length === 0, emojiHits.join(' | '));
  check('D1b no single-side colored border >= 3px (bracket/tri whitelist)', barHits.length === 0, barHits.slice(0, 3).join(' | '));
  check('D1c no border-radius > 2px rules', radiusHits.length === 0, radiusHits.slice(0, 3).join(' | '));
  // D1d/e 源文件同步：动效页内联样式必须等于 rhinelab.css / lab-retrofit.*（否则重新注入会回滚修过的样式）
  {
    const html = fs.readFileSync(path.join(ROOT, 'assets/starter/motion-lab.html'), 'utf8');
    const css = fs.readFileSync(path.join(ROOT, 'assets/starter/rhinelab.css'), 'utf8').trimEnd();
    const rc = fs.readFileSync(path.join(ROOT, 'assets/dossier/lab-retrofit.css'), 'utf8').trimEnd();
    const rj = fs.readFileSync(path.join(ROOT, 'assets/dossier/lab-retrofit.js'), 'utf8').trimEnd();
    const m1 = html.match(/<style>\n([\s\S]*?)\n<\/style>/);
    const m2 = html.match(/<!--LAB-RETROFIT:START-->\n<style>\n([\s\S]*?)\n<\/style>\n<!--LAB-RETROFIT:END-->/);
    const m3 = html.match(/<!--LAB-RETROFIT:START-->\n<script>\n([\s\S]*?)\n<\/script>\n<!--LAB-RETROFIT:END-->/);
    check('D1d motion-lab 首块内联样式 === rhinelab.css 源文件', !!m1 && m1[1] === css, m1 ? 'diff' : 'block missing');
    check('D1e motion-lab 注入块 === lab-retrofit.css / .js 源文件', !!m2 && m2[1] === rc && !!m3 && m3[1] === rj, 'retrofit block diff');
  }
})();

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });

  /* D2 dossier fit-to-viewport */
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE('assets/starter/index.html'), { waitUntil: 'domcontentloaded' });
    await sleep(2200);
    await p.evaluate(() => { const d = document.getElementById('unseal'); if (d) d.classList.add('off'); document.body.classList.remove('locked'); window._unsealed = true; });
    const probes = [[1440, 900], [1280, 760], [1080, 620], [1920, 1080]];
    const rows = [];
    for (const [w, h] of probes) {
      await p.setViewport({ width: w, height: h });
      await sleep(280);
      const m = await p.evaluate(() => {
        const doc = document.getElementById('doc');
        const cover = doc.querySelector('.spread');
        return { zoom: parseFloat(doc.style.zoom || '1'), coverH: cover.getBoundingClientRect().height, vh: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, pan: document.documentElement.classList.contains('rl-pan') };
      });
      rows.push({ w, h, ...m });
    }
    check('D2a 版心不被窗口挤压：封面布局高度恒为 738（视觉高度 = 738 × zoom）', rows.every((r) => Math.abs(r.coverH / r.zoom - 738) <= 2), rows.map((r) => r.w + 'x' + r.h + ' z=' + r.zoom + ' layoutH=' + Math.round(r.coverH / r.zoom)).join(' ; '));
    check('D2b 缩放下限 0.9（1440/1280/1920 为 1，1080 为 0.9）', rows[0].zoom === 1 && rows[1].zoom === 1 && rows[2].zoom === 0.9 && rows[3].zoom === 1, rows.map((r) => r.zoom).join(','));
    check('D2c 宽窗口无横向溢出；窄窗口允许横向平移（html.rl-pan）', rows.every((r) => r.sw <= r.iw + 1 || r.pan), rows.map((r) => r.sw + '/' + r.iw + (r.pan ? '(pan)' : '')).join(' ; '));
    await p.setViewport({ width: 1280, height: 760 });
    await p.evaluate(() => document.querySelector('#nav a[href="#s04"]').click());
    await sleep(1500);
    const nav = await p.evaluate(() => ({ active: document.querySelector('#nav a.on')?.getAttribute('href'), top: Math.round(document.getElementById('s04').getBoundingClientRect().top), mh: Math.round(document.querySelector('.masthead').getBoundingClientRect().bottom) }));
    check('D2d 缩放后导航落位与高亮仍准确（s04 落在报头下 4-30px）', nav.active === '#s04' && nav.top >= nav.mh && nav.top <= nav.mh + 30, JSON.stringify(nav));
    check('D2e 无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* D3 motion probe: text entrance really runs */
  async function probeText(rel, selector, waitMs) {
    const p = await browser.newPage();
    await p.evaluateOnNewDocument((sel) => {
      window.__probe = [];
      const loop = () => {
        const el = document.querySelector(sel);
        if (el) window.__probe.push(el.textContent);
        if (performance.now() < 1800) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }, selector);
    await p.goto(PAGE(rel), { waitUntil: 'domcontentloaded' });
    await sleep(waitMs);
    const out = await p.evaluate((sel) => ({ samples: window.__probe, final: document.querySelector(sel)?.textContent || '' }), selector);
    await p.close();
    return out;
  }
  {
    const r = await probeText('index.html', '.hero-h1 .en', 1100);
    const distinct = new Set(r.samples).size;
    check('D3a 门户 hero 副标 scramble 在播（采样含多个中间态，终态收敛）', distinct >= 3 && r.final.includes('RHINE LAB EDITORIAL'), 'distinct=' + distinct + ' final=' + r.final.slice(0, 40));
  }
  {
    const r = await probeText('assets/starter/scene3d.html', '#hudTitle', 1200);
    const distinct = new Set(r.samples).size;
    check('D3b 3D 档案册 HUD 标题解码在播（中间态>=3，终态=ARCHIVE ROLL...）', distinct >= 3 && /^ARCHIVE ROLL \/\/ 420 SHEETS/.test(r.final), 'distinct=' + distinct + ' final=' + r.final.slice(0, 40));
  }

  await browser.close();
  console.log('\n' + (failures ? 'FAILED ' + failures : 'ALL PASS'));
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
