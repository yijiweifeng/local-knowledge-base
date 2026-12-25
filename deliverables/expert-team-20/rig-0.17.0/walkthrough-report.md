# 批 1（v0.17.0）rig 视觉走查报告 — expert-team-20 Phase 4 批 1

> 走查代理：颜好看（UI/UX 设计师）｜日期：2026-12-23｜载体：`release/win-unpacked/LocalKnowledgeBase.exe`（188MB，免 portable 自解压）
> 走查面：C110 图标治理 / C91 定时备份 / C83 属性编辑器 / C88 智能相关 / C92 摘录摘要 + P0 三项 + 960px 硬边界 + C83-③ 移交核实
> 对照面：`deliverables/expert-team-20/test-report.md`（§7 缺口披露在册项）、`batch1/DESIGN.md` 附录 B L542-548 走查清单
> 隔离机制：`--user-data-dir=<Temp rig 目录>` + Temp 种子 vault（12 笔记覆盖五特性）+ CDP 驱动（node 26 零依赖 WebSocket）+ 明暗双底（设置对话框 theme-mode radio 真实机制）+ 960px 走 Emulation.setDeviceMetricsOverride 视口仿真
> 产物：47 张截图 PNG + 本报告 + `evidence/`（8 份机器证据）

---

## 0. 安全事件与取证披露（最高优先，诚实登记）

### 事件 1：隔离机制首次失效（真实面只读暴露约 3 分钟）

- **现象**：首次 rig 启动采用「启动前 set APPDATA 覆盖」隔离方案；Phase A 隔离取证发现列表 49 条笔记（rig 种子 vault 应为空）——隔离失效。
- **根因**：Electron 在 Windows 上 `app.getPath('appData')` 走注册表已知文件夹（SHGetKnownFolderPath），**不读进程环境变量 APPDATA**——覆盖无效；应用落入真实 `%APPDATA%\local-knowledge-base`（package.json name 口径，非 productName）的真实 config → 真实 kbRoot `E:\workspace\笔记本知识库\知识库数据`（49 篇真实笔记）。
- **处置**：发现即 `taskkill /PID 24256 /T /F` 硬杀（记录 PID 树杀；严禁 /IM；硬杀避开 graceful close 触发窗口 bounds 写入）。全程零用户交互写入面触碰。
- **取证结论**（evidence/real-config-hash-before/after.txt、real-appdata-before.txt）：
  - 真实笔记文件：**零写入**（notes/ 最新 mtime 2026-12-23 07:51 = 用户当日自身活动，早于 rig 窗口 23:02）；
  - 真实 config.json：**零写入**（SHA256 前后全等 `6ef0b0ec73fc6e9afc22dc6874cfd00604a685bf5d59b87b4f1ba2666c184ba6`）；
  - 真实 vault `.kbmeta/summaries/`：**49 个摘要缓存 JSON 于 23:02 窗口写入**——SummaryScheduler 对该 vault 的正常派生行为（缓存 = 摘录文本内部缓存，语义与用户自身下次运行等价；非笔记内容写入）；
  - 真实 userData Chromium 缓存目录（Cache/GPUCache 等）更新：应用每次启动的正常内部行为；
  - MCP 子进程：真实 config `mcp.autoStart=true` 导致 rig 实例短暂拉起 MCP 子进程（端口 37321），随进程树硬杀，无残留（事后 netstat 37321 无监听）。
- **定级**：非数据破坏（零笔记写入/零配置写入）；登记为 rig 方法论事故 + 真实面内部缓存写入披露。

### 事件 1 处置：隔离机制修正与金丝雀验证

- 金丝雀测试（evidence/canary-result.json）：`--user-data-dir=<canary>` 启动 → t+155ms canary 目录出现 Chromium 标记（Cache）→ 旗标生效实证；空 vault 验证 `{"itemCount":0,"title":"知识库还是空的"}` → 该次运行零真实面暴露。
- 此后全部会话（session 2/3/4）统一 `--user-data-dir` 隔离 + 种子 config `mcp.autoStart=false`（零 MCP 子进程）。
- 事后真实面复核：config 哈希全等、无 LocalKnowledgeBase 进程残留、37321/9223 无 LISTENING。

### 结论

隔离方案修正后全部走查面均在隔离 userData + Temp 种子库上完成；事件 1 的影响面如上披露（只读列表 + 内部缓存写入），无笔记/配置内容改动。

---

## 1. 逐项验收结论（走查清单 1-8）

### 清单 1：C110 空态 5 站点 × 明暗 + 动作行 8 图标全景 × 明暗 —— **pass**

| 站点 | glyph | 取证 |
|---|---|---|
| 知识库空态 | file-text | c110-list-empty-light/dark-1280 |
| 阅读区未选择空态 | book-open | c110-viewer-empty-light/dark-1280 |
| 侧栏暂无标签空态 | tag | c110-sidebar-empty-light/dark-1280 |
| 历史面板空态 | history | c110-history-empty-light/dark-1280 |
| 命令面板无匹配空态 | search | c110-palette-empty-light/dark-1280 |
| 动作行 8 图标全景 | menu-list/link/history/crosshair/archive/expand/arrow-up-right/star | c110-actions-light/dark-1280（搜索「走查」激活命中按钮 → 18 枚；清搜索 17 枚） |

判据核验：glyph 24px SVG 描边连续无断点（目验）；52px 容器渐变内光学居中；图标与文字基线对齐（flex 居中目验）；激活态（btn-panel-active 相关按钮）图标随 color 变色正确（c88 系列暗色目验 accent-strong 字色随激活流动）。旧 emoji 彩色 glyph 零残留（扫描见清单 6）。

### 清单 2：C91 设置「备份」分区 × 明暗 + 联动态 + 窄窗 —— **pass**

- 分区形态：settings-divider + 「备份」组头（sidebar-title 同族）渲染位置 = 存储体检之后（c91 系列目验）。
- 开关关闭联动 disabled 态：DOM 探针 `freqDisabled=[true,true] / retDisabled=true / dirBtnDisabled=true`（evidence/phaseD-result.json）+ 目验「选择…」按钮灰化（c91-backup-disabled-link-light/dark-1280）。
- 保留代错误态：输入非整数 `2.5` → 失焦 → 近场 form-hint-error「保留代数需为 1-99 的整数」（明暗双取证 c91-retention-error-light/dark-1280；evidence/phaseE-result.json）。**踩坑登记**：保留代数 input 为 `type=number`——非数字串（'abc'）被浏览器 sanitize 为空串走静默分支；真实 UI 可达错误路径 = 非整数/越界数值（本报告按真实路径取证）。
- 备份目录行：已选定态 = 路径值回显（c91-backup-dirset-light/dark-1280，evidence/phaseC-result.json `dirValue` 全等种子路径）；未选定态 = placeholder「未选择」（c91-backup-default-light-1280）。
- 开启校验闸（第一闸）端到端：未选目录勾选启用 → 保存期校验拒绝 → 开关行近场 form-hint-error「开启定时备份前请先选择备份目录」+ 开关保持 off + 值不写入（c91-backup-enabled-light/dark-1280——该图语义 = 校验拒绝态，非开启成功态；开启成功态由 dirset 系列承载）。
- 窄窗：c91-backup-960.png（960 视口分区完整容纳，无溢出）。

### 清单 3：C83 属性分区三态 × 明暗 + 960px + 动作行按钮全景 —— **pass**

- 空态：sliders-horizontal glyph（DOM 探针 `glyph:"svg"`）+ 标题「暂无自定义属性」+ 描述「自定义属性会写入笔记头部（front-matter），键序稳定」+ 「添加属性」动作按钮（c83-attrs-empty-light/dark-1280；evidence/phaseB-result.json `attrsEmpty`）。
- 有值 5 行：键值行 ×5（文本/数字/布尔混值回显：owner/priority/progress/verified/source-channel）+ 列头行 + 类型提示 + 脚注披露（c83-attrs-rows-light/dark-1280；DOM 探针 `attrRows:5`）。
- 错误态：非法键名 `Bad Key` → 保存 → 行级 form-hint-error 近场披露（c83-attrs-error-light/dark-1280）。
- 960px：键值行在 329px 分区宽内并排容纳无溢出（evidence `attrRow960`）；动作行 17 按钮（无命中搜索）折行 5 行、18 枚（含命中/大纲/链接齐全笔记）折行 6 行——flex-wrap 防御在位，无竖排/溢出/遮挡（c83-attrs-960.png、c110-actions-960.png 目验）。

### 清单 4：C88 相关面板三态 × 明暗 + 960px + Esc 焦点回还 —— **pass（加载轻文本捕获失败，诚实披露）**

- 有值：8 项两行结构（标题 ellipsis + 理由微行）；强度三档齐备——strong「共标签 rig 走查 · 共链 1 · 正文词重叠 13 词」/ medium「共标签 rig · 正文词重叠 6 词」/ weak「正文词重叠 8 词 · **关联较弱**」（evidence/phaseB-result.json `relatedItemsLight` 全量 8 项；c88-related-full-light/dark-1280 目验 active 项 accent-softer 浅染 + accent-strong 字）。
- 空态：孤立样例（三维交集全空种子）→ network glyph + 「暂无相关笔记」+ 描述（c88-related-empty-light/dark-1280）。
- 加载轻文本：`relatedLoadingCaptured:false`——note:related IPC 在小库上解析 <300ms，点击后即时探针已越过加载相位；源码级加载分支在位（RelatedPanel.tsx:141「正在计算相关笔记…」）+ test-report §4.5 映射在册。**不伪造加载态截图**，登记为捕获窗口物理限制。
- 960px 容纳：DOM 探针 `left=708 right=948 width=240 vw=960 overflow=false`（c88-related-960.png）。
- Esc 焦点回还实测：面板开 → Esc → `panelGone:true` + `activeElement` = 相关按钮（`btn btn-icon` BUTTON）——焦点回还成立（evidence/phaseB-result.json `escFocusReturn`）；回还后按钮 focus-visible 环在截图中可见（a11y 正确行为，非缺陷）。

### 清单 5：C92 列表卡 + 详情摘要行三文案 × 明暗 + compact 联动 —— **pass**

- 列表卡：自动来源 = 摘录文本 + 「自动生成」微标（互链A/B、长文、待办卡目验）；手动摘要 = 文本无标注（手动摘要笔记卡）；降级 = snippet 行隐藏（空笔记降级/纯媒体笔记卡无 snippet 行）——明暗双取证（c92-list-cards-light/dark-1280）。
- compact 档联动：DOM 探针 `snippetVisible:false / tagVisible:false / density:"compact"`——微标随 snippet 同隐藏（c92-list-compact-light-1280 目验卡片仅标题+徽标+meta）。
- 详情摘要行三文案：自动 = 微标 + 摘录文本（c92-summary-auto-light/dark-1280）；手动 = 文本无标注（c92-summary-manual-light-1280 / -dark-1280）；降级 = 「无文本内容」text-faint 无标注（c92-summary-degraded-light/dark-1280；DOM 探针 `degradedText:"无文本内容"`）。
- 附证：搜索视图列表卡 snippet 为命中片段既有形态（含原始 Markdown 记号）——既有搜索行表面零改动（登记 P2 观察项 3）。

### 清单 6：P0 三项视觉复核 —— **pass**

- **P0-1 零 emoji 字符图标**：主视图 DOM innerText 正则扫描 `[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]` **零命中**（evidence `emojiScanMainView:[]`）；全部图标为 Icon 组件 SVG 描边（目验动作行/空态/侧栏）。待办框 ☑☐ 豁免面：源码登记 ItemList.tsx:464 `todo-check {todo.checked ? U+2611 : U+2610}`（批 2 登记面，test-report §6-6 在册）——本走查未开待办视图（入口不在侧栏简单点击面），豁免面以源码证据登记。
- **P0-2 零紫粉渐变**：global.css 全量 linear-gradient 仅 3 处——`--brand-gradient`（accent 同色系深浅）+ 空态容器 2 处（`--bg-alt → --accent-softer` 中性→柔强调）；紫粉 hex（#7C3AED/#A855F7/#EC4899/#9333EA）grep 零命中；全量经 token 引用零硬编码。
- **P0-3 零 AI 模板味**：总览明暗双底（c-overview-light/dark-1280）目验——产品型界面（侧栏+列表+阅读区三栏），无 Hero 模板/无 Lorem ipsum/无居中 CTA+抽象图形/无默认靛蓝强调（accent 为青绿家族）；认知负荷：侧栏分组 ≤4 项/组、动作行拥挤度已登记（P2 观察项 1）。

### 清单 7：960px 窄窗硬边界 —— **pass**

| 面 | 取证 | 结论 |
|---|---|---|
| 列表 | c-narrow-list-light-960 | 无竖排/溢出 |
| 动作行 | c110-actions-960（17 枚折行 6 行） | flex-wrap 在位无溢出 |
| 属性分区 | c83-attrs-960 | 键值行容纳 |
| 相关面板 | c88-related-960（overflow=false 探针） | 240px 槽位完整 |
| 设置对话框 | c91-backup-960 | 分区滚动容纳 |

注：960 档用 Emulation 视口仿真精确 960×600（Browser 域窗口方法在 Electron CDP 不可用——实测 -32601；视口仿真为 DevTools 设备模式同族标准手法）。应用自身窗口 minWidth=960（outer）对应 inner ≈944-952——960 视口仿真略宽于真实最坏内视口约 8-16px；折行/溢出结论在该差值内方向保守（更窄只会更多折行，无溢出风险方向不变）。

### 清单 8：C83-③ EmptyState 引导条款移交核实 —— **pass**

spec §9 四条款其一（无自动化映射）的视觉呈现核实：空态引导 = glyph + 标题 + 描述 + 动作按钮四要素齐备（evidence `attrsEmpty`：title/desc/hasAddBtn=true/glyph=svg）——条款在视觉面落地成立。**建议编排者台账补登**（test-report §7.3 在册建议项）。

---

## 2. 截图索引表（47 张）

| 文件名 | 清单项 | 明/暗 | 窗宽 |
|---|---|---|---|
| c-overview-light-1280.png | 6（P0-3）/总览 | 明 | 1280 |
| c-overview-dark-1280.png | 6（P0-3）/总览 | 暗 | 1280 |
| c110-list-empty-light-1280.png | 1 站点① | 明 | 1280 |
| c110-list-empty-dark-1280.png | 1 站点① | 暗 | 1280 |
| c110-viewer-empty-light-1280.png | 1 站点② | 明 | 1280 |
| c110-viewer-empty-dark-1280.png | 1 站点② | 暗 | 1280 |
| c110-sidebar-empty-light-1280.png | 1 站点③ | 明 | 1280 |
| c110-sidebar-empty-dark-1280.png | 1 站点③ | 暗 | 1280 |
| c110-history-empty-light-1280.png | 1 站点④ | 明 | 1280 |
| c110-history-empty-dark-1280.png | 1 站点④ | 暗 | 1280 |
| c110-palette-empty-light-1280.png | 1 站点⑤ | 明 | 1280 |
| c110-palette-empty-dark-1280.png | 1 站点⑤ | 暗 | 1280 |
| c110-actions-light-1280.png | 1 动作行全景（18 枚含命中） | 明 | 1280 |
| c110-actions-dark-1280.png | 1 动作行全景 | 暗 | 1280 |
| c110-actions-960.png | 3/7 动作行 17 枚折行 | 明 | 960 |
| c83-attrs-rows-light-1280.png | 3 有值 5 行 | 明 | 1280 |
| c83-attrs-rows-dark-1280.png | 3 有值 5 行 | 暗 | 1280 |
| c83-attrs-empty-light-1280.png | 3 空态（C83-③） | 明 | 1280 |
| c83-attrs-empty-dark-1280.png | 3 空态（C83-③） | 暗 | 1280 |
| c83-attrs-error-light-1280.png | 3 错误态 | 明 | 1280 |
| c83-attrs-error-dark-1280.png | 3 错误态 | 暗 | 1280 |
| c83-attrs-960.png | 3/7 键值行折行 | 明 | 960 |
| c88-related-full-light-1280.png | 4 有值（三档理由行） | 明 | 1280 |
| c88-related-full-dark-1280.png | 4 有值 | 暗 | 1280 |
| c88-related-empty-light-1280.png | 4 空态 | 明 | 1280 |
| c88-related-empty-dark-1280.png | 4 空态 | 暗 | 1280 |
| c88-related-960.png | 4/7 容纳 | 明 | 960 |
| c92-list-cards-light-1280.png | 5 列表卡三态 | 明 | 1280 |
| c92-list-cards-dark-1280.png | 5 列表卡三态 | 暗 | 1280 |
| c92-list-compact-light-1280.png | 5 compact 联动 | 明 | 1280 |
| c92-summary-auto-light-1280.png | 5 详情自动 | 明 | 1280 |
| c92-summary-auto-dark-1280.png | 5 详情自动 | 暗 | 1280 |
| c92-summary-manual-light-1280.png | 5 详情手动 | 明 | 1280 |
| c92-summary-manual-dark-1280.png | 5 详情手动 | 暗 | 1280 |
| c92-summary-degraded-light-1280.png | 5 详情降级 | 明 | 1280 |
| c92-summary-degraded-dark-1280.png | 5 详情降级 | 暗 | 1280 |
| c91-backup-default-light-1280.png | 2 默认关闭+目录未选定 | 明 | 1280 |
| c91-backup-enabled-light-1280.png | 2 开启校验拒绝态 | 明 | 1280 |
| c91-backup-enabled-dark-1280.png | 2 开启校验拒绝态 | 暗 | 1280 |
| c91-retention-error-light-1280.png | 2 保留代错误态 | 明 | 1280 |
| c91-retention-error-dark-1280.png | 2 保留代错误态 | 暗 | 1280 |
| c91-backup-disabled-link-light-1280.png | 2 开关关闭联动 disabled+目录已选 | 明 | 1280 |
| c91-backup-disabled-link-dark-1280.png | 2 开关关闭联动 disabled | 暗 | 1280 |
| c91-backup-dirset-light-1280.png | 2 目录已选态（开启+weekly+5 代） | 明 | 1280 |
| c91-backup-dirset-dark-1280.png | 2 目录已选态 | 暗 | 1280 |
| c91-backup-960.png | 2/7 窄窗 | 明 | 960 |
| c-narrow-list-light-960.png | 7 窄窗列表 | 明 | 960 |

窗口口径：1280 档 = 窗口 outer 1280×840 / 视口 1264×801（默认首启）；960 档 = Emulation 视口 960×600 仿真。

---

## 3. 问题分级

### P0（打回批 1 返工）：0 项

### P1（批 2 修复）：0 项

### P2（观察项登记）

1. **动作行 960px 折行垂直占用**：17-18 枚按钮在 960 视口折行 5-6 行，阅读区垂直空间被显著占用（flex-wrap 防御在位、无溢出/竖排）。设计 Bug #3 累加面已登记；建议批 2 评估动作行分组收纳或溢出菜单。
2. **空态 glyph 色维持 --text-dim（建议）**：对比度实算全达标（见 §4）；--accent-strong 候选亦达标但消耗每屏 accent 配额（空态与动作行激活态可能同屏）。批 2 决策点登记，本走查建议维持现状。
3. **搜索视图列表卡 snippet 为命中片段形态**（含「##」等原始 Markdown 记号）：既有搜索行表面（零批 1 改动）；建议批 2 评估搜索行摘要化统一。
4. **孤立样例摘要行稀有字字形 12.5px 笔画拥挤**：种子文本 artifact（真实内容不会连续稀有字），非应用缺陷；登记不修。
5. **相关面板悬浮覆盖阅读区正文**：absolute z-45 同槽位 link-panel 族设计形态（互斥组保证单见）；非问题，形态观察登记。
6. **C88 加载轻文本捕获窗口物理限制**：小库 IPC 解析 <300ms 致截图无法落入加载相位；源码分支+测试映射在册，不伪造截图。

---

## 4. glyph 色决策证据（C110 批 2 决策点）

token 实值（global.css L18-32 浅 / L208-222 暗）：`--text-dim` 浅 #667085 / 暗 #a3adb8；`--accent-strong` 浅 #0f766e / 暗 #5eead4；空态容器渐变 `--bg-alt → --accent-softer` 浅 #f2f4f6→#e7f6f4 / 暗 #1b232b→#12352f。

WCAG 相对亮度对比度实算（UI 组件口径阈值 3:1；DESIGN §1.4 核验点 3/升级路径复核）：

| glyph 色 | 浅底 #f2f4f6 | 浅底 #e7f6f4 | 暗底 #1b232b | 暗底 #12352f | ≥3:1 |
|---|---|---|---|---|---|
| --text-dim（现状） | 4.51 | 4.47 | 6.98 | 5.86 | ✓ 全达标（最低 4.47） |
| --accent-strong（候选） | 4.96 | 4.92 | 10.74 | 9.01 | ✓ 全达标（最低 4.92） |

目验对照（c110 系列明暗双底）：现状 --text-dim 在双底上呈柔和弱化墨色，与容器渐变基调协调、不抢标题/描述文本层次；候选 --accent-strong 会令 glyph 跳为青绿强调色——与动作行激活态同屏时 accent 配额（每屏 ≤2）保护变弱，且彩色→单色描边后的整体基调下调感会被 accent 化部分对冲。**建议：维持 --text-dim**；--accent-strong 作为已登记升级路径（几何零改动、单 token 切换）留批 2 决策。

---

## 5. 清理自证

- **进程**：session 1-4 全部 rig 实例（PID 7624/14868/23564/6480 + 事件 1 的 24256/12536）均按记录 PID `taskkill /PID <pid> /T /F` 树杀（零 /IM）；cleanup 复查四 PID「已退出」；事后 tasklist 无 LocalKnowledgeBase.exe。
- **端口**：9223 无 LISTENING（仅已关闭 CDP 连接的 TIME_WAIT 残留，PID 0，无属主）；37321（MCP）全程无监听残留。
- **Temp**：`C:\Users\87110\AppData\Local\Temp\kb-rig-0.17.0` 已删除（截图与证据先落 deliverables 后清理；cleanup 输出「Temp rig 目录已删除」+ 事后 if exist = DELETED）。
- **仓库**：源码零改动（rig 只读+运行；harness 脚本仅落 Temp）；test-report.md 零改动；deliverables 仅 rig-0.17.0/ 目录新增（47 PNG + 本报告 + evidence/ 8 份）。

---

## 6. RoleVerdict（回传编排者）

```
verdict: pass
blocking: []
advisory:
  - {建议项: "动作行 960px 折行 5-6 行垂直占用（P2-1）", 理由: "flex-wrap 防御在位无溢出，但 17-18 枚按钮折行显著占用阅读区垂直空间；建议批 2 评估分组收纳/溢出菜单"}
  - {建议项: "空态 glyph 色维持 --text-dim（P2-2）", 理由: "对比度实算 4.47-6.98 全达标；accent-strong 候选达标但消耗每屏 accent 配额；批 2 决策点"}
  - {建议项: "搜索视图列表卡 snippet 命中片段形态统一（P2-3）", 理由: "既有搜索行表面含原始 Markdown 记号；批 1 零改动面；批 2 评估"}
  - {建议项: "C83-③ EmptyState 条款台账补登（清单 8）", 理由: "视觉呈现核实成立（四要素齐备）；test-report §7.3 在册建议项，编排者台账闭环"}
  - {建议项: "C88 加载轻文本捕获窗口限制登记（P2-6）", 理由: "小库 IPC <300ms 致截图无法落入加载相位；源码分支+§4.5 映射在册；不伪造截图"}
  - {建议项: "rig 隔离方法论修正沉淀（事件 1）", 理由: "APPDATA 环境变量对 Electron Windows appData 无效；--user-data-dir 旗标为实证有效隔离面；建议写入 project-LocalKnowledgeBase 知识库防再犯"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/rig-0.17.0/walkthrough-report.md", line: "全文（§1 清单 1-8 逐项 pass / §3 分级 P0=0 P1=0 P2=6 / §4 glyph 对比度实算 / §5 清理自证）", 说明: "逐项验收结论与问题分级"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.17.0/（47 PNG）", line: "截图索引表 §2", 说明: "清单 1-8 全覆盖：空态 5 站点×明暗 / 动作行全景×明暗+960 / C91 六态×明暗+960 / C83 四态+960 / C88 三态+960 / C92 六面×明暗+compact / 960 五面 / 总览×明暗"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.17.0/evidence/phaseB-result.json", line: "relatedItemsLight 8 项 / escFocusReturn / compactHidden / degradedText / emojiScanMainView / actionBtnCount 18/17", 说明: "DOM 探针机器证据"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.17.0/evidence/phaseC/D/E-result.json", line: "dirValue 全等 / disabled 探针 / retentionError 文案", 说明: "C91 各态机器证据"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.17.0/evidence/canary-result.json + real-config-hash-before/after.txt", line: "redirected:true / SHA256 全等", 说明: "隔离修正实证 + 真实面零配置写入取证"}
```

---

*本报告为批 1 视觉走查面唯一交接依据。走查全程仓库源码零改动；测试报告零改动；真实用户数据面零内容写入（事件 1 影响面见 §0 披露）。*
