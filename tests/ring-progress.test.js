/* rhine-lab-motion · MODE 7 权限环：对齐 laiyin-video/film/src/lib/draw.js L479–497
   - 主弧 86% × 2πr（r=52 → 281）@ 0.6 rad/s 顺时针（10.47s/圈），末端带 7px 实心墨色圆头（.r-head）
   - 内双弧 0.34r（r=17.68，墨色 #141517，对置两段）@ 1.4 rad/s 逆时针（4.49s/圈）
   - 0.66r 处两枚橙色轨道点（cy 25.68 / 94.32，.orbit-wrap @ 0.9 rad/s → 6.98s/圈 公转）
   - 入场按 stroke-dashoffset 进度绘制（非整块淡入），replay-motion 可重播
   - ACCESS 标签位于环外下方且水平居中（R14）
   run: NODE_PATH=... node tests/ring-progress.test.js */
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

(async () => {
  /* ── 静态：几何与参数对齐 laiyin-video draw.js L479–497 ───────────── */
  const html = fs.readFileSync(path.join(ROOT, 'assets/starter/motion-lab.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/starter/rhinelab.css'), 'utf8');
  const inlineCss = (html.match(/<style>\n([\s\S]*?)\n<\/style>/) || [])[1] || '';
  const rbStart = html.indexOf('<div class="ring ring-live" data-ring>');
  const rbEnd = html.indexOf('<span class="lbl">ACCESS</span>', rbStart);
  const ringBlock = rbStart >= 0 && rbEnd > rbStart ? html.slice(rbStart, rbEnd) : '';
  const mainDash = (ringBlock.match(/class="r-main"[^>]*stroke-dasharray="([\d.]+) ([\d.]+)"/) || []);
  const mainArc = parseFloat(mainDash[1]);
  const arcRatio = mainArc / (2 * Math.PI * 52);
  const inRadii = [...ringBlock.matchAll(/class="r-in"[^>]*r="([\d.]+)"/g)].map((m) => parseFloat(m[1]));
  const inInkCount = (ringBlock.match(/class="r-in"[^>]*stroke="#141517"/g) || []).length;
  const hasHead = /class="r-head"[^>]*r="3\.5"[^>]*fill="#141517"/.test(ringBlock);
  const dotYs = [...ringBlock.matchAll(/class="orbit-dot[^"]*"[^>]*cy="([\d.]+)"/g)].map((m) => parseFloat(m[1]));
  const spinMain = parseFloat((css.match(/\.ring-live \.r-main-wrap[^}]*animation:\s*rl-spin\s*([\d.]+)s/) || [])[1]);
  const spinIn = parseFloat((css.match(/\.ring-live \.r-in-wrap[^}]*animation:\s*rl-spin-rev\s*([\d.]+)s/) || [])[1]);
  const spinOrbit = parseFloat((css.match(/\.ring-live \.orbit-wrap[^}]*animation:\s*rl-orbit-spin\s*([\d.]+)s/) || [])[1]);

  check('S1 权限环主弧 = 86% 圆周（r=52 → dash 281, 比值 0.860±0.004） + 7px 墨色端点圆头', Math.abs(arcRatio - 0.86) <= 0.004 && hasHead, `dash=${mainArc} ratio=${arcRatio.toFixed(4)} head=${hasHead}`);
  check('S2 内双弧 = 0.34r（两段，r=17.68±0.05，墨色 #141517）', inRadii.length === 2 && inInkCount === 2 && inRadii.every((r) => Math.abs(r - 0.34 * 52) <= 0.05), `r=${inRadii.join(',')} ink=${inInkCount}`);
  check('S3 两枚橙点位于 0.66r（cy 60±34.32 → 25.68 / 94.32）', dotYs.length === 2 && dotYs.includes(25.68) && dotYs.includes(94.32) && (ringBlock.match(/class="orbit-dot[^"]*"[^>]*fill="#e9521c"/g) || []).length === 2, dotYs.join(','));
  check('S4 转速对齐：主弧 10.47s（0.6 rad/s）· 内弧 4.49s（1.4 rad/s）· 橙点公转 6.98s（0.9 rad/s）', Math.abs(spinMain - 2 * Math.PI / 0.6) <= 0.06 && Math.abs(spinIn - 2 * Math.PI / 1.4) <= 0.06 && Math.abs(spinOrbit - 2 * Math.PI / 0.9) <= 0.06, `${spinMain}s / ${spinIn}s / ${spinOrbit}s`);
  check('S5 公转关键帧 + skip / reduced-motion 关闭动画', /@keyframes rl-orbit-spin/.test(css) && /\.rl-skip \.ring-live \.r-main-wrap/.test(css) && /prefers-reduced-motion: reduce[\s\S]*?\.ring-live \.orbit-wrap/.test(css), '');
  check('S6 动效页首块内联样式 === rhinelab.css 源文件', inlineCss === css.trimEnd() && /\.ring-live \.r-in-wrap/.test(inlineCss), '');
  check('S7 脚本挂点：rlRing 定义 + fire / settle / replay-motion 接入', /function rlRing\(/.test(html) && /if \(el\.hasAttribute\("data-ring"\)\) rlRing\(el\);/.test(html) && /\[data-ring\][^\n]*rlRing\(el, \{ instant: true \}\)/.test(html) && /const ring = sec\?\.querySelector\("\[data-ring\]"\);[\s\S]{0,80}rlRing\(ring/.test(html), '');

  /* ── 运行时 ─────────────────────────────────────────────────────── */
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const snap = (p) => p.evaluate(() => {
    const ring = document.querySelector('#s-motion [data-ring]');
    const mainWrap = ring.querySelector('.r-main-wrap');
    const main = ring.querySelector('.r-main');
    const head = ring.querySelector('.r-head');
    const wrap = ring.querySelector('.r-in-wrap');
    const orbitWrap = ring.querySelector('.orbit-wrap');
    const ins = [...ring.querySelectorAll('.r-in')];
    const dots = [...ring.querySelectorAll('.orbit-dot')];
    const cs = getComputedStyle(main);
    return {
      on: ring.classList.contains('on'),
      main: +parseFloat(cs.strokeDashoffset).toFixed(1),
      ins: ins.map((e) => +parseFloat(getComputedStyle(e).strokeDashoffset).toFixed(1)),
      dotOp: dots.map((d) => +parseFloat(getComputedStyle(d).opacity).toFixed(3)),
      headOp: +parseFloat(getComputedStyle(head).opacity).toFixed(3),
      mainDur: getComputedStyle(mainWrap).animationDuration,
      wrapDur: getComputedStyle(wrap).animationDuration,
      orbitDur: getComputedStyle(orbitWrap).animationDuration,
      mainTr: cs.transitionDuration,
      rot: getComputedStyle(mainWrap).transform,
      orbitRot: getComputedStyle(orbitWrap).transform,
    };
  });

  const p = await browser.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(PAGE('assets/starter/motion-lab.html'), { waitUntil: 'domcontentloaded' });
  await sleep(3300);
  await p.evaluate(() => { document.querySelectorAll('.boot,.gate').forEach((e) => e.classList.add('off')); document.body.classList.remove('locked'); document.documentElement.style.scrollBehavior = 'auto'; });
  await sleep(400);

  const pre = await snap(p);
  check('R1 入视口前：弧线隐藏（主 281 / 内 28,28）、橙点与圆头未显、未 on', !pre.on && Math.abs(pre.main - 281) <= 0.5 && pre.ins.every((v) => Math.abs(v - 28) <= 0.5) && pre.dotOp.every((v) => v < 0.05) && pre.headOp < 0.05, JSON.stringify({ on: pre.on, main: pre.main, ins: pre.ins, dotOp: pre.dotOp, headOp: pre.headOp }));

  await p.evaluate(() => { const el = document.getElementById('s-motion'); scrollTo(0, el.getBoundingClientRect().top + scrollY - 130); });
  await sleep(190);
  const mid = await snap(p);
  check('R2 进入视口：主弧从 281 按进度绘制中（0 < main < 281）', mid.main > 5 && mid.main < 278 && mid.main < 281, `main=${mid.main}`);
  await sleep(330);
  const midIn = await snap(p);
  check('R3 内双弧随后同步反向生长（两段对置，0 < in < 28）', midIn.ins.some((v) => v > 0.3 && v < 28) && midIn.ins.every((v) => v >= 0 && v <= 28), `ins=${midIn.ins.join(',')} @main=${midIn.main}`);
  check('R4 进度单调递减（190ms → 520ms main 更小）', midIn.main < mid.main - 10 && midIn.main >= 0, `${mid.main} → ${midIn.main}`);
  await sleep(700);
  const mid2 = await snap(p);
  check('R4b 继续递减（~1.2s 时主弧接近完成）', mid2.main < midIn.main && mid2.main >= 0, mid2.main);

  await sleep(1000);
  const fin = await snap(p);
  check('R5 落定：主弧 0 / 内弧 0,0 / 橙点与圆头已显（on）', fin.main <= 0.3 && fin.ins.every((v) => v <= 0.3) && fin.on && fin.dotOp.every((v) => v > 0.9) && fin.headOp > 0.9, JSON.stringify({ main: fin.main, ins: fin.ins, on: fin.on, dotOp: fin.dotOp, headOp: fin.headOp }));
  check('R6 转速与时长生效：主 10.47s / 内 4.49s / 公转 6.98s / 过渡 1.4s', fin.mainDur === '10.47s' && fin.wrapDur === '4.49s' && fin.orbitDur === '6.98s' && fin.mainTr === '1.4s', `${fin.mainDur} / ${fin.wrapDur} / ${fin.orbitDur} / ${fin.mainTr}`);
  check('R7 主弧与端点圆头顺转中', fin.rot !== mid2.rot && fin.rot !== mid.rot, '');

  await sleep(600);
  const orbB = await snap(p);
  check('R8 两枚橙点绕中心公转（.orbit-wrap transform 随时间变化）', orbB.orbitRot !== fin.orbitRot, `${fin.orbitRot.slice(0, 26)} → ${orbB.orbitRot.slice(0, 26)}`);

  await p.evaluate(() => document.getElementById('replay-motion').click());
  await sleep(110);
  const rep1 = await snap(p);
  check('R9 REPLAY：从隐藏态重新按进度绘制（110ms 时 0 < main < 281）', rep1.main > 5 && rep1.main < 281 && rep1.main !== fin.main, `main=${rep1.main} on=${rep1.on}`);
  await sleep(1750);
  const rep2 = await snap(p);
  check('R10 REPLAY 落定回到 0 且 on', rep2.main <= 0.3 && rep2.ins.every((v) => v <= 0.3) && rep2.on, JSON.stringify({ main: rep2.main, ins: rep2.ins, on: rep2.on }));
  check('R11 全程无 pageerror', errs.length === 0, errs.join(' | ') || 'no error');
  const lblPos = await p.evaluate(() => {
    const ring = document.querySelector('#s-motion [data-ring]');
    const svg = ring.querySelector('svg').getBoundingClientRect();
    const lbl = ring.querySelector('.lbl').getBoundingClientRect();
    return {
      gap: +(lbl.top - svg.bottom).toFixed(1),
      dx: +Math.abs((lbl.left + lbl.right) / 2 - (svg.left + svg.right) / 2).toFixed(1),
    };
  });
  check('R14 ACCESS 标签位于环外下方且水平居中（不压内弧）', lblPos.gap >= 4 && lblPos.dx <= 2, JSON.stringify(lblPos));
  await p.close();

  /* ── ?skip=1 直落 ─────────────────────────────────────────────── */
  {
    const s = await browser.newPage();
    const se = []; s.on('pageerror', (e) => se.push(e.message));
    await s.goto(PAGE('assets/starter/motion-lab.html') + '?skip=1', { waitUntil: 'domcontentloaded' });
    await sleep(2400);
    const st = await s.evaluate(() => {
      const ring = document.querySelector('#s-motion [data-ring]');
      const mainWrap = ring.querySelector('.r-main-wrap');
      const orbitWrap = ring.querySelector('.orbit-wrap');
      const main = ring.querySelector('.r-main');
      const head = ring.querySelector('.r-head');
      const dots = [...ring.querySelectorAll('.orbit-dot')];
      return { on: ring.classList.contains('on'), main: parseFloat(getComputedStyle(main).strokeDashoffset),
        ins: [...ring.querySelectorAll('.r-in')].map((e) => parseFloat(getComputedStyle(e).strokeDashoffset)),
        anim: getComputedStyle(mainWrap).animationName, orbitAnim: getComputedStyle(orbitWrap).animationName,
        dotOp: dots.map((d) => +getComputedStyle(d).opacity), headOp: +getComputedStyle(head).opacity };
    });
    check('R12 ?skip=1 直落：弧线全显、橙点与圆头可见、无动画', st.on && st.main <= 0.3 && st.ins.every((v) => v <= 0.3) && st.anim === 'none' && st.orbitAnim === 'none' && st.dotOp.every((v) => v > 0.95) && st.headOp > 0.95 && se.length === 0, JSON.stringify(st));
    await s.close();
  }

  /* ── prefers-reduced-motion ───────────────────────────────────── */
  {
    const m = await browser.newPage();
    const me = []; m.on('pageerror', (e) => me.push(e.message));
    await m.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await m.goto(PAGE('assets/starter/motion-lab.html'), { waitUntil: 'domcontentloaded' });
    await sleep(2400);
    const st = await m.evaluate(() => {
      const ring = document.querySelector('#s-motion [data-ring]');
      const mainWrap = ring.querySelector('.r-main-wrap');
      const orbitWrap = ring.querySelector('.orbit-wrap');
      const main = ring.querySelector('.r-main');
      const head = ring.querySelector('.r-head');
      const dots = [...ring.querySelectorAll('.orbit-dot')];
      return { on: ring.classList.contains('on'), main: parseFloat(getComputedStyle(main).strokeDashoffset),
        anim: getComputedStyle(mainWrap).animationName, wrapAnim: getComputedStyle(ring.querySelector('.r-in-wrap')).animationName,
        orbitAnim: getComputedStyle(orbitWrap).animationName, dotOp: dots.map((d) => +getComputedStyle(d).opacity), headOp: +getComputedStyle(head).opacity,
        skipCls: document.documentElement.classList.contains('rl-skip') };
    });
    check('R13 减少动态：直接落定（main=0、on、动画 none、橙点与圆头常显）', st.on && st.main <= 0.3 && st.anim === 'none' && st.wrapAnim === 'none' && st.orbitAnim === 'none' && st.dotOp.every((v) => v > 0.95) && st.headOp > 0.95 && me.length === 0, JSON.stringify(st));
    await m.close();
  }

  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
