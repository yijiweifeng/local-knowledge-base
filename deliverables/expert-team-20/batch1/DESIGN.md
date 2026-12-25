# LocalKnowledgeBase · 批 1（v0.17.0）设计契约（DESIGN.md）

> 生成日期：2026-12-23 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 2 批 1 设计细化
> 上游依据：spec.md §2 批 1 表 / §7 视图清单 / §8 设计 Token / §9 C110·C91·C83·C88·C92 EARS / §10 边界 + uiux.md（Phase 1 设计调研：§3 token 增补、§4 图标策略与 §4.7 迁移映射、§5.1 十项自查、§6 a11y、§7 布局防御、§8 D1-D10）+ 源码只读核实（HEAD 4d90f4d，src/renderer）
> 下游消费方：前端 Phase 3（按 §6 页面设计提示词直接施工）、QA（S4 门禁按附录 A/B 验收）、编排者（RoleVerdict 与附录 C 裁定项）
> 三轴刻度（uiux §1 标定沿用）：Variance=3（可预测布局，不引入非对称语言）/ Motion=2（仅功能性动效，fast 150/base 250 两档）/ Density=6（中高密度，沿用列表密度档语汇）
> 寄存器：Product（赢得熟悉感）；平台轴：web 渲染层（Electron 桌面，窗口可 resize，无移动端表面）
>
> **符号记法约定（P0-1 门禁防误报，沿 uiux.md 口径）**：本文引用现状符号一律 U+ 码位记法并标注「既有遗留」或「禁用示例」，正文零功能字形 emoji；本文档不引入任何新图标字形，图标以 kebab-case 名称指称。
>
> **小改记录（2026-12-23，编排者中转）**：架构师 system-design §2.1 裁定 C91 config backup 段 Schema 终稿增第四键 `dir?`（定时备份目标目录：dialog:chooseDir 既有频道选定 + config:set 持久化；否决「沿用 C06 会话内存目录」——不落盘无法支撑主进程调度，与否决「固定默认目录」——对备份特性是危险默认）。本契约同步面：§2.1 四行→五行（+backup-dir「备份目录」）、§2.2/§2.3/§2.5/§2.7/§2.8/§2.9、§6 提示词 2、§7 差异表、附录 A/B、附录 C-6 销项、RoleVerdict evidence 同步。Spec §6 已由编排者登记，§13 变更记录待补。其余产物（design-tokens.json/css）维持不变。

---

## 0. 批 1 范围、施工序与硬边界

**施工序（spec §2 锁定）**：C110 图标体系统一（治理）→ C91 定时备份 → C83 属性编辑器 → C88 智能相关笔记 → C92 摘录式摘要。

**五屏清单（本契约逐屏给七要素：布局与入口 / 交互 / 状态五态 / token 引用 / a11y / 暗色 / 窄窗防御）**：

| # | 屏 | 特性 | 落位 |
|---|---|---|---|
| 1 | Icon 组件体系（全局治理） | C110 | 全局：动作行 8 枚 + 空态 11 处迁移 + Icon 组件与常量表新建 |
| 2 | 设置 · 备份分区 | C91 | 设置对话框新分区「备份」 |
| 3 | 阅读区 · 属性分区 | C83 | 阅读区内嵌折叠分区 + 动作行按钮 + 命令面板动作 |
| 4 | 阅读区 · 相关面板 | C88 | 右侧悬浮面板（互斥组第五成员，建议）+ 动作行按钮 + 命令面板动作 |
| 5 | 列表卡与详情摘要 | C92 | 列表卡摘要行 + 详情 meta 区摘要行 |

**硬边界（逐条对照 spec §3/§10 与 uiux §7/§8）**：

1. topbar 零新增（D8）：批 1 全部入口走命令面板动作、设置对话框、阅读区动作行、列表既有区域；topbar 不加任何按钮。
2. 零新增字体、零新组件体系、零新密度语汇：新 UI 一律消费既有 .btn 家族 / .card 族 / EmptyState / 模态遮罩族 / form-row 族 / 右侧面板族（link-panel 配方）。
3. 既有 token 零改动：批 1 仅增 `--icon-size-sm/md/lg` 三枚（design-tokens.css）；COLOR_TOKENS 名单、tokens.test 值保护断言、必备名单零改动。
4. 命令面板新增动作 ≤3：批 1 = note.attributes + note.related 共 2 个（34→36）。
5. 960px 最窄窗口硬边界：每屏过 flex-wrap/nowrap/min-width:0 三件防御（§7 逐屏登记）。
6. P0 三红线：禁 emoji 功能图标（迁移即治理本身）；禁紫粉渐变；禁 AI 模板味（零硬编码色值、零弹跳缓动、零空洞文案——本文全部文案为具体动作与具体信息）。
7. 范围纪律：设计内容不超出 spec 批 1 表与 §7 视图清单锁定项；附录 C 登记全部解释性裁定与建议项。

---

## 1. C110 Icon 组件体系（全局治理屏）

**七要素映射（本屏为全局治理面，逐要素落点）**：布局 = §1.1-1.2（渲染参数 + 三档尺寸场景）；交互 = 图标零独立交互面，状态由容器/按钮类族承载（currentColor 随激活态类流动，§1.1）；状态五态 = 图标为无状态元素，空态形态由 EmptyState 容器承载（§1.4）；token 引用 = --icon-size-sm/md/lg 三枚（design-tokens.css）；a11y = §1.5；暗色 = currentColor 自动适配零色值（§1.1/§1.5，暗色分区零改动）；窄窗防御 = 内联图标宽度影响由动作行/列表行 flex 防御覆盖（§3.8/§4.9/附录 B 走查）。

### 1.1 视觉规范（spec §4 ADR-002 锁定参数，设计侧固化）

| 参数 | 值 | 说明 |
|---|---|---|
| viewBox | `0 0 24 24` | 24 基准，三档尺寸同比缩放 |
| stroke-width | 1.5 | 24 viewBox 基准；16px 档渲染为 1px 视觉线宽（比例一致），24px 档 1.5px |
| fill | `none` | 纯描边图标，禁填充面 |
| stroke | `currentColor` | 图标色随父级 text/accent token 流动，暗色零额外色值（C110 EARS） |
| linecap / linejoin | `round` / `round` | 圆头圆角，统一笔触性格 |

**出口与资产纪律**：

- `Icon` 组件（src/renderer/components/Icon.tsx）唯一出口；组件内禁裸内联 `<svg>`（extract 命令「同类组件不重造」口径；结构断言随批落地）。
- path 常量表独立文件（≤300 行组织规范，坑 #12）；来源 = MIT 许可图标集（Lucide/Tabler）path 常量 vendoring + attribution 注释（D2 首选；代码级 vendoring 非 npm 依赖，红线不破）。
- 命名 kebab-case 语义名；每枚图标附 name/语义/来源三行注释（uiux §4.5 建议锁定项）。
- 图标内禁写死色值（P0-3）；激活态一律走既有按钮态类族（btn-outline-active / btn-panel-active / btn-focus-active / btn-pin-active，global.css L2297-2302 等），图标随 color 变化，零新 CSS。
- 对齐：按钮内图标与文字 gap 走 `--space-xs`（4px）；行内图标 vertical-align 经 flex 容器保证（.list-item-title 已 flex，ItemList.tsx:321）。

### 1.2 三档尺寸使用场景表

| 档 | token | 值 | 使用场景 | 批 1 落点 |
|---|---|---|---|---|
| 行内 | `--icon-size-sm` | 16px | 列表行标、文内控件（随文字流内） | 列表置顶行标（ItemList.tsx:323，随行迁移建议，见 §1.3 注） |
| 按钮内 | `--icon-size-md` | 20px | 阅读区动作行「图标+文字」按钮、工具条 | 动作行 8 枚（§1.3 表 1-8）+ C88「相关」新按钮 |
| 独立 | `--icon-size-lg` | 24px | EmptyState 52px 容器内 glyph、独立图标按钮 | 空态 11 处（§1.3 表 9-15）+ C83/C88 新空态 glyph |

档位边界：尺寸仅三档，禁 18px 等中间档一次性值（防过度 token 化，tokens.test 断言⑥豁免清单哲学）。

### 1.3 批 1 迁移映射表（uiux §4.7 批 1 行逐枚展开：语义 / 位置 / 替换要点）

现状符号列一律 U+ 码位记法。性质标注：「禁用示例」= P0-1 主正则命中 emoji 区；「既有遗留」= 命中省略号尾部扩展区或 dingbats 区。

| # | 现状符号（性质） | 图标名（kebab-case） | 语义 | 位置（文件:行号） | 尺寸档 | 替换要点 |
|---|---|---|---|---|---|---|
| 1 | U+2630 三横线形（既有遗留） | `menu-list` | 目录/大纲 | ViewerEditor.tsx:434 大纲按钮 | 20px | 图标+文字按钮；btn-outline-active 激活态随 currentColor；title 状态感知双文案保留 |
| 2 | U+1F517 链环形（禁用示例） | `link` | 双链/链接 | ViewerEditor.tsx:444 链接按钮 | 20px | 同上；btn-panel-active；入+出均空隐藏入口的 OQ2 条件可见性零改动 |
| 3 | U+27F2 逆时针箭头形（既有遗留） | `history` | 版本历史/回退 | ViewerEditor.tsx:453 历史按钮；HistoryPanel.tsx:135 历史空态 | 20px + 24px | 同名两档两用：按钮 20px（btn-panel-active）；空态 glyph 24px（见 §1.4） |
| 4 | U+25CE 双圆形（既有遗留） | `crosshair` | 命中定位 | ViewerEditor.tsx:463 命中按钮 | 20px | btn-panel-active；仅正文命中时渲染的条件可见性零改动 |
| 5 | U+1F4BE 软盘形（禁用示例） | `archive` | 版本快照 | ViewerEditor.tsx:468 快照按钮 | 20px | 纯动作按钮（无常驻激活态）；busy 经 run() 落状态栏口径零改动 |
| 6 | U+26F6 方括号角形（既有遗留） | `expand` | 焦点/沉浸模式 | ViewerEditor.tsx:476 焦点按钮 | 20px | btn-focus-active；按钮文字随 focusMode 切换（「焦点」/「退出焦点」）零改动，图标恒 expand 形 |
| 7 | U+21D7 右上双箭头形（既有遗留） | `arrow-up-right` | 导出 | ViewerEditor.tsx:478 导出按钮 | 20px | 与「导出 PDF」纯文本按钮相邻同族；title 保留 |
| 8 | U+2605 五角星形（既有遗留） | `star` | 置顶 | ViewerEditor.tsx:523 置顶按钮 | 20px | btn-pin-active 已置顶态；按钮文字随 pinned 切换（「置顶」/「已置顶」）零改动 |
| 9 | U+1F50D 放大镜形（禁用示例） | `search` | 搜索/无匹配 | CommandPalette.tsx:204 命令面板无匹配；ItemList.tsx:472 列表搜索无结果 | 24px ×2 | 同名两站点；EmptyState icon 通道切换（见下 EmptyState 改型注） |
| 10 | U+1F9F9 扫帚形（禁用示例） | `filter-off` | 无过滤结果 | ItemList.tsx:65 过滤空态 | 24px | 同上 |
| 11 | U+1F5D1 垃圾桶形（禁用示例） | `trash` | 回收站 | ItemList.tsx:364 回收站空态 | 24px | 同上 |
| 12 | U+1F4CB 剪贴板形（禁用示例） | `clipboard-list` | 待办/模板 | ItemList.tsx:413 待办空态；TemplateDialog.tsx:110 模板空态 | 24px ×2 | 同名两站点 |
| 13 | U+1F5D2 笔记形（禁用示例） | `file-text` | 空知识库 | ItemList.tsx:559 库空态 | 24px | 同上 |
| 14 | U+1F4D6 书本形（禁用示例） | `book-open` | 阅读区 | ViewerEditor.tsx:332 阅读区未选择空态 | 24px | viewer-empty 槽位；双装饰互斥（::before content:none）零改动 |
| 15 | U+1F3F7 标签形（禁用示例） | `tag` | 标签 | Sidebar.tsx:130 侧栏暂无标签；FilterPanel.tsx:78 过滤面板暂无标签 | 24px ×2 | 同名两站点 |

**批 1 新增图标（2 枚，服务本批新特性；预算内——uiux §4.10 每批约 5 枚）**：

| 图标名 | 语义 | 落点 | 尺寸档 | 命名理由 |
|---|---|---|---|---|
| `network` | 关联/关系网络 | C88 相关面板按钮（20px）+ 相关面板空态 glyph（24px） | md + lg | 节点互联形直指「相关笔记」；与既有 15 名零重叠；C89 图谱若未来触发另取形，不冲突 |
| `sliders-horizontal` | 属性/可配置项 | C83 属性分区空态 glyph（24px） | lg | 滑杆形表「笔记的可配置属性」；C83 入口按钮为纯文本按钮不占图标（§3.1） |

**EmptyState 改型注（uiux §4.8 工作项③）**：现签名 `icon: string`（EmptyState.tsx:14）；批 1 增 `iconNode?: ReactNode`（或改型 ReactNode），11 处调用点随批切换为 `<Icon name="…" size="lg" />`，旧 string 通道弃用（一个 minor 内完成，不留双轨）。

**注：置顶行标随行迁移（advisory，附录 C-1）**：spec 批 1 域锁定「动作行 8 枚 + 空态 11 处」共 19 站点；uiux §4.7 star 行含列表置顶行标（ItemList.tsx:323，U+2605，第 20 站点）。设计建议随行迁移：同名图标已在常量表内、.pin-star 仅 font-size-caption → --icon-size-sm 单行改动、color var(--accent) 不变，边际成本近零；不迁移则 U+2605 行标残留至批 2（star 语义在批 1/批 2 间断裂）。是否采纳由编排者/架构师裁定；C110 EARS 验收名单按锁定 19 站点清零口径执行，行标随行不改变断言口径。若不随行：批 2 迁移清单（check-square/square、x、chevron 族、rewind/fast-forward、alert-triangle）不含 star 行标，U+2605 将长期滞留治理名单外，且同一「置顶」语义在按钮（SVG）与行标（字符）两表面双形并存。

### 1.4 EmptyState 容器保留 + glyph 24px 档走查要点（D5）

**容器零改动**（global.css L1096-1109 保留）：52×52px、linear-gradient(160deg, bg-alt → accent-softer)、radius-xl、kb-fade-in 入场（fast 150ms，opacity 单通道）。

**glyph 变更**：字符字形 → 24px 独立档 SVG（lg 档）；容器 font-size-2xl 对 SVG 失效（SVG 不受 font-size 影响），该行保留或移除均零视觉影响，前端自选、无样式回归。

**glyph 颜色裁定**：默认 `var(--text-dim)`。理由三点：① 空态 glyph 是装饰性引导元素（aria-hidden）非信息载体，弱化墨色保住容器渐变的柔和基调；② accent 配额保护——11 处空态与动作行激活态可能同屏，若 glyph 用 accent 族则每屏 ≤2 配额易被击穿；③ 现状 emoji 彩色 glyph 在暗色下不随主题（Segoe UI Emoji 彩色渲染），单色弱化墨色是暗色一致性的最稳解。

**升级路径（S4 走查决策点）**：若走查认为整体过于沉寂（emoji 彩色 → 单色描边的整体基调下调），glyph 色改 `var(--accent-strong)` 单 token 切换（几何零改动）；改前须复核：accent 每屏 ≤2 配额 + 双底对比（accent-strong 浅 #0f766e / 暗 #5eead4 对渐变底均 ≥3:1 预期达标，实测为准）。

**视觉平衡核验点（五项）**：

1. 光学居中：24px glyph 在 52px 容器 flex 居中（现状已有）；path 包围盒非满幅的图标（book-open、filter-off 等）可能显偏移——纪律：组件级统一居中，禁逐图标手调偏移；个别需光学修正者登记例外并 S4 复核。
2. 描边感知：24px 档渲染 1.5px 线宽，对照旧 22px 字号字形（emoji 彩色面块）的视觉重量差异做记录性对照（描边 1.5 为 ADR-002 锁定参数，走查只记录不回退）。
3. 双底对比：--text-dim glyph 对浅渐变（≈#f2f4f6→#e7f6f4）与暗渐变（≈#1b232b→#12352f）均 ≥3:1（UI 组件口径，实算为准）。
4. 双装饰互斥保持：.empty-state.viewer-empty::before content:none（global.css L1131-1133）不受 glyph 改型影响；「正在初始化…」轻文本加载态（loading ≠ empty）零改动。
5. 入场动效：容器 kb-fade-in 不变；reduced-motion 全局归零（global.css L384-389）自动覆盖。

**S4 明暗双底截图对照清单（代表抽样 5 站点 × 2 主题 = 10 张 + 动作行全景 2 张）**：

| 站点 | 图标 | 文件:行号 |
|---|---|---|
| 知识库空态 | file-text | ItemList.tsx:559 |
| 阅读区未选择空态 | book-open | ViewerEditor.tsx:332 |
| 侧栏暂无标签空态 | tag | Sidebar.tsx:130 |
| 历史面板空态 | history | HistoryPanel.tsx:135 |
| 命令面板无匹配空态 | search | CommandPalette.tsx:204 |
| 动作行 8 图标全景（浅色 + 暗色各 1 张） | menu-list/link/history/crosshair/archive/expand/arrow-up-right/star | ViewerEditor.tsx:426-525 |

判据：glyph 光学居中；描边连续无断点无毛边；容器渐变与 glyph 无色打架；动作行图标与文字基线对齐（flex 居中）；激活态（btn-*-active）下图标随 color 变色正确。

### 1.5 a11y（C110）

- 装饰性图标：`aria-hidden="true"`（EmptyState icon 容器已有该属性，保留；列表行标 pin-star 同口径——现状 title="已置顶" 提示基线不弱化，若 S4 审计要求行标语义双通道强化，属 P2 跟进项非批 1 阻塞）。
- 图标+文字按钮（动作行 8 枚）：按钮文字内容即可访问名，图标 aria-hidden；title 状态感知双文案（如「显示大纲面板」/「隐藏大纲面板」）保留现状。
- 纯图标按钮（批 1 无新增；存量口径保留）：title + aria-label 双全（SearchBar.tsx:269-279 先例；span role="button" 防嵌套无效 HTML 手法保留）。
- 暗色：currentColor 自动适配，零额外色值（C110 EARS 逐字）。

### 1.6 门禁与断言口径（D3/D4 邻接，设计侧配合项）

- UI 渲染字符串 P0-1 正则零命中：治理名单 19 站点（+行标随行则 20）清零后 grep 断言；注释类 U+2192 等按 D3 豁免口径（门禁扫描范围限定 UI 渲染字符串/JSX 文本）。
- 键位记号豁免（D4）：formatCombo 单一来源产出的 U+2318/U+2325/U+21E7 与 Ctrl/Alt/Shift/Esc 键帽文本不属功能图标；U+2191/U+2193 作功能按钮用形（文内搜索）不豁免——批 2 迁移域，本文仅登记边界。
- Icon 组件唯一出口结构断言：UI 代码零裸内联 `<svg>`（tokens.test 源码级断言惯例，前端落测试）。

---

## 2. C91 设置 · 备份分区

### 2.1 布局与入口

- **入口**：设置对话框（topbar 设置按钮既有入口，topbar 零新增）；无新浮层、无新命令面板动作（设置即入口）。
- **新分区「备份」**（分区名定稿）：渲染位置 = 「存储体检」分区之后、「客户端接入」分区之前（SETTINGS_ROWS 顺序 = 渲染序；数据安全主题相邻）。分区头 = settings-divider + sidebar-title「备份」同族（零新样式）。
- **五行结构**（form-row 族，与既有行同形态；行序随 config backup 段键序终稿 enabled/frequency/retention/dir，结果行「最近备份」居末——2026-12-23 小改，架构师 system-design §2.1 裁定）：

| 行 id | form-label | 控件 | form-hint（定稿口径） |
|---|---|---|---|
| `backup-enabled` | 定时备份 | checkbox 开关 + 可见文字标签 | 到达计划时刻自动备份整库，沿用现有备份格式 |
| `backup-frequency` | 备份频率 | radio-group 同族：每日 / 每周（PRD 定稿两档） | 具体触发时刻语义以架构锁定为准（设计侧锁形态族） |
| `backup-retention` | 保留代数 | editor-input type=number（min=1） | 仅保留最近 N 代备份，超出滚动淘汰；最小 1 |
| `backup-dir` | 备份目录 | form-inline：editor-input readOnly（显示当前目录，缺键回落「未选择」）+「选择…」btn——kb-root 行「更换…」同族形态（SettingsDialog.tsx:342-350 先例） | 定时备份的保存目录（须为知识库库外绝对路径）；选择即持久化，取消则不写入 |
| `storage-last-backup` | 最近备份 | 迁移行（section 归属「存储体检」→「备份」），展示联动零改动 | 既有文案口径：「最近备份：yyyy-MM-dd HH:mm」/「尚未备份」；非法时间串防御回落 |

- **开关联动**：开关关闭时频率/保留/目录三行控件 disabled（保持可见传达结构；disabled={busy || !enabled} 与既有 busy 禁用同族）。
- **默认值建议**（config 零键增量惯例：backup 段缺键 = 未启用；dir 缺键 = 未选定，「未选择」显示回落）：enabled 默认关（opt-in——自动写盘行为须用户显式开启）；frequency 默认每日；retention 默认 5；dir 无默认值（架构裁定：「固定默认目录」对备份特性是危险默认，否决）。默认值语义由架构/config 层锁定，设计侧仅提供建议值。
- **「数据备份」行（立即备份入口）留「存储体检」分区**：spec §7 新分区锁定内容为（计划/保留代/最近备份）最小集；迁移既有行会改变搜索分区归属，行为改变面大于收益（附录 C-4 登记）。BackupDialog（手动备份/还原对话框）本批零改动。

### 2.2 交互

- 变更即持久化（设置对话框既有 applyPatch 即存基线，零新交互）。
- 保留代数输入：change/blur 校验 N≥1 整数；非法值不写入（不写半态）+ 近场错误披露（`form-hint form-hint-error` 既有形态，SettingsDialog.tsx:575/697 先例）。
- 备份目录选择（2026-12-23 小改新增）：「选择…」btn → dialog:chooseDir 既有频道（kb-root「更换…」同族先例）→ config:set 持久化（变更即持久化基线；保存期校验 validateBackupPatch 第一闸——enabled=true 时 dir 必填、库外、绝对路径，system-design §2.1）；校验被拒 → 近场 form-hint-error 披露 + 值不写入；取消 = 不写入（无半态）。dialog:chooseDir 为系统目录选择对话框（主进程原生），不入应用 Esc 序表（零浮层登记，§7 差异表同步）。
- 计划时刻到期执行主体在主进程（BackupService 调度钩子）；渲染层披露面 = 状态栏（复用 backup:start/progress 既有通道，spec §5 复用清单零新增 IPC）。
- 最近备份行既有联动零新增接线：定时备份成功刷新 prefs lastBackupAt → 该行与启动轻提示（backupReminderText）自动跟随（refreshNotes 搭车先例 C58 同口径）。

### 2.3 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 无独立加载态——config 切片对话框打开即同步读取（既有基线） |
| 空 | 尚未备份 → 最近备份行「尚未备份」（既有回落文案零改动）；备份目录行缺键 → 「未选择」显示回落 |
| 错误 | 保留代数非法（非整数/小于 1/超长）→ 近场 form-hint-error 文本 + 控件值回落上一合法值（不写半态）；备份目录保存期校验被拒（目录在库内/非绝对路径等，第一闸）→ 近场 form-hint-error 披露；备份执行失败分类披露走状态栏（§2.7） |
| 有值 | 开关/频率/保留代展示已存值；最近备份行「最近备份：yyyy-MM-dd HH:mm」 |
| 边界 | N 极端输入（0/负数/小数/空/超长串）→ 校验拒绝 + 近场披露；busy 期（备份执行中）全部控件禁用；单任务锁互斥披露走状态栏（§2.7）；开关已开而目录未选定 → 保存期校验拦截（enabled=true 时 dir 必填——system-design §2.1 双闸第一闸；UI 面 = 近场披露 + 目录行 hint 指引，执行期复核第二闸披露见 §2.7） |

### 2.4 token 引用（零新色值、零新 token）

form-row / form-label / form-hint / form-hint-error / form-inline / editor-input / radio-group / btn / sidebar-title / settings-divider 全既有族；checkbox 着色 accent-color: var(--accent)（global.css L335-338 既有）；错误文本 --danger 族；分区头 micro 组头排版不涉（sidebar-title 既有）。

### 2.5 a11y

- label-控件关联：form-label 与 input name/id 同既有行族口径。
- 开关语义：checkbox + 可见文字标签「定时备份」（状态双通道：勾选态 + 文字，不靠颜色单通道）。
- 键盘 Tab 序：开关 → 频率 radio 组（组内方向键流转，原生 radio 语义）→ 保留代输入 → 目录「选择…」btn。
- 错误近场：错误文本紧邻字段下方（form-hint-error），非仅对话框顶部（表单红线：错误近字段）。

### 2.6 暗色

零新颜色 token → 暗色分区零改动，全族自动适配；COLOR_TOKENS 名单零改动。

### 2.7 状态栏披露文案口径（定稿；中文、不暴露技术细节、run() 一次性 statusMessage 5s 自清同族）

| 场景 | 文案（定稿句式） |
|---|---|
| 定时备份成功 | 「定时备份完成」 |
| 定时备份失败（SafeFs 错误族分类） | 「定时备份失败（{分类}），将在下次计划时间重试」——分类中文映射：磁盘空间不足 / 目标目录不可写 / 备份目录读取失败等（错误族到中文的映射由架构定，设计侧锁句式：发生了什么 + 下一步） |
| 互斥跳过（编辑锁/手动备份进行中） | 「有编辑任务进行中，本次定时备份已跳过」（单任务锁互斥披露，不并发写损坏） |
| 目录执行期复核失败（第二闸：目标目录被删除/不可写等） | 并入失败分类披露（「定时备份失败（{分类}），将在下次计划时间重试」）——保存期校验（第一闸）已在设置层拦截库内目录/非绝对路径，本行覆盖保存后目录失效的窗口态（不静默纪律：发生了什么 + 下一步） |
| 保留代滚动淘汰 | 例行淘汰静默（用户自配策略，非异常，状态栏零噪音）；淘汰失败（文件被占用）并入失败分类披露 |
| 历史披露面 | PRD「成败均有状态栏与历史披露」：历史面 = 设置「最近备份」行 + BackupDialog 既有备份历史（零新披露面） |

### 2.8 设置搜索分区名过滤兼容

- SETTINGS_ROWS 增补：+4 行（backup-enabled「定时备份」/ backup-frequency「备份频率」/ backup-retention「保留代数」/ backup-dir「备份目录」，section=「备份」）；storage-last-backup 的 section 改「备份」。
- 过滤行为：query「备份」→ 分区名「备份」命中 → 分区五行全保留，另「数据备份」行 label 命中保留；query「目录」→ backup-dir 行 label 命中保留（「备份目录」行登记可过滤）；query「存储体检」→ 该分区其余行保留（最近备份行不再命中——搜索行为变化面登记，属分区归属迁移的预期结果）。
- 完整性断言同步：settings-search 单测钉死（行 id 全局唯一 + 分区名清单 + 组件源码逐 id show() 接线）随批更新（源码级断言惯例）。

### 2.9 窄窗防御

模态宽 --layout-modal-width（480px）既有；form-inline flex-wrap 既有（backup-dir 行沿用 kb-root 行同形态，480px 已验证）；radio-group 两项以整块折行（list-header-bulk 同族口径）；number 输入 editor-input 族宽度不撑行；目录路径长 → readOnly 输入原生截断（kb-root 基线同族，零新增）；S4 走查：960px/1024×600 下设置对话框「备份」分区截图（行不竖排、hint 不逐字断行）。

---

## 3. C83 阅读区 · 属性分区

### 3.1 入口形态（裁定 + 理由）

**形态：阅读区动作行按钮「属性」+ 内嵌折叠分区**（非悬浮面板、非模态）。理由四点：

1. 属性是笔记内容元数据，内嵌形态保持阅读语境（模态打断阅读；悬浮面板族是只读导航面，混入编辑面造成形态语义模糊）。
2. 保存是笔记写操作（front-matter 白名单 + 键序稳定），内嵌 + 显式保存契合 draft-guard/mtime 乐观锁既有族。
3. 避免给右侧悬浮面板互斥组增加第六成员与 z-45 阶梯新登记（C88 已占用 related 位）。
4. 编辑区入口本批不做：MarkdownEditor 源码实读零 front-matter 触达面（findstr 核实），编辑态 front-matter 编辑超出批 1 范围（附录 C-2 登记；spec §7「阅读区/编辑区」为位置描述，本批实施阅读区位，when 守卫口径见下）。

**入口明细**：

- 动作行按钮「属性」：**纯文本按钮**（编辑/锁定/删除/复制正文多数先例；不配图标——批 1 图标预算纪律，新增仅 network/sliders-horizontal 两枚）；位置：「编辑」之后、「创建副本」之前（笔记内容/元数据操作相邻）。
- 双入口：命令面板动作 `note.attributes`（keywords: ['属性', '自定义属性', 'frontmatter', 'attributes', 'properties']；when 守卫 = 有选中且非编辑态——note.exportHtml 同款先例）+ 动作行按钮同函数入口（双入口原则，防行为分叉）。
- 按钮状态：分区打开 = btn-panel-active 同族浅染（accent-softer 底 + accent-border + accent-strong 字 token 配方；新建类或复用类前端自由，零新色值）。
- 开合语义：按钮点击切换分区可见；**会话态不落盘**（纯 UI 瞬态——uiux §5.4 判定表「组件本地 state」档）。

### 3.2 表单布局（键值行）

**阅读区纵向落位（批 1 全量顺序定稿）**：viewer-header（标题+动作行）→ ViewerFindBar（开启时）→ viewer-meta（徽标/标签/时间/字数）→ **viewer-summary 摘要行（C92，§5.2）** → **note-attributes 属性分区（本屏）** → viewer-body（正文）。理由：摘要行是常驻面紧贴 meta 元数据区；属性分区是会话开合面贴近正文编辑面，开合推移不破坏常驻面的阅读节奏（零布局抖动）。

**分区结构**：

```
属性（3）                          [添加属性]     ← 分区头：组头弱化排版 + 计数 + btn-sm
属性名            属性值                            ← 列头行（micro 弱化，列语义）
[status        ] [reading         ] [删除]        ← 键值行：key 输入 + value 输入 + 行删除
[priority      ] [high            ] [删除]
…
值支持文本、数字与布尔（自动识别）；键名不可重复。  ← 类型提示（分区尾 form-hint，一行说明）
[保存] [取消]                                       ← 底部动作（任务锁：执行中禁用）
```

- 分区容器 .note-attributes：表面层跟随阅读列（不另起卡片嵌套——卡片不嵌套卡片纪律；以组头 + 发丝分隔与正文区隔）。
- 分区头：组头弱化排版先例配方（font-size-micro 11px / 600 / text-faint / 0.08em——palette-group-title 同族）「属性」+ 计数（>0 时）。
- 键值行：flex 行，key 输入（editor-input）flex 1 1 40% + value 输入 flex 1 1 50% + 删除按钮 flex-shrink 0；子项 min-width:0 可缩（harden 纪律）。
- **行删除 hover 渐进披露**：删除按钮常态隐藏（visibility 占位零布局抖动——搜索历史单项删除先例 global.css L2911-2916），行 hover 或行内焦点时浮现；文案「删除」（btn-sm 纯文本——批 2 x 图标未入表，文本按钮多数先例）。
- 类型提示：值输入为单一文本框，YAML 标量语义（数字/布尔自动识别），类型提示一行 form-hint 说明，不做逐值类型下拉（零新交互面，诚实披露识别规则）。
- 保存路径：既有 note:update 通道（front-matter 扩展白名单 + FRONTMATTER_KEYS 键序稳定）；mtime 乐观锁 + CONFLICT 沿既有族披露；写成功后 best-effort 重读基准（坑 #1）。
- 取消：还原为原始值（分区级统一还原，不做行级脏态单独披露）。

### 3.3 交互

- 「添加属性」→ 尾部新增空行，key 输入自动聚焦（添加即编辑，零摩擦）。
- 键/值输入为即时本地态（会话）；保存 = 全量一次写入（不做逐行自动保存——front-matter 整块写语义与乐观锁匹配）。
- 行删除无 confirm（单行删除低风险；撤销路径 = 取消/不保存即全量还原）。

### 3.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 无独立加载态——属性随笔记读取切片即得 |
| 空 | 笔记无自定义属性且分区打开 → EmptyState 引导（spec EARS 锁定）：sliders-horizontal glyph 24px + title「暂无自定义属性」+ description「自定义属性会写入笔记头部（front-matter），键序稳定」+ actions「添加属性」按钮 |
| 编辑 | 新增行 key 自动聚焦；行级近场错误（键为空/重复/含非法字符/超长、值超长 → 行下 form-hint-error 文本） |
| 错误（VALIDATION） | 保存被拒 → ValidationError 信封近场披露（IpcResult 五类错误码先例）；文案公式（发生了什么 + 为什么 + 怎么修）：「保存失败：第 {n} 行属性「{key}」{原因}，请修正后重试」；不得写入半态（前端校验预检 + 主进程白名单终校双层） |
| 有值 | 键值行列表 + 分区头计数 |
| 边界 | 超长值：输入单行显示 + title 悬浮全文（既有输入族行为）；键名重复：近场错误；10+ 行极端：分区随阅读列流式布局不另设滚动容器（S4 走查 10 行用例；若推移过大，max-height 方案由前端按豁免 literal 登记口径实施） |

### 3.5 token 引用

editor-input / btn / btn-sm / form-hint / form-hint-error 族 + 组头弱化排版四 token（micro/600/text-faint/0.08em）+ 激活浅染（accent-softer/accent-border/accent-strong）+ EmptyState 族 + 错误 --danger 族 + Icon `sliders-horizontal`（lg 档）。零新颜色 token、零新间距字面量。

### 3.6 a11y

- 列语义：列头行（micro 弱化「属性名」「属性值」）提供列标签；每行输入 aria-label 携带行语义（「第 {n} 行属性名」/「第 {n} 行属性值」）——可见 label 红线（禁 placeholder 当唯一 label）经列头 + aria-label 双通道达成。
- 键盘流转：Tab 序 = 添加属性 → 行1 key → 行1 value → 行1 删除（浮现态可聚焦）→ 行2… → 保存 → 取消；文本输入族 Tab 即基线，无方向键要求。
- **Esc 不登记**：内嵌分区非浮层，不入 closeTopLayer 序表（避免序表四处同步面扩大）；关闭路径 = 动作行按钮再点 / 取消按钮。决策理由登记于此（§7 汇总同步）。
- 焦点环：:focus-visible 2px accent outline 全局规则（global.css L369-372）自动覆盖。
- 错误披露：近场 + 文本通道（错误文本本身即通道，不靠颜色单通道）。

### 3.7 暗色

零新颜色 token（editor-input 暗值 #10161c 族既有；EmptyState 族暗色自动适配；激活浅染 accent-softer 暗值 #12352f 既有）；暗色分区零改动；COLOR_TOKENS 零改动。

### 3.8 窄窗防御

- 键值行 flex 折行：窄窗下 value 整块折至 key 行下方（flex-basis 百分比 + min-width:0；flex-basis 百分比不触 tokens.test ④ 间距刻度断言——该断言只治理 padding/margin/gap）。
- 动作行第 17 按钮（属性）：viewer-actions flex-wrap 已在位（Bug #3 修复 global.css L1156-1160）；按钮累加面积登记（16→18 枚，含 C88「相关」），960px 走查截图（附录 B）。
- 分区宽度随阅读列（840px 上限族），无独立宽度 token 需求。

---

## 4. C88 阅读区 · 相关面板

### 4.1 互斥组落位（建议 + 理由）

**建议：入三面板互斥组作第五成员**（setViewerPanel 联合类型扩展 `'related'`）。理由四点：

1. **同槽位物理事实**：大纲/链接/历史/命中四成员均为 .app-body 内右侧绝对定位 z-45 宽 240px（--layout-outline-width）同配方面板（global.css L2336/L2517/L2623 实读一致）；相关面板若独立声明，与任一已开面板必然同坐标重叠。
2. **互斥语义现成**：setViewerPanel「开一个必关其余」（ViewerEditor.tsx:426-463 注释口径）零新逻辑；独立声明需另设开合态 + 重叠处理 + Esc 登记，复杂度 strictly 增加。
3. **先例边界**：独立面板先例（同步面板）前提是不同阶梯（z-60）不同形态（非阅读区会话面）；相关面板与四成员同形态同阶梯，独立声明不满足先例条件。
4. **认知负荷**：五成员互斥组任一时刻屏至多一个面板可见（互斥保证单见）；动作行按钮 +1 在 Bug #3 累加面登记与 flex-wrap 防御在位范围内。

advisory 登记（附录 C-5）：若架构倾向独立声明，设计侧要求同时解决与四成员的重叠（z 提层或位置偏移），否则维持本建议。

> **勘误（批 2 设计轮核对，2026-12-24 批 2 架构师轮执行——设计师 batch2/DESIGN.md §8.2 C-16 备文案逐字采纳）**：实现以『模块级信号源（lib/related-panel）+ 组件本地态 + ViewerEditor 双向互斥 effect』等价消解——store.ts 零触碰红线优先；setViewerPanel 联合类型处方的互斥语义由互斥 effect 承载，行为零差（证据：lib/related-panel.ts:8-11 头注）。§3.1 组件本地态处方同口径落实（lib/attributes-toggle 信号源 + 本地态）。机制族裁定见 ADR-003。

### 4.2 按钮与面板形态

**按钮**：

- 位置：动作行面板组尾（「命中」之后、「快照」之前——面板顺序与互斥组成员顺序一致）。
- 形态：Icon `network` 20px（md 档）+ 文字「相关」；激活态 btn-panel-active 同族（互斥组成员，打开即激活）。
- title：状态感知双文案「显示相关笔记面板」/「隐藏相关笔记面板」。
- 可见性：**有选中笔记即恒显**（OQ2 条件可见性边界裁定：链接/命中是「确定无数据才隐藏」；相关是计算结果，计算前可见性未知 → 恒显入口，EmptyState 兜底无结果）。
- 命令面板动作 `note.related`（keywords: ['相关', '关联', '相似', 'related', 'similar']；when 守卫 = 有选中且非编辑态，note.attributes 同款）。

**面板**（link-panel/history-panel 同形态，新类 .related-panel 同配方）：

- .app-body 内右侧绝对定位：right var(--space-xl) / top var(--space-lg)；宽 --layout-outline-width（240px，同槽同宽复用）；max-height 同族滚动；z-index 45（阶梯登记注释随代码落地：高于批量栏 5、低于同步面板 60 与遮罩 100）。
- 入场：kb-rise-sm-in，base 250ms（C18 ② 右侧面板先例）；退场即时（条件渲染卸载，C18 克制裁定）。
- 表面：surface 底 + 1px border + radius-lg + shadow-lg（全既有 token）。
- 标题：组头弱化排版「相关笔记」（link-panel-title 先例配方：micro/600/text-faint/0.08em）。
- 列表项（top-N，N 以架构常量为准；设计侧建议 8——扫描面非决策面，8 项控制滚动面与认知负荷）：两行结构 = 行1 标题（ellipsis + min-width:0）+ 行2 理由微行（caption 12px / text-dim）；hover bg-hover；当前项 accent-softer 底 + accent-strong 字（history-item-active 同族）；点击 → selectNote 跳转（rowClick 先例）；相关计算排除自身（架构纪律，设计侧登记预期）。

### 4.3 理由维度展示形态（裁定 + 理由）

**裁定：文本形态（非徽标）**。理由：① 240px 面板宽，徽标组合（共链+共标签+重叠三徽）必然折行挤占标题空间；② 理由须承载具体内容（数量/标签名/词数），文本信息量高于色徽；③ 双通道纪律：理由走文本通道（非仅颜色），徽标化反而弱化信息；④ badge 族颜色语义已被类型/状态占用（badge-note/link/video/music/warn/lock），复用表理由会造成语义污染。

**文案口径（定稿）**：

| 维度 | 文案 | 示例 |
|---|---|---|
| 共链 | 「共链 {n}」 | 共链 3 |
| 共标签 | 「共标签 {名1} {名2}」最多列 2 个，超出「等 {n} 个」 | 共标签 项目 知识库 |
| token 重叠 | 「正文词重叠 {n} 词」 | 正文词重叠 12 词 |
| 多个理由维度并存 | 「 · 」分隔 | 共链 3 · 共标签 项目 知识库 |
| 弱关联披露（EARS） | 仅 token 重叠单维度时追加「关联较弱」 | 正文词重叠 5 词 · 关联较弱 |

强度口径：具体数字即诚实披露（禁虚构百分比）；零链接零标签孤立笔记走 token 重叠兜底 + 「关联较弱」标注，不呈虚假关联（C88 EARS 逐字）。

### 4.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 面板打开、note:related 未返回 → 面板内轻文本「正在计算相关笔记…」（loading ≠ empty 语义区分，ViewerEditor.tsx:328-329 注释口径；轻文本非 EmptyState） |
| 空 | 计算完成零结果 → EmptyState：network glyph 24px + title「暂无相关笔记」+ description「有共同链接、共同标签或正文词高度重叠的笔记会出现在这里」 |
| 错误 | 计算失败 → 面板内轻文本「相关笔记计算失败」+「重试」btn-sm 内联（点击 = 重新请求）+ 状态栏分类披露「相关笔记计算失败：{原因}」（中文不暴露技术细节） |
| 有值 | top-N 列表 + 每项理由微行 |
| 边界 | N 项满列表 max-height 滚动；标题超长 ellipsis；孤立笔记 token 重叠兜底 + 弱关联披露；库内仅此一篇 → 空态（相关排除自身） |

### 4.5 Esc 序表插位（四处同步口径）

- **插位**：hitsPreview 之后、captureOverlay 之前（任务口径锁定；非模态族——阅读区会话浮层，与 hitsPreview 同族同段）。
- **overlayOpen**：不入（非模态先例：inNoteFind/hitsPreview/captureOverlay 同办）。
- **关闭语义**：setViewerPanel(null)（互斥组「开一必关其余」语义）；无执行态、Esc 即关（hitsPreview 同口径）；焦点回还「相关」按钮（§4.6）。
- **四处同步清单**：① shortcut-table.ts 头注释序表追加行；② closeTopLayer 实现插位（hitsOpen 检查之后、captureOverlayOpen 检查之前）；③ overlayOpen 判定零改动（非模态）；④ 本文 §7 序表摘录更新。
- **不对称登记**：大纲/链接/历史三成员历史未入 Esc 注册（按钮切换关闭）；相关面板按任务口径入序表——面差理由：相关是会话计算面（hitsPreview 同族），三面板成员是导航面（历史口径不动，不顺延扩大）。

### 4.6 a11y（键盘全路径——新面板 P1 欠账零顺延，uiux §6.2 升级口径）

- 入口可达：动作行按钮（Tab 序内）+ 命令面板 note.related 双入口。
- 面板内流转：Tab 入面板；ArrowUp/ArrowDown 移动当前项（高亮 = accent-softer 浅染）；Enter 打开目标笔记（selectNote）。
- Esc 关闭 + **焦点回还「相关」按钮**（焦点回还入 S4 门禁，hitsPreview 历史 P1 欠账不由本面板顺延）。
- 按钮语义：图标+文字按钮——文字「相关」= 可访问名，图标 aria-hidden，title 状态感知双文案。
- 面板语义：容器 role="region" aria-label="相关笔记"；列表项 role=list/listitem 或按钮语义（前端按既有面板族惯例落地）。
- 空态/加载文本：文本通道完整（非仅图标语义）。

### 4.7 token 引用

面板配方全既有 token（surface/border/radius-lg/shadow-lg/--layout-outline-width/--space-xl/--space-lg/z-45 阶梯注释）；列表项 hover bg-hover；当前项 accent-softer/accent-strong；理由微行 text-dim/caption；EmptyState 族；Icon network（md+lg 两档）。零新颜色 token、零新布局 token（240px 复用 --layout-outline-width）。

### 4.8 暗色

currentColor 图标自动适配；面板/列表项/EmptyState 全既有 token 族暗值；暗色分区零改动；COLOR_TOKENS 零改动。

### 4.9 窄窗防御

- 面板宽度 token + right 锚定：right var(--space-xl) 绝对定位不超出 .app-body（outline-panel 先例）；960px 窗口算式登记：侧栏 200 + 列表 340 = 540，余 420 ≥ 面板 240 + 右距 24 = 264 → 面板可容纳。
- 动作行第 18 按钮（相关）：flex-wrap 在位走查（Bug #3 累加面：16→18 枚，960px 截图登记，附录 B）。
- 标题行与理由行均 min-width:0 + ellipsis；理由行 caption 字号不逐字竖排（nowrap 于标题行；理由行允许自然折行——内容行非按钮行）。

---

## 5. C92 列表卡与详情摘要展示

**交互要素说明**：本屏为纯展示面，无交互控件（摘要替换为一次性文本更新、无过渡无点击语义）；七要素中「交互」即此零交互口径，其余六要素见 §5.1-§5.9。

### 5.1 列表卡摘要行版式

- **数据源优先级（手动优先）**：meta.summary（手动 front-matter）→ 自动摘录（首句优先+词频选句）→ 降级（§5.5）。渲染层按数据层载荷的摘要来源标志渲染（listAll 载荷扩展 summary，spec §5 复用清单；来源标志字段由前端/架构按 spec 载荷设计落地）。
- **载体**：.list-item-snippet 既有行零结构改动（2 行 clamp / caption 12px / text-dim 既有配方；compact 密度档隐藏既有规则零改动）。
- **「自动生成」标注落位**：.list-item-meta 行首微标（标签 chips 之前）。落位理由三点：① snippet 行 2 行 clamp，行内后缀标注在文本满行时被裁切（340px 列宽 12px 字号两行约 50 字，摘录常超长）；② 新增独立行违反密度纪律（列表密度档语汇，VISUAL_DENSITY=6）；③ meta 行是既有次级信息行（标签+时间），微标落此零结构改动。
- **标注排版**：组头弱化先例族配方（font-size-micro 11px / 600 / text-faint / 0.08em——pin-section-title/palette-group-title 同族，零新样式）；文案「自动生成」锁定（spec EARS 原文）。
- **标注可见条件**：仅当摘要来源 = 自动摘录（手动摘要是用户内容，无需机器披露标注——优先级说明见 §5.4）。
- **密度联动**：compact 档 snippet 隐藏时标注微标随之隐藏（标注语义对象是摘要行；无摘要行则无标注——规则登记）。

### 5.2 详情 meta 行版式

- **落位**：viewer-meta 行之后插入 .viewer-summary 行（阅读区纵向顺序见 §3.2：meta → 摘要行 → 属性分区 → 正文）。
- **版式**：标注微标「自动生成」（组头弱化先例排版，与列表卡同词同族）+ 摘要文本（font-size-caption-lg 12.5px / text-dim / 2 行 clamp 安全阀防算法超长 / min-width:0）。
- **手动摘要优先**：展示手动 summary 文本，无「自动生成」标注（用户内容自明；§5.4）。
- **与 spec §7「详情 meta 行」口径的衔接**：摘要行落在 meta 区（viewer-meta 之后、正文之前），标注与摘要同排——解释登记见附录 C-3。

### 5.3 「自动生成」标注纪律

- 排版：组头弱化先例族（micro/600/text-faint/0.08em）——弱化是纪律本身，禁 badge 化（badge 族语义占用）、禁图标化（批 1 图标预算）、禁加粗/主色。
- 文案：「自动生成」锁定；标注为文本通道（双通道纪律：摘要来源有文本披露，不靠颜色单通道）。
- 落位汇总：列表卡 = meta 行首微标；详情 = 摘要行首微标——同词同族两表面，一处配方。

### 5.4 与手动 summary 冲突时的展示优先级

- **优先级：手动 front-matter summary > 自动摘录**（spec EARS 锁定）。
- 展示行为：手动优先 → 列表卡 snippet 显示手动摘要（既有 meta.summary 行为零回归），无标注；详情摘要行显示手动摘要文本，无标注。无手动 → 自动摘录 + 「自动生成」标注。两者皆无 → 降级（§5.5）。
- 理由：用户手写内容为主（数据主权）；标注仅服务机器生成的诚实披露（披露纪律族：0.14.0 引用披露、0.16.0 搜索截断披露同哲学——机器产生的内容明示来源）。

### 5.5 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 摘要生成 = 异步分片计算：状态栏常驻指示位披露「正在生成摘要 {n}/{N}」（视频下载指示位先例 StatusBar.tsx:40-54 同族；进度 n/N + 完成自清）。不加取消按钮（系统内部计算非用户发起批量操作，与 watcher 刷新同语义——批量取消模式不适用，登记理由）。展示面（列表/详情）无加载态：缓存命中即同步读取（.kbmeta/summaries mtime 失效机制属前端/架构域） |
| 空（降级） | 空笔记/纯媒体笔记 → PRD 定稿降级空态文案「无文本内容」：详情摘要行渲染降级文本（text-faint，无标注）；列表卡 snippet 行降级为隐藏（扫描面零噪音；既有「无摘要即无 snippet 行」行为零回归——解释登记见附录 C-3） |
| 错误 | 单篇生成失败 → 该笔记摘要行隐藏（阅读不阻断）+ 状态栏一次性披露「摘要生成失败」；首次全库计算失败 → 状态栏分类披露，展示面降级隐藏（不呈半态） |
| 有值 | 列表卡：snippet = 摘要文本（+ meta 行首标注微标）；详情：摘要行 = 标注微标 + 摘要文本 |
| 边界 | 超短正文（单句）→ 摘录 = 全文，标注仍在（诚实口径：仍为机器生成）；mtime 变化 → 缓存失效重算，展示面零感知（重算完成一次性替换，无中间态无闪烁）；摘要超长 → 2 行 clamp 安全阀 |

### 5.6 token 引用

列表卡：list-item-snippet / list-item-meta / tag-chip 既有；标注微标 = 组头先例四 token（font-size-micro / text-faint / 600 / 0.08em）。详情：viewer-summary 新类（font-size-caption-lg / text-dim / 2 行 clamp / min-width:0）+ 标注微标同族。零新颜色 token、零新间距字面量（clamp 行数为结构值）。

### 5.7 a11y

- 标注「自动生成」= 文本通道（摘要来源披露不靠颜色单通道）。
- 摘要行与正文层级：字号差（12.5/12 vs 正文 14-16 阅读档）+ 色阶差（text-dim vs text）双维——squint test 一眼可辨主次。
- 降级文案「无文本内容」具体诚实（PRD 定稿，非空洞占位）。
- 详情摘要行纯文本无交互语义；列表标注微标为文本（屏幕阅读器随 meta 行读出，无语义歧义——紧邻摘要行）。

### 5.8 暗色

零新颜色 token；snippet / 标注微标 / viewer-summary 全既有 token 族暗值；暗色分区零改动；COLOR_TOKENS 零改动。

### 5.9 窄窗防御

- 列表卡宽 --layout-list-width 340px 固定；标注微标 + 标签 chips 在 list-item-meta 既有 flex-wrap 行内折行（L939-945 既有）；微标短文本无逐字竖排风险（登记 nowrap 于微标）。
- 详情摘要行 840px 阅读列内 2 行 clamp + min-width:0；标注微标 nowrap。
- compact 密度档：snippet 与标注微标同隐藏（§5.1 规则），零密度联动新风险。

---

## 6. 页面设计提示词（供前端子代理直接消费）

> 通用约束（五段共用）：消费既有 .btn 家族 / .card 族 / EmptyState / 模态遮罩族 / form-row 族 / 右侧面板族（link-panel 配方），禁另起体系；一切视觉参数走 token 引用（分区外零字面量，tokens.test ①）；动效仅 fast 150ms（hover/选中/淡入）与 base 250ms（面板入场/上浮动效）两档，入场复用 kb-rise-sm-in / kb-fade-in 先例，禁新缓动（既有 ease-standard 与 ease-out 两档够用）、禁弹跳缓动（P0-3）、禁动画 width/height/top/left/margin（零布局属性动画红线）；reduced-motion 由全局归零规则（global.css L384-389）自动覆盖，零逐组件处理、零 JS 动效、零 matchMedia；退场即时（条件渲染卸载，不做退场状态机）。

### 提示词 1：Icon 组件与空态迁移（C110）

组件结构：新建 src/renderer/components/Icon.tsx（name + size 档 props，渲染 svg viewBox 24 / fill none / stroke currentColor / stroke-width 1.5 / round cap/join）+ path 常量表独立文件（§1.3 十五枚迁移名 + network + sliders-horizontal，每枚 name/语义/来源三行注释，MIT attribution）；EmptyState 增 iconNode?: ReactNode 通道（旧 string 弃用，11 处调用点切换）。尺寸一律经 --icon-size-sm/md/lg 三档 token（width/height 引用 token，禁裸 px——分区外零字面量）。动作行 8 枚替换：按钮内 Icon size=md + gap var(--space-xs) + 文字，激活态类零改动；空态替换：Icon size=lg 置入 .empty-state-icon 容器（容器 52px/渐变/入场动画零改动，glyph 色继承容器 color，EmptyState 分区补 color: var(--text-dim) 一行——升级路径 --accent-strong 见 §1.4）；装饰一律 aria-hidden。动效：零新动效（容器 kb-fade-in 既有）。reduced-motion：全局归零自动覆盖。走查：§1.4 S4 清单（空态代表 5 站点 × 明暗双底 + 动作行全景）。

### 提示词 2：设置 · 备份分区（C91）

组件结构：SettingsDialog 内新分区「备份」（settings-divider + sidebar-title 同族零新样式），五行 form-row（backup-enabled checkbox 开关 / backup-frequency radio-group 每日·每周 / backup-retention editor-input number / backup-dir form-inline：editor-input readOnly +「选择…」btn——kb-root 行同族，dialog:chooseDir 选定 + config:set 持久化、取消不写入、缺键回落「未选择」/ storage-last-backup 迁移行联动零改动）；开关关闭 → 频率/保留/目录三行控件 disabled；非法 N → form-hint form-hint-error 近场披露 + 值回落；SETTINGS_ROWS +4 行与 section 迁移同步（单测断言更新）。状态栏披露经 backup:start/progress 复用通道（文案定稿 §2.7 逐字）。token：全既有族零新值；checkbox accent-color 既有。动效：零新动效（表单控件过渡族既有 fast 档）。reduced-motion：自动覆盖。走查：960px/1024×600 设置对话框分区截图（含备份目录行已选/未选定态）。

### 提示词 3：阅读区 · 属性分区（C83）

组件结构：动作行「编辑」后插纯文本按钮「属性」（开合态 = btn-panel-active 同族浅染）；内嵌分区 .note-attributes 落 viewer-summary 之后、viewer-body 之前（§3.2 顺序）；分区头 = 组头弱化排版（micro/600/text-faint/0.08em）「属性」+ 计数 + 「添加属性」btn-sm；列头行（micro「属性名」「属性值」）；键值行 = editor-input ×2 + 删除 btn-sm（hover/焦点渐进披露，visibility 占位零抖动——搜索历史删除先例配方）；尾行类型提示 form-hint + 保存/取消（保存执行中禁用，任务锁）；空态 = EmptyState（sliders-horizontal glyph lg + 定稿文案 §3.4）。保存走既有 note:update（乐观锁 + CONFLICT 既有族）；VALIDATION 错误近场披露（文案公式 §3.4）。a11y：aria-label 行语义 + 列头 + Tab 序 + 焦点环全局；Esc 不登记（内嵌分区非浮层）。token：editor-input/btn/btn-sm/form-hint/form-hint-error/组头四 token/激活浅染族，零新色值。动效：零新动效。reduced-motion：自动覆盖。走查：960px 键值行折行 + 动作行 17 按钮截图。

### 提示词 4：阅读区 · 相关面板（C88）

组件结构：新组件 RelatedPanel（.related-panel = link-panel 同配方：absolute right var(--space-xl) / top var(--space-lg) / width var(--layout-outline-width) / z-index 45 / surface+border+radius-lg+shadow-lg / 入场 kb-rise-sm-in base 250ms）；入 setViewerPanel 互斥组第五成员 'related'（§4.1 建议）；动作行「命中」后插按钮（Icon network md + 文字「相关」，title 状态感知，恒显有选中）；命令面板 note.related 双入口同函数。面板内：标题组头「相关笔记」；top-N 列表项两行（标题 ellipsis + 理由微行 caption/text-dim，文案口径 §4.3 定稿逐字）；hover bg-hover；当前项 accent-softer 浅染；点击 selectNote。五态：轻文本加载 / EmptyState 空态（network glyph lg + 定稿文案）/ 错误轻文本 + 重试 btn-sm + 状态栏披露 / 列表 / 边界（§4.4）。Esc：closeTopLayer 序表 hitsPreview 后插位（四处同步 §4.5），关闭 = setViewerPanel(null)，焦点回还按钮。a11y 全路径：Tab/方向键流转 + Enter 打开 + 当前项高亮 + Esc 焦点回还（P1 欠账零顺延）。token：全既有族零新值。reduced-motion：入场动画全局归零，功能零缺失（面板直出）。走查：960px 面板容纳算式（§4.9）+ 动作行 18 按钮截图 + 明暗双底面板截图。

### 提示词 5：摘要展示（C92）

组件结构：列表卡——.list-item-snippet 数据源改「手动 summary → 自动摘录 → 隐藏」链（既有行零结构改动）；.list-item-meta 行首插「自动生成」标注微标（组头弱化先例配方：font-size-micro/600/text-faint/0.08em，仅自动来源时渲染，compact 档随 snippet 同隐藏）；详情——viewer-meta 后插 .viewer-summary 行（标注微标 + 摘要文本 font-size-caption-lg/text-dim/2 行 clamp/min-width:0；手动摘要无标注；降级「无文本内容」text-faint 无标注）。首次全库计算进度走状态栏常驻指示位「正在生成摘要 {n}/{N}」（视频下载指示位先例），不加取消。token：全既有族零新值。动效：零新动效（摘要替换为一次性文本更新，无过渡——防列表闪烁）。reduced-motion：自动覆盖（本屏零动效）。走查：列表卡明暗双底 + 详情摘要行 + compact 档联动截图。

---

## 7. Esc 序表与互斥登记汇总（批 1 快照）

**批 1 变更后 closeTopLayer 终态序表摘录（浮层段，粗体 = 批 1 新插位）**：

commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁）→ tagDialog（锁）→ templateDialog → advancedFilter → backupDialog（锁）→ importDialog（锁）→ lightbox → inNoteFind（非模态）→ hitsPreview（非模态）→ **relatedPanel（非模态，C88，关闭 = setViewerPanel(null)，焦点回还「相关」按钮）** → captureOverlay（非模态）→ unsavedChanges → tagsManage（锁；与 tagColorPicker 同开态前置专检）→ renameConfirm（锁）→ mergeConfirm（锁）→ tagColorPicker（非模态，组末）→ 焦点模式 → 编辑态 → 搜索态。

**登记差异表**：

| 项 | 批 1 处置 | 理由 |
|---|---|---|
| relatedPanel（C88） | 入序表（hitsPreview 后），不入 overlayOpen | 任务口径锁定；非模态阅读区会话浮层族 |
| 属性分区（C83） | 不入序表 | 内嵌分区非浮层；关闭路径 = 按钮再点/取消（§3.6） |
| overlayOpen 名单 | 零改动（18 项不变） | 批 1 无新模态对话框 |
| setViewerPanel 互斥组 | 四成员 → 五成员（'related'，建议裁定；erratum ③：联合类型扩展未采纳——实落机制为双向互斥 effect + 模块级信号源，见 §4.1 勘误脚注，行为零差） | §4.1 理由四点 |
| 备份分区（C91） | 零浮层（设置对话框内分区；目录选择走 dialog:chooseDir 系统对话框，非应用内浮层） | 设置即入口 |

**四处同步义务**（relatedPanel 插位落地时）：序表头注释（shortcut-table.ts）/ closeTopLayer 实现 / overlayOpen 判定（零改动确认）/ 本文档序表摘录。

---

## 8. accent 配额、认知负荷与累加宽自查

- **accent 每屏 ≤2 配额核算（阅读区常态屏）**：列表选中态 1 处 + 动作行激活态（0-1 处，面板/置顶/焦点开时）；相关面板「当前项」浅染为交互瞬态高亮（非持续视觉面），不占常驻配额；空态 glyph 默认 --text-dim 不占配额（升级 --accent-strong 须复核，§1.4）。设置对话框/属性分区/摘要行：零 accent 大面积使用（表单控件 accent-color 为系统级细着色，不计视觉面）。
- **认知负荷**：互斥组五成员 = 任一时刻至多 1 面板可见（互斥保证单见）；属性分区键值行 ≤4 行/屏为舒适区，10+ 行登记边界走查（§3.4）；相关面板 top-N 建议 8（扫描面）。
- **动作行累加宽（Bug #3 风险区登记）**：批 1 后动作行 16→18 枚（+属性 +相关）；viewer-actions flex-wrap 在位（global.css L1156-1160）；960px/1024×600 截图走查入附录 B。
- **命令面板动作数**：34→36（note.attributes / note.related），≤3/批纪律达标；搜索优先、浏览为辅口径不变。

---

## 附录 A：a11y 验收清单套用（uiux §6.4 十项 × 批 1 五特性逐项预演）

| # | 清单项 | C110 图标 | C91 备份分区 | C83 属性分区 | C88 相关面板 | C92 摘要 |
|---|---|---|---|---|---|---|
| 1 | 正文/辅助文字明暗双底 ≥4.5:1；UI 组件边界 ≥3:1；色点类 ≥3:1 | 达标：glyph --text-dim 双底 ≥3:1（§1.4 核验点 3，实算为准）；动作行图标随文字色 | 达标：全既有族（form-hint/text-dim 暗值既有口径） | 达标：键值输入 editor-input 族既有；错误 --danger 族文本通道 | 达标：理由微行 text-dim/caption 既有；标题 text 正文档 | 达标：snippet/text-dim 既有；标注微标 text-faint 为元信息级（组头先例同档，非正文） |
| 2 | 图标按钮 title + aria-label 双全；装饰 glyph aria-hidden | 达标：动作行图标+文字按钮（文字 = 可访问名 + 图标 aria-hidden + title 状态感知）；空态 glyph 容器 aria-hidden 既有 | 不适用（无图标） | 达标：入口为纯文本按钮；空态 glyph aria-hidden（EmptyState 既有） | 达标：「相关」按钮文字 = 可访问名 + network 图标 aria-hidden + title 双文案；空态 glyph aria-hidden | 不适用（无图标；标注为文本） |
| 3 | 键盘全路径：入口可达、面板内流转完整、当前项高亮、Esc 关闭焦点回还 | 不适用（无交互面） | 达标：Tab 序（开关→频率→保留代→目录选择）+ radio 方向键原生语义；设置对话框 Esc 既有 | 达标：Tab 序全路径（§3.6）；Esc 不登记为显式决策（内嵌分区，§3.6）+ 关闭路径明确 | 达标：Tab/方向键/Enter/Esc + 焦点回还「相关」按钮（§4.6，P1 欠账零顺延） | 不适用（纯展示面） |
| 4 | 新浮层无自建 window Esc 监听；closeTopLayer 序表四处同步 | 不适用 | 不适用（零浮层） | 不适用（内嵌分区不入序表，决策登记 §3.6） | 达标：relatedPanel 入序表四处同步清单（§4.5/§7），零自建监听 | 不适用 |
| 5 | reduced-motion 下动效归零且功能不缺失 | 达标：容器 kb-fade-in 全局归零覆盖，glyph 直出功能零缺失 | 达标：零新动效 | 达标：零新动效 | 达标：面板入场 kb-rise-sm-in 归零后面板直出（条件渲染语义不变） | 达标：零动效（摘要一次性替换） |
| 6 | 状态双通道（文本 + 色点/图标），不靠颜色单通道 | 达标：激活态 = 类族浅染 + 按钮文字切换（如「置顶」/「已置顶」）既有双通道 | 达标：开关 = 勾选态 + 可见文字；错误 = 文本通道 | 达标：错误 = 近场文本；开关无（无开关） | 达标：理由 = 文本通道；当前项高亮 = 浅染 + 键盘态（非仅颜色） | 达标：「自动生成」标注本身即文本通道；降级 = 文本 |
| 7 | 空态挂 EmptyState 统一形态；loading ≠ empty 语义区分 | 达标：11 处迁移全部在 EmptyState 体系内（形态升级零槽位改动） | 达标：最近备份「尚未备份」为行内回落文案（设置行非空态组件场景，既有口径） | 达标：属性空态 EmptyState（glyph+title+description+actions 四件全）；无加载态（切片即得） | 达标：加载 = 轻文本 / 空 = EmptyState 严格区分（§4.4） | 达标：降级「无文本内容」为行内文案（摘要行非 EmptyState 组件场景——单行文本形态，登记：EmptyState 五件套用于面板/区块级空态，行级空态用轻文本，与「正在初始化…」先例同族） |
| 8 | 错误经 run() 落状态栏中文；成功终态单面披露；破坏性操作 confirm 明示影响 | 不适用 | 达标：备份失败分类中文披露 + 下次重试句式（§2.7）；淘汰静默为策略执行非破坏性异常 | 达标：VALIDATION 近场信封 + 保存失败经 run() 中文；行删除无 confirm（低风险 + 取消即还原，§3.3 登记）；写冲突 CONFLICT 既有族 | 达标：计算失败轻文本 + 重试 + 状态栏中文（§4.4） | 达标：生成失败状态栏中文「摘要生成失败」单面披露 |
| 9 | 暗色新增颜色入 COLOR_TOKENS 名单 + 暗色分区对应校 | 达标：零新颜色 token（图标尺寸三枚为结构类豁免，design-tokens.css 登记） | 达标：零新颜色 token | 达标：零新颜色 token | 达标：零新颜色 token | 达标：零新颜色 token |
| 10 | 窄窗（最小支持宽度 960px）无竖排/溢出/遮挡 | 达标：动作行 flex-wrap 在位；图标 20px 不撑行 | 达标：form-inline/radio-group 折行既有（§2.9） | 达标：键值行 flex 折行 + 动作行 17 按钮走查（§3.8） | 达标：面板容纳算式 420≥264（§4.9）+ 动作行 18 按钮走查 | 达标：meta 行 flex-wrap 既有 + 微标 nowrap（§5.9） |

**预演结论**：十项 × 五特性全部通过或显式不适用（不适用项均附决策理由）；无 P0/P1 欠账顺延项。

---

## 附录 B：S4 走查与断言清单汇总

**截图走查（rig 隔离 userData + 种子库；明暗双底 × 窄窗双档 1024×600/1280×720 + 960px 边界）**：

1. 空态代表 5 站点 × 明暗（§1.4 清单）+ 动作行 8 图标全景 × 明暗。
2. 设置对话框「备份」分区 × 明暗（含开关关闭联动 disabled 态、保留代错误态、备份目录行已选/未选定态）× 窄窗。
3. 属性分区：空态 / 有值 5 行 / 错误态 × 明暗；960px 键值行折行 + 动作行 17 按钮。
4. 相关面板：有值（含弱关联理由行）/ 空态 / 加载轻文本 × 明暗；960px 容纳；Esc 焦点回还实测。
5. 摘要：列表卡（自动标注微标 / 手动无标注 / compact 隐藏联动）× 明暗 + 详情摘要行（自动/手动/降级三文案）× 明暗。

**结构断言（源码级测试，tokens.test 惯例）**：

1. P0-1 治理名单 19 站点（+行标随行则 20）清零 grep 断言（C110 EARS）。
2. Icon 组件唯一出口：UI 代码零裸内联 svg 断言。
3. tokens.test 13 例零弱化：值保护断言不动；本批新增三枚 token 不入必备名单与 COLOR_TOKENS（名单零改动确认）。
4. settings-search 完整性单测更新（+4 行 id / 分区名清单 / 逐 id show() 接线）。
5. Esc 序表四处同步断言（若项目有 shortcut-table 结构断言惯例则同步；relatedPanel 插位）。

---

## 附录 C：解释性裁定与建议项登记（供编排者/架构师复核）

| # | 事项 | 设计侧裁定/建议 | 性质 |
|---|---|---|---|
| C-1 | 置顶行标（ItemList.tsx:323，U+2605，第 20 站点） | 建议随批 1 迁移（star 同名图标零边际成本）；spec 锁定 19 站点为验收名单口径不变 | advisory |
| C-2 | C83 编辑区入口 | 本批不做（MarkdownEditor 零 front-matter 触达面实读核实）；when 守卫 = 有选中且非编辑态；编辑态属性入口若需要另批评估 | advisory |
| C-3 | C92 降级文案「无文本内容」落位 | 详情摘要行渲染降级文本；列表卡 snippet 降级为隐藏（扫描面零噪音 + 既有行为零回归）——spec「呈降级空态文案」在详情阅读面落实 | 解释登记 |
| C-4 | C91「数据备份」（立即备份入口）行分区归属 | 留「存储体检」（spec §7 新分区锁定最小集口径；迁移改变搜索分区归属面大于收益） | advisory |
| C-5 | C88 互斥组落位 | 建议第五成员（§4.1 理由四点）；若架构选独立声明，须同时解决与四成员重叠 | 建议待裁定 |
| C-6 | C91 计划备份目标目录语义 | **已裁定销项（2026-12-23 编排者中转 · 架构师 system-design §2.1 终稿）**：config backup 段增第四键 dir?——dialog:chooseDir 既有频道选定 + config:set 持久化；否决「沿用 C06 会话内存目录」（不落盘无法支撑主进程调度）与否决「固定默认目录」（对备份特性是危险默认）。本契约 §2 已落实 +backup-dir 行（§2.1/§2.2/§2.8）；dir 无默认值 | 销项 |
| C-7 | C88 top-N 的 N | 设计侧建议 8（架构常量优先） | 建议 |
| C-8 | C92 首次全库计算进度指示位 | 不加取消按钮（系统内部计算非用户批量操作，§5.5 理由） | 解释登记 |

---

## RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "置顶行标随行迁移（C-1）", 理由: "spec 批 1 锁定 19 站点，uiux §4.7 star 行含列表行标第 20 站点（U+2605 命中 P0-1 主正则区）；同名图标已在批 1 常量表内，.pin-star 单行改动，不迁移则 U+2605 残留至批 2"}
  - {建议项: "C88 相关面板入互斥组第五成员（C-5）", 理由: "四成员同为右侧 z-45 宽 240px 同槽位面板，独立声明必重叠；setViewerPanel 互斥语义零新逻辑；独立先例（同步面板）前提是不同阶梯不同形态，不满足"}
  - {建议项: "C83 编辑区入口本批不做（C-2）", 理由: "MarkdownEditor 实读零 front-matter 触达面；spec §7「阅读区/编辑区」为位置描述，阅读区位 + when 守卫已覆盖批 1 验收"}
  - {建议项: "C91 目标目录语义已裁定销项（C-6，2026-12-23 编排者中转小改）", 理由: "架构师 system-design §2.1 终稿增 dir? 键（dialog:chooseDir + config:set 持久化，否决会话内存目录与固定默认目录两案）；本契约 §2 设置面已同步 +backup-dir 行（五行结构、SETTINGS_ROWS +4），无待决项"}
  - {建议项: "空态 glyph 色 --text-dim 默认 + --accent-strong 升级路径（§1.4）", 理由: "11 处空态与动作行激活态同屏时 accent 配额（每屏 ≤2）保护；emoji 彩色 → 单色描边整体基调下调为预期变化，S4 双底走查为决策点"}
  - {建议项: "Cognee 知识库工具本会话不可用", 理由: "全局规则要求任务前 recall / 任务后 remember；本子代理会话工具集中无 Cognee MCP 工具，按「检索为空则正常执行」口径推进，沉淀请编排者代录（日期/任务/结论/坑：批 1 设计契约三产物落盘 + C110-C92 五屏七要素 + 附录 C 八项登记）"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/batch1/design-tokens.css", line: "全文（插入位置/增补程序/暗色豁免/COLOR_TOKENS/值保护五项声明）", 说明: "三枚 --icon-size token 按 C18 分区增补程序；结构类暗色豁免（--motion-* 同族）；非颜色类不入 COLOR_TOKENS；既有 token 零改动"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/design-tokens.json", line: "iconSize.sm/md/lg + discipline 五键", 说明: "机器可读快照：三档值 16/20/24px + 用途 + 消费方 + 暗色豁免布尔 + 增补/名单/值保护/非 token 化/零依赖纪律声明"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§1.3 迁移映射表（15 名 + 2 新增 + 行标注）", 说明: "批 1 迁移逐枚：U+ 码位现状（性质标注）→ kebab-case 图标名 → 语义/位置（文件:行号）/尺寸档/替换要点"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§1.4（容器保留 + glyph 24px 走查五核验点 + S4 双底截图清单）", 说明: "D5 落地：52px 容器零改动；glyph 色裁定与升级路径；明暗双底对照清单 10+2 张"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§2（C91 七要素 + §2.7 状态栏文案定稿 + §2.8 搜索兼容）", 说明: "新分区「备份」四行；SETTINGS_ROWS +3 与 section 迁移；「备份」query 过滤行为与变化面登记"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§3（C83 七要素）+ §4（C88 七要素 + §4.5 Esc 插位四处同步）", 说明: "属性内嵌分区形态裁定四点理由；相关面板互斥组建议 + 理由文本形态裁定 + 弱关联文案口径 + hitsPreview 后插位"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§5（C92 七要素：标注落位三理由 + 手动优先级 + 降级「无文本内容」PRD 定稿）", 说明: "列表卡 meta 行首微标（clamp 裁切/密度/结构三理由）；详情摘要行版式；compact 联动规则"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "§6 五段提示词 + 附录 A 十项 × 五特性预演表 + 附录 B 走查断言清单", 说明: "前端直接消费件：组件结构/token 清单/动效两档与 kb-rise-sm-in 先例/reduced-motion 全局归零；a11y 十项逐项预演无欠账顺延"}
  - {artifact_ref: "src/renderer/styles/global.css（只读核实）", line: "L11-290 token 分区/L1096-1133 空态容器/L2297-2318 组头先例/L2336-2351 面板配方/L1156-1160 flex-wrap/L384-389 reduced-motion", 说明: "设计契约全部先例锚点实读核实（未修改任何源码与样式）"}
  - {artifact_ref: "src/renderer（只读核实）", line: "ViewerEditor.tsx:426-525 动作行/SettingsDialog.tsx:342-350 kb-root 行（backup-dir 行同族形态依据）与 575-862 form-hint-error 与备份行/settings-search.ts:21-45 行清单/shortcut-table.ts:45-54 序表/tokens.test.ts:26-112 名单/backup-status.ts 文案/MarkdownEditor.tsx 零 front-matter/ItemList.tsx:312-337 列表卡", 说明: "七要素与文案口径的源码依据；HEAD 4d90f4d 只读"}
  - {artifact_ref: "deliverables/expert-team-20/batch1/DESIGN.md", line: "头部小改记录行 / §2.1 五行结构表（backup-dir 行）/ §2.2 / §2.7 / §2.8 / §6 提示词 2 / 附录 C-6", 说明: "2026-12-23 编排者中转小改：backup 段第四键 dir? 设置面落实（SETTINGS_ROWS +4、行序随键序终稿 enabled/frequency/retention/dir、C-6 销项）；design-tokens.json/css 维持不变"}
```

---

*本契约为批 1 设计侧唯一交接依据。设计侧未修改任何源码与样式文件（三产物落盘 batch1/）；现状引用均实读源码核验（文件:行号）；锁定项以 Spec 与编排者裁决为准，附录 C 八项为设计侧解释性登记与建议。*