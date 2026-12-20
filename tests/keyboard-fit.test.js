/* rhine-lab-motion · 0.19.2/0.19.4 键盘翻页 + 门户等比适配
   三页（门户 / 视效页 / 动效页）：
   Space / ArrowDown / PageDown → 下一部分；ArrowUp / PageUp → 上一部分
   落位断言：目标顶部 = 期望锚点（误差 <= 3px），且 active 索引正确
   门户适配：1080x620 → zoom<1 且无横向溢出；1440x900 → zoom=1
   run: NODE_PATH=... node tests/keyboard-fit.test.js */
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

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1280, height: 760 },
  });

  const cfg = [
    {
      name: 'portal', rel: 'index.html',
      setup: () => {},
      secs: () => [document.getElementById('top'), ...document.querySelectorAll('main.page > section.sheet[id]')].filter(Boolean),
      info: () => {
        const mh = document.querySelector('.masthead').getBoundingClientRect();
        const arr = [document.getElementById('top'), ...document.querySelectorAll('main.page > section.sheet[id]')].filter(Boolean);
        let cur = 0; arr.forEach((e, i) => { if (e.getBoundingClientRect().top <= mh.height + 10 + 70) cur = i; });
        return { cur, top: Math.round(arr[Math.min(cur, arr.length - 1)].getBoundingClientRect().top), mh: Math.round(mh.height), n: arr.length, zoom: parseFloat(document.body.style.zoom || '1') };
      },
      targetRange: (info) => [info.mh, info.mh + 30],
    },
    {
      name: 'dossier', rel: 'assets/starter/index.html',
      setup: () => { document.getElementById('unseal')?.classList.add('off'); document.body.classList.remove('locked'); window._unsealed = true; },
      info: () => {
        const arr = [...document.querySelectorAll('section.spread')];
        let cur = 0; arr.forEach((e, i) => { if (e.getBoundingClientRect().top <= 64 + 60) cur = i; });
        return { cur, top: Math.round(arr[Math.min(cur, arr.length - 1)].getBoundingClientRect().top), mh: 64, n: arr.length, zoom: parseFloat(document.getElementById('doc').style.zoom || '1') };
      },
      targetRange: () => [62, 67],
    },
    {
      name: 'motion', rel: 'assets/starter/motion-lab.html',
      setup: () => { document.querySelectorAll('.boot,.gate').forEach((e) => e.classList.add('off')); document.body.classList.remove('locked'); },
      info: () => {
        const arr = [...document.querySelectorAll('.page > section[id], .page > .mark-wrap')];
        let cur = 0; arr.forEach((e, i) => { if (e.getBoundingClientRect().top <= 114 + 60) cur = i; });
        return { cur, top: Math.round(arr[Math.min(cur, arr.length - 1)].getBoundingClientRect().top), mh: 114, n: arr.length, zoom: 1 };
      },
      targetRange: () => [111, 117],
    },
  ];

  for (const c of cfg) {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE(c.rel), { waitUntil: 'domcontentloaded' });
    await sleep(c.name === 'motion' ? 3200 : 2300);
    await p.evaluate(c.setup);
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); });
    await sleep(700);
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = ''; });
    await p.evaluate(() => document.body.focus());
    const base = await p.evaluate(c.info);
    const seq = [['Space', 1], ['ArrowDown', 2], ['PageDown', 3], ['ArrowUp', 2], ['PageUp', 1]];
    let okAll = true; const log = [];
    for (const [key, expectIdx] of seq) {
      await p.keyboard.press(key);
      await sleep(950);
      const r = await p.evaluate(c.info);
      const rng = c.targetRange(r);
      const ok = r.cur === expectIdx && r.top >= rng[0] - 3 && r.top <= rng[1] + 3;
      if (!ok) okAll = false;
      log.push(`${key}->idx${r.cur}/${expectIdx} top${r.top}${ok ? '' : ' ✗'}`);
    }
    check(`${c.name}: 键位顺序 Space/Down/PageDown/Up/PageUp 落位精确`, base.cur === 0 && okAll, log.join(' ; '));
    check(`${c.name}: 无 pageerror`, errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* portal fit */
  {
    const p = await browser.newPage();
    await p.goto(PAGE('index.html'), { waitUntil: 'domcontentloaded' });
    await sleep(1500);
    const rows = [];
    for (const [w, h] of [[1440, 900], [1280, 760], [1080, 620], [1920, 1080]]) {
      await p.setViewport({ width: w, height: h }); await sleep(300);
      rows.push(await p.evaluate(() => { const hero=document.querySelector('.hero-scaffold').getBoundingClientRect(); const mh=document.querySelector('.masthead').getBoundingClientRect(); return { zoom: parseFloat(document.body.style.zoom || '1'), sw: document.documentElement.scrollWidth, iw: innerWidth, heroH: Math.round(hero.height), heroBottom: Math.round(hero.top + hero.height + scrollY), mhH: Math.round(mh.height), vh: innerHeight }; }));
    }
    check('portal: 首屏按 1440×810（16:9）等比适配（1440/1920 满尺寸=1，小屏逐级缩小）', rows[0].zoom === 1 && rows[3].zoom === 1 && rows[1].zoom < 1 && rows[2].zoom < rows[1].zoom, rows.map((r) => r.zoom).join(','));
    check('portal: 首屏 + 报头在 4 个视口内完整落在一屏', rows.every((r) => r.heroBottom <= r.vh + 1), rows.map((r) => Math.round(r.heroBottom) + '/' + r.vh).join(' ; '));
    check('portal: 各视口无横向溢出', rows.every((r) => r.sw <= r.iw + 1), rows.map((r) => r.sw + '/' + r.iw).join(' ; '));
    await p.close();
  }

  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
