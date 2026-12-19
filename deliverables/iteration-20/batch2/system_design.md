# 本地知识库 · 批次 2（v0.9.0 阅读与视觉）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-19｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-20/batch2/prd.md`（6 条 OQ 已全部由主理人代理裁定，§6 决策记录为最终依据；§5 事实基线 13 条为源码核实结论）、批次 1 先例（`batch1/system_design.md` 结构照此）、开工前源码实读（本文所有行号与结论均基于基线 `b457edf` 之后的工作区）
> 同目录附图：`class-diagram.mermaid`（§3 类图独立文件）、`sequence-diagram.mermaid`（§4 主干时序独立文件）

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：5 个迭代 = 5 次 git 提交，按施工顺序 ①C03 大纲目录与章节折叠（T01）→ ②C19 阅读排版优化（T02）→ ③C20 焦点/沉浸模式（T03）→ ④C31 悬浮预览卡片（T04）→ ⑤C14 深色模式（T05）。
- 基线：v0.8.0 批次 1 已交付（token 分区、快捷键注册表、命令面板、置顶与最近均在位），Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 1794 行，token 分区 L11-140（含边界注释与豁免登记），L222 `prefers-reduced-motion` 全局规则在位；渲染层无任何 matchMedia/主题/大纲/折叠/焦点/预览既有代码（PRD 事实基线 12，grep 零命中，五特性均无历史包袱）。
- 硬约束（全批次生效，主理人补充项加粗）：零新增 npm 依赖；界面文案简体中文；**组件选择器零改动红线（C14 仅 token 分区 + data-theme 属性，不改组件 CSS 选择器与组件 TSX）**；**浅色默认像素级零回归（等值纪律沿用批次 1 §1.4.3 模式）**；新配置只增不改（normalizeConfig 补默认惯例）；**会话态不落盘（C03 折叠、C20 焦点）**；**C31 零 IPC 零写文件**；**Esc 分层序插入必须同步更新设计文档固定序表与单测清单**；笔记 `.md` 文件字节不变；迭代期不动 `package.json` 版本号与 CHANGELOG。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（既有基线用例不回归 + 本批新增用例）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明。

#### 1.2 总体方案与架构模式

批次 2 的五个特性按「纯逻辑下沉、布局走类名与属性、换肤走 token 覆盖」的既有三层模式落地，彼此独立、仅经共享约定耦合：

1. **大纲与折叠（T01/C03）**：纯逻辑双模块——`lib/headings.ts`（行扫描提取 H1–H6 + 标题 key 规范化 + 折叠区间计算，零依赖 node 可单测）＋ `lib/rehype-heading-anchors.ts`（自研 rehype 插件，渲染期为每个标题注入 `data-kb-key`/`data-kb-level` 属性，与提取器共用同一 key 函数，保证大纲条目与 DOM 标题一一对应）。大纲面板为 `.app-body` 内右侧绝对定位悬浮层（不挤压 840px 阅读列）；**折叠采用「整文档渲染 + DOM 级隐藏」**（渲染方案定夺见 1.3-D1）：正文始终由 ReactMarkdown 整文档渲染（remark 解析为唯一事实源），折叠经 `useLayoutEffect` 按纯函数算出的隐藏区间对 `.viewer-body` 子元素命令式 `display:none`，每次渲染后确定性重放。锚点点击 = `scrollIntoView`（`.viewer` 为滚动容器，`prefers-reduced-motion` 时 behavior 降为 auto）。
2. **阅读排版（T02/C19）**：配置段 `AppConfig.reading.fontSize` 三档（compact/medium/large，默认 medium）＋ CSS 变量链驱动：token 分区内新增 `--reader-font-size`（默认 `var(--font-size-lg)` 等值）与两档端点 token，分区外 `html[data-font-size=…]` 块以 var() 引用覆盖；`.markdown-body` 的 font-size 改引 `var(--reader-font-size)`。App.tsx 单一 effect 把配置值写为 `document.documentElement` 的 `data-font-size` 属性——变更即保存 → store.config 更新 → 属性重设 → 即时生效。
3. **焦点模式（T03/C20）**：store 布尔 `focusMode`（会话态）＋ `.app.focus-mode` 根类名 + CSS `display:none` 隐藏侧栏/列表两栏（不重排组件树，阅读区 flex:1 自动占满、840px 居中天然保持）；Ctrl/Cmd+E 注册进既有注册表（`focus.toggle`，when 守卫）；Esc 分层处理器在「浮层 → **焦点模式** → 编辑态 → 搜索态」固定序插入焦点层（同步更新本文档与 shortcuts 单测）；进入编辑态自动退出焦点模式（互斥收敛为单向，见 1.3-D3）。
4. **悬浮预览（T04/C31）**：纯函数 `lib/preview-text.ts`（剥离 Markdown 语法取纯文本摘要，零 IPC——数据源 = 内存 `Note.body`）＋ `HoverPreviewCard` 组件（position: fixed 悬浮卡，hover 400ms 延迟计时器，视口边界翻转定位，pointer-events: none 不阻断行点击）。触发白名单在 ItemList 接线处以 `!bulkMode && !viewTrash` 守卫（普通列表含置顶组 + 搜索模式触发；回收站/批量模式不触发）。
5. **深色模式（T05/C14）**：配置段 `AppConfig.theme.mode` 三态（light/dark/system，默认 light）＋ `global.css` 新增单组 `[data-theme="dark"]` token 覆盖分区（**置于 token 分区边界之内**——「token 分区结束」标记之前，字面量豁免天然成立，静态检查可守）＋ App.tsx effect 计算有效主题（system 态经 `matchMedia('(prefers-color-scheme: dark)')` 实时监听）写为 `document.documentElement` 的 `data-theme` 属性。暗色值为独立调校（1.8.3 调校基准表），组件选择器与 TSX 零改动。

架构模式总结：渲染层「纯函数模块（lib/）+ 组件（components/）+ store 动作（state/）」三层不变；主进程仅 config 体系增量（两个新配置段走 normalize/merge/defaultConfig 既有惯例）；**零新增 IPC 频道**（C19/C14 复用 `config:get`/`config:set` 既有通道，C03/C20/C31 纯渲染层）。

#### 1.3 关键设计问题定夺（对应主理人 5 个难点）

**D1 C03 大纲提取、锚点与折叠渲染方案**（详见 1.4）：

- 提取器 = 手写行扫描纯函数（`lib/headings.ts`），不引 remark-parse（虽为 react-markdown 传递依赖但非直接依赖，「零新增」红线按 package.json 直接依赖口径从严执行；且行扫描行为完全可控、单测可钉死口径）。支持 ATX（`^ {0,3}#{1,6}`）与 Setext（`=`/`-` 下划线）；代码围栏（```/~~~，含开闭围栏字符与长度匹配）内行一律排除；4 空格以上缩进行天然不匹配（ATX/Setext 下划线均限 ≤3 前导空格）；行内代码中的 `#` 不构成误提取——ATX 锚定行首（≤3 空格），反引号包裹的 `#` 不在行首即不匹配，Setext 文本行若为代码跨度内容则其下划线判定同样受围栏/空行状态机约束（1.4.1 状态机定义），单测把两类用例钉死。
- 锚点方案 = **自定义 rehype 插件渲染期注入属性**（三案对比后选择）：
  | 方案 | 评估 | 结论 |
  |---|---|---|
  | A. 自定义 rehype 插件注入 `data-kb-key` | 渲染期声明式完成、与 React 渲染周期同步、无后处理竞态；插件为零 import 的纯 visitor 函数（手写树遍历，不引 hast 工具包） | **选用** |
  | B. 渲染后 DOM 补标（useEffect querySelectorAll） | 晚于首帧、与 React 重渲染竞态（watcher 刷新窗口期属性丢失）、需手工维护幂等 | 否 |
  | C. 无 id 的 nth-heading 映射（点击时按序数 querySelectorAll 数第 n 个） | 提取器与 remark 解析计数可能不一致（提取器保守扫描），纯序数映射在计数分歧时跳错目标；且无法支撑折叠 key 的稳定语义 | 否（但**保留其思想为 key 解析的兜底**：点击目标按 `data-kb-key` 精确查询，查不到即 no-op） |
- **标题 key 单一事实源**：`headingKey(level, text, orderIndex) = "<level>|<normalizeHeadingText(text)>|<orderIndex>"`，提取器与 rehype 插件共用同一纯函数（orderIndex = 同 level+归一化文本的出现次序，从 0 起；同名标题不合并，OQ1 裁定）。归一化 `normalizeHeadingText`：剥离内联 Markdown 记号（强调星线/下划线、行内代码反引号、链接与图片保留锚文本/弃路径）、折叠空白、trim——提取器侧对原始行文本归一，插件侧对标题 textContent 归一，两侧天然一致。
- **折叠渲染 = 整文档渲染 + DOM 级隐藏**（两案语义差异评估后选择）：
  | 方案 | 评估 | 结论 |
  |---|---|---|
  | A. 整文档渲染 + 按区间隐藏 DOM 子元素 | remark 解析为唯一事实源：Setext、懒延续段落、跨块列表、rehypeRaw 原始 HTML 等边界全部由既有管线正确处理，**零切割风险**；折叠语义（隐藏至下一同级/更高级标题）在 DOM 兄弟序上天然表达（标题元素即兄弟节点）；代价 = 命令式 style 操作需每次渲染后重放（useLayoutEffect 确定性重建，先重置再应用） | **选用** |
  | B. 按标题分块渲染（正文切段、每段独立 ReactMarkdown） | 手写切段器需自行处理 Setext 双行结构、列表项内的标题嵌套、懒延续、表格/HTML 块跨行——任一漏判即产生「切在块中间」的渲染畸变（段首列表渲染成另一列表、Setext 下划线被割裂）；且每段独立渲染丢失跨段上下文（引用块续行等） | 否（边界成本远超收益，违背「能跑通的简单设计优先」） |
- 折叠区间纯函数 `computeCollapseSpans(headings, collapsedKeys)`：对每个折叠标题 i，隐藏区间 = 索引 i+1 起至**下一个 level ≤ level[i] 的标题 j 之前**（j 不存在则到文档尾）；输出 span 列表供 DOM effect 兄弟序行走。同名/同 level 边界、无下一标题等情形全部单测钉死。
- 大纲点击目标若处于隐藏区间：先自动展开包含它的折叠 key（纯函数 `findContainingCollapsedKeys`），再滚动定位（UNCLEAR-4）。
- 滚动高亮（P1）：`.viewer` 滚动监听 + rAF 节流，纯函数 `computeActiveHeadingIndex(positions, threshold)`（最后一个 top ≤ 视口顶 + 阈值的标题）；不选 IntersectionObserver——折叠隐藏会使 IO 根边距语义复杂化，滚动监听确定性更强（UNCLEAR-5）。

**D2 C14 暗色 token 组织、挂载点与三态归一**（详见 1.8）：

- 覆盖分区位置：**`[data-theme="dark"]` 块置于 token 分区边界之内**（`:root` 块之后、「token 分区结束」标记之前）——分区是「唯一允许字面量」区域，暗色 hex/rgba 天然豁免，tokens.test 的「分区外零字面量」断言无需开口子；PRD「分区内或紧随其后」取前者（单一连续区域，审查面最小）。
- 挂载点：**`document.documentElement`（html）**，而非应用根容器 `.app`。理由：① body 背景、滚动条、原生控件 UA 样式（`color-scheme`）都挂在根上，暗色阶梯要覆盖全文档；② `html[data-theme="dark"]` 与 `html[data-font-size=…]`（C19）同一挂载惯例；③ `.app` 类名方案需触碰组件 TSX 结构且 body 底色在 `.app` 之外。属性**恒设置**（`light`/`dark` 二值）：light 值无对应覆盖块、完全惰性 → 浅色零回归；dark 值触发整组覆盖。
- 三态归一：`normalizeConfig` 对 `theme.mode` 缺失/非法回落 `'light'`（siyuan/shortcuts 段先例）；`mergeConfigPatch` 按字段合并；渲染层有效主题 = `mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)`；matchMedia `change` 事件实时驱动属性重设（跟随系统免重启）。
- 即时生效路径：设置页单选 → `applyPatch({ theme: { mode } })` → `config:set` → 主进程 merge/原子写 → 渲染层 `store.config` 更新 → App.tsx effect 依赖 `config?.theme?.mode` 重跑 → 属性重设 → CSS 覆盖即时生效。全程无重启路径。
- 暗色值 = 独立调校（1.8.3 基准表）：同族青绿主色提亮（accent 系换亮端、on-accent 换深字保对比）、表面暗色阶梯（画布 < 表面 < 悬浮）、语义色/徽标色逐一定暗值、正文 `--text` 对 `--surface` 对比度 ≥ 4.5:1（基准值实测约 12:1）；`color-scheme: dark` 随暗色块声明（原生控件/滚动条 UA 协调，PRD「本期仅 color-scheme」口径）；主题切换不加过渡动画（克制，P1 可接受瞬间切换；既有 reduced-motion 规则天然兜底）。

**D3 C20 焦点模式接线与互斥矩阵**（详见 1.6）：

- 布局切换点：`App.tsx` 根 `<div className="app">` 追加条件类 `focus-mode`；CSS 单规则 `.app.focus-mode .sidebar, .app.focus-mode .item-list { display: none; }`——顶栏/状态栏不动，阅读区 `flex: 1` 自动占满，840px 居中由既有 `.viewer > *` max-width 规则天然保持，**零组件树重排**。
- 注册：`shortcut-table.ts` 新增 `focus.toggle`（`mod+e`，label「切换焦点模式」，分类「导航」，when = 有选中且非编辑态）；既有命令 k/o/f/s/`?`/Esc 与 `e` 无冲突（注册表冲突检测开发期钉死）。总开关关闭时经既有 match 第 1 步静默失效。
- Esc 分层插入位置：`closeTopLayer` 在「打标对话框」之后、「编辑态退出」之前插入焦点层——**新固定序：浮层（9 层不变）→ 焦点模式 → 编辑态 → 搜索态**（PRD OQ4 裁定；本文档与 shortcuts.test 单测清单同步更新，主理人硬约束达成）。
- 互斥矩阵（定夺）：
  | 状态对 | 行为 |
  |---|---|
  | 焦点 × 编辑态 | **进入编辑态自动退出焦点**（`startEditing()` 顺带 `focusMode: false`）——互斥收敛为单向，避免「编辑态下 Esc 先关焦点还是先退编辑」的歧义；编辑态下焦点按钮天然不可见（viewer-header 整体被编辑器替换，无需额外隐藏逻辑）；Ctrl+E 的 when 守卫拦截编辑态 |
  | 焦点 × 浮层 | 焦点模式**不进 overlayOpen 口径**（PRD 事实基线 7：非浮层）——浮层可在焦点模式上打开，Esc 仍按层序先关浮层；浮层打开时 Ctrl+E 被 match 第 3 步（浮层只放行 Esc）静默拦截 |
  | 焦点 × 批量 | 进入焦点时若 `bulkProgress === null` 顺带退出批量管理（清选择集，与 `toggleBulkMode` 关闭同语义）；`bulkProgress !== null`（任务运行中）时 Ctrl+E/按钮均 no-op 静默（when 守卫 + 动作内守卫双保险）；`.bulk-bar` 在焦点模式下由 CSS 隐藏（left/width 锚定列表列，列隐藏后位置失真；运行中瞬态不可达，见上） |
  | 焦点 × 大纲面板 | 正交可共存（大纲面板锚定 `.app-body` 右侧，焦点模式下列表/侧栏隐藏不影响其定位） |

**D4 C31 悬浮预览的计时、定位与白名单**（详见 1.7）：

- 延迟计时器：ItemList 内 `useRef<ReturnType<typeof setTimeout>>` 单计时器；行 `onMouseEnter` 起 400ms（常量 `HOVER_DELAY_MS`，与 `PREVIEW_MAX_CHARS = 200` 同置 `lib/preview-text.ts` 导出）；**清理点四件套**：行 `onMouseLeave`、行点击（`rowClick` 入口）、列表容器 `onScroll`（滚动即隐，PRD 口径）、`bulkMode`/`viewTrash`/卸载（effect cleanup）。计时器只存待预览的行 key，到期才写 store 无关的组件本地 state（预览卡不入全局 store——纯列表交互态，避免无谓全局渲染）。
- 定位：`position: fixed`（脱离 `.item-list` 的 overflow 裁剪），坐标由行 `getBoundingClientRect()` 计算——默认行右侧 +8px、top 对齐行顶并 clamp 进视口（上下留 8px）；右侧空间不足（窄窗）翻转到行左侧（可能覆盖侧栏区，hover 瞬态可接受，UNCLEAR-7）；`max-width: 320px`；`pointer-events: none`（卡片永不拦截点击/悬停，行点击直达——PRD P1 口径由样式保证而非事件逻辑）；z-index 40（阶梯登记见 §8：高于 bulk-bar 5、低于同步面板 60 与遮罩 100）。
- 摘要提取纯函数 `extractPreviewText(body, maxChars?)`：剥离顺序 = 代码围栏整段 → 图片语法（含媒体引用，整段弃）→ HTML 标签 → 链接语法（保留锚文本）→ 标题记号/引用记号/列表记号/强调记号/表格竖线 → 折叠空白 → 截断（超长加「…」）。link 类型由组件层拼 `meta.url` + 摘要；空摘要显示「暂无正文预览」。零 IPC：`Note.body` 内存即取（事实基线 4：snippet 已在用 `body.slice`）。
- 白名单：触发判定收敛为一个守卫 `previewEnabled = !bulkMode && !viewTrash`，在普通列表 `renderNoteRow`（含置顶组，共用同一渲染函数）与搜索模式行两处接线；回收站分支完全不挂 hover 处理器。搜索模式数据源 = `noteById.get(hit.id)`（内存全量 body），笔记已不存在（陈旧命中）时降级用 `hit.snippet`。

**D5 C19 字号变量链与等值验证**（详见 1.5）：

- 驱动点 = `--reader-font-size` 单变量链：token 分区内 `--reader-font-size: var(--font-size-lg)`（默认 = 15px 现状等值）+ `--reader-font-size-compact: 14px` / `--reader-font-size-large: 16px`（字面量落分区内，合法）；分区外 `html[data-font-size='compact']` / `html[data-font-size='large']` 两块仅含 var() 引用（零字面量，静态检查不破）；`.markdown-body` 的 `font-size` 由 `var(--font-size-lg)` 改引 `var(--reader-font-size)`——标题体系已是 em 相对制（h1 1.65em/h2 1.35em/h3 1.15em），根值一变全链等比，组件选择器结构零改动。
- 设置落位：`SettingsDialog` 新增「阅读」分区（form-row/radio-group 惯例），三档单选「小/标准/大」；`AppConfig.reading.fontSize` 默认 `'medium'`；App.tsx effect 写 `data-font-size` 属性（与 C14 `data-theme` 同挂载点同惯例）。
- 等值验证口径：默认（medium）下 `--reader-font-size` 解析值 = `--font-size-lg` = 15px 逐字节等值 → 阅读区渲染像素与 v0.8.0 一致（隔离手工截图比对）；P1 微调（行高 1.78→1.8、段距 0.7em→0.8em）**实施**（OQ3 授权、方向符合中文阅读习惯、em 制改动极小），若隔离手工发现回归争议，回退为两行值还原（设计预留回退口径，UNCLEAR-6）。

#### 1.4 C03 大纲目录与章节折叠（T01）

##### 1.4.1 标题提取器（`src/renderer/lib/headings.ts`，纯函数，零依赖）

```ts
export interface HeadingInfo { level: number; text: string; orderIndex: number; key: string }
export function extractHeadings(body: string): HeadingInfo[];
export function normalizeHeadingText(raw: string): string;   // 提取器与 rehype 插件共用
export function headingKey(level: number, text: string, orderIndex: number): string; // '<level>|<normText>|<orderIndex>'
```

行扫描状态机（逐行推进，口径即单测清单）：

| 状态/规则 | 判定 |
|---|---|
| 围栏开 | `^ {0,3}(`{3,}\|~{3,})` → 记录围栏字符与长度，进入围栏态；围栏内所有行跳过（含 `#` 行、Setext 下划线行） |
| 围栏闭 | 围栏态内 `^ {0,3}同字符{≥开围栏长度}` → 退出围栏态 |
| ATX | 非围栏态，`^ {0,3}(#{1,6})(\s\||$)` → 标题；文本 = 余量去首尾空白、去收尾 `#` 串（`## 标题 ##` 合法）；空文本（`#` 独占）记 `text: ''` 仍为标题 |
| Setext | 非围栏态且当前行非空、上一行为非空文本行（段落行）且下一行匹配 `^ {0,3}(=+\|-+)\s*$` → 标题（`=`→1 级、`-`→2 级）；**`-` 下划线特判**：若上上行为空行或文档首行（即 `---` 实为 thematic break 而非段落下划线）→ 不判标题 |
| 缩进代码 | 4 空格以上缩进行天然不匹配 ATX/Setext（两者均限 ≤3 前导空格），无需独立状态 |
| 行内代码 | 反引号包裹的 `#` 不在行首即不匹配 ATX；Setext 判定受「上一行为段落行 + 空行状态」约束，代码跨度内容行不会构成合法 Setext 标题（单测钉死 `` `# 示例` `` 与跨行反引号两类用例） |
| orderIndex | 按 `level + normalizeHeadingText(text)` 分组计数出现次序（0 起）；**不按文本去重合并**（OQ1 裁定） |

`normalizeHeadingText`：剥离强调记号（`**`/`*`/`__`/`_`/`~~`）、行内代码反引号、图片语法（整段弃）、链接语法（保留锚文本）、HTML 标签、标题/引用/列表记号；折叠连续空白为单空格；trim。提取器对原始行文本归一、rehype 插件对 `textContent` 归一——textContent 已是纯文本，再过同一函数幂等无害，两侧 key 天然一致。

##### 1.4.2 锚点插件（`src/renderer/lib/rehype-heading-anchors.ts`，零 import 纯 visitor）

```ts
export function rehypeHeadingAnchors(): (tree: HastRoot) => void;
```

- 手写树遍历（不引 hast-util-*，零依赖）：深度优先收集 `type === 'element' && tagName ∈ h1..h6` 节点；对每节点计算 `textContent`（递归收集 `type === 'text'` 值）→ `normalizeHeadingText` → 按 (level, text) 分组计 orderIndex → 注入属性 `data-kb-key` / `data-kb-level` / `data-kb-order`（`properties` 直写，ReactMarkdown 渲染为 DOM 属性）。
- 与提取器同口径（同函数、同文档序）→ 大纲条目 key 与 DOM 标题 key 一一对应；提取器保守漏检时 DOM 多出的 key 无大纲条目（无害），提取器多检时点击 no-op（querySelector 未命中即止）。
- 既有渲染管线零改动：`ViewerEditor` 的 `rehypePlugins` 数组在 `[rehypeRaw, rehypeCodeTables]` 后追加一项；`components` 覆盖（img/a）不受影响。

##### 1.4.3 大纲面板组件（`src/renderer/components/OutlinePanel.tsx`）

- 挂载：`ViewerEditor` 返回 Fragment——`<main className="viewer">…</main>` 之后条件渲染 `{outlineOpen && headings.length > 0 && <OutlinePanel headings={headings} />}`；ViewerEditor 是 `.app-body` 直接子元素，面板经 `.app-body { position: relative }`（既有）绝对定位：`right: var(--space-xl); top: var(--space-lg); max-height: calc(100% - 2 * var(--space-lg)); overflow-y: auto; width: var(--layout-outline-width)`（新布局 token 240px 入分区，批次 1 T03 `--layout-palette-width` 先例）；`--surface` 底 + `--border` 发丝边 + `--radius-lg` + `--shadow-lg`；z-index 45（§8 阶梯）。
- 入口按钮：`viewer-actions` 最前新增「☰ 大纲」字符按钮（零资源原则），激活态 `.btn-outline-active`（主色系，仿 `btn-pin-active` 先例）；**无标题笔记不显示按钮**（OQ1 倾向裁定采纳：`headings.length === 0` 时按钮与面板均不渲染）。
- 条目行：`padding-left: calc((var(--outline-level) - 1) * var(--space-xl))`（层级缩进，`--outline-level` 经 style 自定义属性传入，零字面量）；行内容 = 标题文本 + 折叠控件（`▾` 展开态 / `‣` 折叠态字符，按钮语义、`stopPropagation` 防触发行点击跳转）；当前阅读视点对应项 `.outline-item-active` 主色高亮（scroll spy，P1）。
- 滚动定位：点击条目 → `document.querySelector('.viewer-body [data-kb-key="…"]')` → 若目标处于隐藏区间（`findContainingCollapsedKeys` 命中）先 store 展开包含它的折叠 key → rAF 后 `scrollIntoView({ behavior, block: 'start' })`，behavior = `matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'`；配套 CSS `[data-kb-heading] { scroll-margin-top: var(--space-xl) }`（标题不贴视口顶）。
- scroll spy（P1）：`.viewer` scroll 监听 + rAF 节流；纯函数 `computeActiveHeadingIndex(tops, viewportTop, threshold)` 返回最后一个 `top ≤ viewportTop + threshold` 的标题索引（无命中 → -1 → 高亮首项）；折叠重放后重算。
- 空态：面板打开但 headings 为空 → 面板不渲染（按钮已隐藏，双保险）。

##### 1.4.4 折叠实现（DOM 级隐藏，渲染方案定夺见 1.3-D1）

- 纯函数 `computeCollapseSpans(headings, collapsedKeys): Array<{ startKey: string; stopKey: string | null }>`——对每个折叠标题（索引 i）：隐藏范围 = i+1 至下一 `level ≤ level[i]` 标题 j 之前（j 不存在 → `stopKey: null` 即至文档尾）；同名/同级/更高级边界与「折叠最后一个标题」情形单测钉死。
- `ViewerEditor` effect（`useLayoutEffect`，依赖 `[body, outlineCollapsed, headings]`）：取 `article.viewer-body` 引用 → 第一遍重置所有子元素 `style.display = ''`（确定性重放，防 React 复用节点残留）→ 第二遍按 span 从 `startKey` 对应标题元素的下一个兄弟起逐个 `display: none`，遇 `stopKey` 标题元素（或文档尾）止；非标题元素（段落/列表/原始 HTML 块）一并隐藏（属被折叠内容）。
- 折叠标题自身视觉标识：effect 同步给折叠中的标题元素写 `data-kb-collapsed` 属性，CSS `[data-kb-collapsed]::after { content: ' ‣'; color: var(--text-faint); }` + 大纲条目 ‣ 淡化（PRD「可见标识」口径）。
- 会话态与重置（OQ2 裁定：不落盘）：store 字段 `outlineOpen: boolean`（默认 false）、`outlineCollapsed: string[]`（默认 []）；`selectNote`/`clearSelection` 顺带 `outlineCollapsed: []`（所有打开路径经 selectNote 单一记录点先例同款）；watcher 正文变化（同 id）时 ViewerEditor effect 按当前 headings 修剪陈旧 key（`store.set` 过滤不在现大纲中的 key——「不保留过期折叠锚点」口径）；`.kbmeta/prefs.json` 零触碰。
- 已知边界（登记 UNCLEAR-1/2）：提取器为保守行扫描，列表项内嵌套标题（`- 项` 后接缩进 `#`）等极端语法下提取器与 remark 块结构可能分歧——key 精确解析保证「查得到就定位得了、查不到 no-op」，不产生错跳。

##### 1.4.5 命令面板增量动作（`lib/commands.ts`）

| id | label | group | when | run |
|---|---|---|---|---|
| `outline.toggle` | 切换大纲面板 | 动作 | `selected !== null && !editing` | `store.set` 翻转 `outlineOpen` |
| `outline.collapseAll` | 折叠全部章节 / 展开全部章节（label 随 `outlineCollapsed` 是否为空切换，构建时刻读取，面板每次打开重建目录先例） | 动作 | 同上且 `headings` 可非空（面板打开时无标题笔记动作仍可见但 run no-op，克制不引入 headings 依赖） | 空 → 全部 heading key 入 `outlineCollapsed`；非空 → `outlineCollapsed: []` |

#### 1.5 C19 阅读排版优化（T02）

- **配置结构**（只新增不改旧）：`shared/types.ts` 新增 `export type ReadingFontSize = 'compact' | 'medium' | 'large'` 与 `export interface ReadingConfig { fontSize: ReadingFontSize }`；`AppConfig` 增 `reading: ReadingConfig`（必选，normalize 保证补默认）；`shared/ipc.ts` `ConfigPatch` 增 `reading?: Partial<ReadingConfig>`；`main/index.ts` `defaultConfig()` 增 `reading: { fontSize: 'medium' }`；`config-store.ts` `normalizeConfig` 增 reading 段（`fontSize ∈ 三档` 白名单校验，缺失/非法回落 `defaults.reading.fontSize`）、`mergeConfigPatch` 增 `reading: { ...current.reading, ...(patch.reading ?? {}) }`；`writeConfig` 未知键保留惯例天然覆盖；`toPublicConfig` 顶层 spread 直通（无敏感字段）。**零新增 IPC 频道**（复用 config:get/set）。
- **CSS 变量链**（token 分区内新增 3 个）：`--reader-font-size: var(--font-size-lg)`（默认档 = 15px 现状精确等值）、`--reader-font-size-compact: 14px`、`--reader-font-size-large: 16px`；分区外两块 `html[data-font-size='compact'] { --reader-font-size: var(--reader-font-size-compact); }` / `html[data-font-size='large'] { … }`（medium 为分区默认值，无需块）；`.markdown-body { font-size: var(--reader-font-size) }`（唯一改动点，标题 em 体系不动）。
- **接线**：`App.tsx` effect `document.documentElement.setAttribute('data-font-size', config?.reading?.fontSize ?? 'medium')`，依赖 `[config?.reading?.fontSize]`——bootstrap 前缺省 medium 与现状一致。
- **设置页**：`SettingsDialog` 新增「阅读」分区（`settings-divider` + `sidebar-title`「阅读」惯例，落位「外观」分区之后、「通用」之前，见 1.8.4 分区顺序）：radio-group 三档「小（14px）/ 标准（15px，与当前观感一致）/ 大（16px）」+ form-hint「切换立即生效，重启后仍然有效」；`changeFontSize` 经 `applyPatch({ reading: { fontSize } })` 变更即保存。
- **P1 微调（实施）**：`.markdown-body` `line-height: 1.78 → 1.8`、`p { margin: 0.7em → 0.8em }`（OQ3 授权；em/无单位值不触静态检查字面量断言；回退口径 = 两行值还原，提交说明记录新默认观感截图比对）。
- **不变项**：`--layout-reader-width` 840px 不动、档位不联动列宽；编辑区 textarea 与列表/侧栏字号零触碰（PRD 范围外）。

#### 1.6 C20 焦点/沉浸模式（T03）

- **store**：`focusMode: boolean`（初值 false，会话态不落盘，浮层布尔惯例）；新动作 `toggleFocusMode()`：进入时 `bulkProgress === null` 则顺带 `bulkMode: false, bulkSelectedIds: []`（与 `toggleBulkMode` 关闭同语义；运行中 no-op 静默）；`startEditing()` 顺带 `focusMode: false`（互斥单向收敛，1.3-D3）。
- **布局**：`App.tsx` 根节点 `className={`app${focusMode ? ' focus-mode' : ''}`}`；CSS 单规则 `.app.focus-mode .sidebar, .app.focus-mode .item-list, .app.focus-mode .bulk-bar { display: none; }`——顶栏/状态栏保留（OQ4 裁定），阅读区 flex 占满、840px 居中天然保持；不重排组件树。
- **按钮**：`viewer-actions` 新增「⛶ 焦点」/「⛶ 退出焦点」字符按钮（激活态 `.btn-focus-active` 主色系）；编辑态下 viewer-header 整体被 MarkdownEditor 替换，按钮天然不可见（零额外逻辑即达成「编辑态按钮隐藏」）。
- **快捷键**：`shortcut-table.ts` 新增 `focus.toggle`（keys `mod+e`，label「切换焦点模式」，category「导航」，when = `selected !== null && !editing && bulkProgress === null`，run = `toggleFocusMode()`）；冲突检测开发期钉死（既有 k/o/f/s/?/Esc 无 `e`）。总开关关 → match 第 1 步静默（既有语义）。
- **Esc 分层**：`closeTopLayer` 在 tagDialog 之后、editing 之前插入 `if (s.focusMode) { store.set({ focusMode: false }); return; }`——**固定序更新为：浮层（commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector → videoSaver → exportDialog → tagDialog）→ 焦点模式 → 编辑态 → 搜索态**；`overlay.close` label 同步改「关闭浮层 / 退出焦点模式 / 退出编辑 / 清空搜索」；shortcuts.test 单测清单同步（主理人硬约束）。
- **命令面板动作**：`view.focus`「切换焦点模式」（keywords 焦点/沉浸/focus，when 同快捷键守卫，run = `toggleFocusMode()`）。
- **帮助面板（P1）**：注册表驱动自动反映 `focus.toggle` 新行；Esc 分层说明经 `overlay.close` label 更新达成（ShortcutHelpDialog 组件零改动）。

#### 1.7 C31 悬浮预览卡片（T04）

##### 1.7.1 摘要提取纯函数（`src/renderer/lib/preview-text.ts`，零依赖）

```ts
export const HOVER_DELAY_MS = 400;        // 悬停延迟（PRD ~400ms 口径常量）
export const PREVIEW_MAX_CHARS = 200;     // 摘要截断长度
export const PREVIEW_EMPTY_TEXT = '暂无正文预览';
export function extractPreviewText(body: string, maxChars = PREVIEW_MAX_CHARS): string;
```

剥离管线（顺序固定，单测逐项钉死）：① 代码围栏（```/~~~，含未闭合围栏至文档尾）整段移除；② 图片语法 `![alt](src)` 整段移除（媒体相对路径引用即图片语法，零媒体请求口径自然达成）；③ HTML 标签 `<[^>]+>` 移除（rehypeRaw 内容防泄漏标签文本）；④ 链接语法 `[锚文本](url)` 保留锚文本、`<url>` autolink 移除；⑤ 标题记号（行首 `#` 串）、引用记号（行首 `>`）、列表记号（行首 `-`/`*`/`+`/数字点）、强调记号（`*`/`_`/`~~` 成对剥离）、表格竖线（换空格）；⑥ 折叠连续空白为单空格、trim；⑦ 截断：`Array.from` 码点级切片（防代理对切断中文/emoji，fuzzy.ts 先例），超长加「…」。返回空串 → 组件层显示 `PREVIEW_EMPTY_TEXT`。

##### 1.7.2 预览卡片组件（`src/renderer/components/HoverPreviewCard.tsx`）

- 结构：`position: fixed` 卡片（`--surface` 底 + `--border` 发丝边 + `--radius-lg` + `--shadow-lg`，`max-width: 320px`，`pointer-events: none`，z-index 40）；内容 = 标题行（标题 + 类型徽标 `TYPE_LABEL` + 更新时间）+ 摘要段（`--text-dim`，最多 4 行省略）；link 类型摘要行前拼 `meta.url`（PRD 口径）。
- 定位（ItemList 计算后经 props 传入）：行 `getBoundingClientRect()` → `left = rect.right + 8`、`top = clamp(rect.top, 8, innerHeight - 估算高 - 8)`；右侧不足 `320 + 16` px 时翻转 `left = rect.left - 328`（UNCLEAR-7）。
- 零交互：卡片不响应点击（P2「点击打开」本期不做，降低误触）；`pointer-events: none` 保证行点击/既有交互零阻断。

##### 1.7.3 ItemList 接线（触发白名单与计时器）

- 守卫：`const previewEnabled = !bulkMode && !viewTrash;`——普通列表 `renderNoteRow`（置顶组共用）与搜索模式行在 `previewEnabled` 时挂 `onMouseEnter/onMouseLeave`；回收站分支完全不挂（PRD 白名单口径的代码表达）。
- 计时器：`useRef` 单计时器 + `useState<PendingPreview | null>`（本地态，不入全局 store）；enter 起 `HOVER_DELAY_MS` 定时 → 到期写 `{ note, rect }`；清理点：leave / `rowClick` 入口 / 列表容器 `onScroll` / `bulkMode` 或 `viewTrash` 变化 / 组件卸载（useEffect cleanup）。
- 数据源：普通行 = 行内 `Note`（内存全量 body）；搜索行 = `noteById.get(hit.id)`，陈旧命中（笔记已不存在）降级 `hit.snippet` 为摘要、标题用 `hit.id` 兜底文案。
- 零 IPC 断言：提取全程只读内存 `Note.body`/`meta`，无 `kbmedia://` 请求、无文件读取、无 watcher 事件（验收断言见 1.11）。

#### 1.8 C14 深色模式（T05）

##### 1.8.1 配置结构（只新增不改旧，shortcuts 段先例）

- `shared/types.ts`：`export type ThemeMode = 'light' | 'dark' | 'system'`；`export interface ThemeConfig { mode: ThemeMode }`；`AppConfig` 增 `theme: ThemeConfig`（必选）。
- `main/index.ts` `defaultConfig()` 增 `theme: { mode: 'light' }`（默认浅色 = 与现状一致）。
- `config-store.ts`：`normalizeConfig` 增 theme 段（mode 白名单校验，缺失/非法回落 `light`——旧 config 无 theme 字段行为不变）；`mergeConfigPatch` 增 `theme: { ...current.theme, ...(patch.theme ?? {}) }`；`writeConfig` 未知键保留天然覆盖；`toPublicConfig` 直通。
- `shared/ipc.ts`：`ConfigPatch` 增 `theme?: Partial<ThemeConfig>`。零新增 IPC 频道。
- 单测：旧配置（无 theme 段）补 `light` 且既有字段原样；非法值（如 `'sepia'`）回落；patch 只动 theme 不碰其余段；writeConfig 往返未知键保留。

##### 1.8.2 覆盖分区与挂载接线

- **CSS 分区位置**：`[data-theme="dark"]` 块紧随 `:root` 块之后、**「token 分区结束」标记之前**（分区边界之内）——暗色 hex/rgba 字面量落在「唯一允许字面量区域」内，tokens.test「分区外零字面量」断言零豁免开口；块内首行注释「深色模式 token 覆盖分区（C14）：仅覆盖颜色类 token，结构类（圆角/字号/间距/布局/动效/阴影）沿用浅色」。
- **挂载点**：`document.documentElement`（定夺理由见 1.3-D2）；属性恒设置 `data-theme="light" | "dark"`，light 无覆盖块完全惰性（零回归保证）。
- **App.tsx effect**（新增，与 C19 `data-font-size` 接线同区组织）：

```ts
useEffect(() => {
  const mode = config?.theme?.mode ?? 'light';
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = (): void => {
    const dark = mode === 'dark' || (mode === 'system' && mq.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  };
  apply();
  mq.addEventListener('change', apply); // 跟随系统实时监听（mode 非 system 时监听器仍在但 apply 幂等无副作用）
  return () => mq.removeEventListener('change', apply);
}, [config?.theme?.mode]);
```

- **即时生效路径**：设置单选 → `applyPatch({ theme: { mode } })` → 主进程 merge/原子写 → `store.config` 更新 → effect 重跑 → 属性重设 → 覆盖即时生效（免重启；变更即保存惯例）。
- `color-scheme: dark` 声明于暗色块内（原生滚动条/表单控件 UA 协调；PRD「本期仅 color-scheme」通道口径）。浅色侧不加 `color-scheme: light`（避免任何 UA 渲染扰动，零回归优先）。

##### 1.8.3 暗色调校基准表（独立调校，非反色；OQ6 裁定）

调校原则：画布 < 表面 < 悬浮的暗色阶梯；主色同族青绿**提亮**保暗底对比；语义色/徽标色逐一定暗值（底暗字亮）；正文 `--text` 对 `--surface` 对比度 ≥ 4.5:1（基准约 12:1）。**本表为调校基准**——具体值以隔离手工全视图走查为准（UNCLEAR-8），tokens.test 只钉「覆盖完整性」不钉具体值。

| token（浅色值） | 暗色基准值 | 说明 |
|---|---|---|
| `--bg` (#f5f6f8) | `#0f1418` | 画布最暗层 |
| `--surface` (#ffffff) | `#161c22` | 表面层 |
| `--bg-alt` (#f2f4f6) | `#1b232b` | 输入/次级底 |
| `--bg-hover` (#edf0f3) | `#222c36` | 悬停底 |
| `--border` (#e6e8ec) | `#29333d` | 发丝边 |
| `--border-strong` (#d9dde3) | `#39454f` | 强边 |
| `--text` (#24292f) | `#e4e9ee` | 正文（对 surface ≈ 12:1 ✓） |
| `--text-dim` (#667085) | `#a3adb8` | 次级文字（≈ 6.5:1 ✓） |
| `--text-faint` (#98a2b3) | `#717d89` | 弱文字（元信息级，非正文） |
| `--accent` (#0d9488) | `#2dd4bf` | 主色提亮（对 surface ≈ 8:1 ✓） |
| `--accent-strong` (#0f766e) | `#5eead4` | 主色文字态提亮 |
| `--accent-soft` (rgba .1) | `rgba(45,212,191,0.12)` | 主色浅底 |
| `--accent-softer` (#e7f6f4) | `#12352f` | 主色极浅底（暗青底） |
| `--on-accent` (#fff) | `#062a25` | 亮主色按钮上深字（保对比） |
| `--accent-deep` (#115e56) | `#14b8a6` | 按下态微暗 |
| `--accent-bright` (#2dd4bf) | `#7df0e0` | 渐变亮端提亮 |
| `--brand-gradient` | 不覆盖（var 组装自动随 accent 系） | 组合型豁免 |
| `--accent-border` (rgba .35) | `rgba(45,212,191,0.4)` | 悬停边 |
| `--accent-border-strong` (rgba .5) | `rgba(45,212,191,0.55)` | 强悬停边 |
| `--accent-strong-border` (rgba .35) | `rgba(94,234,212,0.35)` | tab 下边线 |
| `--accent-ring` (rgba .22) | `rgba(45,212,191,0.25)` | 选中内描边 |
| `--accent-selection` (rgba .18) | `rgba(45,212,191,0.3)` | ::selection |
| `--accent-pulse` (rgba .12) | `rgba(45,212,191,0.18)` | pulse 关键帧末 |
| `--sheen` (rgba(255,255,255,.35)) | `rgba(255,255,255,0.06)` | 顶栏高光压暗（防刺眼） |
| `--danger` (#e5484d) | `#f16a6e` | 暗底提亮 |
| `--danger-soft` (rgba .08) | `rgba(241,106,110,0.12)` | |
| `--danger-border` / `-strong` (rgba .35/.5) | `rgba(241,106,110,0.4)` / `0.55` | |
| `--danger-ring` (rgba .14) | `rgba(241,106,110,0.2)` | |
| `--ok` (#2f9e63) | `#4cc47f` | |
| `--ok-ring` (rgba .18) | `rgba(76,196,127,0.22)` | |
| `--mark` (#ffe9a8) / `--mark-text` (#6b4e00) | `#57450b` / `#ffe9a8` | 高亮反相：暗琥珀底 + 亮黄字 |
| `--warn` (#d97706) | `#f5a524` | |
| `--warn-ring` (rgba .16) / `--warn-border` (rgba .4) | `rgba(245,165,36,0.2)` / `0.45` | |
| `--warn-bg` (#fdf6e8) / `--warn-fg` (#92600a) | `#32270d` / `#fcd34d` | 警示框反相 |
| `--warn-badge-bg` / `-fg` (#fdf0d5/#b45309) | `#32270d` / `#fbbf24` | 徽标反相 |
| `--badge-note-bg` (#e6f6f3) | `#12352f` | 字色随 `--accent-strong` 自动提亮 |
| `--badge-link-bg` / `-fg` (#e3f1fd/#0b6bcb) | `#0f2a44` / `#7cc0f7` | |
| `--badge-video-bg` / `-fg` (#fdf0d5/#b45309) | `#32270d` / `#fbbf24` | |
| `--badge-music-bg` / `-fg` (#fde8f0/#be185d) | `#3a1530` / `#f7a8c9` | |
| `--code-bg` (#f8fafc) / `--code-fg` (#475467) / `--code-fg-strong` (#364154) | `#10161c` / `#b8c2cc` / `#dde4ea` | |
| `--quote-bg` (#f4faf9) | `#132420` | 暗青调引用底 |
| `--input-bg` (#fbfcfd) | `#10161c` | |
| `--scrollbar-thumb` / `-hover` (#cfd6dd/#b6bfc9) | `#39454f` / `#4a5764` | |
| `--mask-bg` (rgba .42) | `rgba(0,0,0,0.6)` | 遮罩加深 |

不覆盖（结构类豁免，块内注释登记）：圆角/字号/间距/布局/动效全家族、`--shadow-*`（暗底上阴影感知弱，沿用）、`--ring`（var 组装自动随）、`--brand-gradient`（同上）、`--font-mono`。媒体元素（markdown-body 内 img/video）暗色不特殊处理（P1 口径：原生控件不随主题可接受；图片降 brightness 留 P2 不承诺）。

##### 1.8.4 设置页「外观」分区与分区顺序

- `SettingsDialog` 新增「外观」分区（`settings-divider` + `sidebar-title`「外观」惯例）：radio-group 三态「浅色 / 深色 / 跟随系统」+ form-hint「切换立即生效，无需重启」；`changeTheme(mode)` 经 `applyPatch({ theme: { mode } })` 变更即保存。顶栏快捷入口本期不做（P2 不承诺）。
- 分区顺序（新分区落位）：根目录/媒体布局 → **外观** → **阅读** → 通用（快捷键）→ 思源笔记同步 → MCP → 存储体检（既有顺序不动，新分区插在其一之前）。

#### 1.9 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | C03/C31 纯渲染层（内存 body 提取）；C19/C14 只写 userData/config.json；C20 纯状态；prefs/同步/MCP/codec 全零触碰 | T04 单测：提取前后 fixture 库 `notes/*.md` 字节 hash 不变；隔离手工 DevTools 确认 hover 零媒体请求 |
| 浅色默认像素级零回归 | C19 默认档 var 等值链（`--reader-font-size` = `var(--font-size-lg)`）；C14 light 属性惰性（无覆盖块）；token 分区浅色值一律不动 | 迭代 2/5 隔离手工：默认档阅读区与 v0.8.0 截图一致；默认浅色全视图逐屏比对 |
| 组件选择器零改动（C14） | 暗色只落 `[data-theme="dark"]` token 覆盖块 + 根属性接线 + 设置分区 | 迭代 5 diff 审查：组件 CSS 选择器与 TSX 零改动（除上述三处） |
| 用户既有设置 | reading/theme 两段只增不改（normalize 补默认、merge 只合并新段、writeConfig 未知键保留） | config-store.test 新用例 + 既有测试不改且通过；旧 config 升级后既有设置逐项不变 |
| watcher 实时刷新 | 机制零改动；C03 大纲随 `selected.body` 变化重算（useMemo）+ 陈旧折叠 key 修剪 | 手工：外部改正文后大纲实时跟随、折叠态按口径处理 |
| 既有快捷键行为 | `mod+e` 新增无冲突；Esc 分层仅插入焦点层（既有层相对序不变）；浮层零新增本地 Esc 监听约定保持 | shortcuts.test 增量断言 + 既有断言不改且通过 |
| 测试基线 | 既有全量用例不回归；新增测试只增不改既有断言（config-store/tokens/shortcuts 测试为增量扩展） | 每迭代 `npm test` 全量绿 |

#### 1.10 框架与库选型及理由

- **零新增依赖**（硬约束）：标题提取/摘要剥离/折叠区间计算全部手写纯函数（口径需精确可控且可单测）；rehype 锚点插件为零 import 的手写树遍历 visitor（不引 hast-util-*，react-markdown 管线原生支持函数插件）；主题检测用浏览器原生 `matchMedia`（零依赖）；无状态管理库、无图标库（☰/⛶/▾/‣/★ 字符图标延续零资源原则）。
- 落位理由：渲染层纯逻辑进 `src/renderer/lib/`（headings/preview-text/rehype-heading-anchors，先例 rehype-code-tables/fuzzy）；vitest 默认 node 环境收集 `src/**/*.test.ts`（已核实无配置 restricting）——lib 测试无需 jsdom；DOM 交互（折叠重放/scroll spy/定位）留在组件层不强行纯函数化（可测部分已抽纯函数：computeCollapseSpans/computeActiveHeadingIndex/extractPreviewText）。
- 不选 remark-parse 做提取：虽为 react-markdown 传递依赖，但「零新增」按直接依赖口径从严；行扫描状态机口径完全自主、单测可钉死，且提取器本就设计为保守容错（key 解析兜底）。

#### 1.11 测试设计（vitest，逐迭代成表）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `lib/__tests__/headings.test.ts`（新增） | ATX 1–6 级识别与层级；Setext `=`/`-`；`---` 前为空行/文档首 → thematic break 不判标题；围栏 ``` 与 ~~~ 内 `#` 行/Setext 下划线排除（含开闭长度与字符不匹配情形）；4 空格缩进代码不提取；`` `# 示例` `` 行内代码不提取；同名标题 orderIndex 递增不合并；空正文/纯文本/无标题 → `[]`；`normalizeHeadingText` 剥强调/行内代码/链接保留锚文本/折叠空白；`headingKey` 格式；`computeCollapseSpans`：折叠 H2 隐藏至下一 H1/H2、无下一标题至尾、同名标题边界、多折叠并存；`findContainingCollapsedKeys`：目标在折叠区间内命中/不在则空；`computeActiveHeadingIndex` 阈值语义 |
| T02 `main/__tests__/config-store.test.ts`（增量） | 旧配置无 reading 段 → 补 `{fontSize:'medium'}` 且既有字段原样；非法档位（如 `'huge'`）回落；patch 仅动 reading 不碰 shortcuts/theme/siyuan；writeConfig 往返未知键保留；`toPublicConfig` 直通 reading |
| T03 `lib/__tests__/shortcuts.test.ts`（增量） | `mod+e` 注册无冲突（全表注册断言）；`focus.toggle` when 守卫（无选中/编辑态/批量运行中 → 不响应）；Esc 分层新序断言：浮层开先关浮层、无浮层有焦点先退焦点、再按退编辑、再按清搜索；`overlay.close` label 含焦点层文案 |
| T04 `lib/__tests__/preview-text.test.ts`（新增） | 图片语法剥离（含媒体路径）；链接保留锚文本；围栏代码整段移除（未闭合围栏至尾）；HTML 标签剥离；标题/引用/列表/强调记号剥离；表格竖线处理；空白折叠；200 字符截断 + 「…」（码点级，emoji/中文不切断）；空正文 → 空串（组件层 PREVIEW_EMPTY_TEXT）；**零侵入断言**：对 fixtures 库 body 提取前后 `notes/*.md` 字节 hash 不变 |
| T05 `main/__tests__/config-store.test.ts`（增量）+ `styles/__tests__/tokens.test.ts`（增量） | theme 段缺失/非法回落 `light`、旧配置行为不变断言、patch 合并、未知键保留；**暗色覆盖完整性**：显式 COLOR_TOKENS 名单（1.8.3 表除组合型/结构型豁免项）在 `[data-theme="dark"]` 块内全部有覆盖定义（防漏调校）；暗色块位于分区边界之内（分区外仍零字面量断言不变）；`color-scheme: dark` 在暗色块内 |
| 既有回归（全批次） | note-service/storage/siyuan 全部/mcp/bulk/prefs/config-store/shortcuts/fuzzy/ipc-contract 既有测试不改且通过；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、思源同步全部文件、MCP 全部文件、`src/core/*`（本批零 core 改动）、`src/main/ipc-handlers.ts`、`src/preload/index.ts`、`src/shared/ipc.ts` 的频道常量区（仅 ConfigPatch 类型增量）、`src/core/prefs-service.ts`（prefs 结构零变更，OQ2 裁定）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                       [修改][T02] ReadingFontSize / ReadingConfig + AppConfig.reading
    │   │                                  [修改][T05] ThemeMode / ThemeConfig + AppConfig.theme
    │   └── ipc.ts                         [修改][T02] ConfigPatch.reading
    │                                      [修改][T05] ConfigPatch.theme
    ├── main/
    │   ├── config-store.ts                [修改][T02] normalize/merge 增 reading 段
    │   │                                  [修改][T05] normalize/merge 增 theme 段
    │   ├── index.ts                       [修改][T02] defaultConfig 增 reading 段
    │   │                                  [修改][T05] defaultConfig 增 theme 段
    │   └── __tests__/
    │       └── config-store.test.ts       [修改][T02][T05] reading/theme 段用例（增量）
    └── renderer/
        ├── App.tsx                        [修改][T02] data-font-size 属性接线 effect
        │                                  [修改][T03] 根类名 focus-mode 接线
        │                                  [修改][T05] data-theme 属性接线 + matchMedia 监听 effect
        ├── state/
        │   └── store.ts                   [修改][T01] outlineOpen / outlineCollapsed + selectNote/clearSelection 重置折叠
        │                                  [修改][T03] focusMode + toggleFocusMode + startEditing 互斥
        ├── lib/
        │   ├── headings.ts                [新增][T01] 提取器 + key/归一化 + 折叠区间/包含判定/scroll spy 纯函数
        │   ├── rehype-heading-anchors.ts  [新增][T01] 标题锚点注入插件（零 import visitor）
        │   ├── preview-text.ts            [新增][T04] 摘要剥离纯函数 + 三常量
        │   ├── shortcut-table.ts          [修改][T03] focus.toggle 注册 + closeTopLayer 焦点层插入 + label 更新
        │   ├── commands.ts                [修改][T01] outline.toggle / outline.collapseAll 动作
        │   │                                  [修改][T03] view.focus 动作
        │   └── __tests__/
        │       ├── headings.test.ts       [新增][T01] 提取/归一化/key/折叠区间/包含判定/spy
        │       ├── preview-text.test.ts   [新增][T04] 剥离管线/截断/零侵入断言
        │       └── shortcuts.test.ts      [修改][T03] mod+e 无冲突 + Esc 新层序断言
        ├── components/
        │   ├── ViewerEditor.tsx           [修改][T01] rehype 插件接线 + article ref + 折叠 useLayoutEffect
        │   │                                  + 大纲按钮 + headings useMemo + 陈旧 key 修剪 + Fragment 挂面板
        │   │                                  [修改][T03] 焦点按钮
        │   ├── OutlinePanel.tsx           [新增][T01] 大纲悬浮面板（条目/折叠控件/跳转/scroll spy）
        │   ├── HoverPreviewCard.tsx       [新增][T04] 悬浮预览卡片
        │   ├── ItemList.tsx               [修改][T04] hover 接线（白名单守卫 + 计时器 + 定位计算）
        │   └── SettingsDialog.tsx         [修改][T02] 「阅读」分区（三档单选）
        │                                      [修改][T05] 「外观」分区（三态单选）
        └── styles/
            ├── global.css                 [修改][T01] 大纲面板/折叠标识样式（全 token）+ --layout-outline-width
            │                                      [修改][T02] --reader-font-size 变量链 + data-font-size 块 + 微调
            │                                      [修改][T03] .app.focus-mode 布局规则
            │                                      [修改][T04] 预览卡片样式（全 token）
            │                                      [修改][T05] [data-theme="dark"] 覆盖分区（分区边界内）
            └── __tests__/
                └── tokens.test.ts         [修改][T05] 暗色覆盖完整性断言（COLOR_TOKENS 名单）
```

合计：**新增 7 个文件**（3 个 lib 模块 + 2 个组件 + 2 个测试文件）、**修改 15 个文件**（去重后）。零新增依赖；零新增 IPC 频道；零 core/preload/ipc-handlers 改动。

---

### 3. 数据结构与接口

> 完整类图见同目录 `class-diagram.mermaid`。类型注解以实际代码签名为准；`«模块»` 表示纯函数模块（无实例状态），`«组件»` 表示 React 组件。

```mermaid
classDiagram
    direction LR

    %% ========== C03 大纲与折叠（T01） ==========
    class HeadingInfo {
        +number level
        +string text
        +number orderIndex
        +string key
    }
    class HeadingsModule {
        <<模块 lib/headings.ts>>
        +extractHeadings(body: string) HeadingInfo[]
        +normalizeHeadingText(raw: string) string
        +headingKey(level, text, orderIndex) string
        +computeCollapseSpans(headings, collapsedKeys) CollapseSpan[]
        +findContainingCollapsedKeys(targetKey, collapsedKeys, headings) string[]
        +computeActiveHeadingIndex(tops, viewportTop, threshold) number
    }
    class RehypeAnchorsModule {
        <<模块 lib/rehype-heading-anchors.ts>>
        +rehypeHeadingAnchors() Function
    }
    class CollapseSpan {
        +string startKey
        +string stopKey
    }
    class OutlinePanel {
        <<组件>>
        -number activeIndex
        +jumpTo(key: string) void
    }
    HeadingsModule ..> HeadingInfo : 产出
    RehypeAnchorsModule ..> HeadingsModule : 共用 normalizeHeadingText/headingKey
    OutlinePanel ..> HeadingsModule : spy/包含判定
    OutlinePanel ..> HeadingInfo : 条目渲染

    %% ========== C19/C14 配置增量（T02/T05） ==========
    class ReadingConfig {
        +ReadingFontSize fontSize
    }
    class ThemeConfig {
        +ThemeMode mode
    }
    class AppConfigDelta {
        <<AppConfig 增量字段>>
        +ReadingConfig reading
        +ThemeConfig theme
    }

    %% ========== C20 焦点模式（T03） ==========
    class FocusModeSlice {
        <<store.ts 增量>>
        +boolean focusMode
        +toggleFocusMode() void
    }

    %% ========== C31 悬浮预览（T04） ==========
    class PreviewTextModule {
        <<模块 lib/preview-text.ts>>
        +extractPreviewText(body, maxChars) string
        +HOVER_DELAY_MS number
        +PREVIEW_MAX_CHARS number
        +PREVIEW_EMPTY_TEXT string
    }
    class HoverPreviewCard {
        <<组件>>
        +left number
        +top number
        +title string
        +summary string
    }
    class AppStateSlice2 {
        <<store.ts 增量字段>>
        +boolean outlineOpen
        +string[] outlineCollapsed
        +boolean focusMode
    }
    OutlinePanel ..> AppStateSlice2 : 订阅 outlineOpen/outlineCollapsed
    HoverPreviewCard ..> PreviewTextModule : 摘要常量与文案
```

关键接口补充说明：

- `headingKey` 为大纲条目、DOM 属性（`data-kb-key`）、折叠状态、点击定位四处的**单一事实源**；`computeCollapseSpans` 返回的 span 以标题索引对表达（`startKey` = 折叠标题、`stopKey` = 下一同级/更高级标题或 null），DOM effect 据此兄弟序行走。
- `extractPreviewText` 为码点级操作（`Array.from`），截断加「…」；link 类型 url 拼接与空文案判定在组件层（保持纯函数只负责 body → 文本）。
- `AppState` 增量字段全部沿用既有惯例：布尔字段（浮层/模式先例）、字符串数组经 `set()` 浅合并整体替换（`bulkSelectedIds` 先例）；三者均会话态不落盘（`exportLastDir` 先例注释同款登记）。
- config 增量：`reading`/`theme` 两段均「必选字段 + normalizeConfig 保证补默认」；`AppConfigPublic` 经顶层 spread 自动透出（无敏感字段）。

---

### 4. 程序调用流程

> 主干时序（大纲提取与锚点渲染 → 大纲点击定位与折叠 → hover 预览零 IPC → 主题/字号配置即时生效）见同目录 `sequence-diagram.mermaid`。以下按关键操作给出要点。

**流程一：大纲提取 → 锚点渲染 → 点击定位/折叠（T01）**

1. `selectNote` → `selected.body` 入 store → `ViewerEditor` `useMemo` 调 `extractHeadings(body)` 得 `HeadingInfo[]`（含 key）→ 面板条目与折叠状态共用。
2. ReactMarkdown 渲染：`rehypeHeadingAnchors` visitor 按文档序为每个 h1–h6 注入 `data-kb-key`（与提取器同口径）→ DOM 标题带 key 属性。
3. 点击大纲条目 → `findContainingCollapsedKeys` 命中则先展开（store.set 修剪 `outlineCollapsed`）→ rAF 后 `querySelector('[data-kb-key]')` → `scrollIntoView`（reduced-motion 降 auto）。
4. 点 ‣ 折叠 → `outlineCollapsed` 增 key → `useLayoutEffect` 重放：重置全部子元素 display → `computeCollapseSpans` → 兄弟序隐藏至 stop 标题（或文档尾）→ 折叠中标题写 `data-kb-collapsed`（‣ 标识）。
5. watcher 正文变化 → `selected` 更新 → headings 重算 → 陈旧 key 修剪 effect → 大纲实时跟随、折叠态按现大纲收敛。

**流程二：焦点模式进入/退出（T03）**

1. 入口三路：viewer-actions 按钮 / Ctrl/Cmd+E（注册表 match：总开关 → 查表 → 浮层只放行 Esc → 输入态 → when 守卫）/ 命令面板 `view.focus` → `toggleFocusMode()`。
2. 进入：`bulkProgress === null` 时顺带清批量态 → `focusMode: true` → App 根类名 `focus-mode` → CSS 隐藏侧栏/列表/批量栏 → 阅读区 flex 占满、840px 居中。
3. 退出三路：按钮再点 / Esc（closeTopLayer 焦点层，浮层之后编辑态之前）/ 进入编辑态自动清（startEditing）。

**流程三：hover 预览（T04，零 IPC 边界）**

1. 行 `onMouseEnter`（`!bulkMode && !viewTrash` 守卫内）→ 400ms 计时器 → 到期以行 rect + `extractPreviewText(note.body)` 写本地 state → `HoverPreviewCard` fixed 定位渲染（右侧/翻转、pointer-events none、z-index 40）。
2. leave / 行点击 / 列表滚动 / 守卫态变化 / 卸载 → 清计时器 + 清卡片。全程无 `kb.*` 调用、无 `kbmedia://` 请求、无文件写入。

**流程四：主题与字号配置即时生效（T02/T05 收尾链路）**

1. 设置页单选 → `applyPatch({ theme | reading })` → `config:set` → normalize/merge（只动新段）→ 原子写 userData/config.json（旧配置缺段补默认）→ 渲染层 `config` 更新 → App effect 重跑 → `document.documentElement` 属性（`data-theme` / `data-font-size`）重设 → CSS 覆盖/变量链即时生效。
2. `data-theme` 链路追加：mode='system' 时 `matchMedia('(prefers-color-scheme: dark)')` 的 `change` 事件驱动同一 apply 函数实时跟随系统明暗。

---

### 5. Anything UNCLEAR（含所做假设）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明。

1. **提取器与 remark 解析的保守分歧**：行扫描提取器对极端语法（列表项内嵌套标题、Setext 紧邻列表）可能与 remark 块结构分歧。已按「key 精确解析 + 未命中 no-op」兜底——大纲是尽力而为的目录，不产生错跳。**假设**：该容错口径可接受；若要求完全一致需引 remark-parse（违反零新增从严口径）。
2. **「折叠全部章节」语义**：按字面 = 全部标题 key 入折叠集，多级文档会一次隐藏大量内容（可逐条 ‣ 展开，语义与语雀/思源通行口径一致）。**假设**：字面执行；若主理人嫌激进，改为仅折叠最高层级一行改定。
3. **焦点模式与批量任务运行中并存**：`bulkProgress !== null` 时 Ctrl+E/按钮 no-op 静默（when 守卫 + 动作内守卫）；运行结束后用户可再进焦点。**假设**：静默优先于提示（批量运行通常数秒级瞬态）。
4. **大纲点击自动展开包含目标的上游折叠节**：PRD 未规定折叠章节内标题的跳转行为。**假设**：先展开再定位（用户点击即意图到达，语雀同款）；若要求「隐藏目标不可跳」则删除 findContainingCollapsedKeys 调用一行。
5. **scroll spy 选滚动监听而非 IntersectionObserver**：折叠隐藏使 IO rootMargin 语义复杂化，滚动监听 + 纯函数判定确定性更强。**假设**：P1 实现方式裁量权在架构师（PRD 明写「S2 定夺」）。
6. **C19 P1 微调实施**（行高 1.8/段距 0.8em）：OQ3 授权且方向明确，本设计选择实施；默认档观感成为新默认，隔离手工须记录截图比对。**假设**：若手工发现任何回归争议，两行值还原回退（1.78/0.7em），不影响其余交付。
7. **hover 卡片右侧空间不足翻转至行左侧**：窄窗下可能覆盖侧栏区（hover 瞬态、pointer-events none 不阻断交互）。**假设**：翻转优于裁切；焦点模式下侧栏已隐藏无此问题。
8. **暗色基准表为调校起点而非终值**：对比度计算基于 sRGB 相对亮度估算，最终以隔离手工全视图走查为准；tokens.test 只钉覆盖完整性不钉值。**假设**：S4 实施可在基准表 ±微调，不许改 token 名与覆盖名单。
9. **`outline.collapseAll` 动作在无标题笔记上可见但 no-op**：动作目录 when 谓词不依赖 headings（避免 commands.ts 引入正文解析）。**假设**：可见性从简、行为保守可接受。
10. **`data-theme` 恒设置（含 light 值）**：light 无覆盖块完全惰性，等价于不设置；恒设置使状态可观测（DevTools 一目了然）。**假设**：零回归口径不受影响。
11. **搜索模式陈旧命中的预览降级**（note 不存在时用 `hit.snippet` + id 兜底标题）：PRD 未规定。**假设**：降级优于空白卡。
12. **macOS `Cmd+E` 与系统/应用默认绑定冲突未实测**（开发环境 win32；Electron 默认菜单未绑定 Cmd+E，已核实代码未定制菜单）。**假设**：无冲突；列入 mac 手工验证项。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- react-markdown 9 + remark-gfm 4 + rehype-raw 7 + remark-frontmatter 5：既有渲染管线
  （rehype 函数插件为管线原生扩展点，零新增包）
- window.matchMedia / scrollIntoView / getBoundingClientRect / IntersectionObserver 不用：浏览器原生 API
- vitest：全量测试（node 环境默认收集 src/**/*.test.ts，已核实无配置 restricting）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写纯函数替代方案（零依赖原则）：
- 标题提取（headings.ts）：行扫描状态机，不引 remark-parse（从严执行零新增口径）
- rehype 锚点插件（rehype-heading-anchors.ts）：手写树遍历 visitor，不引 hast-util-*
- 摘要剥离（preview-text.ts）：正则管线 + 码点截断，不引 markdown 转文本库
- 暗色覆盖完整性检查（tokens.test.ts 增量）：fs + 正则源码断言（批次 1 先例同款）
```

### 7. 任务列表（按依赖排序，共 5 个 = 5 个迭代 = 5 次提交）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority |
|---------|------|:--:|:--:|--------------|----------|
| T01 | C03 大纲目录与章节折叠：提取器 + 锚点插件 + 大纲面板 + DOM 级折叠 + 面板动作 | 1 | 8 | 无 | P0 |
| T02 | C19 阅读排版优化：reading 配置段 + 字号变量链 + 设置分区 + P1 微调 | 2 | 8 | 无 | P0 |
| T03 | C20 焦点/沉浸模式：focusMode 状态 + 根类名布局 + Ctrl+E + Esc 焦点层 + 互斥 + 面板动作 | 3 | 7 | 无 | P0 |
| T04 | C31 悬浮预览卡片：摘要纯函数 + 卡片组件 + ItemList hover 接线（白名单/计时/定位） | 4 | 5 | 无 | P0 |
| T05 | C14 深色模式：theme 配置段 + data-theme 接线 + matchMedia 跟随 + 暗色 token 覆盖分区 + 覆盖完整性测试 | 5 | 9 | 无（依赖批次 1 token 地基，已交付） | P0 |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入该行，合计与 §2 去重总数有交叉，以清单为准）。五任务相互独立（不同特性面），仅提交顺序即迭代顺序（PRD 施工顺序）；每任务文件数均 ≥3，无一文件一任务伪分解。

**T01 · C03 大纲目录与章节折叠（迭代 1）**

- 新增：`src/renderer/lib/headings.ts`、`src/renderer/lib/rehype-heading-anchors.ts`、`src/renderer/components/OutlinePanel.tsx`、`src/renderer/lib/__tests__/headings.test.ts`
- 修改：`src/renderer/components/ViewerEditor.tsx`（插件接线/article ref/折叠 effect/大纲按钮/Fragment 挂面板/陈旧 key 修剪）、`src/renderer/state/store.ts`（outlineOpen/outlineCollapsed + 重置）、`src/renderer/lib/commands.ts`（outline.toggle/outline.collapseAll）、`src/renderer/styles/global.css`（面板/折叠样式 + `--layout-outline-width` + scroll-margin，全 token）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；headings.test 覆盖 1.11 表 T01 行全部用例（ATX/Setext/围栏排除/缩进代码/行内代码/orderIndex/空态/归一化/折叠区间/包含判定/spy）；
  2. 隔离手工（提交说明列明）：多级标题长文大纲缩进正确、点击跳转定位准确（含折叠章节先展开再跳）；折叠隐藏范围恰为「至下一同级/更高级标题」；切换笔记大纲重建、折叠态重置；watcher 改正文后大纲实时跟随且无过期折叠锚点；`prefers-reduced-motion` 下跳转无平滑动画；无标题笔记不显示大纲入口；大纲开关前后笔记 `.md` 文件 hash 不变；
  3. 命令面板增量动作可用（切换大纲/折叠展开全部，label 随状态切换）；
  4. 走查：面板为悬浮层不挤压 840px 阅读列；z-index 低于一切浮层与遮罩；浮层组件零新增本地 Esc 监听约定保持。

**T02 · C19 阅读排版优化（迭代 2）**

- 修改：`src/shared/types.ts`（ReadingConfig）、`src/shared/ipc.ts`（ConfigPatch.reading）、`src/main/config-store.ts`（normalize/merge）、`src/main/index.ts`（defaultConfig）、`src/main/__tests__/config-store.test.ts`（增量用例）、`src/renderer/components/SettingsDialog.tsx`（「阅读」分区）、`src/renderer/App.tsx`（data-font-size 接线）、`src/renderer/styles/global.css`（变量链 + data-font-size 块 + `.markdown-body` font-size 改引 + P1 微调）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；config-store 用例：旧配置（无 reading 段）补 `medium` 且既有字段原样、非法值回落、patch 合并、未知键保留回归；
  2. **等值验证（零回归口径）**：默认（标准档）下 `--reader-font-size` 解析值 = 15px（= `--font-size-lg`），隔离手工截图与 v0.8.0 阅读区一致；实施 P1 微调则记录新默认观感（行高 1.8/段距 0.8em）比对；
  3. 隔离手工：三档切换即时生效、标题/正文 em 比例协调、重启后记忆；设置页旧有各段（根目录/媒体布局/快捷键/思源/MCP/存储）显示与保存不受影响；
  4. tokens.test 既有断言全过（`html[data-font-size]` 块零字面量、分区内新 token 定义合法）。

**T03 · C20 焦点/沉浸模式（迭代 3）**

- 修改：`src/renderer/state/store.ts`（focusMode/toggleFocusMode/startEditing 互斥）、`src/renderer/App.tsx`（根类名）、`src/renderer/lib/shortcut-table.ts`（focus.toggle + closeTopLayer 焦点层 + overlay.close label）、`src/renderer/lib/commands.ts`（view.focus）、`src/renderer/components/ViewerEditor.tsx`（焦点按钮）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量断言）、`src/renderer/styles/global.css`（focus-mode 规则）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；shortcuts 测试增量：`mod+e` 全表注册无冲突、when 守卫三条件、**Esc 新层序断言（浮层 → 焦点 → 编辑态 → 搜索态）**——设计文档固定序表（§8）与单测清单同步更新（主理人硬约束）；
  2. 隔离手工：进入焦点后侧栏与列表消失、阅读区全宽 840px 居中、顶栏状态栏保留；按钮/Esc/Ctrl+E 三种退出路径有效；编辑态下焦点按钮不可见（header 被编辑器替换）且 Ctrl+E 不生效、进入编辑自动退焦点；快捷键总开关关闭后 Ctrl+E 静默失效；浮层打开时 Esc 仍先关浮层；批量运行中 Ctrl+E/按钮 no-op；进入焦点顺带退出批量管理（无运行任务时）；
  3. `?` 帮助面板自动列出「切换焦点模式」行、overlay.close 文案含焦点层；命令面板「切换焦点模式」动作可用；
  4. 焦点模式不落盘：重启后回三栏。

**T04 · C31 悬浮预览卡片（迭代 4）**

- 新增：`src/renderer/lib/preview-text.ts`、`src/renderer/lib/__tests__/preview-text.test.ts`、`src/renderer/components/HoverPreviewCard.tsx`
- 修改：`src/renderer/components/ItemList.tsx`（hover 接线：白名单守卫/计时器四清理点/定位计算）、`src/renderer/styles/global.css`（卡片样式，全 token）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；preview-text 测试覆盖 1.11 表 T04 行全部用例（剥离管线各步/截断码点级/空正文/零侵入 hash 断言）；
  2. 隔离手工：普通列表（含置顶组）与搜索结果行 hover ~400ms 出卡；移出/行点击/列表滚动即隐；批量模式与回收站不触发；DevTools 网络面板确认 hover 全程零 `kbmedia://`/媒体请求；悬停前后笔记文件 hash 不变；卡片不阻断行点击（hover 期间点击行仍进阅读区）；窄窗右侧不足时卡片翻转；z-index 低于所有浮层与遮罩（DevTools 层叠验证）；
  3. link 类型卡片显示 url + 摘要；空正文显示「暂无正文预览」；
  4. 走查：卡片 pointer-events none、样式复用 `--shadow-lg`/`--radius-lg`/`--surface`/发丝边。

**T05 · C14 深色模式（迭代 5）**

- 修改：`src/shared/types.ts`（ThemeConfig）、`src/shared/ipc.ts`（ConfigPatch.theme）、`src/main/config-store.ts`（normalize/merge）、`src/main/index.ts`（defaultConfig）、`src/main/__tests__/config-store.test.ts`（增量用例）、`src/renderer/components/SettingsDialog.tsx`（「外观」分区）、`src/renderer/App.tsx`（data-theme 接线 + matchMedia）、`src/renderer/styles/global.css`（`[data-theme="dark"]` 覆盖分区，分区边界内）、`src/renderer/styles/__tests__/tokens.test.ts`（暗色覆盖完整性断言）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；config-store 用例：theme 段缺失/非法回落 `light`、旧配置行为不变断言、patch 合并、未知键保留；tokens.test 增量：COLOR_TOKENS 名单在暗色块全覆盖（防漏调校）、暗色块位于分区边界内、分区外仍零字面量、`color-scheme: dark` 在块内；
  2. **浅色零回归**：默认浅色下全部视图与 v0.8.0 像素级一致（隔离手工逐屏截图比对：顶栏/侧栏/列表/置顶组/阅读/编辑/设置/同步面板/命令面板/快速切换器/快捷键帮助/回收站/批量操作栏/导出对话框/预览卡片/焦点模式/各类徽标与语义色）；
  3. 隔离手工：三态切换即时生效免重启；「跟随系统」下改系统主题应用实时跟随；暗色全视图走查——无对比度崩坏（正文 ≥ 4.5:1）、无漏调校的亮色残留（白字按钮/sheen 高光/遮罩/滚动条/代码底/引用底/输入底逐项）；
  4. **组件零改动红线 diff 审查**：除根属性接线（App.tsx effect）、外观分区（SettingsDialog）、token 覆盖分区（global.css）外，组件 CSS 选择器与 TSX 改动为零；
  5. 旧 config（无 theme 字段）升级后行为与 v0.8.0 完全一致（默认浅色）。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/renderer/lib/ 纯函数模块（headings/preview-text/rehype-heading-anchors）：零 DOM、零 store、
  零 electron 依赖（node 可单测）；rehype 插件零 import（手写 visitor），只依赖 headings 的
  normalizeHeadingText/headingKey（同层纯函数互引允许）
- 组件可 import store/lib；commands.ts/shortcut-table.ts 允许 import store（动作绑定层），
  不得 import 组件；本批零 core/main 服务改动、零新增 IPC 频道

标题 key 单一事实源（C03）
- headingKey = '<level>|<normalizeHeadingText(text)>|<orderIndex>'；提取器、rehype 插件、
  大纲条目、折叠状态、点击定位五处共用同一函数，禁止各自拼 key
- 同名标题按 orderIndex 区分不合并（OQ1）；折叠语义 = 隐藏「该标题起至下一个同级或更高级
  标题止」的全部内容；折叠态会话不落盘，selectNote/clearSelection 重置，watcher 正文变化
  修剪陈旧 key

Esc 分层固定序（本批更新，shortcuts.test 单测清单同步钉死）
- 浮层（commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector
  → videoSaver → exportDialog（closeExportDialog 锁定语义）→ tagDialog（closeTagDialog
  锁定语义））→ 焦点模式（T03 插入）→ 编辑态 → 搜索态
- 浮层组件禁止自建 window 级 Esc 监听（批次 1 约定延续）；焦点模式不进 overlayOpen 口径

会话态与状态（C03/C20）
- outlineOpen/outlineCollapsed/focusMode 均 store 布尔/数组字段、不落盘（exportLastDir 先例注释登记）；
- 互斥收敛：startEditing 自动清 focusMode；toggleFocusMode 进入时清批量态（bulkProgress 运行中除外）；
  focus.toggle when = 有选中 && 非编辑态 && 无批量任务运行

配置与 IPC（C19/C14）
- reading/theme 两段只增不改：normalizeConfig 白名单校验补默认（medium/light）、
  mergeConfigPatch 按字段合并、writeConfig 未知键保留惯例天然覆盖、toPublicConfig 直通；
  defaultConfig（main/index.ts）同步补两段
- 零新增 IPC 频道：两段均走既有 config:get/config:set；ipc-contract 测试无需增量

样式与换肤（C14 红线 + token 纪律）
- 组件选择器零改动红线：暗色实现只允许 [data-theme="dark"] 覆盖分区 + 根属性接线 + 外观分区三处；
  发现个别浅色样式暗底不适，只允许在覆盖分区内调 token 值
- [data-theme="dark"] 块置于 token 分区边界之内（「token 分区结束」标记之前）——字面量豁免
  天然成立；tokens.test 新增 COLOR_TOKENS 覆盖完整性断言（结构类/组合型 token 豁免登记于块内注释）
- 根属性挂载点统一 document.documentElement：data-theme（light/dark 恒设置，light 惰性）
  与 data-font-size（compact/medium/large）；属性 effect 依赖 config 对应字段，变更即时生效
- 字号变量链：--reader-font-size 默认 var(--font-size-lg)（15px 等值零回归），档位块仅含 var() 引用；
  .markdown-body 标题体系保持 em 相对制，根值一变全链等比
- 新类一律消费 token（颜色/圆角/阴影/字号/间距/布局/动效），禁止新增字面量（tokens.test 持续生效）；
  新布局 token 入分区（--layout-outline-width: 240px 先例 --layout-palette-width）
- z-index 阶梯登记（豁免字面量，新增两级）：2 列表吸顶头 / 5 批量操作栏 / 40 悬浮预览卡 /
  45 大纲面板 / 60 同步面板 / 100 模态遮罩——预览卡与大纲面板必须低于 60
- 字符图标零资源原则延续：☰ 大纲 / ⛶ 焦点 / ▾‣ 折叠控件 / ★ 既有
- prefers-reduced-motion 全局规则保留：大纲跳转 behavior 在 JS 侧降 auto；主题切换不加过渡动画（克制）

悬浮预览（C31）
- 常量单一来源：HOVER_DELAY_MS=400 / PREVIEW_MAX_CHARS=200 / PREVIEW_EMPTY_TEXT（preview-text.ts 导出）
- 触发白名单守卫表达式统一为 !bulkMode && !viewTrash（普通列表含置顶组 + 搜索模式）；
  计时器清理四件套：leave / 行点击 / 列表滚动 / 守卫态变化或卸载
- 零 IPC 零写文件：数据源 = 内存 Note.body；卡片 pointer-events: none；纯文本不加载媒体

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径；笔记 .md 零触碰
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename
- 界面文案全部简体中文；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0/0.7.0/0.8.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；
  禁止用真实用户配置启动；禁读真实应用数据目录（F:\tool\zsk\data）与真实思源；验证后清理自建临时目录
- 渲染层纯逻辑测试放 lib/__tests__（node 环境）；样式静态检查放 styles/__tests__；
  config 测试放 main/__tests__（tmpdir 隔离惯例）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["批次 1 token 地基 + 快捷键注册表（已交付）"]
    BASE -.-> T01["T01 C03 大纲与折叠（迭代1）"]
    BASE -.-> T02["T02 C19 阅读排版（迭代2）"]
    BASE -.-> T03["T03 C20 焦点模式（迭代3）"]
    BASE -.-> T04["T04 C31 悬浮预览（迭代4）"]
    BASE ==token 分区==> T05["T05 C14 深色模式（迭代5）"]
```

依赖说明：五个任务分属五个正交特性面，**相互之间零代码依赖**（各自触碰的文件面不重叠或仅追加式共存——ViewerEditor 的 T01 大纲按钮与 T03 焦点按钮同在 viewer-actions 追加、global.css 五迭代各自追加独立块/分区），故实线依赖边为空；虚线/粗线表达的是对**已交付基线**的复用关系：T01–T04 复用批次 1 的 store/lib/组件惯例与 token 分区（新样式一律消费 token），T05 硬依赖批次 1 token 分区（`[data-theme="dark"]` 覆盖分区落在其边界内、覆盖完整性断言扩展 tokens.test）。提交顺序即迭代顺序（PRD 施工顺序 C03→C19→C20→C31→C14）；最长链不存在（无任务间等待），每任务完成判定含 typecheck + vitest 全量绿。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C03 标题提取纯函数（ATX+Setext、围栏/行内代码排除、orderIndex） | 1.4.1 状态机 + 1.11 测试行 | T01 | 零依赖行扫描，口径单测钉死 |
| C03 标题锚点（无 slug 插件现状）+ 点击平滑定位 + reduced-motion | 1.3-D1、1.4.2、1.4.3 | T01 | rehype 插件注入 data-kb-key；key 单一事实源 |
| C03 大纲面板（右侧悬浮不挤压阅读列、层级缩进、无标题隐藏入口） | 1.4.3 | T01 | token 复用 --shadow-lg/--radius-lg/--surface |
| C03 章节折叠（语义 + 可见标识 + 锚点联动） | 1.3-D1、1.4.4 | T01 | 整文档渲染 + DOM 级隐藏（切割风险归零） |
| C03 会话态（不落盘、切换重置、watcher 跟随） | 1.4.4、§8 | T01 | selectNote 重置 + 陈旧 key 修剪 |
| C03 P1 scroll spy / 面板动作 | 1.4.3、1.4.5 | T01 | 滚动监听 + 纯函数判定；outline.toggle/collapseAll |
| C19 字号三档配置 + normalize 补默认 + 设置分区 | 1.5 | T02 | reading 段惯例全套；零新增 IPC |
| C19 token/属性驱动 + em 体系不动 + 默认等值零回归 | 1.3-D5、1.5 | T02 | --reader-font-size 变量链 + data-font-size |
| C19 P1 行高/段距微调（实施 + 回退口径） | 1.5、UNCLEAR-6 | T02 | 1.8/0.8em；两行可回退 |
| C20 入口（按钮 + Ctrl/Cmd+E 注册表）+ 隐藏范围 + 保留顶栏状态栏 | 1.3-D3、1.6 | T03 | focus.toggle + .app.focus-mode |
| C20 Esc 分层插入（固定序表与单测同步更新） | 1.6、§8 | T03 | 浮层 → 焦点 → 编辑态 → 搜索态 |
| C20 会话态 + 根类名布局 + 编辑态互斥 + 面板动作 + 帮助文案 | 1.6 | T03 | startEditing 清焦点；互斥矩阵 1.3-D3 |
| C31 触发白名单（普通+搜索；批量/回收站不触发） | 1.7.3 | T04 | 守卫表达式 !bulkMode && !viewTrash |
| C31 纯文本摘要（剥离语法、link url+summary、空文案、零媒体） | 1.7.1、1.7.2 | T04 | 码点级截断；零 IPC 数据源 = 内存 body |
| C31 交互参数（400ms/隐藏时机/fixed 定位/翻转/z-index/pointer-events） | 1.3-D4、1.7.2、1.7.3 | T04 | 计时器四清理点；z-index 40 阶梯登记 |
| C31 P1 不阻断行点击 | 1.7.2 | T04 | pointer-events: none 样式保证 |
| C14 设置三态（默认浅色、旧 config 行为不变、即时生效） | 1.8.1、1.8.4 | T05 | theme 段惯例全套；applyPatch 通道 |
| C14 [data-theme="dark"] 单组覆盖（分区组织、挂载点、matchMedia 跟随） | 1.3-D2、1.8.2 | T05 | 分区边界内 + documentElement 恒属性 |
| C14 暗色独立调校（阶梯/对比度/语义徽标逐项） | 1.8.3 基准表 | T05 | 覆盖完整性测试防漏调校 |
| C14 组件零改动红线 + 浅色像素级零回归 | 1.9、T05 判定 2/4 | T05 | diff 审查 + 逐屏截图比对 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01–T05 | 既有基线不回归 |
