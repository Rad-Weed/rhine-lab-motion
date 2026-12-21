/* ══════════════════════════════════════════════════════════════════════
   rhine-lab-motion · 属性测试（property-based UI checks）
   覆盖 0.18.x 两处修复：
     A. 07 警告板折叠态 —— ▮ ！ ▲ ▮ 记号，不夹带被压扁的文字
     B. 页面顶部下拉 / 底部上拉过界 —— 不露馅（禁弹性过界 + 画布底色接续）

   运行（Windows / 本机 Edge）：
     NODE_PATH="C:/Users/HEexe/.workbuddy/binaries/node/workspace/node_modules" \
     node tests/ui-properties.test.js
   可选环境变量：EDGE_PATH、VIEWPORTS="1024,1180,1280,1440,1680,1920"
   ══════════════════════════════════════════════════════════════════════ */
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const VIEWPORTS = (process.env.VIEWPORTS || '1024,1180,1280,1440,1680,1920').split(',').map(Number);
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
let failures = 0;
function check(name, cond, detail) {
  const ok = !!cond;
  if (!ok) failures++;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? '  ' + detail : ''}`);
}

// 确定性 PRNG（mulberry32），属性抽样可复现
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── 通用：读几何/样式的小工具（在页面里执行） ─────────────────────── */
const probeWarning = () => {
  const w = document.querySelector('[data-warning]');
  const bb = w.querySelector('.bracket-bar');
  const cs = getComputedStyle(bb);
  const r = bb.getBoundingClientRect();
  const z = parseFloat(document.querySelector('.page')?.style.zoom || '1') || 1;
  const bang = w.querySelector('.w-bang');
  const tri = w.querySelector('.tri');
  const txt = ['.word', '.w-msg', '.w-code'].map((s) => w.querySelector(s));
  const rect = (el) => { const b = el.getBoundingClientRect(); return { l: b.left / z, r: b.right / z, w: b.width / z, h: b.height / z }; };
  const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(','); return p.length > 3 ? parseFloat(p[3]) : 1; };
  return {
    cls: w.className,
    bar: { l: r.left / z, r: r.right / z, w: r.width / z, h: r.height / z, scrollW: bb.scrollWidth, clientW: bb.clientWidth },
    parentW: w.clientWidth,
    bgAlpha: alpha(cs.backgroundColor),
    btAlpha: alpha(cs.borderTopColor),
    bbAlpha: alpha(cs.borderBottomColor),
    overflow: cs.overflow,
    whiteSpace: cs.whiteSpace,
    bang: { ...rect(bang), display: getComputedStyle(bang).display, opacity: parseFloat(getComputedStyle(bang).opacity) },
    tri: rect(tri),
    txt: txt.map((el) => ({ opacity: parseFloat(getComputedStyle(el).opacity), display: getComputedStyle(el).display, w: el.getBoundingClientRect().width / z })),
  };
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });

  /* ═══════════════════════════════════════════════════════════════════
     A. 警告板折叠态 / 展开态 / 往返（motion-lab）
     ═══════════════════════════════════════════════════════════════════ */
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE('assets/starter/motion-lab.html'), { waitUntil: 'domcontentloaded' });
    await sleep(3200);
    await p.evaluate(() => { document.querySelector('.boot')?.classList.add('off'); document.body.classList.remove('locked'); scrollTo(0, 0); });
    await sleep(600);

    // A1 初始（未滚到）必须是折叠 —— 旧版行为
    let s = await p.evaluate(probeWarning);
    check('A1 初次加载未进入视野时警告板处于折叠态（无 .on）', !/\bon\b/.test(s.cls), s.cls);

    // A2 折叠态几何：宽度=记号宽（84），高度不被文字撑开（48），横向裁切
    check('A2 折叠态宽度 ≈ 84px 且高度 = 48px', Math.abs(s.bar.w - 84) <= 0.6 && Math.abs(s.bar.h - 48) <= 0.6, `w=${s.bar.w.toFixed(1)} h=${s.bar.h.toFixed(1)}`);
    check('A2b 折叠态 overflow:hidden（内容被裁切）', s.overflow === 'hidden');
    check('A2c 折叠态无底板/上下边线（只是括号记号，不是方框）', s.bgAlpha === 0 && s.btAlpha === 0 && s.bbAlpha === 0, `bg=${s.bgAlpha} bt=${s.btAlpha} bb=${s.bbAlpha}`);

    // A3 记号可见且完全落在裁剪区（内边距盒）内，互不重叠
    const innerL = s.bar.l + 6, innerR = s.bar.r - 6; // 6px 边框内
    check('A3 叹号「!」可见且在框内', s.bang.display !== 'none' && s.bang.opacity > 0.9 && s.bang.l >= innerL - 0.6 && s.bang.r <= innerR + 0.6, `bang x=[${s.bang.l.toFixed(1)},${s.bang.r.toFixed(1)}] box=[${innerL.toFixed(1)},${innerR.toFixed(1)}]`);
    check('A3b 三角「▲」可见且在框内', s.tri.w > 0 && s.tri.l >= innerL - 0.6 && s.tri.r <= innerR + 0.6, `tri x=[${s.tri.l.toFixed(1)},${s.tri.r.toFixed(1)}]`);
    check('A3c 记号顺序 ▮ ！ ▲ ▮（! 在 ▲ 左，间隙 6–16px）', s.bang.r <= s.tri.l && (s.tri.l - s.bang.r) >= 6 && (s.tri.l - s.bang.r) <= 16, `gap=${(s.tri.l - s.bang.r).toFixed(1)}`);

    // A4 折叠态不夹带任何被压扁的文字：三组文字 opacity 0（不绘制）
    check('A4 折叠态正文/消息/代号三组文字 opacity = 0（零露字）', s.txt.every((t) => t.opacity === 0), JSON.stringify(s.txt.map((t) => t.opacity)));

    // A5 滚入视野 → 自动展开（旧版 IO 触发）
    await p.evaluate(() => { const el = document.querySelector('#s-warning'); scrollTo(0, el.getBoundingClientRect().top + scrollY - 110); });
    await sleep(1400);
    s = await p.evaluate(probeWarning);
    check('A5 滚入视野后自动展开（.on）', /\bon\b/.test(s.cls), s.cls);
    check('A6 展开态宽度铺满容器', Math.abs(s.bar.w - s.parentW) <= 1.5, `w=${s.bar.w.toFixed(1)} parent=${s.parentW}`);
    check('A6b 展开态高度仍为 48px（不换行）', Math.abs(s.bar.h - 48) <= 0.6, `h=${s.bar.h.toFixed(1)}`);
    check('A6c 展开态三组文字 opacity = 1 且可见', s.txt.every((t) => t.opacity === 1 && t.w > 0), JSON.stringify(s.txt.map((t) => t.opacity)));
    check('A6d 展开态隐藏叹号记号、显示三角+WARNING', s.bang.display === 'none' && s.tri.w > 0 && s.tri.h > 0);
    check('A6e 展开态内容不溢出条框', s.bar.scrollW <= s.bar.clientW + 1, `scrollW=${s.bar.scrollW} clientW=${s.bar.clientW}`);
    check('A6f 展开态有底板与上下细线', s.bgAlpha > 0 && s.bgAlpha < 0.2 && s.btAlpha > 0.15 && s.btAlpha < 0.5, `bg=${s.bgAlpha} bt=${s.btAlpha}`);

    // A7 按钮往返：展开→折叠→展开
    await p.evaluate(() => document.getElementById('warning-toggle').click());
    await sleep(900);
    const c = await p.evaluate(probeWarning);
    check('A7 点击按钮折叠回记号态（84×48，文字 opacity 0）', Math.abs(c.bar.w - 84) <= 0.6 && Math.abs(c.bar.h - 48) <= 0.6 && c.txt.every((t) => t.opacity === 0), `w=${c.bar.w.toFixed(1)} h=${c.bar.h.toFixed(1)}`);
    await p.evaluate(() => document.getElementById('warning-toggle').click());
    await sleep(900);
    const o = await p.evaluate(probeWarning);
    check('A7b 再点一次回到展开态（铺满、文字亮）', Math.abs(o.bar.w - o.parentW) <= 1.5 && o.txt.every((t) => t.opacity === 1));

    // A8 属性抽样：随机 6 个视口，折叠记号几何与展开满宽都不变（不依赖宽度）
    const rnd = mulberry32(0x18);
    for (let i = 0; i < 6; i++) {
      const vw = 900 + Math.floor(rnd() * 1200), vh = 620 + Math.floor(rnd() * 500);
      await p.setViewport({ width: vw, height: vh });
      await p.evaluate(() => { scrollTo(0, 0); const w = document.querySelector('[data-warning]'); w.classList.remove('on'); });
      await sleep(750);
      const a = await p.evaluate(probeWarning);
      await p.evaluate(() => document.querySelector('[data-warning]').classList.add('on'));
      await sleep(750);
      const b = await p.evaluate(probeWarning);
      const ok = Math.abs(a.bar.w - 84) <= 0.6 && Math.abs(a.bar.h - 48) <= 0.6 && a.txt.every((t) => t.opacity === 0) &&
        Math.abs(b.bar.w - b.parentW) <= 1.5 && Math.abs(b.bar.h - 48) <= 0.6 && b.bar.scrollW <= b.bar.clientW + 1;
      check(`A8.[${vw}×${vh}] 折叠 84×48 无露字 / 展开满宽单行`, ok, `collapsed w=${a.bar.w.toFixed(0)} h=${a.bar.h.toFixed(0)} · open w=${b.bar.w.toFixed(0)}/${b.parentW}`);
    }
    check('A9 全程无 pageerror', errs.length === 0, errs.join(' | '));
    await p.close();
  }

  /* ═══════════════════════════════════════════════════════════════════
     B. 过界（顶部下拉 / 底部上拉）：禁止弹性过界 + 画布底色接续
     ═══════════════════════════════════════════════════════════════════ */
  const pages = [
    ['motion-lab', 'assets/starter/motion-lab.html', true],
    ['dossier', 'assets/starter/index.html', true],
    ['portal', 'index.html', true],
    ['scene3d', 'assets/starter/scene3d.html', false],
  ];
  for (const [name, rel, scrolls] of pages) {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.setViewport({ width: 1280, height: 800 });
    await p.goto(PAGE(rel), { waitUntil: 'domcontentloaded' });
    await sleep(2600);
    await p.evaluate(() => {
      document.querySelectorAll('.boot').forEach((b) => b.classList.add('off'));
      document.body.classList.remove('locked');
      scrollTo(0, 0);
    });
    await sleep(500);

    const ov = await p.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const bs = getComputedStyle(document.body);
      const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const q = m[1].split(',').map((x) => parseFloat(x)); return { r: q[0], g: q[1], b: q[2], a: q.length > 3 ? q[3] : 1 }; };
      const c = parse(cs.backgroundColor);
      const lum = c ? (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255 : 0;
      return {
        ox: cs.overscrollBehaviorX, oy: cs.overscrollBehaviorY,
        bg: c, lum,
        bodyOv: bs.overscrollBehaviorY,
        scrollH: document.documentElement.scrollHeight, innerH: innerHeight,
      };
    });
    check(`B1.${name} html overscroll-behavior: none（禁顶部下拉/底部上拉弹性）`, ov.oy === 'none' && ov.ox === 'none', `x=${ov.ox} y=${ov.oy}`);
    check(`B1.${name}b 画布底色不透明且为浅纸色（若仍有回弹，露出的不是白/透明底）`, ov.bg && ov.bg.a === 1 && ov.lum >= 0.75 && ov.lum <= 0.97, `rgb=${ov.bg && [ov.bg.r, ov.bg.g, ov.bg.b].join(',')} lum=${ov.lum.toFixed(2)}`);

    if (scrolls) {
      // B2 横向不溢出（过界露馅常伴随横向滚动条/位移）
      const rnd = mulberry32(0x21);
      let horizOk = true, slackMax = 0, sample = '';
      for (let i = 0; i < 4; i++) {
        const vw = 880 + Math.floor(rnd() * 1200);
        await p.setViewport({ width: vw, height: 760 });
        await sleep(300);
        const m = await p.evaluate(() => {
          const de = document.documentElement;
          scrollTo(0, de.scrollHeight);
          // 最后一块内容底边到文档底的空白高度（设计内 padding，不是大片空白）
          const kids = [...document.body.children].filter((el) => { const cs = getComputedStyle(el); return cs.position !== 'fixed' && el.getBoundingClientRect().height > 0; });
          const lastBottom = Math.max(...kids.map((el) => el.getBoundingClientRect().bottom + scrollY));
          return { sw: de.scrollWidth, iw: innerWidth, slack: de.scrollHeight - lastBottom, pan: de.classList.contains('rl-pan') };
        });
        if (m.sw > m.iw + 1 && !m.pan) horizOk = false;
        if (m.slack > slackMax) { slackMax = m.slack; sample = `vw=${vw}`; }
        if (m.slack > 140) horizOk = false;
      }
      check(`B2.${name} 抽样视口下无意外横向溢出（窄窗口允许 rl-pan 平移）`, horizOk, `maxBottomSlack=${slackMax.toFixed(0)}px @${sample}`);
      // B3 顶部/底部边界：滚到最顶 scrollY=0，滚到底 scrollY=scrollHeight-innerHeight（无负偏移/超界）
      await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await p.evaluate(() => scrollTo(0, 0));
      await sleep(160);
      const topY = await p.evaluate(() => scrollY);
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight + 4000));
      await sleep(160);
      const st = await p.evaluate(() => ({ y: scrollY, max: document.documentElement.scrollHeight - innerHeight }));
      await p.evaluate(() => { scrollTo(0, 0); document.documentElement.style.scrollBehavior = ''; });
      const bounds = { top: topY, bottom: st.y, max: st.max };
      check(`B3.${name} 滚动被严格夹在 [0, max]（顶部 0 / 底部 = max，无额外空滚区）`, bounds.top <= 1 && Math.abs(bounds.bottom - bounds.max) <= 1, `top=${bounds.top} bottom=${bounds.bottom} max=${bounds.max}`);
    }
    check(`B4.${name} 无 pageerror`, errs.length === 0, errs.join(' | '));
    await p.close();
  }


  /* ═══════════════════════════════════════════════════════════════════
     C. 0.18.1 归位：pattern-board.html 旧链接 → 视效页 §07 附录
     ═══════════════════════════════════════════════════════════════════ */
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.setViewport({ width: 1280, height: 800 });
    await p.goto(PAGE('assets/starter/pattern-board.html'), { waitUntil: 'domcontentloaded' });
    await sleep(1200);
    const st = await p.evaluate(() => ({
      href: location.href,
      hasS07: !!document.getElementById('s07'),
      spreads: document.querySelectorAll('section.spread').length,
      tiles: document.querySelectorAll('#s07 .ap-t').length,
      matrix: document.querySelectorAll('#s07 .ap-mx').length,
      navS07: !!document.querySelector('#nav a[href="#s07"]'),
      folio: (document.querySelector('#s07 .folio')?.textContent || '').trim(),
      legacyNavLeft: [...document.querySelectorAll('#nav a')].filter((a) => (a.getAttribute('href') || '').includes('pattern-board')).length,
    }));
    check('C1 pattern-board.html 自动跳转到 视效页 §07 附录', /index\.html#s07$/.test(st.href), st.href.split('/').slice(-1)[0]);
    check('C2 附录存在：8 个版面 + 12 母题小样 + 3 系矩阵', st.hasS07 && st.spreads === 8 && st.tiles === 12 && st.matrix === 3, `spreads=${st.spreads} tiles=${st.tiles} matrix=${st.matrix}`);
    check('C3 导航含 §07 且已移除旧 pattern-board 外链', st.navS07 && st.legacyNavLeft === 0, `navS07=${st.navS07} legacy=${st.legacyNavLeft}`);
    check('C4 附录页码 P.43 且无 pageerror', /^P\.43/.test(st.folio) && errs.length === 0, `${st.folio} | ${errs.join(' | ') || 'no error'}`);
    await p.close();
  }

  await browser.close();
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length} passed · ${failures} failed`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
