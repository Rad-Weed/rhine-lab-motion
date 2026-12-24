/* ══════════════════════════════════════════════════════════════════
   RHINE LAB — ARCHIVE DOSSIER / 运行时
   v0.21.1 · 音频总线 / 真45°网点制版 / 拆封 / 入场 / 版式工具
   ══════════════════════════════════════════════════════════════════ */

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const EASE = {
  outCubic: (t) => 1 - Math.pow(1 - clamp01(t), 3),
  outQuart: (t) => 1 - Math.pow(1 - clamp01(t), 4),
  outExpo: (t) => { t = clamp01(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
};
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
function hash2(a, b) { return hash(a * 157.31 + b * 113.97); }

/* ── 音频：主总线 + 21 种合成音效（默认静音，手势/开关解锁） ────── */
const RL_SFX = {
  glass:  { f: 3200, type: "sine",     dur: 0.02,  g: 0.22, drop: 0.6 },
  ui:     { f: 640,  type: "square",   dur: 0.045, g: 0.15, drop: 0.6 },
  thump:  { f: 190,  type: "sine",     dur: 0.05,  g: 0.32, drop: 0.6 },
  type:   { f: 2200, type: "square",   dur: 0.02,  g: 0.15, drop: 0.5 },
  beep:   { f: 1200, type: "sine",     dur: 0.06,  g: 0.20, drop: 0.9 },
  chime:  { notes: [659.25, 880], type: "sine", dur: 0.16, g: 0.18, gap: 0.09 },
  alarm:  { notes: [880, 660, 880, 660], type: "square", dur: 0.09, g: 0.13, gap: 0.1 },
  scan:   { sweep: [400, 1600], type: "sawtooth", dur: 1.1, g: 0.16 },
  whoosh: { noise: true, dur: 0.32, g: 0.16, sweepFilter: [3200, 260] },
  step:   { f: 1400, type: "triangle", dur: 0.012, g: 0.13, drop: 0.7 },
  unlock: { notes: [523.25, 783.99], type: "sine", dur: 0.13, g: 0.18, gap: 0.09 },
  lock:   { notes: [392, 246.94], type: "square", dur: 0.1, g: 0.14, gap: 0.11 },
  power:  { sweep: [120, 480], type: "sawtooth", dur: 0.5, g: 0.18 },
  extract:{ noise: true, dur: 0.28, g: 0.2, sweepFilter: [500, 3000] },
  insert: { noise: true, dur: 0.26, g: 0.18, sweepFilter: [2800, 300] },
  glitch: { notes: [820, 320, 1650, 520], type: "square", dur: 0.012, g: 0.10, gap: 0.022 },
  error:  { notes: [220, 220], type: "square", dur: 0.12, g: 0.16, gap: 0.16 },
  /* 纸质物件 */
  paper:  { noise: true, dur: 0.42, g: 0.20, sweepFilter: [2400, 900], hp: 480 },
  stamp:  { notes: [140, 96], type: "sine", dur: 0.07, g: 0.30, gap: 0.04 },
  scratch:{ noise: true, dur: 0.19, g: 0.16, sweepFilter: [3600, 1400], hp: 900 },
  tear:   { noise: true, dur: 0.5,  g: 0.20, sweepFilter: [5200, 700], hp: 1200 },
};

window._rlMuted = true;

function rlAC() {
  if (!window._rlAC) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    const c = new Ctor();
    const master = c.createGain();
    master.gain.value = 1;
    master.connect(c.destination);
    window._rlMaster = master;
    window._rlAC = c;
  }
  return window._rlAC;
}

function updateSfxBtn() {
  const btn = document.getElementById("sfxBtn");
  if (!btn) return;
  const on = !window._rlMuted;
  btn.classList.toggle("on", on);
  btn.textContent = on ? "SFX: ON" : "SFX: OFF";
  btn.setAttribute("aria-pressed", String(on));
}

function sfx(kind = "ui") {
  if (window._rlMuted) return;
  if (performance.now() < (window._rlMuteUntil || 0)) return;
  try {
    const ctx = rlAC();
    if (ctx.state === "suspended") ctx.resume();
    const P = RL_SFX[kind]; if (!P) return;
    const t0 = ctx.currentTime;
    if (P.noise) {
      const len = Math.ceil(ctx.sampleRate * P.dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last * 0.35) + ((Math.random() * 2 - 1) * 0.65);
        d[i] = last;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = "lowpass";
      flt.frequency.setValueAtTime(P.sweepFilter[0], t0);
      flt.frequency.exponentialRampToValueAtTime(P.sweepFilter[1], t0 + P.dur);
      const chain = [src, flt];
      if (P.hp) {
        const hp = ctx.createBiquadFilter(); hp.type = "highpass";
        hp.frequency.value = P.hp; chain.push(hp);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(P.g, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + P.dur);
      chain.forEach((n, i) => n.connect(chain[i + 1] || g));
      g.connect(window._rlMaster);
      src.start(t0); src.stop(t0 + P.dur);
      return;
    }
    const play = (f, t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = P.type; o.frequency.setValueAtTime(f, t);
      if (P.sweep) o.frequency.exponentialRampToValueAtTime(P.sweep[1], t + P.dur);
      else if (P.drop) o.frequency.exponentialRampToValueAtTime(f * P.drop, t + P.dur * 4);
      const stopAt = P.sweep ? P.dur : P.dur * 4;
      g.gain.setValueAtTime(P.g, t);
      g.gain.setValueAtTime(P.g, t + P.dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + stopAt);
      o.connect(g).connect(window._rlMaster); o.start(t); o.stop(t + stopAt + 0.02);
    };
    if (P.notes) P.notes.forEach((f, i) => play(f, t0 + i * (P.gap ?? 0)));
    else play(P.sweep ? P.sweep[0] : P.f, t0);
  } catch (e) { /* 无音频环境静默降级 */ }
}
let _lastGlass = 0, _lastPaper = 0;
function hoverGlass() { const n = performance.now(); if (n - _lastGlass > 80) { _lastGlass = n; sfx("glass"); } }
function hoverPaper() { const n = performance.now(); if (n - _lastPaper > 220) { _lastPaper = n; sfx("paper"); } }

/* ── 乱码解码（真 2D hash，确保稳定收敛到 target） ─────────────── */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>";
function scramble(el, { duration = 760, tail = 3, tick = 32 } = {}) {
  if (!el) return;
  if (el.dataset.text == null) el.dataset.text = el.textContent;
  const target = el.dataset.text;
  if (el._rlCancel) el._rlCancel();
  if (window._rlSkip || duration <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = target;
    el.dataset.done = "1";
    return;
  }
  const seed = Number(el.dataset.seed || 1);
  const t0 = performance.now();
  let raf = 0;
  let active = true;
  const frame = (now) => {
    if (!active) return;
    const p = clamp01((now - t0) / duration);
    if (p >= 1) {
      el.textContent = target;
      el._rlCancel = null;
      el.dataset.done = "1";
      active = false;
      return;
    }
    const solved = Math.floor(EASE.outCubic(p) * target.length);
    const t = Math.floor(now / tick);
    let out = target.slice(0, solved);
    const end = Math.min(target.length, solved + tail);
    for (let i = solved; i < end; i++) {
      if (target[i] === " ") { out += " "; continue; }
      const idx = Math.min(GLYPHS.length - 1, Math.floor(hash2(i + seed * 31, t) * GLYPHS.length));
      out += GLYPHS[idx];
    }
    el.textContent = out;
    raf = requestAnimationFrame(frame);
  };
  el._rlCancel = () => {
    active = false;
    cancelAnimationFrame(raf);
    el.textContent = target;
    el._rlCancel = null;
  };
  raf = requestAnimationFrame(frame);
}

/* ── 读数（支持小数位，skip/duration<=0 同步落定） ───────────────── */
function ode(el, to, dec = 0, duration = 1500) {
  if (!el) return;
  if (el._odeCancel) el._odeCancel();
  const fmt = (n) => dec > 0
    ? n.toFixed(dec)
    : Math.floor(n).toLocaleString("en-US");
  if (window._rlSkip || duration <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = fmt(to);
    el.dataset.done = "1";
    return;
  }
  const t0 = performance.now();
  let raf = 0;
  let active = true;
  const frame = (now) => {
    if (!active) return;
    const p = clamp01((now - t0) / duration);
    if (p >= 1) {
      el.textContent = fmt(to);
      el._odeCancel = null;
      el.dataset.done = "1";
      active = false;
      return;
    }
    el.textContent = fmt(to * EASE.outExpo(p));
    raf = requestAnimationFrame(frame);
  };
  el._odeCancel = () => {
    active = false;
    cancelAnimationFrame(raf);
    el.textContent = fmt(to);
    el._odeCancel = null;
  };
  raf = requestAnimationFrame(frame);
}

/* ── 科学网点采样器：4 套 Rhine Lab 工程图版 ──────────────────── */
function makeSampler(variant, w, h) {
  const off = document.createElement("canvas");
  off.width = w; off.height = h;
  const o = off.getContext("2d");

  if (variant === "figure") {
    /* 1. 生物特征遥测 / 干员容 Containment 扫描（比例胸像 + 同心光学准星 + 标尺刻度） */
    o.fillStyle = "#f7f6f2";
    o.fillRect(0, 0, w, h);

    // 微弱扫描背景梯度
    const bgGrad = o.createLinearGradient(0, 0, w, 0);
    bgGrad.addColorStop(0, "#ecebe6");
    bgGrad.addColorStop(0.5, "#f9f8f5");
    bgGrad.addColorStop(1, "#e6e4de");
    o.fillStyle = bgGrad;
    o.fillRect(0, 0, w, h);

    const cx = w * 0.50;
    const s = Math.min(w, h);
    const headY = h * 0.34;

    // 比例解剖学轮廓路径
    const traceSilhouette = () => {
      o.beginPath();
      // 头顶 -> 右颞 -> 右颌 -> 下颏 -> 左颌 -> 左颞 -> 头顶
      o.moveTo(cx, headY - s * 0.175);
      o.bezierCurveTo(cx + s * 0.125, headY - s * 0.175, cx + s * 0.128, headY - s * 0.03, cx + s * 0.104, headY + s * 0.065);
      o.bezierCurveTo(cx + s * 0.088, headY + s * 0.135, cx + s * 0.044, headY + s * 0.175, cx, headY + s * 0.180);
      o.bezierCurveTo(cx - s * 0.044, headY + s * 0.175, cx - s * 0.088, headY + s * 0.135, cx - s * 0.104, headY + s * 0.065);
      o.bezierCurveTo(cx - s * 0.128, headY - s * 0.03, cx - s * 0.125, headY - s * 0.175, cx, headY - s * 0.175);
      o.closePath();

      // 颈部与高领研究服肩线
      o.moveTo(cx - s * 0.056, headY + s * 0.155);
      o.lineTo(cx - s * 0.064, headY + s * 0.255);
      o.bezierCurveTo(cx - s * 0.155, headY + s * 0.275, cx - s * 0.285, headY + s * 0.325, cx - s * 0.365, h);
      o.lineTo(cx + s * 0.365, h);
      o.bezierCurveTo(cx + s * 0.285, headY + s * 0.325, cx + s * 0.155, headY + s * 0.275, cx + s * 0.064, headY + s * 0.255);
      o.lineTo(cx + s * 0.056, headY + s * 0.155);
      o.closePath();
    };

    // 侧光渐变填充剪影
    o.save();
    traceSilhouette();
    o.clip();
    const key = o.createRadialGradient(cx - s * 0.11, headY - s * 0.09, s * 0.04, cx + s * 0.08, headY + s * 0.12, s * 0.62);
    key.addColorStop(0, "#9b9b9b");
    key.addColorStop(0.45, "#4f4f4f");
    key.addColorStop(1, "#1c1c1c");
    o.fillStyle = key;
    o.fillRect(0, 0, w, h);

    // 领口与实验服接缝高光
    o.strokeStyle = "#d9d9d9";
    o.lineWidth = 1.6;
    o.beginPath();
    o.moveTo(cx - s * 0.088, headY + s * 0.265);
    o.lineTo(cx, headY + s * 0.36);
    o.lineTo(cx + s * 0.088, headY + s * 0.265);
    o.moveTo(cx, headY + s * 0.36);
    o.lineTo(cx, h);
    o.stroke();
    o.restore();

    // 轮廓边缘发丝线
    o.save();
    traceSilhouette();
    o.strokeStyle = "#181818";
    o.lineWidth = 1.4;
    o.stroke();
    o.restore();

    // 同心光学准星与校准环（跨明暗高反差）
    const ry = headY - s * 0.015;
    o.strokeStyle = "#181818";
    o.lineWidth = 1.25;
    o.beginPath(); o.arc(cx, ry, s * 0.245, 0, Math.PI * 2); o.stroke();
    o.beginPath(); o.arc(cx, ry, s * 0.155, 0, Math.PI * 2); o.stroke();

    // 准星内环亮色刻度，在剪影暗区清晰透出
    o.strokeStyle = "#f2f2f2";
    o.lineWidth = 1.4;
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI * 0.5;
      o.beginPath();
      o.arc(cx, ry, s * 0.105, ang - 0.36, ang + 0.36);
      o.stroke();
    }

    // 水平 / 垂直生物测量卡尺线 + 左右刻度标尺
    o.strokeStyle = "#3c3c3c";
    o.lineWidth = 1;
    o.beginPath();
    o.moveTo(w * 0.10, ry); o.lineTo(cx - s * 0.27, ry);
    o.moveTo(cx + s * 0.27, ry); o.lineTo(w * 0.90, ry);
    o.moveTo(cx, h * 0.06); o.lineTo(cx, ry - s * 0.27);
    o.stroke();

    // 左右垂直测量标尺刻度
    o.strokeStyle = "#2b2b2b";
    for (let y = 18; y < h - 14; y += 8) {
      const maj = ((y - 18) % 32 === 0);
      const len = maj ? 11 : 5;
      o.beginPath();
      o.moveTo(12, y); o.lineTo(12 + len, y);
      o.moveTo(w - 12, y); o.lineTo(w - 12 - len, y);
      o.stroke();
    }

    const data = o.getImageData(0, 0, w, h).data;
    return (x, y) => {
      const ix = clamp(x | 0, 0, w - 1), iy = clamp(y | 0, 0, h - 1);
      const lum = data[(iy * w + ix) * 4] / 255;
      return clamp01((1 - lum) * 0.76);
    };
  }

  if (variant === "orbit") {
    /* 2. 特里蒙轨道视界 / 孤星高空轨迹（双焦点轨道椭圆 + 行星晨昏弧 + 遥测节点环） */
    o.fillStyle = "#f7f6f2";
    o.fillRect(0, 0, w, h);

    const px = w * 0.80, py = h * 1.18, pr = Math.min(w, h) * 0.92;
    // 行星大气晨昏体
    o.save();
    o.beginPath(); o.arc(px, py, pr, 0, Math.PI * 2); o.clip();
    const pGrad = o.createRadialGradient(px - pr * 0.28, py - pr * 0.34, pr * 0.1, px, py, pr);
    pGrad.addColorStop(0, "#1d1d1d");
    pGrad.addColorStop(0.68, "#565656");
    pGrad.addColorStop(0.92, "#b8b8b8");
    pGrad.addColorStop(1, "#ececec");
    o.fillStyle = pGrad;
    o.fillRect(0, 0, w, h);
    o.restore();

    // 高空屏障外弧（Starpod / 6km 界线）
    o.strokeStyle = "#3b3b3b";
    o.lineWidth = 1.2;
    o.setLineDash([5, 4]);
    o.beginPath(); o.arc(px, py, pr + 14, Math.PI * 1.02, Math.PI * 1.65); o.stroke();
    o.setLineDash([]);

    // 主焦点天体与同心雷达环
    const fx = w * 0.39, fy = h * 0.43;
    const fGrad = o.createRadialGradient(fx - 5, fy - 5, 2, fx, fy, 20);
    fGrad.addColorStop(0, "#7a7a7a"); fGrad.addColorStop(1, "#1e1e1e");
    o.fillStyle = fGrad;
    o.beginPath(); o.arc(fx, fy, 15, 0, Math.PI * 2); o.fill();
    o.strokeStyle = "#303030"; o.lineWidth = 1;
    o.beginPath(); o.arc(fx, fy, 28, 0, Math.PI * 2); o.stroke();
    o.beginPath(); o.arc(fx, fy, 44, 0, Math.PI * 2); o.stroke();

    // 双焦点共焦轨道椭圆
    o.save();
    o.translate(w * 0.45, h * 0.46);
    o.rotate(-0.32);
    o.strokeStyle = "#242424";
    o.lineWidth = 2.1;
    o.beginPath(); o.ellipse(0, 0, w * 0.38, h * 0.175, 0, 0, Math.PI * 2); o.stroke();
    o.rotate(0.54);
    o.strokeStyle = "#484848";
    o.lineWidth = 1.4;
    o.setLineDash([7, 4]);
    o.beginPath(); o.ellipse(0, 0, w * 0.28, h * 0.125, 0, 0, Math.PI * 2); o.stroke();
    o.restore();

    // 转移轨道弧 + 遥测节点环
    o.strokeStyle = "#161616";
    o.lineWidth = 1.8;
    o.beginPath();
    o.moveTo(w * 0.08, h * 0.80);
    o.quadraticCurveTo(w * 0.34, h * 0.26, w * 0.88, h * 0.16);
    o.stroke();

    const nodes = [
      [w * 0.22, h * 0.56, 7],
      [w * 0.52, h * 0.30, 9],
      [w * 0.77, h * 0.19, 6],
    ];
    nodes.forEach(([nx, ny, nr]) => {
      o.fillStyle = "#f7f6f2";
      o.beginPath(); o.arc(nx, ny, nr, 0, Math.PI * 2); o.fill();
      o.strokeStyle = "#141414"; o.lineWidth = 1.6;
      o.beginPath(); o.arc(nx, ny, nr, 0, Math.PI * 2); o.stroke();
      o.beginPath(); o.arc(nx, ny, nr + 5, 0, Math.PI * 2); o.stroke();
      o.beginPath();
      o.moveTo(nx - nr - 9, ny); o.lineTo(nx - nr - 2, ny);
      o.moveTo(nx + nr + 2, ny); o.lineTo(nx + nr + 9, ny);
      o.stroke();
    });

    const data = o.getImageData(0, 0, w, h).data;
    return (x, y) => {
      const ix = clamp(x | 0, 0, w - 1), iy = clamp(y | 0, 0, h - 1);
      const lum = data[(iy * w + ix) * 4] / 255;
      return clamp01((1 - lum) * 0.76);
    };
  }

  if (variant === "wave") {
    /* 3. 源石晶格干涉条纹（相干波干涉等高线 + 六方源石晶体切面几何） */
    const img = o.createImageData(w, h);
    const px = img.data;
    const f1x = w * 0.30, f1y = h * 0.38;
    const f2x = w * 0.70, f2y = h * 0.62;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d1 = Math.hypot(x - f1x, y - f1y);
        const d2 = Math.hypot(x - f2x, y - f2y);
        const interf = 0.5 + 0.5 * Math.cos((d1 - d2) * 0.155) * Math.cos((d1 + d2) * 0.042);
        const env = Math.sin((x / w) * Math.PI) * Math.sin((y / h) * Math.PI);
        const d = clamp01((0.08 + interf * 0.54) * (0.35 + 0.65 * env));
        const v = Math.round((1 - d) * 255);
        const idx = (y * w + x) * 4;
        px[idx] = px[idx + 1] = px[idx + 2] = v;
        px[idx + 3] = 255;
      }
    }
    o.putImageData(img, 0, 0);

    // 叠加中心多面源石晶体切面
    const cx = w * 0.50, cy = h * 0.50, r = Math.min(w, h) * 0.31;
    const pts = [
      [cx, cy - r],
      [cx + r * 0.72, cy - r * 0.35],
      [cx + r * 0.58, cy + r * 0.65],
      [cx, cy + r * 0.96],
      [cx - r * 0.66, cy + r * 0.56],
      [cx - r * 0.74, cy - r * 0.32],
    ];
    const centerPt = [cx - r * 0.08, cy - r * 0.06];
    const facetShades = ["#424242", "#222222", "#686868", "#343434", "#9a9a9a", "#585858"];
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
      o.fillStyle = facetShades[i];
      o.beginPath();
      o.moveTo(centerPt[0], centerPt[1]);
      o.lineTo(p1[0], p1[1]);
      o.lineTo(p2[0], p2[1]);
      o.closePath();
      o.fill();
      o.strokeStyle = "#f2f2f2";
      o.lineWidth = 1.6;
      o.stroke();
    }
    // 晶格轴向延长引导线
    o.strokeStyle = "#222222";
    o.lineWidth = 1;
    o.beginPath();
    o.moveTo(w * 0.06, cy); o.lineTo(w * 0.94, cy);
    o.moveTo(cx, h * 0.06); o.lineTo(cx, h * 0.94);
    o.stroke();

    const data = o.getImageData(0, 0, w, h).data;
    return (x, y) => {
      const ix = clamp(x | 0, 0, w - 1), iy = clamp(y | 0, 0, h - 1);
      const lum = data[(iy * w + ix) * 4] / 255;
      return clamp01((1 - lum) * 0.76);
    };
  }

  /* 4. spectrum / noise：校正光谱信号带 + 10 级光学密度灰阶楔 */
  o.fillStyle = "#f7f6f2";
  o.fillRect(0, 0, w, h);

  const padX = 18, innerW = w - padX * 2;
  // 顶部 10 阶校正密度灰阶楔
  const steps = 10;
  const sw = innerW / steps;
  for (let i = 0; i < steps; i++) {
    const tone = Math.round(230 - (i / (steps - 1)) * 198);
    o.fillStyle = `rgb(${tone},${tone},${tone})`;
    o.fillRect(padX + i * sw + 1, 14, sw - 2, 20);
    o.strokeStyle = "#4a4a4a";
    o.lineWidth = 0.8;
    o.strokeRect(padX + i * sw + 1, 14, sw - 2, 20);
  }

  // 垂直波长基准栅线
  o.strokeStyle = "#cccccc";
  o.lineWidth = 1;
  for (let k = 0; k <= 5; k++) {
    const gx = padX + (innerW * k) / 5;
    o.beginPath(); o.moveTo(gx, 44); o.lineTo(gx, h - 16); o.stroke();
  }

  // 6 道多峰高斯发射光谱带
  const channels = 6;
  const topY = 54, bandH = (h - topY - 20) / channels;
  const peaks = [
    [[0.22, 0.06, 0.85], [0.55, 0.04, 0.55], [0.80, 0.08, 0.42]],
    [[0.15, 0.05, 0.48], [0.41, 0.07, 0.92], [0.71, 0.05, 0.66]],
    [[0.28, 0.08, 0.72], [0.62, 0.05, 0.95], [0.86, 0.04, 0.44]],
    [[0.18, 0.04, 0.62], [0.48, 0.09, 0.78], [0.75, 0.06, 0.88]],
    [[0.34, 0.05, 0.94], [0.58, 0.07, 0.52], [0.83, 0.05, 0.70]],
    [[0.14, 0.06, 0.46], [0.46, 0.05, 0.82], [0.68, 0.08, 0.90]],
  ];

  for (let c = 0; c < channels; c++) {
    const base = topY + (c + 0.88) * bandH;
    const maxA = bandH * 0.76;
    o.beginPath();
    o.moveTo(padX, base);
    for (let px = 0; px <= innerW; px += 2) {
      const u = px / innerW;
      let val = 0.06;
      for (const [mu, sig, amp] of peaks[c]) {
        const d = (u - mu) / sig;
        val += amp * Math.exp(-d * d);
      }
      val = Math.min(1, val);
      o.lineTo(padX + px, base - val * maxA);
    }
    o.lineTo(padX + innerW, base);
    o.closePath();

    const chGrad = o.createLinearGradient(0, base - maxA, 0, base);
    chGrad.addColorStop(0, "#1d1d1d");
    chGrad.addColorStop(0.55, "#5a5a5a");
    chGrad.addColorStop(1, "#c8c8c8");
    o.fillStyle = chGrad;
    o.fill();

    // 吸收暗线刻痕（白色细缝）
    o.strokeStyle = "#f7f6f2";
    o.lineWidth = 1.4;
    const notchX = padX + innerW * (peaks[c][1][0]);
    o.beginPath(); o.moveTo(notchX, base - maxA * 0.9); o.lineTo(notchX, base); o.stroke();

    // 通道基准线
    o.strokeStyle = "#2b2b2b";
    o.lineWidth = 1;
    o.beginPath(); o.moveTo(padX, base); o.lineTo(padX + innerW, base); o.stroke();
  }

  const data = o.getImageData(0, 0, w, h).data;
  return (x, y) => {
    const ix = clamp(x | 0, 0, w - 1), iy = clamp(y | 0, 0, h - 1);
    const lum = data[(iy * w + ix) * 4] / 255;
    return clamp01((1 - lum) * 0.76);
  };
}

/* ── 真 45° 旋转网点制版 ─────────────────────────────────────── */
function halftone(cv, { animate = true } = {}) {
  if (!cv || cv.dataset.drawn) return;
  const cell = parseFloat(cv.dataset.cell) || 4;
  const variant = cv.dataset.halftone || "spectrum";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = cv.getBoundingClientRect();
  if (rect.width < 60 || rect.height < 40) return;
  cv.dataset.drawn = "1";
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr);

  const sample = makeSampler(variant, w, h);
  const cx0 = w * 0.5, cy0 = h * 0.5;
  const cos45 = Math.SQRT1_2, sin45 = Math.SQRT1_2;
  const maxSpan = Math.ceil(((w + h) * Math.SQRT1_2 * 0.5) / cell) + 1;

  const dots = [];
  for (let iv = -maxSpan; iv <= maxSpan; iv++) {
    for (let iu = -maxSpan; iu <= maxSpan; iu++) {
      const u = (iu + 0.5) * cell;
      const v = (iv + 0.5) * cell;
      const x = cx0 + u * cos45 - v * sin45;
      const y = cy0 + u * sin45 + v * cos45;
      if (x < -cell * 0.5 || x > w + cell * 0.5 || y < -cell * 0.5 || y > h + cell * 0.5) continue;
      const d = sample(x, y);
      if (d <= 0.03) continue;
      const isAcc = hash2(iu * 3.1 + 19, iv * 5.7 + 43) > 0.994;
      const r = Math.min(cell * 0.62, Math.sqrt(d) * cell * (isAcc ? 0.34 : 0.60));
      const jx = (hash2(iu * 13.7 + 3, iv * 7.3 + 11) - 0.5) * 0.20;
      const jy = (hash2(iu * 7.1 + 5, iv * 11.3 + 23) - 0.5) * 0.20;
      dots.push({ x: x + jx, y: y + jy, r, isAcc });
    }
  }
  dots.sort((a, b) => a.y - b.y);

  const draw = (progress) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ebe8df";
    ctx.fillRect(0, 0, w, h);
    const yLim = h * clamp01(progress);
    for (let i = 0; i < dots.length; i++) {
      const dt = dots[i];
      if (dt.y > yLim) break;
      ctx.beginPath();
      ctx.arc(dt.x, dt.y, dt.r, 0, Math.PI * 2);
      ctx.fillStyle = dt.isAcc ? "#e9521c" : "#141517";
      ctx.fill();
    }
  };

  if (!animate || window._rlSkip || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    draw(1);
    return;
  }
  const t0 = performance.now(), dur = 780;
  (function step(now) {
    const p = clamp01((now - t0) / dur);
    draw(EASE.outCubic(p));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

/* ── 条码 ─────────────────────────────────────────────────────── */
function barcode(cv) {
  const code = cv.dataset.barcode || "RL-X000";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.width, h = cv.height;
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#141517";
  let x = 4;
  for (let i = 0; i < code.length; i++) {
    const c = code.charCodeAt(i);
    for (let k = 0; k < 4; k++) {
      const bar = 1 + Math.floor(hash(c * 0.7 + k * 3.1 + i) * 4);
      if (hash(c + k * 1.7) > 0.32) ctx.fillRect(x, 0, bar, h);
      x += bar + 1 + Math.floor(hash(c * 1.3 + k) * 3);
    }
    x += 3;
    if (x > w - 8) break;
  }
}

/* ── 拆封 ─────────────────────────────────────────────────────── */
function unseal() {
  const ov = document.getElementById("unseal");
  if (!ov || ov.classList.contains("off")) return;
  const seal = document.getElementById("seal");
  window._rlMuted = false;
  updateSfxBtn();
  try { rlAC().resume(); } catch (e) {}
  sfx("tear");
  setTimeout(() => sfx("stamp"), 240);
  setTimeout(() => sfx("paper"), 420);
  seal?.classList.add("stamping");
  setTimeout(() => sfx("chime"), 520);
  setTimeout(() => {
    ov.classList.add("off");
    document.body.classList.remove("locked");
    window._unsealed = true;
    document.querySelectorAll(".cover [data-rev]").forEach((el, i) => {
      el.dataset.done = "1";
      el.dataset.armed = "";
      setTimeout(() => el.classList.add("in"), i * 70);
    });
    setTimeout(() => {
      document.querySelectorAll(".masthead [data-scramble], .cover [data-scramble]").forEach((el) => {
        el.dataset.done = "1";
        el.dataset.armed = "";
        scramble(el);
      });
    }, 160);
    document.querySelectorAll(".cv-inf [data-inf-draw]").forEach((c, i) => {
      const len = c.getTotalLength();
      c.style.strokeDasharray = len;
      c.style.strokeDashoffset = len;
      c.style.transition = `stroke-dashoffset 1.5s cubic-bezier(.33,1,.68,1) ${i * 140}ms`;
      requestAnimationFrame(() => requestAnimationFrame(() => (c.style.strokeDashoffset = 0)));
    });
  }, 300);
}

/* ── 入场 ─────────────────────────────────────────────────────── */
function initReveals() {
  if (window._rlSkip) return;
  const io = new IntersectionObserver((entries) => {
    if (window._rlSkip) return;
    entries.forEach((e) => {
      if (!e.isIntersecting) { e.target.dataset.armed = "1"; return; }
      if (!window._unsealed) return;
      if (e.target.dataset.armed !== "1" && e.target.dataset.done === "1") return;
      e.target.dataset.done = "1";
      e.target.dataset.armed = "";
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-scramble]").forEach((el) => {
        el.dataset.done = "1";
        scramble(el);
      });
      e.target.querySelectorAll("[data-ode]").forEach((el) => {
        el.dataset.done = "1";
        ode(el, +el.dataset.ode, +(el.dataset.dec || 0));
      });
      e.target.querySelectorAll("canvas[data-halftone]").forEach((cv) => {
        cv.dataset.done = "1";
        halftone(cv);
      });
      if (e.target.matches("canvas[data-halftone]")) halftone(e.target);
    });
  }, { threshold: 0.22 });
  document.querySelectorAll("[data-rev]").forEach((el) => {
    if (el.dataset.done === "1") return;
    el.dataset.armed = "1";
    io.observe(el);
  });

  const io2 = new IntersectionObserver((entries) => {
    if (window._rlSkip) return;
    entries.forEach((e) => {
      if (!e.isIntersecting || !window._unsealed || e.target.dataset.done === "1") return;
      e.target.dataset.done = "1";
      if (e.target.matches("canvas[data-halftone]")) halftone(e.target);
      if (e.target.hasAttribute("data-ode")) ode(e.target, +e.target.dataset.ode, +(e.target.dataset.dec || 0));
    });
  }, { threshold: 0.3 });
  document.querySelectorAll("canvas[data-halftone],[data-ode]").forEach((el) => {
    if (el.dataset.done !== "1") io2.observe(el);
  });
}

/* ── 导航：精确落位 + 落地音 + 00 // 07 页码指示 ─────────────── */
let _scrollRAF = null;
function scrollToEl(el, done) {
  const margin = 64;
  const startT = performance.now(), dur = 700;
  const startY = window.scrollY;
  if (_scrollRAF) cancelAnimationFrame(_scrollRAF);
  window._rlMuteUntil = startT + dur;
  (function step(now) {
    const p = Math.min(1, (now - startT) / dur);
    const e = EASE.outCubic(p);
    const target = el.getBoundingClientRect().top + window.scrollY - margin;
    window.scrollTo({ top: startY + (target - startY) * e, behavior: "instant" });
    if (p < 1) _scrollRAF = requestAnimationFrame(step);
    else { window._rlMuteUntil = 0; if (done) done(); }
  })(startT);
}

function initNav() {
  const links = [...document.querySelectorAll("#nav a[href^='#']")];
  const secs = [...document.querySelectorAll("section.spread")];
  const total = String(secs.length).padStart(2, "0");

  const setActive = (sec) => {
    if (!sec) return;
    const id = "#" + sec.id;
    const idx = Math.max(0, secs.indexOf(sec));
    const no = String(idx).padStart(2, "0");
    links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === id));
    const mhSpread = document.getElementById("mhSpread");
    if (mhSpread) mhSpread.innerHTML = `<b>${no}</b><i>// ${total}</i>`;
    const hsec = document.getElementById("hsec");
    if (hsec) hsec.textContent = `${no} // ${total}`;
  };

  const syncScroll = () => {
    const probe = window.scrollY + window.innerHeight * 0.34;
    let active = secs[0];
    for (const s of secs) {
      if (s.getBoundingClientRect().top + window.scrollY <= probe) active = s;
    }
    setActive(active);
  };

  links.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const el = document.querySelector(a.getAttribute("href"));
    if (el) {
      setActive(el);
      scrollToEl(el, () => sfx("beep"));
    }
  }));

  let raf = 0;
  window.addEventListener("scroll", () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; syncScroll(); });
  }, { passive: true });
  syncScroll();

  /* 键盘翻页：Space / ↓ / PageDown → 下一版面；↑ / PageUp → 上一版面（拆封前交给拆封逻辑） */
  const kbStep = (dir) => {
    const ov = document.getElementById("unseal");
    if (ov && !ov.classList.contains("off")) return;
    const anchor = 64 + 60;
    let cur = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= anchor) cur = i; });
    const t = cur + dir;
    if (t < 0 || t >= secs.length) return;
    setActive(secs[t]);
    scrollToEl(secs[t], () => sfx("beep"));
  };
  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && t.closest && t.closest("input,textarea,select,[contenteditable='true']")) return;
    if (e.code === "Space" || e.code === "ArrowDown" || e.code === "PageDown" ||
        e.code === "ArrowUp" || e.code === "PageUp") {
      e.preventDefault();
      kbStep((e.code === "ArrowUp" || e.code === "PageUp") ? -1 : 1);
    }
  });
}

/* ── 音频开关 ─────────────────────────────────────────────────── */
function initAudioToggle() {
  const btn = document.getElementById("sfxBtn");
  if (!btn) return;
  updateSfxBtn();
  btn.addEventListener("click", () => {
    window._rlMuted = !window._rlMuted;
    updateSfxBtn();
    if (!window._rlMuted) {
      try { rlAC().resume(); } catch (e) {}
      sfx("ui");
    }
  });
}

/* ── 网格 / 基线 ──────────────────────────────────────────────── */
function initGrid() {
  const cols = document.getElementById("gridcols");
  if (cols) for (let i = 0; i < 12; i++) cols.appendChild(document.createElement("i"));
  const toggle = () => {
    document.body.classList.toggle("grid-on");
    sfx("ui");
  };
  document.getElementById("gridbtn")?.addEventListener("click", toggle);
  window.addEventListener("keydown", (e) => {
    if (e.target.closest("input,textarea")) return;
    if (e.code === "KeyG") toggle();
  });
}

/* ── HUD 坐标 ─────────────────────────────────────────────────── */
function initHud() {
  const hx = document.getElementById("hx"), hy = document.getElementById("hy");
  let raf = 0, px = 0, py = 0;
  window.addEventListener("pointermove", (e) => {
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      if (hx) hx.textContent = String(px).padStart(4, "0");
      if (hy) hy.textContent = String(Math.round(window.scrollY + py)).padStart(4, "0");
    });
  }, { passive: true });
}

/* ── 纸张交互音 ───────────────────────────────────────────────── */
function initPaperSound() {
  document.querySelectorAll(".plate").forEach((p) => p.addEventListener("pointerenter", hoverPaper));
  document.querySelectorAll(".redact").forEach((r) => r.addEventListener("pointerenter", () => sfx("scratch")));
  document.querySelectorAll(".sticker,.stamp").forEach((s) => s.addEventListener("click", () => sfx("stamp")));
  document.querySelectorAll(".ix-row").forEach((r) => r.addEventListener("pointerenter", () => sfx("step")));
}

/* ── 立即落定所有元素（用于 ?skip=1 或 reduced-motion） ──────── */
function settleAllImmediate() {
  window._rlSkip = true;
  window._unsealed = true;
  const ov0 = document.getElementById("unseal");
  ov0?.classList.add("off");
  document.body.classList.remove("locked");

  document.querySelectorAll("[data-rev],[data-ode],[data-halftone],[data-scramble]").forEach((el) => {
    el.dataset.done = "1";
    el.dataset.armed = "";
  });
  document.querySelectorAll("[data-rev]").forEach((el) => el.classList.add("in"));
  document.querySelectorAll("[data-scramble]").forEach((el) => {
    const txt = el.dataset.text ?? el.textContent;
    el.dataset.text = txt;
    el.textContent = txt;
  });
  document.querySelectorAll("[data-ode]").forEach((el) => {
    ode(el, +el.dataset.ode, +(el.dataset.dec || 0), 0);
  });
  document.querySelectorAll(".cv-inf [data-inf-draw]").forEach((c) => {
    c.style.transition = "none";
    c.style.strokeDasharray = "";
    c.style.strokeDashoffset = "0";
  });
  const drawPlates = () => {
    document.querySelectorAll("canvas[data-halftone]").forEach((cv) => halftone(cv, { animate: false }));
  };
  drawPlates();
  requestAnimationFrame(drawPlates);
}

/* ── 视口适配：整册等比缩放（宽/高双约束，0.62–1.0；保持版面比例、自适应屏幕） ── */
function initFit() {
  const doc = document.getElementById("doc");
  if (!doc || !("zoom" in doc.style)) return;
  /* 0.21.0：只按宽度等比缩放（不再受高度约束），下限 0.9 —— 再窄就允许横向平移，
     保证字号永远不被压到 90% 以下（原先 0.62 会把正文压到 8px）。 */
  const FLOOR = 0.9, DESIGN_W = 1240, PAD = 40;
  const mates = () => [document.querySelector(".masthead .inner"), document.querySelector(".grid-overlay .cols")].filter(Boolean);
  const apply = () => {
    const w = window.innerWidth;
    const z = Math.max(FLOOR, Math.min(1, (w - PAD) / DESIGN_W));
    const zs = z.toFixed(4);
    doc.style.zoom = zs;
    mates().forEach((el) => { el.style.zoom = zs; });   /* 报头内层 / 网格层与版心同比例 */
    document.documentElement.classList.toggle("rl-pan", w < DESIGN_W * FLOOR + PAD);
  };
  apply();
  window.addEventListener("resize", apply);
}

/* ── 启动 ─────────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-scramble]").forEach((el) => {
    if (el.dataset.text == null) el.dataset.text = el.textContent;
  });
  document.querySelectorAll("canvas[data-barcode]").forEach(barcode);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSkip = new URLSearchParams(location.search).has("skip");

  if (isSkip || reduced) {
    settleAllImmediate();
    initReveals();
    initNav();
    initAudioToggle();
    initGrid();
    initHud();
    initPaperSound();
    initFit();
    if (location.hash) {
      requestAnimationFrame(() => {
        const t = document.querySelector(location.hash);
        if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 64, behavior: "instant" });
      });
    }
    return;
  }

  initReveals();
  initNav();
  initAudioToggle();
  initGrid();
  initHud();
  initPaperSound();
  initFit();

  const seal = document.getElementById("seal");
  const ov = document.getElementById("unseal");
  seal?.addEventListener("click", unseal);
  window.addEventListener("keydown", (e) => {
    if (e.code === "Enter" || e.code === "Space") {
      if (ov && !ov.classList.contains("off")) { e.preventDefault(); unseal(); }
    }
  });
  // 兜底：25s 未操作自动拆封（保持静音）
  setTimeout(() => {
    if (ov && !ov.classList.contains("off")) {
      ov.classList.add("off");
      document.body.classList.remove("locked");
      window._unsealed = true;
      document.querySelectorAll(".cover [data-rev]").forEach((el) => {
        el.dataset.done = "1"; el.dataset.armed = ""; el.classList.add("in");
      });
    }
  }, 25000);
});
