# Test Report · 批次 2（v0.9.0「阅读与视觉」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-19 ｜ 对象：批次 2 全部施工提交（`cbbb417..be2e3b3`，5 个提交 / T01–T05）
> 依据：`deliverables/iteration-20/batch2/prd.md`（6 条 OQ 主理人代理裁定）、`deliverables/iteration-20/batch2/system_design.md`（709 行，§1 各节 / §1.11 测试表 / §7 完成判定 / §8 共享约定）
> 施工提交：`4124f99` T01 C03 大纲+折叠 ｜ `21a57d1` T02 C19 排版 ｜ `a426b22` T03 C20 焦点 ｜ `5de9071` T04 C31 悬浮预览 ｜ `be2e3b3` T05 C14 深色；基线 `cbbb417`（v0.8.0）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **710**（35 个测试文件） |
| Passed | **710** |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 642（全数保持，零回归）+ 新增测试文件 49（headings 34 / preview-text 15）+ 增量扩展 19（config-store +10、shortcuts +5、tokens +4）；642 + 68 = 710，与工程师声明逐数吻合 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现任何源码缺陷；未发现需修正的测试代码缺陷（无缺 await、无不可达断言、无自证同义反复作为有效断言）。 |
| 测试轮次 | 1 轮（审查测试 → 运行 → 分析 → 路由；全过即成功退出）。未触及 2 轮上限。 |
| build | **未运行**（遵守硬约束：主理人手工验证 rig 占用构建产物时序）。仅 vitest / typecheck / git diff 审查。 |

**Coverage 估计（定性）**：两个新增纯逻辑模块（`lib/headings.ts` / `lib/preview-text.ts`）的全部公共 API 均有用例（`escapeSelectorAttrValue` 除外，见 §8 O2），且覆盖 PRD 主场景与设计 §1.11 表 T01/T04 行全部用例；config-store / tokens / shortcuts 增量为设计指定用例全套；rehype 插件与三个组件（OutlinePanel / HoverPreviewCard / ItemList 接线）为渲染层 DOM 交互，项目无 jsdom 自动化基建（设计 §1.10 既定），由主理人隔离手工 GUI 验证覆盖（§7 占位）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run`**：**35 文件、710/710 通过**（Duration ≈ 6.1s）。
- **抖动项处置**：已知既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载下约 1/5 概率）——**本轮全量未触发**，该文件 48/48 通过，无需单独重跑。处理规则沿用 0.7.0/0.8.0 先例：全量遇该例失败时单独重跑该文件确认，**绝不修改任何 siyuan 模块源文件**（禁改约束）。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `AppData\Roaming\local-knowledge-base` / `F:\tool\zsk\data`，未连接真实思源；零侵入测试全部经 `os.tmpdir()` 临时夹具 + 测后 cleanup。工作树 clean，HEAD = `be2e3b3` 与审查对象一致。

---

## 3. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 3.1 `src/renderer/lib/__tests__/headings.test.ts`（34 例，新增，有效）
- **ATX**：H1–H6 全层级逐值断言；≤3 前导空格合法 / 4 空格缩进代码不提取 / 7 个 `#` 不是标题 / `#` 后无空格不是标题——四边界分别钉死；收尾 `#` 串去除（`## 标题 ##`）；纯 `#` 内容记空文本仍为标题。
- **Setext**：`=`→H1、`-`→H2；下划线可带 ≤3 前导空格与尾随空白；**4 空格缩进下划线不是标题**（缩进代码口径）；**thematic break 特判三例**（`---` 前空行 / 文档首行 / 纯空白行均不判标题）；**上方为标题/下划线时不判 Setext**（`# 标题\n---` 只出 H1、`A\n===\n---` 只出一条——偏差④ remark 口径的测试落点）；**懒延续多行段落合并为一条标题**（`第一行\n第二行\n===` → 单条 H1「第一行 第二行」）+ 空行隔断只合并紧邻行。
- **围栏排除**：``` 内 `#` 行与 Setext 下划线一律排除；~~~ 同口径；**闭围栏须同字符且长度 ≥ 开围栏**四例（开 4 闭 3 不闭合 / 开 ``` 闭 ~~~ 不闭合 / 开 ``` 闭 ```` 闭合）；未闭合围栏至文档尾；**行内反引号内 `#` 不提取**（`` `# 示例` `` 与跨行反引号两例）；ATX 标题内行内代码文本保留反引号原文、归一化后剥离（两侧同口径，key 断言 `1|code|0`）。
- **orderIndex（OQ1）**：同名标题按出现次序 0/1/2 递增不合并（key 逐条断言）；同文本不同层级各自分组独立计数；空正文/纯文本/无标题/仅围栏 → `[]`。
- **normalizeHeadingText**：强调/删除线/反引号剥离、图片整段弃、链接保留锚文本、HTML 剥离、行首记号剥离、空白折叠 trim、**提取器侧与插件 textContent 侧归一一致**（两侧同函数幂等断言）。
- **computeCollapseSpans**：折叠 H2 止于下一 H2、折叠末标题 stopKey=null、折叠 H1 跨子节、止于更高级、**同名标题边界按 key 精确区分**、多折叠并存、未折叠/不存在 key 无 span。
- **findContainingCollapsedKeys**：区间内命中、**边界标题本身不在隐藏区间**（恒可见语义）、未折叠/不存在空、折叠更高级覆盖全部子节、**嵌套折叠同时命中外层与内层**（逐层展开）。
- **computeActiveHeadingIndex**：阈值语义三例（含边界 `top == viewportTop + threshold` 命中）+ 无命中/空数组 → -1。
- 断言基于纯函数真实返回值，`mk()` 工厂经单一事实源 `headingKey` 构造，无实现细节耦合。

### 3.2 `src/renderer/lib/__tests__/preview-text.test.ts`（15 例，新增，有效）
- **常量单一来源**（§8 共享约定）：HOVER_DELAY_MS=400 / PREVIEW_MAX_CHARS=200 / PREVIEW_EMPTY_TEXT 文案逐值钉死。
- **剥离管线逐步**：图片整段移除（含引用式 `![alt][ref]`——媒体相对路径零请求口径自然达成）；链接保留锚文本（内联+引用式）、`<url>` autolink 移除；围栏整段移除（未闭合至尾、开 4 闭 3 不闭合与提取器同口径）；HTML 标签移除（防 rehypeRaw 泄漏）；块记号剥离含**组合前缀循环**（`> # 引用套标题`）与 `#话题` 字面保留；强调成对剥离 + **snake_case 词内下划线保留**（CommonMark 渲染口径）+ 嵌套 `**a *b* c**`；表格竖线换空格（分隔行 `---` 字面保留）；空白折叠 trim；多语法混合综合例（周报全文 → 单行摘要逐字断言）。
- **截断码点级**：恰好 200 不截断、250 截为 200+「…」（`Array.from` 长度断言 + 前 200 码点逐字比对）；**中文/emoji 代理对（🎉）/BMP 外单码点（𠀀）三类不切断**；maxChars 参数可覆盖。
- **空态**：空串/纯空白/仅围栏/仅图片 → 空串（组件层文案分工明确）。
- **零侵入断言**：`os.tmpdir()` 隔离夹具库写入含 frontmatter/围栏/图片/链接的 body，提取前后 `notes/*.md` 逐文件 sha256 不变，finally cleanup——真实文件系统守卫，非恒真。

### 3.3 `src/main/__tests__/config-store.test.ts`（+10 例增量，有效）
- **reading 段 5 例**：旧配置缺段补 `{fontSize:'medium'}` 且 kbRoot/mcp/siyuan/shortcuts 逐项原样；三档合法值保留、**非法值（huge）/非字符串（42）/段非对象（'oops'）三路回落**；patch 只动 reading.fontSize 不碰其余段、未提供沿用当前值；writeConfig 往返落盘生效 + 顶层未知键保留；toPublicConfig 直通。
- **theme 段 5 例**：同构五件套，**非法值例即 sepia**、回落 light；「旧配置（无 theme 段）升级后行为与 v0.8.0 完全一致」显式断言（含 reading 段共存场景）。
- 既有断言的 `toEqual` 增 reading/theme 字段系 `AppConfig` 必选类型的**必要适配**（shortcuts 先例同款），既有行为断言（kbRoot/mcp/siyuan）逐字保留，无弱化。

### 3.4 `src/renderer/styles/__tests__/tokens.test.ts`（+4 例增量，有效）
- **COLOR_TOKENS 覆盖完整性**：54 个颜色 token 显式名单（表面/文字/主色族/语义色/徽标/代码引用输入/滚动条/遮罩）逐一断言在 `[data-theme="dark"]` 块内有覆盖定义，缺失项带诊断消息输出——防漏调校的真实守卫；豁免项（--brand-gradient/--ring var 组装、--shadow-* 家族、结构全家族、--font-mono、--reader-font-size 家族）登记于测试头注释与 CSS 块内注释，**只钉覆盖不钉具体值**（UNCLEAR-8 实施微调权保留，token 名与名单不许改的约束由名单本身承担）。
- **暗色块位置**：位于 `:root` 之后、「token 分区结束」标记之前（分区边界内）。
- **color-scheme: dark** 声明在暗色块内。
- **分区外零字面量口径重述**：暗色落地后 body 区 hex/rgba 残留断言显式重跑——无需开口子的验证。
- 既有 9 例断言零改动（diff 纯增量）。

### 3.5 `src/renderer/lib/__tests__/shortcuts.test.ts`（+5 例增量，有效）
- **mod+e 注册**：focus.toggle 的 keys/label/category 逐值断言；**全表注册不抛错**（与既有 k/o/f/s/?/Esc 无冲突的注册表级断言）；Ctrl 与 Cmd 双修饰均命中；store 状态经 try/finally 复位（测试间零泄漏）。
- **when 守卫三条件**：无选中 / 编辑态 / 批量运行中 → false，正常态 → true（逐条件独立断言）。
- **run 行为**：进入顺带清批量态（bulkMode=false + bulkSelectedIds=[]，与 toggleBulkMode 关闭同语义）；再点退出；**批量运行中 no-op 静默**（动作内守卫与 when 守卫双保险分别验证）。
- **Esc 新层序四层断言**（OQ4 裁定）：浮层开先关浮层（**焦点不动**）、无浮层有焦点先退焦点（**编辑态不动**）、再按退编辑、再按清搜索——「关闭即止」逐层验证，旧分层行为不丢。
- **label 与互斥**：overlay.close label 含「退出焦点模式」；**startEditing 自动退焦点**（互斥单向收敛 1.3-D3）。
- 既有 33 例断言零改动（diff 顶部仅 import 增 startEditing，尾部纯追加）。

### 3.6 增量夹具（非断言，必要适配）
- `src/main/__tests__/siyuan-sync-manager.test.ts`：baseConfig 夹具补 reading/theme 默认值 4 行——见 §4 偏差⑤。
- 其余既有测试文件零改动（diff stat 核实）。

---

## 4. 设计一致性 + 9 处偏差判定表

实现与 `system_design.md` §1.1（范围与红线）/ §1.2（三层模式）/ §1.3（D1–D5 定夺）/ §1.4–1.8（五特性细则）/ §1.11（测试表）逐节核对一致：标题 key 单一事实源五处共用、折叠「整文档渲染 + DOM 级隐藏」、 rehype 插件零 import 手写 visitor、字号变量链等值（`--reader-font-size` 默认 `var(--font-size-lg)`，`.markdown-body` font-size 唯一改动点）、Esc 固定序插入位置、互斥矩阵、预览白名单守卫表达式 `!bulkMode && !viewTrash` 与计时器四清理点、暗色分区边界内 + documentElement 恒属性、设置页分区顺序（外观在媒体布局后、阅读前）均与代码吻合。工程师记录的 9 处偏差逐条判定：

| # | 偏差 | 判定 | 依据 |
|---|------|------|------|
| ① | 折叠 effect 依赖补 `editing` | **合理（必要修正）** | 设计 1.4.4 依赖表为 `[body, outlineCollapsed, headings]`，但编辑态切换会重挂载 `article`（`if (editing)` 分支替换 DOM），ref 变化不触发 effect——不补 editing 则退出编辑后折叠区间丢失。代码 L93 注释与 T01 提交说明「编辑态切换进出后折叠重放正确」手工项均已登记。纯函数语义不受影响。 |
| ② | scroll-margin 选择器 `[data-kb-key]`（设计笔误修正） | **合理（笔误修正）** | 设计 1.4.3 写 `[data-kb-heading]`，但 rehype 插件注入与全文档唯一属性名为 `data-kb-key`（§8 单一事实源钉死）——设计文档属性名笔误，实现按真实属性名落地（global.css L1988-1990 `.viewer-body [data-kb-key]`），语义与设计意图（标题跳转留边）完全一致。 |
| ③ | 大纲条目 padding-left 加基础项 | **合理（视觉修正）** | 设计 1.4.3 公式 `calc((var(--outline-level) - 1) * var(--space-xl))` 使一级条目缩进为 0（贴面板边）；实现 `calc(var(--space-xl) + (var(--outline-level) - 1) * var(--space-xl))` 加基础留白——全 token 消费，层级缩进语义不变，纯视觉改进。 |
| ④ | Setext `-` 特判按 remark 口径 | **合理（口径精确化）** | 设计 1.4.1 特判仅覆盖「上上行为空行或文档首行」；实现以「上一行为段落行」为统一前提（kinds 状态机：空行/标题/围栏/已消费下划线均记 other），额外覆盖 `# 标题\n---`（ATX 后无开放段落 → hr）与 `A\n===\n---`（消费段落不可复用）两类——**与 CommonMark/remark 块结构语义一致**（Setext 下划线只作用于开放段落），且三例全部单测钉死（headings.test Setext 组）。偏差方向是更精确而非更宽松。 |
| ⑤ | config-store/siyuan-sync-manager 夹具补 reading/theme 默认（清单外触碰） | **合理** | `git diff cbbb417..be2e3b3 -- src/core src/core/siyuan src/main/siyuan-sync-manager.ts src/main/siyuan-gate.ts src/main/mcp src/main/ipc-handlers.ts src/main/prefs-service.ts src/preload` 为**空**——两个 siyuan 源文件及全部保护清单确实零触碰；改动仅在**测试夹具** baseConfig/DEFAULTS 补两段默认值，系 `AppConfig.reading/theme` 必选类型下通过 typecheck 的**必要适配**（批次 1 shortcuts 先例同款），不改任何同步逻辑。 |
| ⑥ | 行内反引号剥离（设计 ⑤ 枚举外补充） | **合理（一致性修正）** | 设计 1.7.1 剥离管线枚举未列反引号，但 headings.ts `normalizeHeadingText` 设计 1.4.1 明确要求剥离反引号——preview-text 补同口径（源码 L97-99 注释登记 + T04 提交说明记录），预览卡不留反引号残渣，两模块口径统一。测试有断言覆盖（综合例含 `` `接口联调` `` → 无反引号）。 |
| ⑦ | 陈旧命中经 extractPreviewText 归一 | **合理（口径统一）** | 设计 1.7.3 对陈旧命中（noteById 未命中）仅说「降级用 hit.snippet」；实现将 snippet 再过 `extractPreviewText` 归一（ItemList L322）——snippet 可能含 Markdown 记号，归一后与正常路径同口径（纯文本摘要），UNCLEAR-11「降级优于空白卡」语义保持，零额外依赖。 |
| ⑧ | TYPE_LABEL 跨组件重复（成环说明） | **合理（沿用先例）** | ItemList import HoverPreviewCard（L29），HoverPreviewCard 若反向 import ItemList 的 TYPE_LABEL 即成环——组件内本地登记 + 注释说明（HoverPreviewCard L11）是唯一无环方案；批次 1 O3 已确立逐组件本地定义惯例（ItemList/CommandPalette/QuickSwitcher 三处），本批第四处同款。DRY 观察续记 §8 O3，非缺陷。 |
| ⑨ | 网络瞬断 push 延迟（过程性） | **记录在案（过程性，无代码改动）** | 属既有抖动例 `siyuan-sync-engine.test.ts`「记录丢失重建」在并行负载下的时序观察（模拟网络瞬断与 push 时序竞态，约 1/5 概率）——本批未触碰任何 siyuan 源文件与测试断言（⑤ 已核实零触碰），**本轮全量未触发**（48/48）。沿用 0.7.0 处理规则，不入本批缺陷。 |

**结论**：9 处偏差全部判定合理（4 处必要修正/口径精确化、3 处一致性/先例沿用、1 处视觉修正、1 处过程性记录），无需路由工程师。

---

## 5. 回归与红线审查

### 5.1 既有 642 零回归
- 既有测试文件仅 4 处**增量扩展**（config-store +10、shortcuts +5、tokens +4、siyuan-sync-manager 夹具 +4），无任何既有断言删改弱化；全量 710/710 含既有全部用例通过。
- Esc 固定序更新后**旧分层行为不丢**：`closeTopLayer` 逐层核对——浮层 9 层顺序与实现逐一对应（commandPalette → quickSwitcher → help → settings → syncPanel〔closeSyncPanel 动作〕→ linkCollector → videoSaver → exportDialog〔closeExportDialog 锁定语义〕→ tagDialog〔closeTagDialog 锁定语义〕），焦点层精确插入「浮层之后、编辑态之前」（OQ4/§8 固定序表），编辑态与搜索态收尾不变；浮层组件零新增本地 Esc 监听约定保持（diff 无浮层组件改动）。
- shortcuts.test 既有 33 例、tokens.test 既有 9 例、config-store 既有用例全部原样通过。

### 5.2 组件选择器零改动红线（C14，T05 提交 be2e3b3 逐文件 diff 核实）
- `global.css`：**+89/-0 纯增**（唯一暗色覆盖分区，位于 token 分区边界内）——零删除行核实通过。
- `App.tsx`：仅新增 data-theme 接线 effect（+19 行，与 data-font-size 同区组织），既有代码零改动。
- `SettingsDialog.tsx`：+47/-1，唯一「删除」行为 import 行尾逗号适配（`StorageReport` → `StorageReport,`）——「外观」分区纯新增，既有分区与选择器零触碰。
- `ViewerEditor.tsx` / `ItemList.tsx` / `OutlinePanel.tsx` / `HoverPreviewCard.tsx`：**T05 提交零触碰**（文件不在 be2e3b3 清单中）。
- T01–T04 对 global.css 的改动为设计指定的新样式块追加 + `.markdown-body` 三行既有值更新（font-size 改引 `var(--reader-font-size)`、行高 1.78→1.8、段距 0.7em→0.8em——OQ3 授权 P1 微调，全批唯一 CSS 删除行，diff 核实无其他删除）。

### 5.3 会话态与零 IPC / 零落盘
- **C03 折叠 / C20 焦点**：store.ts diff 核实——outlineOpen/outlineCollapsed/focusMode 均为纯内存 store 字段（注释登记不落盘，exportLastDir 先例同款）；selectNote/clearSelection 顺带重置折叠、startEditing 顺带清焦点、toggleFocusMode 运行中 no-op——与设计 1.3-D3/1.4.4 逐条吻合；无 IPC、无落盘路径。
- **C31 零 IPC**：grep `HoverPreviewCard.tsx` / `preview-text.ts` / ItemList hover 路径（schedulePreview/notePreviewData/hidePreview）零 `kb.*`/`invoke` 命中；数据源 = 内存 `Note.body`/`meta`；计时器四清理点齐备（行 leave / rowClick 入口 / 列表 onScroll / 守卫态变化+卸载 effect）；卡片 `pointer-events: none`（global.css L2031）。ViewerEditor 的 `kb.siyuanGetAssociations` 为**基线既有**（cbbb417 L62 已在），非本批新增。
- **零新增 IPC 频道**：ipc.ts diff 仅 ConfigPatch 类型增量（reading/theme 两个可选补丁字段 + 类型导入），无频道常量改动；C19/C14 复用 config:get/set。

### 5.4 config 只增不改
- `normalizeConfig`：reading 三档白名单回落 `defaults.reading.fontSize`、theme 三态白名单回落 `defaults.theme.mode`（缺失/非法/段非对象三路回落均有测试）；`mergeConfigPatch` 按字段合并（未提供沿用当前值）；`writeConfig` 未知键保留惯例不变；`defaultConfig`（main/index.ts）补两段默认。旧 config 升级行为由「旧配置补默认且既有字段逐项原样」用例钉死。

### 5.5 笔记 .md 字节不变
- preview-text.test 零侵入断言（隔离夹具库 sha256 前后一致）通过；C03/C31 全链路只读字符串/内存对象，无文件写入路径；core/codec/NoteService/prefs 全批零触碰（§6）。

---

## 6. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| **src/core/* / MCP / preload / ipc-handlers / prefs-service 零触碰** | `git diff cbbb417..be2e3b3 --stat -- src/core src/main/mcp src/main/ipc-handlers.ts src/main/prefs-service.ts src/preload src/core/siyuan src/main/siyuan-sync-manager.ts src/main/siyuan-gate.ts` 输出为**空**。 | **通过** |
| **思源同步源文件零改动（偏差⑤）** | 同上（siyuan 全部路径为空）；siyuan-sync-manager.test 仅夹具 +4 行。 | **通过** |
| **ipc.ts 仅 ConfigPatch 类型增量** | diff 核实：+2 类型导入 + ConfigPatch 两个可选字段，频道常量区零改动。 | **通过** |
| **config.json 只增不改** | §5.4 + config-store.test 10 例增量（补默认/回落/patch 隔离/未知键保留/往返）。 | **通过** |
| **笔记 .md / front-matter / codec 零触碰** | §5.5；C03/C31 纯渲染层内存提取，零文件写入。 | **通过** |
| **package.json / CHANGELOG / 版本号迭代期不动** | diff stat 无 package.json / CHANGELOG（版本号留批次末 S5）。 | **通过** |
| **既有 642 测试零回归** | §5.1（增量扩展无删改 + 全量 710/710）。 | **通过** |
| **组件选择器零改动（C14）+ 浅色零回归结构保证** | §5.2（T05 纯增 diff）；light 属性无覆盖块惰性 + `--reader-font-size` 默认 var 等值链（像素级比对留手工 §7）。 | **通过**（结构面） |
| **零新增依赖** | diff 无 package.json / lockfile；rehype 插件仅 hast 类型导入 + 同层纯函数互引（§8 允许）。 | **通过** |
| **z-index 阶梯登记** | global.css 新样式消费登记值（40 预览卡 / 45 大纲面板，均低于同步面板 60 与遮罩 100）；tokens.test 分区纪律断言持续生效。 | **通过** |

---

## 7. 手工验证实录

**主理人隔离手工验证实录（2026-12-20 · rig `kb-verify-b2` · CDP 驱动 · 顺序采集）**：种子 10 条笔记（多级 ATX+围栏伪标题+行内代码、Setext、同名标题、无标题、长文/空正文/link/内联代码预览样本、列表上下文 2 条）+ 回收站 1 条，全 `.md` 入 sha256 基线。

- **B1 大纲与折叠 16 例**：无标题笔记无入口（OQ1）；7 项层级且围栏/行内 `#` 排除；缩进随层级递增；点击定位入视口；折叠按钮 title 切换、折叠隐藏本节内容、同级标题不受累、再点展开恢复；折叠节子项先展开再跳；切笔记折叠态重置（store.ts:239 selectNote 复位 + ViewerEditor 剪枝 effect）；watcher 磁盘追加标题实时跟随；Setext `===`/`---` 提取；同名标题三条不合并（orderIndex）；全程无对话框。
- **B2 阅读排版 13 例**：默认 15px/medium 与 v0.8.0 等值；三档即时生效（14/15/16）+ `data-font-size` 接线 + config 落盘；默认档 radio 文案实测为「标准（15px，与当前观感一致）」；设置旧分区（快捷键开关/主题）不受影响；会话态键不落盘。
- **B3 焦点模式 14 例**：Ctrl+E 进入/切换退出、Esc 退出、阅读区按钮退出；侧栏+列表隐藏、顶栏+状态栏保留；编辑态互斥；总开关关后静默；帮助面板含 Ctrl E；会话态。
- **B4 悬浮预览 10 例**：~400ms 延迟出卡（250ms 内无卡）；摘要截断 <400 字符；移出即隐；空正文「暂无正文预览」；link 卡含 url；批量模式与回收站视图不出卡；不阻断行点击选中。
- **B5 深色模式 9 例**：默认 light；切深色即时生效且底色变化；system 态跟随 OS 媒体（实测本机 OS 为深色 → system→dark 为正确行为；媒体模拟切 dark/light 均即时跟随）；config 落盘；暗色主视图/阅读视图截图目视：调校同族暗色、对比度充足、无亮色残留、无对比度崩坏。
- **B6 磁盘终审 11 例**：`.md` 变更集仅 watcher 编辑的主笔记、无新增/缺失、其余 9 条逐字节不变；同步记录逐字节不变；prefs.json 由最近记录创建且 pins 为空；config 只增（reading/theme 段 + 既有段保留）；`.kbmeta` 仅预期文件。
- **像素对照**：v0.8.0（`cbbb417` worktree）vs 批次2 HEAD **浅色默认主视图零差异**（979,600 像素、diffPixels=0、maxDelta=0）——T05「浅色默认像素级零回归」像素级验收通过；暗色仅目视审查（无对照物）。
- **合计 73 断言 + 1 像素对照 + 1 目视 = 75 项全过，未发现产品缺陷。**
- **脚本缺陷分诊（均验证脚本自身问题，产品断言处行为正确）**：① openOutline 为 toggle 语义，面板已开时误点关闭致同名步崩溃 → 改确保打开；② 折叠按钮 title 在 React 重渲染前同步读取 → 点击后等待再读；③ 「同级标题不受累」断言误用 p/li/pre 选择器（目标是 h2）→ 改标题可见性断言；④ 中档 radio 文案设计稿写「中」、实现为「标准」→ 以实测文案匹配；⑤ b5 首跑假设「当前媒体=light」而本机 OS 实为深色 → 改为按 matchMedia 实测值期望；⑥ b1 步骤7 内容串误造「第一章内容」（种子实为「正文一段。」）；⑦ b6 首跑误断言 prefs.json 不存在（行点击 recordRecent 会创建）→ 改「存在且 pins 空」口径。
- **G2 旁证**：主理人首跑全量因与 QA 并行负载出现 2 例既有抖动失败，单独重跑 exit=0（710/710）——沿用「单独重跑、不改 siyuan 源文件」规则。

（各提交说明已列明全部手工验证项：T01 大纲/折叠/重置/watcher 跟随/reduced-motion/.md hash；T02 等值截图比对/三档即时生效/旧 config 升级；T03 三退出路径/互斥矩阵/不落盘/macOS Cmd+E 实测（UNCLEAR-12）；T04 hover 出隐/零媒体请求/翻转/z-index/link url；T05 浅色像素级逐屏比对/三态切换/暗色全视图走查/旧 config 升级一致性。）

---

## 8. Known Issues / 观察项分级清单

**源码缺陷：无。测试代码缺陷：无（无需修正项）。** 以下为观察项（均非阻塞）：

| 级别 | 编号 | 观察项 | 处置建议 |
|---|---|---|---|
| 低（覆盖缺口） | O1 | `headings.ts` 公共 API `escapeSelectorAttrValue`（querySelector 属性值转义，OutlinePanel/ViewerEditor 折叠重放共 4 处消费）无直接单测。函数为两行 replace，逻辑平凡，但标题文本含引号/反斜杠时属安全相关路径。 | 非阻塞。后续批次补一行用例即可（如 `a"b\c` → `a\"b\\c`）；本批不追加（2 轮上限内克制原则）。 |
| 低（DRY 观察） | O2 | `TYPE_LABEL` 现四处重复定义（ItemList/CommandPalette/QuickSwitcher/HoverPreviewCard——批次 1 O3 续记，第四处成因见偏差⑧成环说明）。 | 非缺陷。后续类名结构性重构可收敛为共享常量模块（出本批范围）。 |
| 信息 | O3 | 既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载约 1/5，根因为模拟网络瞬断与 push 时序竞态——偏差⑨过程性记录）——本轮全量未触发（48/48 通过）。 | 沿用 0.7.0 处理规则：全量遇失败单独重跑该文件确认，不改 siyuan 源文件。 |
| 信息 | O4 | macOS `Cmd+E` 与系统/应用默认绑定冲突未实测（UNCLEAR-12，开发环境 win32；已核实代码未定制菜单）。 | 列入 mac 手工验证项（T03 提交说明已登记）。 |

---

## 9. 结论

**IS_PASS: YES**

批次 2（v0.9.0「阅读与视觉」）全部施工提交通过 S4 测试审查：typecheck 绿、全量 **710/710** 通过（35 文件，构成 642 基线 + 68 增量逐数吻合）、既有 642 零回归、无源码缺陷、无需修正的测试代码缺陷。新增测试真实测行为、设计 §1.11 表 T01/T04 行用例全覆盖、关键边界钉死（围栏内 #/Setext 下划线与 thematic break/懒延续/4 空格缩进/行内反引号/码点级截断/theme 非法值回落/COLOR_TOKENS 覆盖完整性/Esc 新层序）。实现与设计 §1–§8 逐节一致，9 处工程师记录偏差经逐条判定**全部合理**。红线核验全过：C14 纯增 diff（组件选择器与 TSX 零改动）、零新增 IPC 频道、core/preload/prefs/siyuan/MCP 零触碰、会话态不落盘、C31 零 IPC、config 只增不改、笔记 .md 字节不变。主理人隔离手工验证已并入 §7：75 项（73 断言 + 1 像素对照 + 1 目视）全过、未发现产品缺陷；G3 门（QA IS_PASS + 手工实录）成立，具备进入批次末发布流程（S5）的测试条件。
