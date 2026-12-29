# UI/UX 设计说明：链接下载多平台扩展（抖音为主）

- 项目：LocalKnowledgeBase（Electron 本地笔记本知识库）
- 迭代：expert-team-24
- 角色：UI/UX 设计师 颜好看
- 日期：2026-12-26
- 上游：prd.md（许清楚，待评审）
- 状态：设计定稿，交接前后端实现

---

## 0. 设计前提（寄存器 / 平台 / 现有体系）

- 设计寄存器：Product（工具型弹窗 UI，标杆是「赢得熟悉感」，不是营销独特性）。
- 平台轴：desktop web（Electron Chromium 渲染层）。
- 视觉体系锁定，本次不换：纸白冷灰底 `--bg: #f5f6f8` + teal 主色 `--accent: #0d9488`（global.css:16/29）。错误族 `--danger: #e5484d`（global.css:48）。
- 图标库锁定：Tabler(MIT) + Lucide(ISC) vendoring，常量表 icon-paths.ts，尺寸档 `--icon-size-sm/md/lg` = 16/20/24px（global.css:247-249）。本次不新增图标。
- 锚点（只读，勿改）：
  - 粘贴入口 placeholder：VideoSaver.tsx:344（视频分支 / 音乐分支两条）。
  - 解析错误展示：弹窗内 `.form-hint-error`（VideoSaver.tsx:355，色 `--danger`，global.css:1688）。
  - 中文错误映射单点：video-fetcher.ts `parseVideo` 的 friendly 正则链（:494-497）与下载 `failLabel`（:586）。
  - 进度阶段文案单点：video-task.ts `PHASE_TEXT`（:62-68）。
  - 预览元数据行：`.video-preview-meta`（flex，gap，`--font-size-caption`，`--text-dim`，global.css:1738）。

本次设计面收敛为三处触点：入口 placeholder、失败提示文案、无水印标识（建议不加）。不新增 UI 面，符合 PRD AC-11。

---

## 1. 入口文案（placeholder 最终定稿）

唯一改动点，两条分支都更新，保持平行结构。平台排序按 PRD 优先级：B 站（存量）→ 抖音（本次主）→ 小红书（本次验证）。YouTube 收进「等」，不在窄输入框里点名。

| 分支 | 现文案 | 最终文案 |
|---|---|---|
| 视频（linkKind=video） | 粘贴 B 站 / YouTube 等视频链接 | **粘贴 B 站 / 抖音 / 小红书 等视频链接** |
| 音乐（linkKind=music） | 粘贴 B 站 / YouTube 等音乐、MV 链接 | **粘贴 B 站 / 抖音 / 小红书 等音乐、MV 链接** |

理由：
- 「等」保留 B 站/YouTube 及未来平台的尾部覆盖，点名只放本次要让用户「刷到即知道能贴」的三个平台。
- 音乐分支同步更新，避免视频/音乐两条入口口径不一致（抖音音乐、MV 同样可贴）。
- 文案为纯文本，无 emoji、无图标，不触碰图标库。

---

## 2. 失败提示（中文可行动文案，延续现有映射风格）

落点：video-fetcher.ts `parseVideo` 的 friendly 正则链（解析阶段）与 `downloadMedia` 失败分支（下载阶段）。风格对齐现有「视频解析失败：{可行动中文}」与「{failLabel}：{原因}」，不透传英文堆栈（PRD AC-4/AC-7）。

### 2.1 抖音典型失败（解析阶段，friendly 链新增分支）

| 触发特征（错误原文关键字） | 中文用户文案 |
|---|---|
| fresh cookies / cookies are required / login（抖音风控，issue #9667） | 视频解析失败：抖音暂时需要登录校验，请稍后重试，或更换一条视频链接 |
| signature expired / unable to refresh（play_addr 签名失效） | 视频解析失败：视频链接签名已过期，请重新复制抖音分享链接再试 |
| redirect / 302 / location（v.douyin.com 短链跳转失败） | 视频解析失败：抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接 |

### 2.2 抖音下载阶段失败（failLabel 分支）

| 触发特征 | 中文用户文案 |
|---|---|
| 风控/登录校验（下载期复现） | 视频下载失败：抖音暂时需要登录校验，请稍后重试，或更换一条视频链接 |
| 签名过期 | 视频下载失败：视频链接签名已过期，请重新复制抖音分享链接再试 |

### 2.3 不支持平台（AC-5，快手 / 视频号）

| 触发特征 | 中文用户文案 |
|---|---|
| 快手域名（v.kuaishou.com 等，引擎无提取器） | 视频解析失败：暂不支持快手链接，抖音 / 小红书 / B 站 链接可正常下载 |
| 微信视频号域名（引擎无提取器） | 视频解析失败：暂不支持微信视频号链接，抖音 / 小红书 / B 站 链接可正常下载 |

### 2.4 既有文案不动（保持单点）

- 非法链接：「请输入合法的视频链接（http/https）」（video-fetcher.ts:129，AC-6）。
- 并发锁：DOWNLOAD_BUSY_MESSAGE（video-task.ts:71，AC-9）。
- 地区/删除：「视频不存在、已删除，或受地区/登录限制，请更换其他视频链接试试」（video-fetcher.ts:495，既有）。
- 进度阶段：PHASE_TEXT（video-task.ts:62，AC-8）。

文案纪律：全部为「发生了什么 + 怎么修」的可行动句，无 emoji、无英文堆栈、无「风控/签名」以外的术语裸奔（签名/风控为抖音用户可感词，保留）。

---

## 3. 无水印标识（建议：本次不加）

结论：**MVP 不加**。抖音无水印是默认能力（AC-3，play_addr 源），对每条抖音解析结果恒真，不是用户需要据以决策的状态；常驻 chip 属噪音。且 PRD AC-11 把唯一界面改动枚举为 placeholder 与错误文案，加 chip 会超出该枚举。数据面也缺支撑：VideoInfo 类型无平台字段，按平台条件渲染需先动数据模型，超出本次范围。

若团队后续推翻此决定，样式规范如下（全部复用既有 token，零新色值，可即插）：

- 位置：`.video-preview-meta` 行内末尾追加一枚文本 chip（与上传者/时长同行，flex 自动换行）。
- 形态：复用 `.badge` 基类（global.css:1077，radius-xs 6px、font-size-micro 11px、weight 500、line-height 18px）。
- 配色：背景 `var(--accent-softer)`、文字 `var(--accent-strong)`（teal 族，与主色一致，不引新色）。
- 内容：纯文本「无水印」，不用 emoji、不新增图标路径（避开 icon-paths.ts 300 行上限）。
- 条件：仅当解析结果判定为抖音时渲染（依赖未来的平台字段）。

---

## 4. Design Token 增量

**无。** 本次三处触点均为文本/文案改动，无新颜色、无新尺寸、无新动效。无水印 chip 若未来启用，复用 `--accent-softer` / `--accent-strong` / `--radius-xs` / `--font-size-micro`，仍零新 token。故不产出 design-tokens.json/css 增量段。

---

## 5. 页面设计说明（VideoSaver 弹窗）

- 路由：保存资源弹窗（videoSaverOpen），来源=链接一键下载分支。
- 布局：不变。粘贴行 = `.form-inline`（输入框 + 解析按钮），仅 placeholder 文本变化。
- 核心组件与状态：
  - 输入框：placeholder 见 §1；禁用态随 busy；回车触发解析（现状）。
  - 解析错误：`.form-hint-error`（`--danger`）展示 §2 中文文案，现状机制不变。
  - 预览区：`.video-preview` 不变；无水印 chip 本次不渲染（§3）。
  - 任务态视图：进度/取消/关闭不变，进度文案走 PHASE_TEXT + buildProgressMessage（现状单点）。
- 交互：粘贴 → 解析 → 预览 → 保存，全部现状；本次零新增交互、零新增动效。
- 响应式：桌面弹窗，无移动端断点变化。

---

## 6. P0 自检

- [x] 无 emoji 作功能图标（全部纯文本，chip 亦文本）。
- [x] 无紫→粉渐变（仅沿用 teal 主色）。
- [x] 无 AI 模板味文案（可行动句，无空洞修饰）。
- [x] 无硬编码颜色（chip 规范全 var() 引用）。
- [x] 无弹跳缓动（零动效改动）。
- [x] 不超 Spec/PRD 范围（三触点收敛，无水印 chip 建议延后）。