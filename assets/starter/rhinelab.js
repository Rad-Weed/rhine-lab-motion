/* ══════════════════════════════════════════════════════════════════
   RHINE LAB MOTION LIBRARY — v0.21.1
   Deterministic 2D noise, motion primitives, 45° halftone,
   21 WebAudio synthesizers (17 UI/glass + 4 paper), & FUI runtime.
   ══════════════════════════════════════════════════════════════════ */

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const EASE = {
  outCubic: (t) => 1 - Math.pow(1 - clamp01(t), 3),
  outQuart: (t) => 1 - Math.pow(1 - clamp01(t), 4),
  outExpo: (t) => { t = clamp01(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
  smooth: (t) => { t = clamp01(t); return t * t * (3 - 2 * t); },
};

/* ── Deterministic 1D & 2D Hash Noise ── */
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
function hash2(a, b) { return hash(a * 157.31 + b * 113.97); }

function rlIsSkip() {
  return location.search.includes("skip") ||
    (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/* ── Mode 1: Scramble Decode (2D hash2, guaranteed completion) ── */
const RL_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>";
function rlScramble(el, { duration = 760, tail = 3, tick = 32, instant = false } = {}) {
  if (!el) return () => {};
  const target = el.dataset.text ?? el.textContent;
  el.dataset.text = target;
  if (el._rlCancel) el._rlCancel();
  if (instant) {
    el.textContent = target;
    return () => {};
  }
  const t0 = performance.now();
  let raf = 0;
  const seed = (el.dataset.seed | 0) * 31;
  const frame = (now) => {
    const p = clamp01((now - t0) / duration);
    const solved = Math.floor(EASE.outCubic(p) * target.length);
    const t = Math.floor(now / tick);
    let out = target.slice(0, solved);
    for (let i = solved; i < Math.min(target.length, solved + tail); i++) {
      out += RL_GLYPHS[Math.floor(hash2(i + seed, t) * RL_GLYPHS.length)];
    }
    el.textContent = out;
    if (p < 1) raf = requestAnimationFrame(frame);
    else el.textContent = target;
  };
  el._rlCancel = () => cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  return el._rlCancel;
}

/* ── Mode 2: Typewriter + Aerospace Orange Block Cursor ── */
function rlType(el, { duration = 860, instant = false } = {}) {
  if (!el) return () => {};
  const target = el.dataset.text ?? el.textContent;
  el.dataset.text = target;
  if (el._rlCancel) el._rlCancel();
  if (instant) {
    el.textContent = target;
    return () => {};
  }
  const t0 = performance.now();
  let lastN = -1, lastTick = 0, raf = 0;
  const frame = (now) => {
    const p = clamp01((now - t0) / duration);
    const n = Math.floor(EASE.outCubic(p) * target.length);
    if (n > lastN && now - lastTick >= 28) { rlSfx("type"); lastTick = now; }
    lastN = n;
    el.innerHTML = target.slice(0, n) +
      '<span style="display:inline-block;width:0.52em;height:0.95em;background:var(--rl-orange);vertical-align:-0.12em;margin-left:3px"></span>';
    if (p < 1) raf = requestAnimationFrame(frame);
    else el.textContent = target;
  };
  el._rlCancel = () => cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  return el._rlCancel;
}

/* ── Mode 3: CJK Character-by-Character Slide Reveal ── */
function rlCjkReveal(el, { duration = 820, instant = false } = {}) {
  if (!el) return;
  const text = el.dataset.cjkText ?? el.textContent;
  el.dataset.cjkText = text;
  if (instant) {
    el.textContent = text;
    return;
  }
  el.textContent = "";
  const chars = [...text].map((ch) => {
    const s = document.createElement("span");
    s.className = "cjk-in";
    s.textContent = ch === " " ? "\u00A0" : ch;
    el.appendChild(s);
    return s;
  });
  chars.forEach((s, i) => {
    s.style.animationDelay = `${(i / Math.max(1, chars.length)) * duration}ms`;
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("show")));
  });
}

/* ── Mode 5: Odometer ── */
function rlOdometer(el, { to = 99999, duration = 1400, instant = false } = {}) {
  if (!el) return;
  const targetVal = Number.isFinite(to) ? to : +(el.dataset.odometer || 0);
  const fmt = (n) => Math.floor(n).toLocaleString("en-US");
  if (el._rlCancel) el._rlCancel();
  if (instant) {
    el.textContent = fmt(targetVal);
    return;
  }
  const t0 = performance.now();
  let raf = 0;
  const frame = (now) => {
    const p = clamp01((now - t0) / duration);
    el.textContent = fmt(targetVal * EASE.outExpo(p));
    if (p < 1) raf = requestAnimationFrame(frame);
    else el.textContent = fmt(targetVal);
  };
  el._rlCancel = () => cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

/* ── Mode 4: Staggered Data Rows ── */
function rlStagger(containerOrRows, { unit = 220, offsets = [0, 0.45, 0.95], instant = false } = {}) {
  const rows = Array.isArray(containerOrRows)
    ? containerOrRows
    : [...containerOrRows.querySelectorAll(".row")];
  const host = Array.isArray(containerOrRows) ? rows[0]?.parentElement : containerOrRows;
  if (host && host._rlRowTimers) {
    host._rlRowTimers.forEach(clearTimeout);
    host._rlRowTimers = [];
  }
  if (instant) {
    rows.forEach((r) => r.classList.add("show"));
    return;
  }
  rows.forEach((r) => r.classList.remove("show"));
  void (host || rows[0])?.offsetWidth;
  const timers = [];
  rows.forEach((row, i) => {
    const off = offsets[i % offsets.length] * unit + Math.floor(i / offsets.length) * unit;
    timers.push(setTimeout(() => row.classList.add("show"), off));
  });
  if (host) host._rlRowTimers = timers;
}

/* ── Mode 10: Vector Stroke Mark Draw ── */
function rlMark(svg, { duration = 1300, instant = false } = {}) {
  if (!svg) return;
  const paths = [...svg.querySelectorAll("path")];
  paths.forEach((p, idx) => {
    const len = p.getTotalLength();
    if (instant) {
      p.style.transition = "none";
      p.style.strokeDasharray = "none";
      p.style.strokeDashoffset = "0";
      return;
    }
    p.style.transition = "none";
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    void p.getBoundingClientRect();
    const delay = idx * 85;
    p.style.transition = `stroke-dashoffset ${duration}ms cubic-bezier(0.33, 1, 0.68, 1) ${delay}ms`;
    requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; }));
  });
}

/* ── Mode 7: Permission Ring Progress Draw ──
   对齐 motion-patterns §7：主弧 86%×2πr（r=52 → 281）@ 0.6 rad/s 顺转；
   内双弧 0.34r（r=17.68）@ 1.4 rad/s 逆转；0.66r 处两枚橙点脉冲。
   入场用 stroke-dashoffset 按路径进度绘制（不做整块淡入），replay 可重播。 */
function rlRing(root, { duration = 1400, instant = false, reset = false } = {}) {
  if (!root) return;
  const main = root.querySelector(".r-main");
  const wrap = root.querySelector(".r-in-wrap");
  const ins = [...root.querySelectorAll(".r-in")];
  const A_MAIN = 281;   // 86% × 2π×52 = 281.0
  const A_IN = 28;      // 每段弧长（周 111.08 → 两段对置）
  if (root._rlRingTimer) { clearTimeout(root._rlRingTimer); root._rlRingTimer = 0; }

  if (instant) {
    [main, wrap, ...root.querySelectorAll(".orbit-dot")].forEach((el) => { if (el) el.style.animation = "none"; });
    [main, ...ins].forEach((el) => {
      if (!el) return;
      el.style.transition = "none";
      el.style.strokeDashoffset = "0";
    });
    root.classList.add("on");
    return;
  }

  // 重播：停转 → 回到起点（主弧 -90° / 内弧 0°），弧线回到隐藏态
  root.classList.remove("on");
  [main, wrap].forEach((el) => { if (el) el.style.animation = "none"; });
  [main, ...ins].forEach((el) => {
    if (!el) return;
    el.style.transition = "none";
    el.style.strokeDashoffset = String(el === main ? A_MAIN : A_IN);
  });
  void root.offsetWidth;
  [main, wrap].forEach((el) => { if (el) el.style.animation = ""; });
  if (reset) return;   // 预置隐藏态，等进入视口 / 点击重播再绘制

  const ease = "cubic-bezier(0.33, 1, 0.68, 1)";
  if (main) {
    main.style.transition = `stroke-dashoffset ${duration}ms ${ease}`;
    main.style.strokeDashoffset = "0";
  }
  ins.forEach((el, i) => {
    el.style.transition = `stroke-dashoffset ${Math.round(duration * 0.72)}ms ${ease} ${140 + i * 90}ms`;
    el.style.strokeDashoffset = "0";
  });
  root._rlRingTimer = setTimeout(() => {
    root._rlRingTimer = 0;
    root.classList.add("on");
  }, Math.round(duration * 0.38));
}

/* ── True 45° Rotated Halftone Screen Generator ── */
function rlDrawHalftone(cv, { animate = true } = {}) {
  if (!cv) return;
  const rect = cv.getBoundingClientRect();
  const w = Math.round(rect.width || 230);
  const h = Math.round(rect.height || 306);
  if (w < 40 || h < 40) return;
  if (cv.dataset.drawn === `${w}x${h}` && animate) return;
  cv.dataset.drawn = `${w}x${h}`;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = w * dpr;
  cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr);

  const variant = cv.dataset.halftone || "biometric";
  const cell = parseFloat(cv.dataset.cell) || 4.8;

  // Build density sampler from offscreen canvas
  const off = document.createElement("canvas");
  off.width = w; off.height = h;
  const ox = off.getContext("2d");

  if (variant === "biometric") {
    // Soft background gradient so field has subtle tonal grain
    const bg = ox.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "rgba(0,0,0,0.09)");
    bg.addColorStop(1, "rgba(0,0,0,0.22)");
    ox.fillStyle = bg;
    ox.fillRect(0, 0, w, h);

    // Biometric Containment Silhouette (head, visor slit, containment collar, shoulders)
    const cx = w * 0.5, hy = h * 0.36, hr = Math.min(w, h) * 0.175;
    ox.fillStyle = "rgba(0,0,0,0.88)";
    // Head
    ox.beginPath();
    ox.ellipse(cx, hy, hr * 0.92, hr * 1.12, 0, 0, Math.PI * 2);
    ox.fill();
    // Neck & Containment Collar
    ox.fillRect(cx - hr * 0.38, hy + hr * 0.9, hr * 0.76, hr * 0.52);
    ox.beginPath();
    ox.moveTo(cx - hr * 2.15, h);
    ox.quadraticCurveTo(cx - hr * 1.72, hy + hr * 1.32, cx - hr * 0.62, hy + hr * 1.28);
    ox.lineTo(cx + hr * 0.62, hy + hr * 1.28);
    ox.quadraticCurveTo(cx + hr * 1.72, hy + hr * 1.32, cx + hr * 2.15, h);
    ox.closePath();
    ox.fill();

    // Sculpted rim highlight & diagnostic optical slit across ocular axis
    ox.globalCompositeOperation = "destination-out";
    ox.fillStyle = "rgba(0,0,0,0.52)";
    ox.beginPath();
    ox.ellipse(cx - hr * 0.34, hy - hr * 0.12, hr * 0.5, hr * 0.72, -0.2, 0, Math.PI * 2);
    ox.fill();
    ox.fillStyle = "rgba(0,0,0,0.68)";
    ox.fillRect(cx - hr * 0.85, hy - hr * 0.14, hr * 1.7, hr * 0.22);
    ox.globalCompositeOperation = "source-over";
  }

  const img = ox.getImageData(0, 0, w, h).data;
  const sample = (x, y) => {
    const ix = Math.max(0, Math.min(w - 1, x | 0));
    const iy = Math.max(0, Math.min(h - 1, y | 0));
    return (img[(iy * w + ix) * 4 + 3] / 255) * 0.82;
  };

  // True 45° rotated lattice: u = (x + y)*invSqrt2, v = (y - x)*invSqrt2
  const invSqrt2 = Math.SQRT1_2;
  const uMin = 0;
  const uMax = (w + h) * invSqrt2;
  const vMin = -w * invSqrt2;
  const vMax = h * invSqrt2;
  const iuMin = Math.floor(uMin / cell) - 1;
  const iuMax = Math.ceil(uMax / cell) + 1;
  const ivMin = Math.floor(vMin / cell) - 1;
  const ivMax = Math.ceil(vMax / cell) + 1;

  const drawFrame = (progress) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ebe8df";
    ctx.fillRect(0, 0, w, h);

    const yLimit = h * progress;

    for (let iv = ivMin; iv <= ivMax; iv++) {
      const v = iv * cell;
      for (let iu = iuMin; iu <= iuMax; iu++) {
        const u = iu * cell;
        const x = (u - v) * invSqrt2;
        const y = (u + v) * invSqrt2;
        if (x < -cell || x > w + cell || y < -cell || y > Math.min(h + cell, yLimit)) continue;
        const d = sample(x, y);
        if (d <= 0.03) continue;
        const isAcc = hash2(iu, iv) > 0.994;
        const r = Math.min(cell * 0.56, Math.sqrt(d) * cell * (isAcc ? 0.34 : 0.54));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = isAcc ? "#e9521c" : "#141517";
        ctx.fill();
      }
    }

    // Crisp vector biometric reticle & millimeter calibration ticks
    const cx = w * 0.5, hy = h * 0.36;
    ctx.strokeStyle = "rgba(20, 21, 23, 0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hy); ctx.lineTo(w, hy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();

    // Orange optical targeting ring around ocular axis
    const rr = Math.min(w, h) * 0.22;
    ctx.strokeStyle = "#e9521c";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, hy, rr, 0, Math.PI * 2);
    ctx.stroke();

    // Target corner ticks
    const b = rr + 7, t = 8;
    ctx.beginPath();
    ctx.moveTo(cx - b, hy - b + t); ctx.lineTo(cx - b, hy - b); ctx.lineTo(cx - b + t, hy - b);
    ctx.moveTo(cx + b - t, hy - b); ctx.lineTo(cx + b, hy - b); ctx.lineTo(cx + b, hy - b + t);
    ctx.moveTo(cx - b, hy + b - t); ctx.lineTo(cx - b, hy + b); ctx.lineTo(cx - b + t, hy + b);
    ctx.moveTo(cx + b - t, hy + b); ctx.lineTo(cx + b, hy + b); ctx.lineTo(cx + b, hy + b - t);
    ctx.stroke();

    // Right edge calibration ticks & top archival label
    ctx.strokeStyle = "rgba(20, 21, 23, 0.45)";
    ctx.lineWidth = 1;
    for (let k = 1; k < 10; k++) {
      const ty = (h / 10) * k;
      ctx.beginPath();
      ctx.moveTo(w - (k % 2 === 0 ? 10 : 5), ty);
      ctx.lineTo(w, ty);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(235, 232, 223, 0.9)";
    ctx.fillRect(6, 5, 134, 15);
    ctx.fillRect(6, h - 22, 62, 15);
    ctx.fillStyle = "#141517";
    ctx.font = "700 8.5px Consolas, monospace";
    ctx.fillText("45° SCREEN // SUBJ-000A", 10, 15);
    ctx.fillStyle = "#e9521c";
    ctx.fillText("SCANLOCK", 10, h - 11);
  };

  if (!animate || rlIsSkip()) {
    drawFrame(1);
    return;
  }
  const t0 = performance.now(), dur = 760;
  (function step(now) {
    const p = clamp01((now - t0) / dur);
    drawFrame(EASE.outCubic(p));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

/* ── 21 WebAudio Synthesizers (17 UI/Glass + 4 Paper/Archive) ── */
const RL_SFX = {
  glass:   { f: 3200, type: "sine",     dur: 0.02,  g: 0.22, drop: 0.6 },
  ui:      { f: 640,  type: "square",   dur: 0.045, g: 0.14, drop: 0.6 },
  thump:   { f: 190,  type: "sine",     dur: 0.05,  g: 0.30, drop: 0.6 },
  type:    { f: 2200, type: "square",   dur: 0.02,  g: 0.14, drop: 0.5 },
  beep:    { f: 1200, type: "sine",     dur: 0.06,  g: 0.20, drop: 0.9 },
  chime:   { notes: [659.25, 880], type: "sine", dur: 0.16, g: 0.18, gap: 0.09 },
  alarm:   { notes: [880, 660, 880, 660, 880, 660], type: "square", dur: 0.08, g: 0.12, gap: 0.095 },
  scan:    { sweep: [400, 1600], type: "sawtooth", dur: 1.1, g: 0.16 },
  whoosh:  { noise: true, dur: 0.32, g: 0.16, sweepFilter: [3200, 260] },
  step:    { f: 1400, type: "triangle", dur: 0.012, g: 0.13, drop: 0.7 },
  unlock:  { notes: [523.25, 783.99], type: "sine", dur: 0.13, g: 0.18, gap: 0.09 },
  lock:    { notes: [392, 246.94], type: "square", dur: 0.1, g: 0.14, gap: 0.11 },
  power:   { sweep: [120, 480], type: "sawtooth", dur: 0.5, g: 0.18 },
  extract: { noise: true, dur: 0.28, g: 0.22, sweepFilter: [500, 3000] },
  insert:  { noise: true, dur: 0.26, g: 0.20, sweepFilter: [2800, 300] },
  glitch:  { notes: [820, 320, 1650, 520, 1230, 410], type: "square", dur: 0.012, g: 0.10, gap: 0.022 },
  error:   { notes: [220, 220], type: "square", dur: 0.12, g: 0.16, gap: 0.16 },
  /* 4 Paper & Archive SFX */
  paper:   { noise: true, dur: 0.42, g: 0.22, sweepFilter: [2400, 900], hp: 480 },
  stamp:   { notes: [140, 96], type: "sine", dur: 0.075, g: 0.32, gap: 0.04 },
  scratch: { noise: true, dur: 0.19, g: 0.18, sweepFilter: [3600, 1400], hp: 900 },
  tear:    { noise: true, dur: 0.50, g: 0.22, sweepFilter: [5200, 700], hp: 1200 },
};

const RL_SFX_META = [
  ["glass",   "GLASS",   "玻璃轻碰 · 悬停卡片", "ui"],
  ["ui",      "UI",      "电子反馈 · 点击确认", "ui"],
  ["thump",   "THUMP",   "机械归位 · 退卡落定", "ui"],
  ["type",    "TYPE",    "逐字打字 · 输入流",   "ui"],
  ["beep",    "BEEP",    "确认音 · 授权通过",   "ui"],
  ["chime",   "CHIME",   "成功和弦 · 双音上扬", "ui"],
  ["alarm",   "ALARM",   "警告双音 · 封锁闪烁", "ui"],
  ["scan",    "SCAN",    "扫描扫频 · 权限环",   "ui"],
  ["whoosh",  "WHOOSH",  "转场嗖声 · 白场闪切", "ui"],
  ["step",    "STEP",    "步进刻度 · 指示切换", "ui"],
  ["unlock",  "UNLOCK",  "解锁 · 上扬双音",     "ui"],
  ["lock",    "LOCK",    "落锁 · 下沉双音",     "ui"],
  ["power",   "POWER",   "系统上电 · 低频升压", "ui"],
  ["extract", "EXTRACT", "档案抽出 · 气流上扫", "ui"],
  ["insert",  "INSERT",  "档案归位 · 气流下扫", "ui"],
  ["glitch",  "GLITCH",  "数据故障 · 随机毛刺", "ui"],
  ["error",   "ERROR",   "拒绝访问 · 低鸣双振", "ui"],
  ["paper",   "PAPER",   "纸页翻动 · 纤维沙响", "paper"],
  ["stamp",   "STAMP",   "印章压印 · 双低频落锤", "paper"],
  ["scratch", "SCRATCH", "涂抹划擦 · 纸面摩擦", "paper"],
  ["tear",    "TEAR",    "封条撕裂 · 高频脆裂", "paper"],
];

window._rlMuted = false;
window._rlVizPulse = 0;

function rlAC() {
  if (!window._rlAC) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    const c = new Ctor();
    const master = c.createGain();
    master.gain.value = window._rlMuted ? 0 : 1;
    const analyser = c.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.72;
    master.connect(analyser);
    analyser.connect(c.destination);
    window._rlMaster = master;
    window._rlAnalyser = analyser;
    window._rlAC = c;
  }
  return window._rlAC;
}

function rlSetMute(muted) {
  window._rlMuted = !!muted;
  if (window._rlMaster && window._rlAC) {
    window._rlMaster.gain.setValueAtTime(window._rlMuted ? 0 : 1, window._rlAC.currentTime);
  }
  document.querySelectorAll("[data-sfx-toggle]").forEach((btn) => {
    btn.textContent = window._rlMuted ? "SFX: OFF" : "SFX: ON";
    btn.classList.toggle("active", !window._rlMuted);
    btn.setAttribute("aria-pressed", String(!window._rlMuted));
  });
}

function rlSfx(kind = "glass", ctx = null) {
  window._rlVizPulse = 1;
  window._rlLastSfx = kind;
  const nowEl = document.getElementById("sfx-now");
  if (nowEl) nowEl.textContent = "SIGNAL // " + kind.toUpperCase() + (window._rlMuted ? " (MUTED)" : "");

  if (window._rlMuted || performance.now() < (window._rlMuteUntil || 0)) return;
  try {
    ctx ??= rlAC();
    if (ctx.state === "suspended") ctx.resume();
    const P = RL_SFX[kind];
    if (!P) return;
    const t0 = ctx.currentTime;
    if (P.noise) {
      const len = Math.ceil(ctx.sampleRate * P.dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = last * 0.35 + (Math.random() * 2 - 1) * 0.65;
        d[i] = last;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(P.sweepFilter[0], t0);
      flt.frequency.exponentialRampToValueAtTime(P.sweepFilter[1], t0 + P.dur);
      const chain = [src, flt];
      if (P.hp) {
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = P.hp;
        chain.push(hp);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(P.g, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + P.dur);
      chain.forEach((n, i) => n.connect(chain[i + 1] || g));
      g.connect(window._rlMaster);
      src.start(t0);
      src.stop(t0 + P.dur);
      return;
    }
    const play = (f, t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = P.type;
      o.frequency.setValueAtTime(f, t);
      if (P.sweep) o.frequency.exponentialRampToValueAtTime(P.sweep[1], t + P.dur);
      else if (P.drop) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * P.drop), t + P.dur * 4);
      const stopAt = P.sweep ? P.dur : P.dur * 4;
      g.gain.setValueAtTime(P.g, t);
      g.gain.setValueAtTime(P.g, t + P.dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + stopAt);
      o.connect(g).connect(window._rlMaster);
      o.start(t);
      o.stop(t + stopAt + 0.02);
    };
    if (P.notes) P.notes.forEach((f, i) => play(f, t0 + i * (P.gap ?? 0)));
    else play(P.sweep ? P.sweep[0] : P.f, t0);
  } catch (e) {}
}

let _lastGlass = 0;
function rlSfxGlass() { const n = performance.now(); if (n - _lastGlass > 75) { _lastGlass = n; rlSfx("glass"); } }

/* ── Live Audio Waveform Visualizer ── */
function rlStartSfxViz() {
  const cv = document.getElementById("sfx-viz");
  if (!cv || cv.dataset.on) return;
  cv.dataset.on = "1";
  const ctx = cv.getContext("2d");
  const BARS = 32;
  const levels = new Float32Array(BARS);
  let freqData = null;

  const draw = (now) => {
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    let liveEnergy = false;
    if (window._rlAnalyser && window._rlAC?.state === "running") {
      if (!freqData) freqData = new Uint8Array(window._rlAnalyser.frequencyBinCount);
      window._rlAnalyser.getByteFrequencyData(freqData);
      for (let i = 0; i < BARS; i++) {
        const val = freqData[i % freqData.length] / 255;
        if (val > 0.02) liveEnergy = true;
        levels[i] = Math.max(levels[i] * 0.84, val);
      }
    }
    if (!liveEnergy && window._rlVizPulse > 0.02) {
      for (let i = 0; i < BARS; i++) {
        const shape = Math.sin((i / BARS) * Math.PI) * (0.4 + 0.6 * hash2(i, Math.floor(now / 65)));
        levels[i] = Math.max(levels[i] * 0.86, window._rlVizPulse * shape * 0.9);
      }
    }
    window._rlVizPulse *= 0.91;

    const bw = Math.floor((w - (BARS - 1) * 3) / BARS);
    for (let i = 0; i < BARS; i++) {
      levels[i] *= 0.92;
      const idle = 0.09 + 0.04 * Math.sin(now * 0.004 + i * 0.4);
      const amp = Math.max(idle, levels[i]);
      const bh = Math.max(2, Math.round(amp * (h - 6)));
      const x = i * (bw + 3);
      const y = h - 3 - bh;
      ctx.fillStyle = amp > 0.42 ? "#e9521c" : amp > 0.2 ? "#d4a259" : "rgba(244,241,234,0.34)";
      ctx.fillRect(x, y, bw, bh);
    }
    if (!rlIsSkip()) requestAnimationFrame(draw);
  };

  if (rlIsSkip()) {
    // Draw a crisp static telemetry signature for snapshot mode
    for (let i = 0; i < BARS; i++) {
      levels[i] = 0.14 + 0.45 * Math.sin((i / BARS) * Math.PI) * hash2(i, 7);
    }
    draw(0);
    return;
  }
  requestAnimationFrame(draw);
}

/* ── 3D Archive Cards (hover lift + click wave propagation + keyboard) ── */
function rlArchiveCards(container) {
  if (!container || container.dataset.wired) return;
  container.dataset.wired = "1";
  const cards = [...container.querySelectorAll(".rl-card")];
  cards.forEach((card, idx) => {
    card.tabIndex = 0;
    card.addEventListener("keydown", (e) => {
      if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); card.click(); }
    });
    card.addEventListener("mouseenter", () => { card.classList.add("hover"); rlSfxGlass(); });
    card.addEventListener("mouseleave", () => card.classList.remove("hover"));
    card.addEventListener("click", () => {
      const wasSelected = card.classList.contains("selected");
      const prev = container.querySelector(".rl-card.selected");
      if (prev) prev.classList.remove("selected");
      if (wasSelected) {
        rlSfx("insert");
        return;
      }
      rlSfx("extract");
      card.classList.add("selected");
      cards.forEach((c, j) => {
        if (c === card) return;
        const d = Math.abs(j - idx);
        c.style.setProperty("--wave", `${Math.max(0, 10 - d * 2.5)}px`);
        c.style.setProperty("--wave-delay", `${d * 80}ms`);
        c.classList.remove("waving");
        void c.offsetWidth;
        c.classList.add("waving");
      });
    });
  });
}

/* ── Rolling Clock ── */
function rlClock(el) {
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  const seg = {};
  ["h", "m", "s"].forEach((k) => (seg[k] = el.querySelector(`.seg-${k}`)));
  const pad = (n) => String(n).padStart(2, "0");
  const set = (k, v) => {
    if (!seg[k]) return;
    if (seg[k].textContent !== v) {
      seg[k].textContent = v;
      if (!rlIsSkip()) {
        seg[k].classList.remove("tick");
        void seg[k].offsetWidth;
        seg[k].classList.add("tick");
      }
    }
  };
  const loop = () => {
    const d = new Date();
    set("h", pad(d.getHours()));
    set("m", pad(d.getMinutes()));
    set("s", pad(d.getSeconds()));
  };
  loop();
  if (!rlIsSkip()) setInterval(loop, 1000);
}

/* ── Glitch Transition ── */
function rlGlitch(el, btn) {
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  btn?.addEventListener("click", () => {
    rlSfx("glitch");
    el.classList.remove("glitching");
    void el.offsetWidth;
    el.classList.add("glitching");
  });
}

/* ── Decryption Card ── */
function rlDecrypt(el) {
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  el.tabIndex = 0;
  const stateEl = el.querySelector(".da-state");
  const syncLabel = (open) => {
    if (stateEl) stateEl.textContent = open ? "STATUS // DECRYPTED" : "STATUS // SEALED";
  };
  el.addEventListener("keydown", (e) => {
    if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); el.click(); }
  });
  el.addEventListener("click", () => {
    const open = el.classList.toggle("open");
    syncLabel(open);
    rlSfx(open ? "unlock" : "lock");
  });
  document.getElementById("decrypt-btn")?.addEventListener("click", () => el.click());
}

/* ── Boot Sequence (Rhine Lab: Access) ── */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function rlBoot(overlay, { force = false } = {}) {
  if (!overlay || overlay.dataset.running) return;
  overlay.dataset.running = "1";
  if (!force && rlIsSkip()) {
    overlay.classList.add("off");
    document.body.classList.remove("locked");
    delete overlay.dataset.running;
    return;
  }
  overlay.classList.remove("off", "scanning", "flashing", "standby");
  const lines = [...overlay.querySelectorAll(".b-line")];
  const ring = overlay.querySelector(".b-ring-wrap");
  const welcome = overlay.querySelector(".b-welcome");
  lines.forEach((l) => {
    l.classList.remove("show", "ok");
    if (l.dataset.text) l.textContent = "";
  });
  ring?.classList.remove("show");
  welcome?.classList.remove("show");

  let skipped = false;
  const skipBtn = overlay.querySelector(".b-skip");
  if (skipBtn) skipBtn.onclick = () => { skipped = true; };
  const wait = async (ms) => { await sleep(ms); if (skipped) throw "skip"; };

  try {
    await wait(220);
    for (let idx = 0; idx < lines.length - 1; idx++) {
      const line = lines[idx];
      line.classList.add("show");
      const text = line.dataset.text || line.textContent;
      line.dataset.text = text;
      line.textContent = "";
      for (const ch of text) {
        line.textContent += ch;
        if (ch !== " ") rlSfx("type");
        await wait(9 + Math.random() * 11);
      }
      await wait(95);
    }
    await wait(150);
    if (ring) ring.classList.add("show");
    overlay.classList.add("scanning");
    rlSfx("scan");
    await wait(1150);
    const okLine = lines[lines.length - 1];
    if (okLine) {
      okLine.textContent = okLine.dataset.text || okLine.textContent;
      okLine.classList.add("show", "ok");
    }
    rlSfx("beep");
    rlSfx("chime");
    await wait(360);
    if (welcome) welcome.classList.add("show");
    rlSfx("whoosh");
    await wait(950);
    overlay.classList.add("flashing");
    await wait(300);
  } catch (e) {}
  finally {
    overlay.classList.add("off");
    document.body.classList.remove("locked");
    delete overlay.dataset.running;
  }
}

/* ── Terminal Log (pre-populated immediately, zero empty black box) ── */
function rlTerminal(el) {
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  const BOOT_LINES = [
    ["X-001 SYNC — Trimounts archive index verified (0.42s)", ""],
    ["CMPT CTRL AUTH — Kristen Wright // Level 4 session active", "ok"],
    ["LOAD 45° halftone plates [04/04] — calibrated", ""],
    ["WARN C-023 LOCKED — Diαbolic Crisis partition sealed", "hot"],
    ["AUDIO BUS — 21 WebAudio synthesizers armed (17 UI + 4 paper)", "ok"],
    ["DECODE segment R7 -> checksum pass (drift 0.0004)", ""],
  ];
  const STREAM_LINES = [
    ["SCAN node 12 telemetry — latency 41ms", ""],
    ["VERIFY X-{0} structural folio — signature intact", "ok"],
    ["WARN thermal margin narrowing — 3.1C delta", "hot"],
    ["TRACE relay route switched -> TRIMOUNTS-04", ""],
    ["PURGE transient buffer — 128 MiB reclaimed", "ok"],
    ["CALIB optical bench — grid pitch 4.8px @ 45°", ""],
  ];
  let idx = 0;
  let visible = false;
  let paused = false;
  const pad = (n) => String(n).padStart(2, "0");

  const appendLine = (txt, cls, audible = false) => {
    const d = new Date();
    const ln = document.createElement("div");
    ln.className = "ln " + cls;
    ln.innerHTML =
      '<span class="tm">' + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + "</span>" +
      txt.replace("{0}", String(1 + Math.floor(hash(idx + 17) * 40)).padStart(3, "0"));
    el.appendChild(ln);
    while (el.children.length > 9) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
    if (audible) rlSfx("type");
  };

  // Pre-populate 6 authentic Rhine Lab lines immediately so it is never blank
  BOOT_LINES.forEach(([txt, cls]) => appendLine(txt, cls, false));

  new IntersectionObserver((es) => {
    es.forEach((e) => { visible = e.isIntersecting; });
  }, { threshold: 0.1 }).observe(el);

  const streamBtn = document.getElementById("term-toggle");
  const stepBtn = document.getElementById("term-step");
  streamBtn?.addEventListener("click", () => {
    paused = !paused;
    streamBtn.textContent = paused ? "RESUME STREAM" : "PAUSE STREAM";
    rlSfx("ui");
  });
  stepBtn?.addEventListener("click", () => {
    const [txt, cls] = STREAM_LINES[idx % STREAM_LINES.length];
    idx++;
    appendLine(txt, cls, true);
  });

  if (!rlIsSkip()) {
    setInterval(() => {
      if (!visible || paused) return;
      const [txt, cls] = STREAM_LINES[idx % STREAM_LINES.length];
      idx++;
      appendLine(txt, cls, false);
    }, 1500);
  }
}

/* ── Search Retrieval (with custom orange block caret) ── */
function rlSearch(input, cardsEl, cntEl) {
  if (!input || input.dataset.wired) return;
  input.dataset.wired = "1";
  const cards = cardsEl ? [...cardsEl.querySelectorAll(".rl-card")] : [];
  const filter = (audible = true) => {
    if (audible) rlSfx("type");
    const q = input.value.trim().toLowerCase();
    let n = 0;
    cards.forEach((c) => {
      const hit = !q || c.textContent.toLowerCase().includes(q);
      c.style.display = hit ? "" : "none";
      if (hit) n++;
    });
    if (cntEl) cntEl.textContent = String(n).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");
  };
  input.addEventListener("input", () => filter(true));

  document.querySelectorAll("[data-search-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      input.value = btn.dataset.searchTag || "";
      filter(true);
      input.focus();
    });
  });

  const bar = input.parentElement;
  const caret = document.createElement("i");
  caret.className = "search-caret";
  bar.appendChild(caret);
  const mirror = document.createElement("span");
  const cs = getComputedStyle(input);
  Object.assign(mirror.style, {
    position: "absolute", visibility: "hidden", whiteSpace: "pre",
    fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing,
  });
  document.body.appendChild(mirror);
  const padL = parseFloat(cs.paddingLeft) || 0;
  const padT = parseFloat(cs.paddingTop) || 0;
  const padB = parseFloat(cs.paddingBottom) || 0;
  const update = () => {
    const on = document.activeElement === input;
    caret.style.display = on ? "block" : "none";
    if (!on) return;
    mirror.textContent = input.value.slice(0, input.selectionStart ?? input.value.length);
    const lineH = Math.max(14, input.clientHeight - padT - padB);
    const x = Math.min(mirror.getBoundingClientRect().width, Math.max(0, input.clientWidth - padL - 12));
    caret.style.left = (input.offsetLeft + padL + x) + "px";
    caret.style.top = (input.offsetTop + padT) + "px";
    caret.style.height = lineH + "px";
  };
  ["input", "keyup", "click", "focus", "select"].forEach((ev) =>
    input.addEventListener(ev, () => requestAnimationFrame(update)));
  input.addEventListener("blur", update);
  update();
}

/* ── SFX Sound Lab (Immediate Build: All 21 SFX) ── */
function rlSfxLab(grid) {
  if (!grid || grid.dataset.built) return;
  grid.dataset.built = "1";
  RL_SFX_META.forEach(([key, en, cn, cat]) => {
    const d = document.createElement("div");
    d.className = "sfx" + (cat === "paper" ? " is-paper" : "");
    d.dataset.sfx = key;
    d.innerHTML =
      "<b>" + en + "<em>" + (cat === "paper" ? "PAPER" : "SYS") + "</em></b>" +
      "<span>" + cn + "</span><i>▸ PLAY</i>";
    d.tabIndex = 0;
    const hit = () => {
      rlSfx(key);
      d.classList.remove("hit");
      void d.offsetWidth;
      d.classList.add("hit");
    };
    d.addEventListener("click", hit);
    d.addEventListener("keydown", (e) => {
      if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); hit(); }
    });
    grid.appendChild(d);
  });

  const all = document.querySelector("[data-sfx-all]");
  all?.addEventListener("click", () => {
    rlSfx("power");
    const cards = [...grid.querySelectorAll(".sfx")];
    cards.forEach((c, i) => setTimeout(() => {
      c.classList.remove("hit");
      void c.offsetWidth;
      c.classList.add("hit");
      rlSfx(c.dataset.sfx);
      if (i === cards.length - 1) setTimeout(() => rlSfx("chime"), 460);
    }, i * 380));
  });
  rlStartSfxViz();
}

/* ── Palette Swatches ── */
function rlNote(freq) {
  if (window._rlMuted || performance.now() < (window._rlMuteUntil || 0)) return;
  try {
    const ctx = rlAC();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(window._rlMaster || ctx.destination);
    o.start(t);
    o.stop(t + 0.4);
  } catch (e) {}
}

function rlPalette(el) {
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  const readout = document.getElementById("palette-readout");
  [...el.querySelectorAll(".sw")].forEach((sw, i) => {
    sw.tabIndex = 0;
    const play = () => {
      rlNote(320 * Math.pow(2, i / 12));
      if (readout) {
        const name = sw.querySelector("b")?.textContent || "";
        const desc = sw.querySelector("span")?.textContent || "";
        readout.textContent = "ACTIVE TOKEN // " + name + " — " + desc;
      }
    };
    sw.addEventListener("click", play);
    sw.addEventListener("keydown", (e) => {
      if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); play(); }
    });
    sw.addEventListener("mouseenter", () => rlSfx("step"));
  });
}

/* ── Radar & Live FUI Readout ── */
function rlRadar(el) {
  if (!el || el.dataset.radarOn) return;
  el.dataset.radarOn = "1";
  const sweep = el.querySelector(".sweep");
  const blip = el.querySelector(".blip");
  if (rlIsSkip()) {
    if (sweep) sweep.style.transform = "rotate(24deg)";
    return;
  }
  const PERIOD = 3600;
  const BLIP_ANGLE = 19;
  let visible = false, prev = null;
  new IntersectionObserver((es) => es.forEach((e) => (visible = e.isIntersecting)), { threshold: 0.15 }).observe(el);
  (function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) { prev = null; return; }
    const ang = ((now % PERIOD) / PERIOD) * 360;
    if (sweep) sweep.style.transform = "rotate(" + ang + "deg)";
    const crossed = prev !== null && (
      (prev < BLIP_ANGLE && ang >= BLIP_ANGLE) ||
      (ang < prev && (BLIP_ANGLE <= ang || BLIP_ANGLE > prev)));
    if (crossed) {
      rlSfx("beep");
      if (blip) { blip.classList.remove("ping"); void blip.offsetWidth; blip.classList.add("ping"); }
    }
    prev = ang;
  })(performance.now());
}

function rlFuiReadout() {
  const el = document.getElementById("fui-readout");
  if (!el || el.dataset.wired) return;
  el.dataset.wired = "1";
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const render = () => {
    const d = new Date();
    el.innerHTML =
      pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) +
      "<small>." + pad(d.getMilliseconds(), 3) + "</small>";
  };
  render();
  if (!rlIsSkip()) {
    setInterval(render, 85);
  }
  const lockBtn = document.getElementById("fui-lock-btn");
  const lockState = document.getElementById("fui-lock-state");
  const STATES = ["[ LOCK ] T-00:14:22", "[ ARMED ] SECTOR-04", "[ CLEAR ] SYNC READY"];
  let si = 0;
  lockBtn?.addEventListener("click", () => {
    si = (si + 1) % STATES.length;
    if (lockState) lockState.textContent = STATES[si];
    rlSfx(si === 1 ? "lock" : "unlock");
  });
}

/* ── Precise Smooth Scroll ── */
let _rlScrollRAF = null;
function rlScrollToEl(el, done) {
  const margin = 114;
  const startT = performance.now(), dur = 680;
  const startY = window.scrollY;
  if (_rlScrollRAF) {
    cancelAnimationFrame(_rlScrollRAF);
    if (performance.now() - (window._rlScrollStart || 0) > 140) { window._rlMuteUntil = 0; rlSfx("step"); }
  }
  window._rlScrollStart = startT;
  window._rlMuteUntil = startT + dur;
  window._rlScrollActive = true;
  (function step(now) {
    const p = Math.min(1, (now - startT) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    const target = el.getBoundingClientRect().top + window.scrollY - margin;
    window.scrollTo({ top: startY + (target - startY) * e, behavior: "instant" });
    if (p < 1) _rlScrollRAF = requestAnimationFrame(step);
    else {
      _rlScrollRAF = null;
      window._rlScrollActive = false;
      const q = window._rlFireQueue;
      window._rlFireQueue = [];
      window._rlMuteUntil = 0;
      if (q) q.forEach((e2) => window._rlFire && window._rlFire(e2));
      if (done) done();
    }
  })(startT);
}

/* ── Scroll-Spy, System Phase Indicator & Pinned Bottom Tour Dock ── */
function rlTour() {
  const pages = [...document.querySelectorAll(".page > section[id], .page > .mark-wrap")];
  if (pages.length < 2 || window._rlTour) return;
  window._rlTour = true;

  const navLinks = [...document.querySelectorAll('.demo-nav-grid a[href^="#"]')];
  const phases = [...document.querySelectorAll(".sys-phases .st")];
  const sdIdx = document.getElementById("sd-idx");
  const sdCn = document.getElementById("sd-cn");
  const sdEn = document.getElementById("sd-en");
  const tourBtn = document.getElementById("tour-toggle");

  let idx = 0, playing = false, timer = null, subLast = -1, subTimer = null;

  const updatePhase = (secIdx) => {
    const bootOpen = !!document.querySelector(".boot:not(.off)");
    let target = "SIGNAL";
    if (bootOpen) target = "BOOT";
    else if (secIdx <= 2) target = "SIGNAL";
    else if (secIdx <= 7) target = "ARCHIVE";
    else if (secIdx <= 14) target = "DETAIL";
    else target = "VIEWER";
    phases.forEach((p) => p.classList.toggle("on", p.dataset.phase === target));
  };

  const syncScrollUI = () => {
    let cur = pages[0], curIdx = 0;
    for (let i = 0; i < pages.length; i++) {
      const top = pages[i].getBoundingClientRect().top;
      if (top <= 200) { cur = pages[i]; curIdx = i; }
    }
    const activeId = "#" + cur.id;
    navLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === activeId));
    updatePhase(curIdx);

    if (curIdx !== subLast) {
      subLast = curIdx;
      const h = cur.querySelector(".demo-h");
      const raw = h ? h.textContent.trim() : "RHINE LAB";
      if (sdIdx) sdIdx.textContent = String(curIdx + 1).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0");
      if (sdCn) sdCn.textContent = raw;
      if (sdEn) sdEn.textContent = "SECTION " + String(curIdx).padStart(2, "0") + " · CMPT CTRL // RHINE LAB OS";
    }
  };

  const showTourBtn = () => {
    if (!tourBtn) return;
    tourBtn.textContent = playing
      ? "⏸ TOUR · " + String(idx + 1).padStart(2, "0") + "/" + pages.length
      : "▶ TOUR · AUTO";
    tourBtn.classList.toggle("active", playing);
  };

  const go = (i) => {
    idx = ((i % pages.length) + pages.length) % pages.length;
    rlScrollToEl(pages[idx], () => rlSfx("beep"));
    syncScrollUI();
    showTourBtn();
  };

  const play = (on) => {
    playing = on;
    clearInterval(timer);
    if (playing) timer = setInterval(() => go(idx + 1), 8000);
    showTourBtn();
  };

  tourBtn?.addEventListener("click", () => {
    play(!playing);
    rlSfx(playing ? "power" : "thump");
  });

  ["wheel", "touchstart"].forEach((ev) =>
    document.addEventListener(ev, () => { if (playing) play(false); }, { passive: true }));

  window.addEventListener("scroll", () => {
    clearTimeout(subTimer);
    subTimer = setTimeout(syncScrollUI, 60);
  }, { passive: true });

  window.addEventListener("keydown", (e) => {
    if (document.querySelector(".boot:not(.off)")) return;
    if (e.target.closest("input,textarea")) return;
    if (e.code === "ArrowDown" || e.code === "ArrowUp" || e.code === "Space") {
      e.preventDefault();
      let curIdx = 0;
      pages.forEach((p2, i2) => { if (p2.getBoundingClientRect().top <= 160) curIdx = i2; });
      go(e.code === "ArrowUp" ? curIdx - 1 : curIdx + 1);
    } else if (e.code === "Escape" && playing) {
      play(false);
    }
  });

  navLinks.forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (playing) play(false);
      const el = document.querySelector(a.getAttribute("href"));
      if (el) rlScrollToEl(el, () => rlSfx("beep"));
    }));

  syncScrollUI();
  showTourBtn();
  window._rlSyncScrollUI = syncScrollUI;
}

/* ── Deterministic Page Settlement for ?skip=1 or Reduced Motion ── */
function rlSettleAll() {
  document.querySelectorAll(".boot").forEach((b) => b.classList.add("off"));
  document.body.classList.remove("locked");

  document.querySelectorAll("[data-scramble]").forEach((el) => rlScramble(el, { instant: true }));
  document.querySelectorAll("[data-type]").forEach((el) => rlType(el, { instant: true }));
  document.querySelectorAll("[data-cjk]").forEach((el) => rlCjkReveal(el, { instant: true }));
  document.querySelectorAll("[data-odometer]").forEach((el) => rlOdometer(el, { to: +el.dataset.odometer, instant: true }));
  document.querySelectorAll("[data-rows]").forEach((el) => rlStagger(el, { instant: true }));
  document.querySelectorAll("[data-warning]").forEach((el) => el.classList.add("on"));
  document.querySelectorAll("[data-bar]").forEach((el) => el.classList.add("on"));
  document.querySelectorAll("[data-mark]").forEach((el) => rlMark(el, { instant: true }));
  document.querySelectorAll("[data-ring]").forEach((el) => rlRing(el, { instant: true }));
  document.querySelectorAll("canvas[data-halftone]").forEach((cv) => rlDrawHalftone(cv, { animate: false }));
  document.querySelectorAll("[data-radar]").forEach((el) => rlRadar(el));
}

/* ── Main Runtime Activation ── */
function rlActivate() {
  if (window._rlActive) return;
  window._rlActive = 1;

  // 1. Always build & wire interactive components IMMEDIATELY (never empty!)
  document.querySelectorAll("[data-sfx-lab]").forEach(rlSfxLab);
  document.querySelectorAll("[data-terminal]").forEach(rlTerminal);
  document.querySelectorAll("[data-cards]").forEach(rlArchiveCards);
  document.querySelectorAll("[data-clock]").forEach(rlClock);
  document.querySelectorAll("[data-decrypt]").forEach(rlDecrypt);
  document.querySelectorAll("[data-glitch]").forEach((el) =>
    rlGlitch(el, document.querySelector(el.dataset.glitch || "#glitch-btn")));
  document.querySelectorAll("[data-search]").forEach((el) =>
    rlSearch(el, document.querySelector(el.dataset.target), document.querySelector(el.dataset.count)));
  document.querySelectorAll("[data-palette]").forEach(rlPalette);
  document.querySelectorAll("[data-radar]").forEach(rlRadar);
  rlFuiReadout();

  document.querySelectorAll(".redacted,.redact").forEach((r) => {
    r.addEventListener("pointerenter", () => rlSfx("scratch"));
  });

  // Wire global SFX mute buttons (nav + bottom dock)
  document.querySelectorAll("[data-sfx-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      rlSetMute(!window._rlMuted);
      if (!window._rlMuted) rlSfx("beep");
    });
  });
  rlSetMute(false);

  // Wire section replay & interactive triggers
  document.getElementById("replay-motion")?.addEventListener("click", () => {
    const sec = document.getElementById("s-motion");
    sec?.querySelectorAll("[data-scramble]").forEach((el) => rlScramble(el, { instant: false }));
    sec?.querySelectorAll("[data-type]").forEach((el) => rlType(el, { instant: false }));
    sec?.querySelectorAll("[data-cjk]").forEach((el) => rlCjkReveal(el, { instant: false }));
    const ring = sec?.querySelector("[data-ring]");
    if (ring) rlRing(ring, { instant: false });
    rlSfx("ui");
  });

  document.getElementById("replay-data")?.addEventListener("click", () => {
    const sec = document.getElementById("s-data");
    sec?.querySelectorAll("[data-rows]").forEach((el) => rlStagger(el, { instant: false }));
    sec?.querySelectorAll("[data-bar]").forEach((bar) => {
      bar.classList.remove("on");
      void bar.offsetWidth;
      bar.classList.add("on");
    });
    sec?.querySelectorAll("[data-odometer]").forEach((el) =>
      rlOdometer(el, { to: +el.dataset.odometer, instant: false }));
    rlSfx("power");
  });

  document.getElementById("warning-toggle")?.addEventListener("click", () => {
    const w = document.querySelector("[data-warning]");
    if (!w) return;
    const on = w.classList.toggle("on");
    rlSfx(on ? "alarm" : "lock");
  });

  document.getElementById("replay-mark")?.addEventListener("click", () => {
    const svg = document.querySelector("[data-mark]");
    if (svg) rlMark(svg, { instant: false });
    const cap = document.querySelector(".mark-caption[data-scramble]");
    if (cap) rlScramble(cap, { instant: false });
    rlSfx("chime");
  });

  document.getElementById("dark-auth-btn")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const authed = btn.classList.toggle("authed");
    const status = document.getElementById("dark-status");
    btn.textContent = authed ? "ACCESS GRANTED // LEVEL 4" : "AUTHORIZE ACCESS";
    if (status) status.textContent = authed ? "SESSION // NIGHT SHIFT AUTHORIZED" : "SESSION // STANDBY";
    rlSfx(authed ? "unlock" : "lock");
  });

  const revealTop = () => {
    document.querySelectorAll(".hud-header [data-scramble], #s-type [data-scramble], #s-type [data-type], #s-type [data-cjk]")
      .forEach((el) => {
        if (el.hasAttribute("data-scramble")) rlScramble(el);
        if (el.hasAttribute("data-type")) rlType(el);
        if (el.hasAttribute("data-cjk")) rlCjkReveal(el);
      });
  };

  const _rlBootFn = rlBoot;
  // Wire boot overlay controls & replay (always wired, even in ?skip=1)
  const boot = document.querySelector(".boot[data-boot]");
  const wireBoot = () => {
    if (!boot || boot.dataset.wired) return;
    boot.dataset.wired = "1";
    const enter = () => {
      if (boot.dataset.running || boot.classList.contains("off")) return;
      try { rlAC().resume(); } catch (err) {}
      _rlBootFn(boot, { force: true }).catch(() => {
        boot.classList.add("off");
        document.body.classList.remove("locked");
      }).finally(() => {
        window._rlSyncScrollUI?.();
        revealTop();
      });
    };
    if (!rlIsSkip()) boot.classList.add("standby");
    boot.querySelector(".b-enter")?.addEventListener("click", enter);
    boot.querySelector(".b-skip")?.addEventListener("click", () => {
      boot.classList.add("off");
      document.body.classList.remove("locked");
      window._rlSyncScrollUI?.();
      revealTop();
    });

    const gate = (e) => {
      if (boot.classList.contains("off")) return;
      if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); enter(); }
      if (e.code === "Escape") {
        e.preventDefault();
        boot.classList.add("off");
        document.body.classList.remove("locked");
        window._rlSyncScrollUI?.();
        revealTop();
      }
    };
    window.addEventListener("keydown", gate);

    document.querySelector("#boot-replay")?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      try { rlAC().resume(); } catch (err) {}
      _rlBootFn(boot, { force: true }).finally(() => {
        window._rlSyncScrollUI?.();
        revealTop();
      });
    });
    window.rlBoot = () => _rlBootFn(boot, { force: true });
  };
  wireBoot();

  // 2. Skip / Reduced-motion mode settles everything immediately without timers fighting
  if (rlIsSkip()) {
    rlSettleAll();
    rlTour();
    return;
  }

  // 3. Normal interactive mode: IntersectionObserver reveals & animates visible blocks cleanly
  const fire = (el) => {
    if (el.hasAttribute("data-scramble")) rlScramble(el);
    if (el.hasAttribute("data-type")) rlType(el);
    if (el.hasAttribute("data-cjk")) rlCjkReveal(el);
    if (el.hasAttribute("data-odometer")) rlOdometer(el, { to: +el.dataset.odometer });
    if (el.hasAttribute("data-warning")) { el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); rlSfx("alarm"); }
    if (el.hasAttribute("data-bar")) { el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); }
    if (el.hasAttribute("data-mark")) rlMark(el);
    if (el.hasAttribute("data-ring")) rlRing(el);
    if (el.hasAttribute("data-rows")) rlStagger(el);
    if (el.matches("canvas[data-halftone]")) rlDrawHalftone(el);
  };
  const deliver = (el) => {
    if (window._rlScrollActive) (window._rlFireQueue ??= []).push(el);
    else fire(el);
  };
  window._rlFire = fire;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const el = e.target;
      if (el.matches("canvas[data-halftone]")) {
        if (e.isIntersecting) rlDrawHalftone(el);
        return;
      }
      if (e.isIntersecting) {
        if (el.dataset.armed !== "1") return;
        el.dataset.armed = "";
        deliver(el);
      } else {
        el.dataset.armed = "1";
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll("[data-scramble],[data-type],[data-cjk],[data-odometer],[data-warning],[data-bar],[data-mark],[data-ring],[data-rows],canvas[data-halftone]")
    .forEach((el) => {
      el.dataset.armed = "1";
      if (el.hasAttribute("data-ring")) rlRing(el, { reset: true });
      io.observe(el);
    });

  document.querySelectorAll(".rl-btn").forEach((b) => {
    if (b.id === "glitch-btn" || b.hasAttribute("data-sfx-all") || b.hasAttribute("data-sfx-toggle") || b.hasAttribute("data-sfx-custom")) return;
    b.addEventListener("click", () => rlSfx("ui"));
  });

  rlTour();

  // Audio unlock on first gesture
  document.addEventListener("pointerdown", () => { try { rlAC().resume(); } catch (e) {} }, { once: true });
}

document.addEventListener("DOMContentLoaded", rlActivate);
if (document.readyState !== "loading") rlActivate();
