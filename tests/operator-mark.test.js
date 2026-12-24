/* rhine-lab-motion · ＋ − ＝ ∞ 符号族视觉一致性属性测试
   每一处 SVG 公式标（门户 .apparatus-svg / 视效页 #s05 / 动效页 .emblem-svg）：
   P1 三枚运算符必须标记 data-rl-op="plus|minus|equals"，且统一为 stroke-linecap="round" 的描边线（禁混用 square/锐角 rect）
   P2 三枚运算符的有效线宽完全一致（±0.05），且与同组 ∞ 外环有效线宽一致（±6%）
   P3 三枚运算符的中心线跨度一致（＋横竖等长、−与＝横线等长，±0.5），视觉高度与 ∞ 协调
   P4 三枚运算符的垂直中心与 ∞ 外环垂直中心对齐（±1.0 user unit）
   P5 配色纪律：＋ 与 ＝ 取主色（与 ∞ 外环同色），− 取航天安全橙 #e9521c
   P6 运行时（Edge 无头）：三处 SVG 均可见、无裁切溢出 viewBox、无 pageerror
   run: NODE_PATH=... node tests/operator-mark.test.js */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = (rel) => pathToFileURL(path.join(ROOT, rel)).href;

let fails = 0;
function check(name, ok, detail) {
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -- ' + detail : ''));
}

const TARGETS = [
  { name: 'portal (.apparatus-svg)', file: 'index.html', sel: 'svg.apparatus-svg' },
  { name: 'dossier (#s05)', file: 'assets/starter/index.html', sel: '#s05 svg' },
  { name: 'motion (.emblem-svg)', file: 'assets/starter/motion-lab.html', sel: 'svg.emblem-svg' },
  { name: 'motion (#s-mark)', file: 'assets/starter/motion-lab.html', sel: '#s-mark svg.infinity' },
  { name: 'motion (.boot .b-hdr)', file: 'assets/starter/motion-lab.html', sel: '.boot .b-hdr svg' },
];

(async () => {
  /* ── 静态检查：确保源文件已使用统一结构且与 dossier 源同步 ─────────── */
  const dossierSrc = fs.readFileSync(path.join(ROOT, 'assets/dossier/index.src.html'), 'utf8');
  const dossierOut = fs.readFileSync(path.join(ROOT, 'assets/starter/index.html'), 'utf8');
  const s05Src = (dossierSrc.match(/<section class="spread poster" id="s05">[\s\S]*?<\/svg>/) || [''])[0];
  const s05Out = (dossierOut.match(/<section class="spread poster" id="s05">[\s\S]*?<\/svg>/) || [''])[0];
  check('S0 dossier/index.src.html 与 assets/starter/index.html #s05 SVG 同步', !!s05Src && s05Src === s05Out, s05Src === s05Out ? 'synced' : 'mismatch');

  /* ── 运行时 DOM + 几何属性检查 ─────────────────────────────────────── */
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1'],
    defaultViewport: { width: 1440, height: 900 },
  });

  for (const t of TARGETS) {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(PAGE(t.file) + '?skip=1', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 300));

    const res = await p.evaluate((sel) => {
      const svg = document.querySelector(sel);
      if (!svg) return { missing: true };
      const vb = svg.viewBox.baseVal;
      const infG = svg.querySelector('g[data-rl-inf="1"]');
      const infLoop = infG && infG.querySelector('.inf-loop');
      const tf = infG ? (infG.getAttribute('transform') || '') : '';
      const sm = tf.match(/scale\(\s*([\d.]+)/);
      const tm = tf.match(/translate\(\s*([\d.]+)[,\s]+([\d.]+)/);
      const infScale = sm ? parseFloat(sm[1]) : 1;
      const infTy = tm ? parseFloat(tm[2]) : 0;
      const infLoopSw = infLoop ? parseFloat(infLoop.getAttribute('stroke-width')) * infScale : NaN;
      const infCy = infTy + 27.54 * infScale;
      const infColor = infLoop ? getComputedStyle(infLoop).stroke : '';

      const ops = ['plus', 'minus', 'equals'].map((k) => {
        const g = svg.querySelector(`g[data-rl-op="${k}"]`);
        if (!g) return { key: k, missing: true };
        const segs = [...g.querySelectorAll('line, path')];
        const rects = [...g.querySelectorAll('rect')];
        const gCap = g.getAttribute('stroke-linecap');
        const gSw = parseFloat(g.getAttribute('stroke-width'));
        const gStroke = getComputedStyle(segs[0] || g).stroke;
        const parsed = segs.map((l) => {
          let x1, y1, x2, y2;
          if (l.tagName.toLowerCase() === 'line') {
            x1 = +l.getAttribute('x1'); y1 = +l.getAttribute('y1');
            x2 = +l.getAttribute('x2'); y2 = +l.getAttribute('y2');
          } else {
            const nums = (l.getAttribute('d') || '').match(/-?[\d.]+/g).map(Number);
            [x1, y1, x2, y2] = nums;
          }
          const cs = getComputedStyle(l);
          return {
            x1, y1, x2, y2,
            len: +Math.hypot(x2 - x1, y2 - y1).toFixed(2),
            cap: l.getAttribute('stroke-linecap') || gCap || cs.strokeLinecap,
            sw: +(parseFloat(l.getAttribute('stroke-width')) || gSw || parseFloat(cs.strokeWidth)).toFixed(3),
          };
        });
        const ys = parsed.flatMap((l) => [l.y1, l.y2]);
        const cy = ys.length ? +((Math.min(...ys) + Math.max(...ys)) / 2).toFixed(2) : NaN;
        const bb = g.getBBox();
        const sw = parsed[0] ? parsed[0].sw : NaN;
        const pad = isFinite(sw) ? sw / 2 : 0;
        const inViewBox = (bb.x - pad >= -0.5) && (bb.y - pad >= -0.5) &&
                          (bb.x + bb.width + pad <= vb.width + 0.5) &&
                          (bb.y + bb.height + pad <= vb.height + 0.5);
        return {
          key: k, missing: false, lines: parsed, rectCount: rects.length,
          stroke: gStroke, cy, inViewBox,
        };
      });

      return { missing: false, vb: { w: vb.width, h: vb.height }, infScale, infLoopSw: +infLoopSw.toFixed(3), infCy: +infCy.toFixed(2), infColor, ops };
    }, t.sel);

    if (res.missing) {
      check(`${t.name}: 找到 SVG 容器`, false, 'not found');
      await p.close();
      continue;
    }

    const allMarked = res.ops.every((o) => !o.missing && o.lines.length > 0 && o.rectCount === 0);
    const allRound = allMarked && res.ops.every((o) => o.lines.every((l) => l.cap === 'round'));
    check(`${t.name} P1: ＋−＝ 均为 data-rl-op 圆头描边线（禁 rect / square）`, allRound,
      allMarked ? res.ops.map((o) => `${o.key}:${o.lines.map((l) => l.cap).join('/')}`).join(' ') : 'missing data-rl-op or uses rect');

    if (allMarked) {
      const sws = res.ops.flatMap((o) => o.lines.map((l) => l.sw));
      const sameSw = Math.max(...sws) - Math.min(...sws) <= 0.05;
      const matchInf = Math.abs(sws[0] - res.infLoopSw) / res.infLoopSw <= 0.06;
      check(`${t.name} P2: ＋−＝ 线宽统一且匹配 ∞ 外环（${res.infLoopSw}±6%）`, sameSw && matchInf,
        `ops=[${sws.join(',')}] inf=${res.infLoopSw}`);

      const lens = res.ops.flatMap((o) => o.lines.map((l) => l.len));
      const sameLen = Math.max(...lens) - Math.min(...lens) <= 0.5;
      check(`${t.name} P3: ＋−＝ 线段跨度统一（±0.5）`, sameLen, `lens=[${lens.join(',')}]`);

      const maxCyDiff = Math.max(...res.ops.map((o) => Math.abs(o.cy - res.infCy)));
      check(`${t.name} P4: ＋−＝ 与 ∞ 垂直居中对齐（±1.0）`, maxCyDiff <= 1.0,
        `opsCy=[${res.ops.map((o) => o.cy).join(',')}] infCy=${res.infCy} maxDiff=${maxCyDiff.toFixed(2)}`);

      const plus = res.ops[0], minus = res.ops[1], equals = res.ops[2];
      const colorOk = plus.stroke === res.infColor && equals.stroke === res.infColor && minus.stroke === 'rgb(233, 82, 28)';
      check(`${t.name} P5: 配色纪律（＋/＝ 同 ∞ 外环，− 为航天橙 #e9521c）`, colorOk,
        `+:${plus.stroke} -:${minus.stroke} =:${equals.stroke} inf:${res.infColor}`);

      const boxOk = res.ops.every((o) => o.inViewBox);
      check(`${t.name} P6: 三枚符号均在 viewBox 内无裁切且无 pageerror`, boxOk && errs.length === 0,
        errs.length ? errs.join('|') : `inViewBox=${boxOk}`);
    }

    await p.close();
  }

  await browser.close();
  console.log('\n' + (fails ? 'FAILED ' + fails : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
