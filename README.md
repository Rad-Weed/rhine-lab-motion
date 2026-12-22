# Rhine Lab Motion (`v0.21.0`)

[![Live Demo](https://img.shields.io/badge/demo-online%20%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%94%A8-brightgreen)](https://rad-weed.github.io/rhine-lab-motion/) [![Version](https://img.shields.io/badge/version-0.21.0-orange)]() [![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

**莱茵生命 · 视觉与动效档案系统** —— 为 AI Coding Agent（Claude Code / Codex / Cursor / OpenCode / WorkBuddy）打造的《明日方舟·莱茵生命》实验室风格 UI、动效语言与印刷档案规范 Skill。

> **核心命题**：莱茵生命不是一张“赛博黑底绿字网页”，而是**一册被投影到屏幕上的实验室印刷档案**——以 **NASA Graphics Standards Manual (1975)** × **Dieter Rams 仪器美学** × **磁带未来主义（`＋ − ＝ ∞` / 磨砂聚碳酸酯盒体）** × **鹰角网络 1px 结构细线**为骨架，先度量，再判断；先归档，再命名。

> 声明：本项目为同人创作与风格蒸馏作品，与鹰角网络（Hypergryph）无任何隶属或授权关系。页面未分发商业字体、未提取官方原片音频或 CG 美术资产；全部 21 路声音均由 WebAudio API 实时合成。

> **v0.21.0 · 2026-12-22** — **三页留白治理**：以往纸页固定比例而内容偏短，动效页 17/20 节 fill < 0.62（最差 0.25）。动效页每张纸页加底部 **SPEC 面板**（`flex:1` 吸收留白，2×4 格：说明/交互/规范/章节/纸页/页码/键位/来源）；门户 tokens / credits 加 `.sheet-board`（8 / 12 格）；档案册 s06 补「版本记录 / 技术规格」两行；面板正文字号 12.5px、标签 9.5px 等宽（不用 8.5px 以下微排版承担正文）。填充率：动效 0.70–0.88、档案册 0.71–0.89、门户 0.74–1.0；新增 A8 / B6 / C6 填充率断言（五套 126 项全绿）。
> **v0.20.1 · 2026-12-21** — **窗口变小不再把字压小**：整页缩放改为**只按宽度**、下限 **0.9**（原先宽高双约束 + 下限 0.62，小窗口正文被压到 8px、微排版 5px）；三页版心改为**固定宽度**（不再被 `max-width:100%` 挤扁后裁内容），窄窗口给 `<html>` 加 `rl-pan` **允许横向平移**；移除会挤压固定版心的视口宽度媒体查询；实测 820×560 下正文仍为 11.7px（原先 8.1px）、版面零裁切。五套测试 123 项全绿。
> **v0.20.0 · 2026-12-21** — **∞ 徽记改用官方标几何**：两正圆 + 42.63° 斜臂 + **右上开口（两端圆头）**，环内 `+` / `−` 重心 = **所在环圆心**、圆头；viewBox `0 0 120 55.32`（长宽比 2.169）。几何由 PRTS 维基的官方标志图测量 + IoU 拟合得出（环 0.9923 / 整标 0.9698），全站 16 处图形 + 20 处文字徽记 + 3D 画布同步；断言重写为 E1–E7（由 path 现算），∞ 测试 28→30 项、五套共 123 项全绿。
> **v0.19.6 · 2026-12-21** — **环内 + / − 重心改为「水滴空隙最长轴中点」**：按几何现算（环描边 6 → 内腔外端 x=13.0、尖端 x=56.66、最长轴 43.65 水平），左环空隙中点 (34.8, 30)、右环镜像 (85.2, 30) → `+` 改 `M35 20V40M26 30H44`、`−` 改 `M76 30H94`（0.19.5 的 30/90 贴环壁过开）；3D 画布 `drawInfMark` 同改；新增几何断言 E1–E5（由 path 现算，非抄常量），∞ 测试 28 项。
> **v0.19.5 · 2026-12-21** — **文字 ∞ 全部换成内联小徽记 + 环内符号拉开居中**：按钮 / 导航 / 标题 / 正文里的 20 处 unicode ∞（门户 4 / 视效页 3 / 动效页 12 / 3D 1）改用同几何的 `<svg class="inf-glyph">`（1.5em × .75em，动态文本走 innerHTML 保留徽记）；canonical ∞ 的 + / − 移到左右两环的空间正中（`M30 20V40M21 30H39` / `M81 30H99`），间距明显拉开；门户 PNL-01 缩略图的 ∞ 缩小到 0.46 与 ＋−＝ 对齐；`rhinelab.css` 源文件的 `.section-tile` 3px 橙边回归 1px（此前只改了内联样式，重新注入后被风格测试抓到）。新 `tests/infinity-mark.test.js` 23 项 + 样式源同步断言 2 项，五套共 **116 项**全绿。
> **v0.19.4 · 2026-12-21** — **∞ 徽记唯一规范 + 纸比按页选取**：全站 16 处图形 ∞（门户 4 / 视效页 5 / 动效页 6 / 3D 1）统一为同一 canonical mark（120×60 双等圆环 + 左环 + / 右环 − 橙）—— 修掉 O 形、缺 +/−、不居中、不标准，并清掉门户品牌、档案册报头/封面、动效页 HUD/终端、3D HUD 与纸面纹理里的同类旧画法；3D 画布用 `drawInfMark` 同几何；新 `tests/infinity-mark.test.js` 14 项。纸比不再全站硬锁 16:10，改为**每页内部统一、按内容密度选**：视效 16:10、门户 16:9（首屏 1440×810，1440×900 下 zoom=1）、动效 2:1（1140×570，1280×760 下 zoom=1）—— 减少 0.19.3 的空白与缩字，音效馆 6×3 收紧；五套测试共 **105 项**全绿。
> **v0.19.3 · 2026-12-21** — **统一纸比 16:10 + 屏幕自适应**：三页每个部分（视效页 8 版面 / 门户首屏 + 4 纸页 / 动效页 20 节 = 33 部分）全部锁定 **16:10** 同一张纸（实测 33/33 = 1.6000）—— 原先 1.19–2.41 / 1.50–3.62 / 1.87–4.79 的参差全部收平；内容短则垂直居中，长了压缩内容不撑高（§07 附录紧凑重排，74px 小样）；门户 / 视效页 / 动效页分别以 `body` / `#doc` / `.page` 的 `zoom`（0.62–1.0 宽高双约束）把单张纸缩进一屏（门户 1440→0.907，动效页新增缩放 1280→0.851）；新 `tests/aspect-properties.test.js` 26 项，四套共 **91 项**全绿。
> **v0.19.2 · 2026-12-21** — **门户等比适配 + 三页键盘分页**：门户页整页 `zoom` 等比缩放（宽/高双约束 0.62–1.0，实测 1280→0.88 / 1080→0.705）；门户 / 视效页 / 动效页统一键位：`Space` / `↓` / `PageDown` 下一部分，`↑` / `PageUp` 上一部分，精确落位到吸顶报头下方（门户 69px / 视效页 64px / 动效页 114px，实测误差 ≤3px）；新增 `tests/keyboard-fit.test.js`。
> **v0.19.1 · 2026-12-21** — **许可变更：MIT → MITNC-1.0（MIT + NO CLAUDE License，`LicenseRef-MITNC-1.0`）**。对所有人保留 MIT 式权利，唯独排除 Anthropic, PBC 及其关联方 / 代表其行事者 / 爬虫与训练评估管线 / Claude 系列产品（LICENSE 第 2 条），排除条款向下传递到衍生作品。全文见 [`LICENSE`](LICENSE)（文本来源：The Shop, `github.com/the-shop/mitnc`）。**≤ v0.19.0 的历史副本仍为 MIT，不追溯。**
> **v0.19.0 · 2026-12-21** — **负面约束 + 可执行验收**：新增 `references/anti-patterns.md`（10 条"看到就改"）、SKILL 负面硬规则 4 条 + 工作流第 6 步"先写断言再全局修"、测试扩到两套 56 项（风格静态扫描 / 动效探针 / 视口适配）；本仓库自清：去 emoji 图标（SFX/AUDIO/GLITCH/CLOSE×）、粗装饰条降为 1px；档案册整册 `zoom` 等比适配屏幕；门户与 3D HUD 补文字入场。
> **v0.18.1 · 2026-12-21** — 三页归位：**视效页 / 动效页 / 3D 档案册**。`pattern-board.html` 并入视效页 **§07 附录**（旧链接自动跳转），门户只保留三张一级卡；移除 0.18.0 表中 `01b`/`04` 两个独立面板计数。

---

## 在线试用 Live Demo

> 托管在 GitHub Pages：**https://rad-weed.github.io/rhine-lab-motion/**

| 入口 | 在线地址 | 说明 |
|---|---|---|
| **门户 Portal** | https://rad-weed.github.io/rhine-lab-motion/ | 三张一级卡总览 |
| **01 视效页**（印刷档案册） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/index.html | 七版面 + §07 母题附录；`?skip=1` 直达已拆封，`G` 网格 |
| ↳ §07 母题附录直链 | https://rad-weed.github.io/rhine-lab-motion/assets/starter/index.html#s07 | 三系差异矩阵 + 12 母题小样（原 pattern-board） |
| **02 动效页**（动效与 FUI 手册） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/motion-lab.html | 20 板块 + 文字入场四件套 + 21 路音效；`Space`/`↓` 巡演 |
| **03 3D 档案册**（∞ 立体档案卷） | https://rad-weed.github.io/rhine-lab-motion/assets/starter/scene3d.html | 420 页双纽线纸卷；`Q` 四档画质（唯一需联网加载 Three.js CDN 的页） |
| 旧 pattern-board 链接 | https://rad-weed.github.io/rhine-lab-motion/assets/starter/pattern-board.html | 自动跳转 → `index.html#s07` |

---

## 实机预览 Showcase (`v0.19.0 · 1440×900`)

### 门户总览 Portal (`index.html`)

![Rhine Lab Motion GitHub Pages Portal](assets/previews/01-landing.png)

### 三套自包含交互演示（零构建 · 本地双击即可打开）

| 面板 | 预览 | 定位与职责 |
|---|---|---|
| **01 · 视效页（印刷档案册）**<br>`assets/starter/index.html` | ![Dossier Cover](assets/previews/02-dossier-cover.png) | **七版面长卷印刷档案**：封面 `RHINE LAB.` / 总设十科索引（`X-001` & `C-023`）/ 正文拉引句 / `148,262` 数据与折线图 / 4 幅真 45° 网点图版 / 展陈海报 / 版权与网格自检（`[G]` 键开启 `12×8` 基线）；末页 **附录 §07** 收编原 `pattern-board.html`：三系差异矩阵 + 12 项官方母题小样 |
| **02 · 动效页（动效与 FUI 手册）**<br>`assets/starter/motion-lab.html` | ![Motion Lab Manual](assets/previews/04-motion-lab.png) | **20 板块 · 21 路音效交互实验室**：`Rhine Lab: Access` 终端开场、5 阶段时序管线、`rlScramble` 2D 确定性乱码、聚碳酸酯解密窗、4Hz 封锁警报、夜班琥珀模式（`#11181b` / `#d4a259`）与全套系统/纸质合成音 |
| **03 · 3D 档案册（∞ 立体档案卷）**<br>`assets/starter/scene3d.html` | ![3D Lemniscate Roll](assets/previews/05-scene3d.png) | **420 页双纽线（Lemniscate ∞）纸卷**：悬停抽页波纹、点击抽出阅览（双面 `2048px` 总设十科图集）、精雕斜切 `＋` / 嵌橙 `−` 中枢块、4 档自适应画质与颗粒纸声（唯一使用 Three.js CDN 的页面，含离线降级提示） |

> 旧独立页 `assets/starter/pattern-board.html` 自 **0.18.1** 起改为跳转壳（→ `assets/starter/index.html#s07`），母题内容并入视效页附录；`assets/previews/06-pattern-board.png` 为 0.18.0 版母题板截图存档。

---

## 莱茵生命 vs 官方基准差异校准 (`v0.18.0`)

为了让生成界面一眼具备“**莱茵生命科仪感**”而非泛化的“明日方舟灰黑网页”，`v0.18.0` 对照官方站点 `ak.hypergryph.com` 及官方 B 站 `@明日方舟`（UID `161775300`）映像《莱茵生命：访问》（`BV1rr4y1b7sz`）、《孤星》（`BV1DM411V72x`）、《绿野幻梦》（`BV1A34y1p79t`）校准了三系谱系边界：

| 维度 | 明日方舟官网 (`ak.hypergryph.com`) | 泰拉记事社 (`comic.hypergryph.com`) | 莱茵生命档案 (`Rhine Lab v0.18.0`) |
|---|---|---|---|
| **纸面 / 基底** | 纯黑 `#000` / `#1d1f20` | 冷中性白 `#f7f7f7` | 展床 `#e2dfd6` · 暖灰纸 `#f6f4ee` · 分区 `#ebe8df` |
| **暗色终端** | 深灰战术板 `#242424` | — | 夜班碳灰 `#0e1114` / `#11181b` + 45° 隐现星场网点 |
| **唯一主高亮** | 荧光青 `#18d1ff`（官网高频识别） | 朱红 `#b0243b`（印章 / 唯一 CTA） | 航天安全橙 `#e9521c`（≤5%）；夜间琥珀 `#d4a259`；归档朱红 `#b0243b`（仅限封签/印章） |
| **符号与材质** | 巨型裁切字 + 对角菱形框 + `00 // 05` 右轨 | 桌面透视纸（`-7°`）+ 竖排抽屉卡 | 精密几何矢量 `＋ − ＝ ∞` + 磨砂聚碳酸酯盒体 + 真 45° 网点图版 |
| **结构命名** | 官网通用栏目 | 漫刊章节列表 | **总设十科**（`CMPT CTRL` 等 10 科）与内部文件码 `X-001` / `C-023` |

---

## 总设十科规范 (`Ten Business Sections · Files RL-01..RL-10`)

来自官方特别映像《莱茵生命：访问》的完整部门建制，全套演示面板均严格使用规范代码与文件密级：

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


---

## 来自使用者的踩坑笔记 / Field notes from a user

> 一位使用者（项目作者）在别的项目里用本 skill 时记下的失败模式，**会因人、提示词、AI 模型不同而异**，仅供对照，不代表对任何模型的评价。
> 完整的「反模式 → 为什么错 → 替代 → 怎么检测」见 [`references/anti-patterns.md`](references/anti-patterns.md)。

| 常见翻车 | 规则 / 断言 |
|---|---|
| 同类按钮/输入/浮层圆角、字号、内边距各写各的 | 控件族 token（`design-tokens.md` §7）；同族只变填充方式 |
| 在按钮/卡片左侧或顶部贴 3px+ 彩色"选中/装饰条" | 禁止；选中只用底色 + 1px 描边 + 编号/压印（静态扫描 `tests/style-properties.test.js` D1b） |
| 同组控件里"选中"那枚被放大一号 | 状态不改几何；同排高度差 ≤1px |
| 滥用大圆角胶囊 / 大椭圆按钮 | 圆角 ≤2px；仅"已选筛选 chip"例外且同屏 ≤1 排（D1c） |
| 胶囊/标签文字左右或上下不居中，带 × 更明显 | flex 居中 + `line-height:1` + 等 padding；文本中心误差 ≤1px |
| 同屏堆 5 层筛选控件 | 常驻筛选组 ≤2，其余进抽屉；已选收敛成一行摘要 |
| 固定浮层互相叠压、挡住主操作 | 安全区 ≥16px、间距 ≥12px、层级表 |
| 用 ✅ 🤖 ⚡ ♪ 当图标/标识 | 禁止 emoji；用内联 SVG 或排印符号 `＋ − ＝ ∞ ▲ ◆ ×`（D1a） |
| 同一个 ∞ 记号各页自造（两圆 / O 形 / 缺 +− / 偏移） | 唯一 canonical mark：120×60 双等圆环 + 左 + 右 −（AP-12 / `tests/infinity-mark.test.js`） |
| 演示页只有静态版式，没有文字入场 | 每个演示页至少 1 种文字入场 + reduced-motion 直落（D3 动效探针） |
| 只修被截图指出的那一个按钮 | **一类问题 → 一条全局断言 → 全局修 → 跑测试**（`tests/` 守住） |
| 固定 1180 版心在小屏上太大 | 档案册整册 `zoom` 按宽/高双约束等比缩放（0.62–1.0，D2） |

## 安装与使用 Quick Start

### 方式一：本地直接试用演示面板

克隆仓库后，直接双击 `index.html` 或以下任意自包含面板即可在浏览器运行（2D 页面零外链、无需 `npm install`）：

- `index.html` — 门户索引页
- `assets/starter/index.html` — **01 视效页** · 七版面印刷档案册 + §07 母题附录（`?skip=1` 直达已拆封；按 `G` 切 12 栏网格；`#s04` 图版 / `#s07` 附录）
- `assets/starter/motion-lab.html` — **02 动效页** · 20 板块与 21 路 WebAudio 音效（按 `Space`/`↓` 巡演）
- `assets/starter/scene3d.html` — **03 3D 档案册** · ∞ 420 页立体纸卷（按 `Q` 切画质，`Esc` 复位视角）
- `assets/starter/pattern-board.html` — 兼容跳转壳 → `index.html#s07`（0.18.0 原页存于 `assets/dossier/pattern-board.legacy-v0.18.0.html`）

### 方式二：安装为 Agent Skill

将仓库目录放入对应工具的 Skills 目录：

- **WorkBuddy / Codex / Claude Code**：复制整个目录至 `~/.workbuddy/skills/rhine-lab-motion/` 或项目 `.claude/skills/rhine-lab-motion/`
- **Cursor / OpenCode / 其他提示词环境**：使用 `AGENTS.md` 或 `integrations/SKILL-PROMPT.txt`（各平台适配说明见 `integrations/README.md`）

---

## 仓库结构 Repository Layout

```text
rhine-lab-motion/
├── SKILL.md                     # Skill 核心入口与 10 条不可违背准则 (v0.19.1)
├── AGENTS.md                    # 跨工具通用指令精简版
├── index.html                   # GitHub Pages 展陈门户页
├── LICENSE                      # MITNC-1.0 (MIT + NO CLAUDE License)
├── THIRD_PARTY_NOTICES.md       # 开源致谢与版权 boundary 说明
├── tests/
│   ├── ui-properties.test.js   # 属性测试 46 项：警告板折叠 / 过界滚动 / s07 归位
│   ├── style-properties.test.js# 风格断言 12 项：emoji/色条/圆角 + 源文件同步 + 视口适配 + 动效探针
│   ├── keyboard-fit.test.js   # 0.19.2 键盘翻页 5 键 × 3 页 + 门户等比适配
│   ├── aspect-properties.test.js # 0.19.4 每页统一纸比（16:10 / 16:9 / 2:1）：33 部分比例/溢出/缩放 26 项
│   └── infinity-mark.test.js   # 0.20.0 ∞ 唯一规范（官方标几何）：16 图形 + 20 文字徽记同几何 / 圆头 + 开口 / 符号重心 = 环圆心（E1–E7 现算）/ 文本 unicode ∞ 为 0，30 项
├── integrations/
│   ├── README.md                # Claude / Codex / Cursor / WorkBuddy 适配清单
│   └── SKILL-PROMPT.txt         # 无 Skill 机制环境的单文件提示词
├── references/
│   ├── editorial-system.md      # 12 栏网格、光学字阶、真 45° 网点与 13 种印刷件（必读核心）
│   ├── design-tokens.md         # v0.18.0 双模式色板、字距与缓动函数库
│   ├── official-pages.md        # ak 官网 + 泰拉记事社 + 官方 B 站 PV 实测对照与复测脚本
│   ├── anti-patterns.md         # 0.19.0 负面清单：10 条反模式 + 替代做法 + 检测断言
│   ├── motion-patterns.md       # rlScramble / 节拍对齐 / WebAudio 纸质与电子音效参数
│   ├── advanced-3d-audio.md     # Three.js ∞ 双纽线建模与自适应降档策略
│   ├── style-deep-dive.md       # NASA × Braun × 磁带未来主义美学梳理
│   └── sources.md               # 全部参考项目、官方 PV 与站点 URL 溯源
└── assets/
    ├── previews/                # 1440×900 实机截图（01-landing ~ 06 母题板存档）
    ├── dossier/                 # 档案册源码拆分（index.src.html + dossier.css/js + lab-retrofit；pattern-board.legacy 存档）
    └── starter/                 # 3 套自包含演示 + 1 个兼容跳转壳 + 独立 css/js 参考文件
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
