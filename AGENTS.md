# AGENTS.md — rhine-lab-motion 使用指令 / Harness Instructions (`v0.21.1`)

> 本文件面向**任何具备文件读写能力的 AI harness**（Codex / Cursor / Qwen Code / Gemini CLI / DSH / 自研 agent 等）。
> WorkBuddy 用户请忽略本文件——WorkBuddy 会自动按 `SKILL.md` 加载本技能。
>
> This file is for any file-capable AI harness. WorkBuddy loads this kit automatically via `SKILL.md`.

## 你现在的任务 / Your mission

当用户要求"生成莱茵生命风格 / Rhine Lab style / 科研档案风 / 磁带盒未来主义 / 白橙科技感"的网页、界面、PPT 或视频分镜时，**按本包产出一个符合莱茵生命（明日方舟）设计语言的成果**。一句话概括：**它是一份被投影到屏幕上的印刷档案**——纸是基底，墨是内容，屏幕只追加"时间"与"光"。

## 使用步骤 / How to use this kit

1. **读取设计内核**：本目录 `SKILL.md`（10 条设计内核、6 步工作流与全部硬性规则）——必读
2. **按需深入**（渐进式，别一次全读）：
   - 版式与印刷基座（核心）→ `references/editorial-system.md`（网格/字阶/13 种印刷件/真 45° 网点/§13 纸比/§14 官方 `∞` 几何）
   - 官方站点实测与 12 母题 → `references/official-pages.md`
   - 精确色值/字体/缓动/控件族 → `references/design-tokens.md`
   - 动效实现（12 种模式）→ `references/motion-patterns.md`
   - 阿拉伯数字双方案与 0–9 SVG 绘制 → `references/numerals.md`
   - 负面清单（12 条）→ `references/anti-patterns.md`
   - 3D/音效/暗色主题 → `references/advanced-3d-audio.md`
   - 深层风格逻辑与 FUI 语法 → `references/style-deep-dive.md`
   - 出处与许可 → `references/sources.md`
3. **最快的交付方式**：以三套自包含演示为基底改造：
   - **01 视效页**（版式/印刷/母题附录 `§07`）→ `assets/starter/index.html`（源：`assets/dossier/`）
   - **02 动效页**（20 节、文字入场四件套、MODE 7 权限环进度绘制、21 路合成音）→ `assets/starter/motion-lab.html`（源样式 `rhinelab.css` + `lab-retrofit.css/.js`）
   - **03 3D 档案册**（420 页 ∞ 立体纸卷，需联网加载 Three.js）→ `assets/starter/scene3d.html`
   - 纯 CSS 组件 / 动效函数：`assets/starter/rhinelab.css`、`assets/starter/rhinelab.js`
4. **先写断言，再全局修**：每发现一类风格/动效/布局问题（对照 `references/anti-patterns.md`），先落成可执行的属性断言或静态扫描，跑出全量命中再全局修改——不要逐处打补丁。
5. **交付要求**：给用户直接打开的 HTML 必须**单文件自包含**（CSS/JS 内联，不留外链）；3D 需求单独成页（Three.js 走 CDN，失败要降级提示）。

## 核心规则与硬性红线（同步 SKILL.md v0.21.1）

```css
:root {
  --rl-bed:#e2dfd6; --rl-sheet:#f6f4ee; --rl-tab:#ebe8df; --rl-faint:rgba(20,21,23,.18);
  --rl-mute:#706d65; --rl-ink:#141517; --rl-ivory:#f4f1ea; --rl-plate:#0e1114;
  --rl-orange:#e9521c; --rl-orange-deep:#c74112; --rl-crimson:#b0243b; --rl-amber:#d4a259;
  --rl-font-disp:"Oswald","Bahnschrift","Helvetica Neue",Arial,sans-serif;
  --rl-font-sans:"Source Han Sans SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;
  --rl-font-mono:"JetBrains Mono","Cascadia Mono",Consolas,monospace;
}
```

1. **它是文件，不是界面 & 莱茵谱系**：方舟本体官网（`ak.hypergryph.com`）用暗场 + 电光青 `#18d1ff`；泰拉记事社用纸白 `#f7f7f7` + 朱红 `#b0243b`；莱茵生命是**实验暖白纸 `#f6f4ee` / `#f6f3eb` × 深碳终端 `#0e1114` × 航天安全橙 `#e9521c`（面积 ≤ 3–5%）**，归档印记用朱红 `#b0243b`，暗态换校准琥珀 `#d4a259`。同页只许一种强调色占面积；禁用廉价荧光绿与赛博霓虹。
2. **网格与字距光学曲线**：内容宽 1180 / 页边距 56 / 12 栏 / 栏距 20 / 基线 8px（默认非对称 7/5，留白 ≥40%）。超大字号 -0.02~-0.05em，正文 +0.015~0.02em，8–10px 微排版 +0.16~0.24em 大写；数据等宽 + `tabular-nums`。细线统一 1px，圆角 ≤2px，只许纸面环境光与纸张/贴纸物理阴影。
3. **印刷件与正史十科**：单版面至少 3 种成套印刷件（裁切角标/套准靶/色条/折线/装订孔/贴纸/胶带/印章/涂抹条/边注/真 45° 网点图版）；贴纸印章**严禁压死正文字值或页码**。十科：`CMPT CTRL / STRU / ECO / NRG / ORIG / SCIEN / DEF / ENG / BSN / HRI`；公开 `X-001`，高密 `C-023`。
4. **负面硬规则（0.19.0）**：
   - ① 禁单边 3px+ 彩色边框当选中/装饰条（警示板括号 `.bracket-bar` 与三角 `.tri` 除外）；
   - ② 禁大圆角胶囊/椭圆控件（圆角 ≤2px，仅"已选筛选 chip"例外且同屏 ≤1 排）；
   - ③ 禁 emoji 当图标/标识，改用内联 SVG 或排印符号 `＋ − ＝ ∞ ▲ ◆ ×`、编号；
   - ④ 同屏常驻筛选组 ≤2，固定浮层两两不相交（安全区 ≥16px、间距 ≥12px）；
   - ⑤ 同族控件共用一套控件族 token，族内只许变填充方式。
5. **动效是机械的 + 进度绘制（0.21.1）**：压印（ink press）/ 制版（网点逐行显影）/ 归档（60–80ms 错峰上浮 9px），outCubic，禁用 bounce/elastic。文字入场 = 乱码解码（`A-Z0-9#%&*+=/<>`，2D `hash2` 32ms 换批）或打字机；中文逐字淡入上滑 0.25em。**环 / 线 / 边框入场必须按路径进度绘制**（SVG `stroke-dashoffset` 或 Canvas `setLineDash`），不做整块淡入；权限环参数对齐 `motion-patterns.md` §7 —— 主弧 86% @ 0.6 rad/s 顺时针（`10.47s`/圈）、内双弧 `0.34r` @ 1.4 rad/s 逆时针（`4.49s`/圈）、`0.66r` 两枚橙色脉冲点（反相 `2.6s`），接入重播、`?skip=1` 与 `prefers-reduced-motion`。
6. **统一纸比（0.19.6）**：每页内部所有部分同一纸比 —— 视效页 8 版面 **16:10**（1180×738）、门户首屏与 4 纸页 **16:9**（1440×810 / 1144×643）、动效页 20 节 **2:1**（1140×570）。内容短则垂直居中，内容长则压缩内容，不撑高纸页。
7. **留白治理（0.21.0）**：固定纸比下内容偏短的节必须加底部 `.spec-board`（`flex:1`，2×4 格：说明/交互/规范/章节/纸页/页码/键位/来源；正文 12.5px + 标签 9.5px 等宽，不用 8.5px 以下正文）；内容已满（fill ≥0.65）的节不加；门户纸页用 `.sheet-board`。填充率断言下限：视效 ≥0.68 / 门户 ≥0.70 / 动效 ≥0.68。
8. **字号下限与窄窗口平移（0.21.0）**：整页等比缩放**只按宽度**、下限 **0.9**（`clamp(0.9, 1, (w-pad)/设计宽)`）；版心用 `min-width` 固定、不被窗口挤压；窄窗口给 `<html>` 加 `rl-pan` 允许横向平移。禁用视口宽度媒体查询挤压固定版心，不为了"一屏放完"把字压小。
9. **`∞` 徽记唯一规范（0.21.0 · 官方标几何）**：全站只有一种图形 `∞` —— `viewBox="0 0 120 55.32"` 的**两正圆 + 42.63° 斜臂 + 右上开口圆头**，环内 `+`（currentColor）/ `−`（`#e9521c`）**重心 = 所在环圆心**、圆头；三条 path 的 `d` 全局一致：`M78.54 10.24A22.2 22.2 0 1 1 75.73 42.15L44 12.94A22.2 22.2 0 1 0 44 42.15L65.96 21.94` / `M27.28 20.99V34.09M20.73 27.54H33.83` / `M86.7 27.54H98.2`（`stroke-width` 10.57 / 5.35 / 5.35，`linecap="round"`）。文字 `∞` 用同几何内联 `<svg class="inf-glyph" data-rl-glyph="1">`（1.5em × .692em）；禁闭合双纽线 / 两独立圆 / O 形圆点 / 符号贴环壁。
10. **音效与兜底**：一律 WebAudio 实时合成（21 路：纸声 + 电子音），**默认静音**，一次手势解锁（拆封 / ENTER SYSTEM）；`?skip=1` 与 `prefers-reduced-motion` 直接落定终态并关闭动画。禁原片采样。
11. **阿拉伯数字双方案（0–9 · 优先方案二）**：可选 **① 直接使用系统默认等宽/无衬线字体**（`var(--rl-font-mono)` / `var(--rl-font-disp)` + `tabular-nums` + 前导零）；或 **② 按 `references/numerals.md` 绘制 DIN 5:7 单线几何 SVG 数字（0–9）**（`viewBox="0 0 24 34"`、`stroke-width="3.6"`、圆头圆折，支持 `stroke-dashoffset` 笔顺绘制）。**使用时默认优先后者（方案二），除非用户明确说明使用系统默认字体。**

## 交付与可执行验收（`tests/` · 6 套）

GitHub 仓库内附 6 套 Puppeteer 属性测试（不随分发包打包）：`ui-properties`（警告板/防回弹/§07 归位）/ `style-properties`（禁 emoji/粗色条/大圆角、源文件与内联同步、缩放下限、解码探针）/ `keyboard-fit`（三页分页与窄窗口平移）/ `aspect-properties`（统一纸比、不溢出、填充率下限）/ `infinity-mark`（官方标 `∞` 几何现算）/ `ring-progress`（MODE 7 权限环进度绘制、重播、skip 直落）。

自检：
- 橙面积 ≤3–5%？单版面只有一个大锚点？无 emoji / 无 3px+ 单边色条 / 无大圆角胶囊？
- 纸比统一、留白治理达标、窄窗口 `zoom ≥ 0.9` 且可 `rl-pan`？
- `∞` 为官方标三件套？环/线入场为 `stroke-dashoffset` 进度绘制而非整块淡入？
- 动效机械无 bounce、文字有乱码/打字机/CJK 滑入、`?skip=1` 与 `reduced-motion` 正常？
- 若开源发布：注明非官方同人 + 参考项目（见 `references/sources.md`）。

## 兼容性说明 / Compatibility

| Harness | 用法 |
|---|---|
| WorkBuddy | 自动加载 `SKILL.md`，无需本文件 |
| Claude Code / agent-skills 系 | 把整个文件夹放入 `~/.claude/skills/rhine-lab-motion/`，`SKILL.md` 格式兼容 |
| Codex / Cursor / Qwen Code / Gemini CLI | 保留本文件于项目根，harness 自动读取 |
| 纯聊天桌面端（千问/Kimi 网页版等，读不了文件） | 改用 `integrations/SKILL-PROMPT.txt`（自包含提示词，粘进系统预设） |
| DSH 等自研 harness | 把包路径加入其上下文配置，或向系统提示注入 `SKILL-PROMPT.txt` |
