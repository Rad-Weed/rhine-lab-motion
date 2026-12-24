# Rhine Lab Motion (`v0.21.1`)

[![Live Demo](https://img.shields.io/badge/demo-online%20%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%94%A8-brightgreen)](https://rad-weed.github.io/rhine-lab-motion/) [![Version](https://img.shields.io/badge/version-0.21.1-orange)]() [![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

**莱茵生命 · 视觉与动效档案系统** —— 为 AI Coding Agent（WorkBuddy / Claude Code / Codex / Cursor / OpenCode / 纯聊天桌面端）打造的《明日方舟·莱茵生命》实验室风格 UI、动效语言与印刷档案规范 Skill。

> **核心命题**：莱茵生命不是一张“赛博黑底绿字网页”，而是**一册被投影到屏幕上的实验室印刷档案**——以 **NASA Graphics Standards Manual (1975)** × **Dieter Rams 仪器美学** × **磁带未来主义（`＋ − ＝ ∞` / 磨砂聚碳酸酯盒体）** × **鹰角网络 1px 结构细线**为骨架，先度量，再判断；先归档，再命名。

> 声明：本项目为同人创作与风格蒸馏作品，与鹰角网络（Hypergryph）无任何隶属或授权关系。页面未分发商业字体、未提取官方原片音频或 CG 美术资产；全部 21 路声音均由 WebAudio API 实时合成。

---

## 在线试用 Live Demo

> 托管在 GitHub Pages：**https://rad-weed.github.io/rhine-lab-motion/**

| 入口 | 在线地址 | 说明 |
|---|---|---|
| **门户 Portal** | https://rad-weed.github.io/rhine-lab-motion/ | 三张一级卡总览（16:9 纸页） |
| **01 视效页**（印刷档案册） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/index.html | 七版面 + §07 母题附录（16:10）；`?skip=1` 直达已拆封，`G` 网格 |
| ↳ §07 母题附录直链 | https://rad-weed.github.io/rhine-lab-motion/assets/starter/index.html#s07 | 三系差异矩阵 + 12 母题小样（原 `pattern-board`） |
| **02 动效页**（动效与 FUI 手册） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/motion-lab.html | 20 板块（2:1）+ 文字入场四件套 + MODE 7 权限环进度绘制 + 21 路音效 |
| **03 3D 档案册**（∞ 立体档案卷） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/scene3d.html | 420 页双纽线纸卷；`Q` 四档画质（唯一需联网加载 Three.js CDN 的页） |
| 旧 `pattern-board` 链接 | https://rad-weed.github.io/rhine-lab-motion/assets/starter/pattern-board.html | 自动跳转 → `index.html#s07` |

---

## 版本亮点 (`v0.21.1 · 2026-12-22`)

- **MODE 7 权限环重做（`v0.21.1`）**：`motion-lab.html` `#s-motion` 的 `.ring-live` 严格对齐 `references/motion-patterns.md` §7 —— 主弧 86%（`stroke-dasharray="281 327"`）@ 0.6 rad/s 顺时针（`10.47s`/圈）、内双弧 `0.34r`（`r=17.68`，对置两段）@ 1.4 rad/s 逆时针（`4.49s`/圈）、`0.66r` 两枚橙色脉冲点（`2.6s` 反相）。由 `rlRing()` 通过 `stroke-dashoffset` 真·按路径进度绘制，支持 `REPLAY ↻`、`?skip=1` 与 `prefers-reduced-motion`；新增 `tests/ring-progress.test.js`（21 项全绿），同步 `AGENTS.md` / `SKILL-PROMPT.txt` 至 v0.21.1。
- **三页留白治理（`v0.21.0`）**：动效页短节补底部 `SPEC` 面板（`flex:1`，2×4 格），门户 tokens / credits 补 `.sheet-board`，档案册 s06 补版本记录与技术规格；填充率提升至 0.70–0.88（动效）/ 0.71–0.89（档案册）/ 0.74–1.0（门户）。
- **窄窗口不压字号（`v0.20.1`）**：整页缩放改为只按宽度、下限 `0.9`；版心 `min-width` 固定，窄窗口启用 `html.rl-pan` 横向平移。
- **官方 `∞` 徽记几何（`v0.20.0`）**：全站 16 处图形 + 20 处文字徽记 + 3D 画布统一为 PRTS 官方标拟合几何（两正圆 + 42.63° 斜臂 + 右上开口圆头，`viewBox="0 0 120 55.32"`），`+` / `−` 重心对齐所在环圆心。

<details>
<summary>展开查看历史版本摘要（v0.18.1 – v0.19.6）</summary>

- **v0.19.6**：环内 `＋ / −` 重心改按水滴空隙最长轴中点现算，新增 E1–E5 几何断言。
- **v0.19.5**：20 处文字 `∞` 替换为同几何内联 `<svg class="inf-glyph">`，修复 `.section-tile` 源文件同步。
- **v0.19.4**：统一 `∞` 徽记唯一规范；纸比改为每页内部统一（视效 16:10 / 门户 16:9 / 动效 2:1）。
- **v0.19.3**：全站三页统一纸比 + 屏幕等比缩放，新增 `tests/aspect-properties.test.js`。
- **v0.19.2**：门户等比适配 + 三页键盘分页（`Space`/`↓`/`↑`/`PageDown`/`PageUp`）。
- **v0.19.1**：许可变更为 **MITNC-1.0（MIT + NO CLAUDE License）**（≤ v0.19.0 历史副本仍为 MIT）。
- **v0.19.0**：新增 `references/anti-patterns.md` 负面清单 + SKILL 负面硬规则 + 可执行风格断言。
- **v0.18.1**：三页归位（视效页 / 动效页 / 3D 档案册），`pattern-board.html` 并入视效页 `§07` 附录。

</details>

---

## 实机预览 Showcase

### 门户总览 Portal (`index.html`)

![Rhine Lab Motion GitHub Pages Portal](assets/previews/01-landing.png)

### 三套自包含交互演示（零构建 · 本地双击即可打开）

| 面板 | 预览 | 定位与职责 |
|---|---|---|
| **01 · 视效页（印刷档案册）**<br>`assets/starter/index.html` | ![Dossier Cover](assets/previews/02-dossier-cover.png) | **七版面长卷印刷档案**：封面 `RHINE LAB.` / 总设十科索引（`X-001` & `C-023`）/ 正文拉引句 / `148,262` 数据与折线图 / 4 幅真 45° 网点图版 / 展陈海报 / 版权与网格自检（`[G]` 键开启 `12×8` 基线）；末页 **附录 §07** 收编原 `pattern-board.html`：三系差异矩阵 + 12 项官方母题小样 |
| **02 · 动效页（动效与 FUI 手册）**<br>`assets/starter/motion-lab.html` | ![Motion Lab Manual](assets/previews/04-motion-lab.png) | **20 板块 · 21 路音效交互实验室**：`Rhine Lab: Access` 终端开场、5 阶段时序管线、`rlScramble` 2D 确定性乱码、**MODE 7 权限环进度绘制**、聚碳酸酯解密窗、4Hz 封锁警报、夜班琥珀模式（`#11181b` / `#d4a259`）与全套系统/纸质合成音 |
| **03 · 3D 档案册（∞ 立体档案卷）**<br>`assets/starter/scene3d.html` | ![3D Lemniscate Roll](assets/previews/05-scene3d.png) | **420 页双纽线（Lemniscate ∞）纸卷**：悬停抽页波纹、点击抽出阅览（双面 `2048px` 总设十科图集）、精雕斜切 `＋` / 嵌橙 `−` 中枢块、4 档自适应画质与颗粒纸声（唯一使用 Three.js CDN 的页面，含离线降级提示） |

> 截图为 1440×900 实机预览归档；旧独立页 `assets/starter/pattern-board.html` 自 `0.18.1` 起改为跳转壳（→ `index.html#s07`），`assets/previews/06-pattern-board.png` 为 `0.18.0` 版母题板存档。

---

## 莱茵生命 vs 官方基准差异校准

对照官方站点 `ak.hypergryph.com` 及官方 B 站 `@明日方舟` 映像《莱茵生命：访问》（`BV1rr4y1b7sz`）、《孤星》（`BV1DM411V72x`）、《绿野幻梦》（`BV1A34y1p79t`）校准的三系谱系边界：

| 维度 | 明日方舟官网 (`ak.hypergryph.com`) | 泰拉记事社 (`comic.hypergryph.com`) | 莱茵生命档案 (`Rhine Lab`) |
|---|---|---|---|
| **纸面 / 基底** | 纯黑 `#000` / `#1d1f20` | 冷中性白 `#f7f7f7` | 展床 `#e2dfd6` · 暖灰纸 `#f6f4ee` · 分区 `#ebe8df` |
| **暗色终端** | 深灰战术板 `#242424` | — | 夜班碳灰 `#0e1114` / `#11181b` + 45° 隐现星场网点 |
| **唯一主高亮** | 荧光青 `#18d1ff`（官网高频识别） | 朱红 `#b0243b`（印章 / 唯一 CTA） | 航天安全橙 `#e9521c`（≤5%）；夜间琥珀 `#d4a259`；归档朱红 `#b0243b`（仅限封签/印章） |
| **符号与材质** | 巨型裁切字 + 对角菱形框 + `00 // 05` 右轨 | 桌面透视纸（`-7°`）+ 竖排抽屉卡 | 精密几何矢量 `＋ − ＝ ∞`（官方标拟合）+ 磨砂聚碳酸酯盒体 + 真 45° 网点图版 |
| **结构命名** | 官网通用栏目 | 漫刊章节列表 | **总设十科**（`CMPT CTRL` 等 10 科）与内部文件码 `X-001` / `C-023` |

---

## 总设十科规范 (`Ten Business Sections · Files RL-01..RL-10`)

来自官方特别映像《莱茵生命：访问》的完整部门建制：

| 档案编号 | 代码 | 中文名称 | 英文全称 | 常见关联密级 |
|---|---|---|---|---|
| `FILE RL-01` | `CMPT CTRL` | **总辖构件科** | Components Control Section | `X-001` Business Use（中枢调度） |
| `FILE RL-02` | `STRU` | **结构科** | Structural Section | `X-001` / 生物大分子构型 |
| `FILE RL-03` | `ECO` | **生态科** | Ecological Section | `ECO-001` / 生物圈观测 |
| `FILE RL-04` | `NRG` | **能源科** | Energy Section | 源石聚能与热力学边际 |
| `FILE RL-05` | `ORIG` | **源石技艺应用科** | Originium Art Section | `ORIG-0417` / 晶格干涉 |
| `FILE RL-06` | `SCIEN` | **科学考察科** | Scientific Investigation Section | 极地与孤星轨道勘测 |
| `FILE RL-07` | `DEF` | **防卫科** | Defense Section | 安保与异常封锁协议 |
| `FILE RL-08` | `ENG` | **工程科** | Engineering Section | 机械臂与实验载具 |
| `FILE RL-09` | `BSN` | **商务科** | Business Section | 外部协作与公关发布 |
| `FILE RL-10` | `HRI` | **人力资源考察科** | Human Resources Investigation Section | `C-023` / `LAB-1` 机密评估 |

---

## 如何教给 Agent：五层机制 & 负面清单

本仓库采用 **「入口指令 + 量化规范 + 负面清单 + 可运行样板 + 可执行断言」** 的五层结构约束 Agent 生成质量：

1. **跨 Harness 入口**：`SKILL.md`（WorkBuddy / Claude Code）、`AGENTS.md`（Codex / Cursor / Gemini CLI）、`integrations/SKILL-PROMPT.txt`（千问 / Kimi / DSH 纯聊天端自包含提示词），均已同步至 **v0.21.1**。
2. **量化规范（`references/`）**：网格、字阶、13 种印刷件、真 45° 网点算法、12 种动效模式、官方站点实测与 12 母题。
3. **负面清单（`references/anti-patterns.md`）**：12 条“看到就改”的反模式（控件族 / 色条 / 胶囊 / 居中 / 筛选堆叠 / 浮层重叠 / emoji / 静态页 / 逐处补丁 / 比例参差 / `∞` 自造变体 AP-12 等）。
4. **可运行样板（`assets/`）**：3 套零构建自包含 HTML 演示 + `rhinelab.css` / `rhinelab.js` / `lab-retrofit.*`。
5. **可执行断言（`tests/`）**：6 套 Puppeteer 属性测试，把规则变成客观验收（**全部通过**）。

| 常见翻车 | 对应规则 / 断言 |
|---|---|
| 按钮/卡片贴 3px+ 单边彩色装饰条 | 禁止；选中只用底色 + 1px 描边 + 编号（`style-properties` D1b） |
| 滥用大圆角胶囊 / 用 emoji 当图标 | 圆角 ≤2px；禁 emoji，改用 SVG 或排印符号 `＋ − ＝ ∞ ▲ ◆ ×`（D1a / D1c） |
| 同一个 `∞` 记号各页自造 | 官方标几何三件套，E1–E7 由 path 现算（`infinity-mark.test.js`） |
| 环 / 线入场只是整块淡入 | 必须按 `stroke-dashoffset` 进度绘制并可重播（`ring-progress.test.js`） |
| 固定纸比导致大片留白或小屏压小字号 | 短节加 `.spec-board` 治理留白；只按宽度缩放、下限 `0.9` + `rl-pan` 横向平移（`aspect-properties` / `keyboard-fit`） |
| 只修被截图指出的那一个按钮 | **先写断言，再全局修**（`tests/` 六套回归守住） |

---

## 安装与使用 Quick Start

### 方式一：本地直接试用演示面板

克隆仓库后，直接双击 `index.html` 或以下自包含面板即可在浏览器运行（2D 页面零外链、无需 `npm install`）：

- `index.html` — 门户索引页
- `assets/starter/index.html` — **01 视效页** · 七版面印刷档案册 + §07 母题附录（`?skip=1` 直达；`G` 切网格）
- `assets/starter/motion-lab.html` — **02 动效页** · 20 板块与 21 路 WebAudio 音效（`Space`/`↓` 巡演）
- `assets/starter/scene3d.html` — **03 3D 档案册** · ∞ 420 页立体纸卷（`Q` 切画质，`Esc` 复位）

### 方式二：安装为 Agent Skill

- **WorkBuddy / Claude Code**：复制整个目录至 `~/.workbuddy/skills/rhine-lab-motion/` 或项目 `.claude/skills/rhine-lab-motion/`
- **Codex / Cursor / Qwen Code / Gemini CLI**：将仓库根的 `AGENTS.md` 保留在项目目录，自动读取
- **千问 / Kimi / DSH 等纯聊天端**：粘贴 `integrations/SKILL-PROMPT.txt` 全文至系统提示词（详情见 `integrations/README.md`）

---

## 仓库结构 Repository Layout

```text
rhine-lab-motion/
├── SKILL.md                     # Skill 核心入口与硬性规则 (v0.21.1)
├── AGENTS.md                    # 跨工具通用指令（已同步 v0.21.1）
├── index.html                   # GitHub Pages 展陈门户页
├── LICENSE                      # MITNC-1.0 (MIT + NO CLAUDE License)
├── THIRD_PARTY_NOTICES.md       # 开源致谢与版权边界说明
├── tests/                       # 6 套 Puppeteer 属性测试（仅仓库内，不随分发包打包）
│   ├── ui-properties.test.js    # 警告板折叠 / 防回弹滚动 / §07 归位（46 项）
│   ├── style-properties.test.js # emoji/色条/圆角 + 源文件同步 + 缩放下限 + 解码探针
│   ├── keyboard-fit.test.js     # 三页键盘翻页 5 键 × 3 页 + 缩放下限与 rl-pan
│   ├── aspect-properties.test.js# 每页统一纸比（16:10 / 16:9 / 2:1）+ 不溢出 + 填充率下限
│   ├── infinity-mark.test.js    # 官方标 ∞ 几何现算（E1–E7）+ 全站 16 图形 / 20 文字徽记
│   └── ring-progress.test.js    # MODE 7 权限环：86% 主弧 / 0.34r 内弧 / 脉冲点 / 进度绘制 / 重播
├── integrations/
│   ├── README.md                # 跨 Harness 适配矩阵
│   └── SKILL-PROMPT.txt         # 纯聊天端自包含提示词（已同步 v0.21.1）
├── references/
│   ├── editorial-system.md      # 12 栏网格、光学字阶、真 45° 网点、13 种印刷件、§13 纸比、§14 ∞ 几何
│   ├── design-tokens.md         # 双模式色板、字距、缓动与控件族 token
│   ├── official-pages.md        # ak 官网 + 泰拉记事社 + 官方 PV 实测与 12 母题
│   ├── anti-patterns.md         # 负面清单（12 条反模式 + 替代做法 + 检测断言）
│   ├── motion-patterns.md       # 12 种动效模式详解（含 §7 权限环进度绘制）
│   ├── advanced-3d-audio.md     # Three.js ∞ 双纽线建模与自适应降档策略
│   ├── style-deep-dive.md       # NASA × Braun × 磁带未来主义美学梳理
│   └── sources.md               # 全部参考项目、官方 PV 与站点 URL 溯源
└── assets/
    ├── previews/                # 1440×900 实机截图（01-landing ~ 06 母题板存档）
    ├── dossier/                 # 档案册源码（index.src.html + dossier.css/js + lab-retrofit）
    └── starter/                 # 3 套自包含演示 + 兼容跳转壳 + rhinelab.css/js
```

> 组装提示：`assets/dossier/index.src.html` 中已内置 `<style>__INLINE_CSS__</style>` 与 `<script>__INLINE_JS__</script>` 标签，重新合成 `assets/starter/index.html` 时需直接替换裸占位符（勿重复包裹 `<style>` / `<script>`）。

---

## 参考致谢 Credits & Notices

感谢以下开源作品与创作者提供的技术与动效灵感（完整许可说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）：

- **laiyin-video** (`AGPL-3.0`) — 同人逐帧渲染短片《＋−＝∞》，提供节奏网格（BPM 112）、颗粒噪声与初始色板溯源
- **RhineLabUI** (`MIT`) — 交互式 3D WebGL 终端复刻，启发双纽线纸卷空间交互与自适应画质机制
- **rhine-lab-art** — 莱茵生命交互艺术网站设计参照
- **Multiplane** (`Apache-2.0`) — 无头 HTML 逐帧渲染方案

> 除上述开源参考外，本仓库所有重构后 HTML/CSS/JS 与中文编辑文档自 **v0.19.1** 起按 [MITNC-1.0（MIT + NO CLAUDE License）](LICENSE) 发布：对所有人授予 MIT 式权利，**唯独排除 Anthropic, PBC 及其关联方、代表其行事者、爬虫 / 训练评估管线与 Claude 系列产品**，并保留文本与数据挖掘权利（EU DSM 指令第 4(3) 条）；衍生作品须延续 LICENSE 第 2 条。≤ v0.19.0 的副本仍按 MIT。
> 任何衍生使用须保留非官方声明与版权标注，不得将本作品用作误导性官方物料；第三方参考项目仍按其各自许可（laiyin-video AGPL-3.0 / RhineLabUI MIT / Multiplane Apache-2.0）。
