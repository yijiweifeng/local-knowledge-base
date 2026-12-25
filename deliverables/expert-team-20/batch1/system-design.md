# LocalKnowledgeBase expert-team-20 批 1（v0.17.0）细化设计 — system-design

- 角色：首席架构师 高见远（MVP 开发专家团）
- 日期：2026-12-23
- 产物定位：批 1 五特性（C110/C91/C83/C88/C92）实现级设计的唯一交接依据，供 Phase 3 开发与 Phase 4 测试消费；与设计师 DESIGN.md（batch1/）互为表里——DESIGN.md 管呈现层（布局/文案/走查），本文管数据面/契约面/主进程编排面。
- 依据：源码仓 `E:\workspace\商城\knowledge-base`（HEAD 4d90f4d，只读参考，引用注明 文件:行号）+ `docs/spec.md`（唯一依据）+ `docs/architecture.md` + `docs/uiux.md` + `batch1/DESIGN.md`（设计师契约）。
- 硬约束遵守：本文不修改任何产品源代码与样式；文档内符号引用一律 U+ 码位记法（P0-1）；无 emoji 作功能图标；无紫粉渐变；每条结论挂源码锚点或上游文档章节。
- 编排者中转三条（2026-12-23 Phase 2 协调）已纳入：① C91 目标目录语义本文 §2.1 锁定；② C88 面板落位本文 §4.5 裁定（互斥组第五成员，与设计师 C-5 建议一致）；③ C110 迁移名单终口径 = 20 站点（本文 §1.6 终表）。

---

## 0. 批 1 总览与施工序

| 施工序 | 特性 | 路线（Spec §2 锁定） | 层落位（架构 §1.10 判定表） | 新增 IPC | 新增落盘 |
|---|---|---|---|---|---|
| 1 | C110 图标体系统一 | A（纯原生） | renderer（Icon.tsx + icon-paths.ts + 20 站点替换 + 结构断言测试） | 零 | 零（代码级常量） |
| 2 | C91 定时备份与保留策略 | A（纯原生） | main（BackupScheduler + config backup 段）+ renderer（设置分区） | 零（复用 config:get/set + backup:start/progress + dialog:chooseDir） | userData/config.json backup 段（可选段零键增量） |
| 3 | C83 属性编辑器 | A+B | shared（类型）+ core（FrontmatterCodec/NoteService 扩展）+ renderer（属性面板）+ mcp（只读输出扩展） | 零（note:read/update 载荷扩展） | notes/*.md front-matter 自定义键（FRONTMATTER_KEYS 扩展白名单机制） |
| 4 | C88 智能相关笔记 | B+A | shared（related-notes.ts 纯函数）+ core（RelatedNotesService 增量缓存）+ main（IPC 注册）+ renderer（相关面板） | **note:related（批 1 唯一新增）** | 零（内存态，不落盘） |
| 5 | C92 摘录式自动摘要 | B+A | shared（summary.ts 纯函数）+ core（SummaryService 缓存独占写）+ main（SummaryScheduler 编排）+ renderer（列表卡/详情摘要行） | 零（note:list/read 载荷扩展 + kb:changed 泵复用） | .kbmeta/summaries/<noteId>.json（原子写+损坏隔离） |

通用纪律（Spec §9 批次级，逐迭代必过）：`npm run typecheck` + `npm test` 全量、受保护基线零弱化（note-service 30 / bulk-service 31 / siyuan 族 192 / history-service 24 / draft-guard 8 / tokens 13）、一特性一提交（中文 conventional）并推送、960px 最窄窗口走查（main/index.ts:264）、图标一律 Icon 组件。

---

## 1. C110 图标体系统一（治理）

### 1.1 文件组织与 ≤300 行拆分方案

两个新文件（Spec §4 锁定：「Icon.tsx 组件唯一出口 + path 常量表独立文件」）：

| 文件 | 职责 | 批 1 预估行数 | 拆分预案（逼近 300 行时） |
|---|---|---|---|
| `src/renderer/components/Icon.tsx` | 组件唯一出口：props 校验、svg 渲染、a11y 属性分发；**组件内禁裸内联业务 svg**（仅本文件持有唯一 <svg> 模板） | 约 60-90 行 | 无需拆分（单一职责天然短小）；若未来加变体逻辑，拆 `icon-a11y.ts` 纯函数 |
| `src/renderer/components/icon-paths.ts` | path 常量表：`ICON_PATHS: Record<IconName, IconPathDef>` + `IconName` 联合类型导出 + 文件头 MIT 许可全文 + 每枚 name/语义/来源三行注释（uiux §4.5 建议锁定项；DESIGN.md §1.1） | 批 1 = 17 枚（15 迁移名 + 2 新增，DESIGN.md §1.3）约 120-160 行 | 批 2-4 增量（uiux §4.10 每批约 5 枚）累计逼近 300 行时，按功能域拆分：`icon-paths-core.ts`（导航/操作通用族）+ `icon-paths-objects.ts`（空态物件族）+ `icon-paths-media.ts`（媒体族），主文件保留 `export const ICON_PATHS = { ...CORE, ...OBJECTS, ...MEDIA }` 聚合与类型导出（聚合文件恒短）。拆分触发线 = 250 行（预警），300 行为硬上限（code-organization 规范 §4 规则 2；Spec §11 坑 #12「新增从严」） |

常量条目形态（每枚三行注释 + 数据）：

```ts
/** menu-list：目录/大纲（阅读区动作行、大纲面板标题）
 *  来源：Tabler Icons（MIT License）path 常量提取——代码级 vendoring，非 npm 依赖
 *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
'menu-list': { d: ['M4 6h16', 'M4 12h16', 'M4 18h16'] }
```

`IconName` 类型 = `keyof typeof ICON_PATHS`（编译期白名单——传入未登记图标名即类型错误，幻觉图标零容忍；generated-code-failure-modes §3 接口存在性核验的编译期内建）。

### 1.2 Icon 组件 API 设计

```tsx
export type IconSize = 'sm' | 'md' | 'lg';  // 16 / 20 / 24px → var(--icon-size-*)（§1.7）

export interface IconProps {
  /** kebab-case 语义名（IconName 联合类型 = 常量表键集，编译期白名单） */
  name: IconName;
  /** 尺寸档，缺省 'md'（按钮内 20px 为最高频档；三档禁中间档一次性值——DESIGN.md §1.2 档位边界） */
  size?: IconSize;
  /** 布局槽位类（接入方组装，组件零样式决策） */
  className?: string;
  /** 可访问名：提供 → role="img" + aria-label + <title>；缺省 → 装饰语义 aria-hidden="true" */
  label?: string;
}
```

渲染契约（Spec §4 / uiux §4.6 锁定参数，组件内恒定）：

```tsx
<svg viewBox="0 0 24 24" width={尺寸} height={尺寸}
     fill="none" stroke="currentColor" strokeWidth={1.5}
     strokeLinecap="round" strokeLinejoin="round"
     aria-hidden={label ? undefined : 'true'} role={label ? 'img' : undefined}
     focusable="false" className={className}>
  {label !== undefined && <title>{label}</title>}
  {ICON_PATHS[name].d.map((d, i) => <path key={i} d={d} />)}
</svg>
```

a11y 双模规则（Spec §9 C110 EARS「装饰图标必须 aria-hidden；纯图标按钮 title+aria-label 双全」）：

| 场景 | 用法 | 先例锚点 |
|---|---|---|
| 图标+文字按钮（动作行 8 枚、C88 相关按钮） | 图标不带 label（装饰，aria-hidden）；按钮文字即可访问名；按钮 title 状态感知双文案保留现状 | ViewerEditor.tsx:429-435（title 双文案）；ItemList.tsx:429 todo-check aria-hidden 先例（uiux §4.4 第 5 点） |
| 纯图标按钮（批 1 无新增；批 2+ 适用） | 按钮 title + Icon label 双全（label 产出 aria-label，title 产出悬浮提示） | SearchBar.tsx:269-279 span role="button" 避免嵌套 button 的无效 HTML 手法保留（uiux §4.6） |
| 空态 glyph（11 处 + C83/C88 新空态） | 容器 aria-hidden="true" 已有（EmptyState.tsx:29），Icon 不带 label | EmptyState.tsx:29；DESIGN.md §1.5 |
| 列表置顶行标（第 20 站点） | 装饰 aria-hidden；现状 title="已置顶" 提示基线不弱化（DESIGN.md §1.5：行标语义双通道强化属 P2 跟进非批 1 阻塞） | ItemList.tsx:323 |

暗色适配：图标一律 currentColor（§1.2 渲染契约），激活态走既有按钮态类族（btn-outline-active/btn-panel-active/btn-focus-active/btn-pin-active，global.css L2297-2302 等），图标随父级 color 流动——EARS「If 主题切换暗色，图标必须随 currentColor 自动适配、零额外色值」结构性成立，零新 CSS（uiux §4.4 优点 4）。图标内禁写死色值（P0-3；DESIGN.md §1.1）。

### 1.3 D2 许可合规：vendoring 与 attribution 写法

**口径**（Spec §4 / uiux §4.4 关键口径 / DESIGN.md §1.1）：path 常量是**代码级 vendoring，不是 npm 包依赖**——package.json/锁文件零改动，「零新增 npm 依赖」红线不破（对标：项目已 vendoring rehype 插件用法于 renderer/lib/，同性质）。

**许可集选择**：Spec §4 锁定「MIT 许可图标集（Lucide/Tabler）」。执行裁定：**首选 Tabler Icons（真 MIT）**；Lucide 实际许可为 ISC（MIT 兼容族，OSI 认证）——若取 Lucide path，attribution 须如实写 ISC 而非转写 MIT（许可文本诚实纪律）。批 1 施工时逐枚标注真实来源集与版本；两集混用允许（同为 MIT/ISC 兼容族）但每枚注释独立溯源。

**attribution 注释规范**（两层，MIT 许可「保留版权 notice 与许可 notice」要求的落地）：

1. **文件头**（icon-paths.ts 顶部）：图标集名称 + 版本 + 原始仓库 URL + 完整许可文本（MIT 全文或 ISC 全文，逐集登记）+ 声明「本文件为 path 常量 vendoring 摘录，非源码复制；图标几何数据版权归各自原作者」。
2. **每枚条目**：三行注释（name/语义/来源，§1.1 示例）——来源行必须含集名与许可名。

**合规红线**：① 不得从图标集复制组件代码/React 包装（只取 path 几何数据）；② 不得移除或改写许可文本；③ attribution 注释本身是 P0-1 扫描的注释面——注释内一律 U+ 码位记法与 ASCII（许可文本天然 ASCII），不入 UI 渲染字符串（§1.5 扫描口径天然豁免注释）。

### 1.4 EmptyState iconNode 改型（D5 空态尺寸）

现状签名 `icon: string`（EmptyState.tsx:12-14，字符图标通道）。**改型裁定**（DESIGN.md §1.3 EmptyState 改型注「旧 string 通道弃用（一个 minor 内完成，不留双轨）」的执行口径）：

```tsx
export interface EmptyStateProps {
  /** 图标节点（批 1 起一律 <Icon name="…" size="lg" />；52px 容器内 glyph 落 24px 独立档——D5） */
  iconNode: ReactNode;   // 必填，改型替换 icon: string
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}
```

- **单轨切换**：`icon: string` 直接移除（非弃用并存）——11 处调用点全部在批 1 迁移名单内（§1.6），同迭代切换零双轨；渲染层内部组件无外部消费者，改型零波及。
- **容器零改动**（D5 锁定）：.empty-state-icon 52×52px / linear-gradient(160deg, bg-alt → accent-softer) / radius-xl / kb-fade-in 入场全部保留（global.css:1096-1109）；容器 font-size-2xl 行对 SVG 失效但保留或移除均零视觉影响（DESIGN.md §1.4）。
- **glyph 色**：默认 `var(--text-dim)`（DESIGN.md §1.4 三点理由：装饰性/accent 配额保护/暗色一致性）；升级路径 --accent-strong 为 S4 走查决策点，非批 1 阻塞。
- 11 处调用点切换形态：`icon="U+1F50D 字符"` → `iconNode={<Icon name="search" size="lg" />}`（逐站点见 §1.6 终表）。

### 1.5 D3 结构断言实现方案：「UI 渲染字符串 P0-1 零命中」机械化

**测试落位**：`src/renderer/components/__tests__/icon-governance.test.ts`（renderer components __tests__ 11 文件族；与 tokens.test.ts 同构——「node 环境 fs+正则，仿 ipc-contract.test.ts 源码级断言惯例」，tokens.test.ts:1-13 头注口径）。QA 若已按 Spec §9 先写该断言（Phase 2 派发口径「预期落仓红、Phase 3 转绿」），以落仓版为准，本节为设计依据口径。

**扫描面界定**（D3 锁定「UI 渲染字符串/JSX 文本」，C 类注释豁免的机械化实现）：

1. 遍历 `src/renderer/**/*.ts` + `*.tsx`（排除 `__tests__`——测试文件合法承载禁用示例与正则字面量）。
2. **只提取可渲染字符串面**：字符串字面量（单引号/双引号/模板串静态段）+ JSX 文本节点（`>` 与 `<` 之间）。**注释整体不扫描**——文件头流程注释中的 U+2192 右箭头（C 类，uiux §4.1：遍布全部源文件头注释）由此天然豁免，无需脆弱的注释剥离正则（字符串内 `https://` 的 `//` 会误伤行注释剥离法——提取法绕开该坑）。
3. **P0-1 码位区正则**（uiux §4.1 扫描区全量）：U+1F300-1F9FF（emoji）、U+2600-26FF（dingbats）、U+2700-27BF（dingbats 补充）、U+FE00-FE0F（变体选择符）、U+2190-21FF（箭头）、U+2300-23FF（misc technical）、U+2500-25FF（几何）。命中即违规（断言消息携带 文件:行号 + U+ 码位 + 上下文片段，可诊断性对齐 tokens.test.ts:152 惯例）。
4. **豁免登记册**（文件内常量数组，条目 = { 文件, 码位集, 退役条件注释 }）——豁免是**码位粒度**而非文件粒度：登记文件内出现未登记码位仍然红（防豁免面扩大）：

| 豁免条目 | 码位 | 依据 | 退役条件 |
|---|---|---|---|
| src/renderer/lib/shortcuts.ts | U+2318 / U+2325 / U+21E7 | D4 键位记号豁免类：formatCombo 单一来源产出（shortcuts.ts:119-130，uiux §4.9） | 永不退役（键位记号非功能图标，业界通行文本键帽形态） |
| src/renderer/components/ItemList.tsx | U+2611 / U+2610 | 待办框，批 2 迁移（uiux §4.7 check-square/square 行） | 批 2 迁移后移除条目 |
| src/renderer/components/SearchBar.tsx | U+2715 / U+25BE | 批 2（x / chevron-down 行） | 同上 |
| src/renderer/components/HitPreviewPanel.tsx | U+2715 / U+25B8 | 批 2（x / caret-right 行） | 同上 |
| src/renderer/components/OutlinePanel.tsx | U+25BE / U+2023 | 批 2（chevron-down / caret-right 行） | 同上 |
| src/renderer/components/ViewerFindBar.tsx | U+2715 / U+2191 / U+2193 | 批 2（x / chevron-up / chevron-down 行）；D4 边界：作功能按钮的 U+2191/U+2193 不豁免（uiux §4.9），此处为批 2 迁移前的过渡登记 | 同上 |
| src/renderer/components/MediaPlayer.tsx | U+23EA / U+23E9 | 批 2（rewind / fast-forward 行） | 同上 |
| src/renderer/components/ImportDialog.tsx | U+26A0 | 批 2（alert-triangle 行） | 同上 |

   D4 边界规则写入测试注释：U+2191/U+2193 仅当「键位提示文案」时豁免（formatCombo 产出），作功能按钮使用时不豁免——ViewerFindBar 条目即按钮用例的过渡登记，批 2 SVG 化后退役。
5. **批 1 治理名单清零断言**（EARS C110「grep 断言」）：对 §1.6 终表 20 站点逐条断言「该文件可渲染字符串面不含该行现状码位」——描述性失败消息直接给出违规站点（QA 验收名单的机械化形态）。
6. **常量表自检**：icon-paths.ts 全部 path 数据纯 ASCII（无杂散码位混入几何数据）；`IconName` 与常量表键集一致由 `keyof typeof` 类型天然保证（§1.1），测试仅补数据面 ASCII 断言。
7. **受保护基线关系**：tokens.test 13 例零触碰；本测试为新增文件新增用例（架构 §3 维度 6「无」档）。

### 1.6 批 1 迁移点位终表（20 站点 · QA 结构断言与 Phase 3 施工唯一名单）

终口径 = 编排者批准版（DECISION-LOG 2026-12-23 Phase 2 批1 行：设计师 C-1 置顶行标随行迁移获批准）：Spec 锁定的「动作行 8 枚 + 空态 11 处」19 站点 + 置顶行标 1 站点（ItemList.tsx:323，uiux §4.7 U+2605 行双点位口径）= **20 站点**。图标名对应 DESIGN.md §1.3 映射表 15 名 + 2 新增（network / sliders-horizontal，服务本批新特性，预算内——uiux §4.10 每批约 5 枚）。

**A. 阅读区动作行 8 枚**（ViewerEditor.tsx，尺寸档 md=20px；替换要点逐枚见 DESIGN.md §1.3 表 1-8）：

| # | 站点 | 现状码位 | 图标名 | 替换要点锚点 |
|---|---|---|---|---|
| 1 | ViewerEditor.tsx:434 大纲按钮 | U+2630 | menu-list | btn-outline-active 激活态随 currentColor；title 双文案保留 |
| 2 | ViewerEditor.tsx:444 链接按钮 | U+1F517 [禁用示例] | link | btn-panel-active；OQ2 条件可见性（入+出均空隐藏）零改动 |
| 3 | ViewerEditor.tsx:453 历史按钮 | U+27F2 | history | btn-panel-active；与空态同名两档两用（按钮 md / 空态 lg） |
| 4 | ViewerEditor.tsx:463 命中按钮 | U+25CE | crosshair | btn-panel-active；条件可见性（仅正文命中）零改动 |
| 5 | ViewerEditor.tsx:468 快照按钮 | U+1F4BE [禁用示例] | archive | 纯动作按钮；run() 落状态栏口径零改动 |
| 6 | ViewerEditor.tsx:476 焦点按钮 | U+26F6 | expand | btn-focus-active；按钮文字随 focusMode 切换零改动，图标恒 expand |
| 7 | ViewerEditor.tsx:478 导出按钮 | U+21D7 | arrow-up-right | 与「导出 PDF」纯文本按钮相邻同族；title 保留 |
| 8 | ViewerEditor.tsx:523 置顶按钮 | U+2605 | star | btn-pin-active 已置顶态；文字随 pinned 切换零改动 |

**B. 空态 11 处**（EmptyState iconNode 通道，尺寸档 lg=24px；§1.4 改型同迭代切换）：

| # | 站点 | 现状码位 | 图标名 |
|---|---|---|---|
| 9 | CommandPalette.tsx:204 命令面板无匹配 | U+1F50D [禁用示例] | search |
| 10 | ItemList.tsx:472 列表搜索无结果 | U+1F50D [禁用示例] | search |
| 11 | ItemList.tsx:65 过滤无结果 | U+1F9F9 [禁用示例] | filter-off |
| 12 | ItemList.tsx:364 回收站空 | U+1F5D1 [禁用示例] | trash |
| 13 | ItemList.tsx:413 待办空 | U+1F4CB [禁用示例] | clipboard-list |
| 14 | TemplateDialog.tsx:110 模板空 | U+1F4CB [禁用示例] | clipboard-list |
| 15 | ItemList.tsx:559 知识库空 | U+1F5D2 [禁用示例] | file-text |
| 16 | ViewerEditor.tsx:332 阅读区未选择 | U+1F4D6 [禁用示例]（erratum ①：原表列 U+1F3D6 系笔误，实际值为 book 形——iter-1 已按实际值施工，详见 §10） | book-open |
| 17 | Sidebar.tsx:130 侧栏暂无标签 | U+1F3F7 [禁用示例] | tag |
| 18 | FilterPanel.tsx:78 过滤面板暂无标签 | U+1F3F7 [禁用示例] | tag |
| 19 | HistoryPanel.tsx:135 历史面板空 | U+27F2 | history |

**C. 置顶行标 1 站点**（编排者批准随行迁移，DESIGN.md §1.3 注）：

| # | 站点 | 现状码位 | 图标名 | 替换要点 |
|---|---|---|---|---|
| 20 | ItemList.tsx:323 列表置顶行标 | U+2605 | star | 尺寸档 sm=16px；.pin-star font-size-caption → var(--icon-size-sm) 单行改动；color var(--accent) 不变（DESIGN.md §1.2 行内档落点） |

**D. 批 1 新增图标 2 枚**（非迁移，服务新特性；DESIGN.md §1.3 新增表）：

| 图标名 | 语义 | 落点 | 尺寸档 |
|---|---|---|---|
| network | 关联/关系网络 | C88 相关面板按钮（动作行，20px）+ 相关面板空态 glyph（24px） | md + lg |
| sliders-horizontal | 属性/可配置项 | C83 属性分区空态 glyph（24px）；C83 入口为纯文本按钮不占图标（DESIGN.md §1.3 新增表命名理由行） | lg |

批 1 常量表合计 **17 名**（15 迁移 + 2 新增）。批 2 长尾 10 名（check-square/square/x/chevron-down/chevron-right/caret-right/rewind/fast-forward/chevron-up/alert-triangle，uiux §4.7 批 2 行）随批 2 触达搭载，不入批 1 名单。

### 1.7 Token 增补与暗色纪律

- 必增三枚：`--icon-size-sm` 16px / `--icon-size-md` 20px / `--icon-size-lg` 24px——结构类尺寸 token，**暗色豁免**（尺寸与主题无关，--motion-* 同族先例；uiux §3.3 表「必增」行；Spec §8）。插入位置与增补程序按设计师产物 `batch1/design-tokens.css`（C18 分区增补程序先例，global.css:173-175 注释口径）。
- **不入 COLOR_TOKENS 名单**（非颜色类；DESIGN.md RoleVerdict evidence 行「非颜色类不入 COLOR_TOKENS」）；tokens.test.ts 的 COLOR_TOKENS 名单（tokens.test.ts:77-112）零触碰。
- tokens.test 名单同步（建议项）：NEW_TOKENS 清单（tokens.test.ts:36-60）追加三枚 + 注释登记「0.17.0 批 1 C110」——清单保持全量盘点口径；断言②（名单 token 在分区内全部定义，tokens.test.ts:156-160）持续通过，属**强化**非弱化（受保护基线 13 例零弱化口径不变）。
- 消费方：Icon 组件 width/height 引用 token（DESIGN.md §1.3 组件结构段「width/height 引用 token，禁 px 字面量——分区外零字面量」，tokens.test 断言①口径）。

### 1.8 C110 明确不做

- 不做图标字体/图标库 npm 引入（红线 + ADR-002）；不做批 2 长尾点位迁移（名单外）；不做 topbar 图标（D8 topbar 零新增，Spec §3）；不做行标 a11y 双通道强化（P2 跟进项，DESIGN.md §1.5）；不动 EmptyState 容器样式（D5 容器保留）；不改任何按钮行为逻辑（纯视图层替换，零行为变更——uiux §4.5 理由 5「0.16.4 执行层零行为变更纪律同构」）。

---

## 2. C91 定时备份与保留策略

### 2.1 config backup 段 Schema 终稿（含 C-6 目标目录锁定）

**C-6 锁定裁定**（编排者中转①；设计师 DESIGN.md 附录 C-6 边界登记）：定时备份目标目录来源 = **config backup 段新增 `dir?` 键**（设置分区内选定并持久化），否决两个候选：

| 候选 | 否决理由 |
|---|---|
| 沿用 C06「上次选定目录」持久化 | backupLastDir 现为**会话内存不落盘**（BackupDialog.tsx:5 注释「选定回写不落盘」；store.ts:213/416 初值空串）——渲染层会话态无法支撑主进程调度（应用重启/窗口关闭即失）；且改造 C06 手动路径回写 config = 触碰既有特性面大于收益 |
| 固定默认目录（如 userData/backups/） | C06 用户心智 = 自选目录（常为外置盘/网盘同步目录）；定时模式静默改投递位置对备份特性是危险默认（用户以为备到了选定盘）；「备份在哪」必须显式可见 |

**Schema 终稿**（userData/config.json 可选段，零键增量惯例——「无记录」以键不存在表达，normalizeConfig 缺省省略键不补默认，main/index.ts:120-124 window/templates 段先例注释）：

```ts
// shared/types.ts 新增（AppConfig 扩展，types.ts:201-225 族追加第十一段）
export interface BackupScheduleConfig {
  /** 缺省/false = 定时关闭（现状手动备份行为零回归） */
  enabled?: boolean;
  /** 计划频率：daily = 自然日（本地日历日界）；weekly = 自然周（本地周一 00:00 为周界） */
  frequency?: 'daily' | 'weekly';
  /** 保留代数 N：整数 1-99；缺省 = 不启用滚动淘汰（全保留）——EARS「While 保留策略启用」的光学 */
  retention?: number;
  /** 目标目录（备份根，库外绝对路径）；enabled=true 时必填（保存期校验 + 执行期复核双闸） */
  dir?: string;
}
// AppConfig 追加：backup?: BackupScheduleConfig;
```

**dir 键四约束落地**（编排者中转①约束逐条）：

1. **目录在库外**：保存期校验 validateBackupPatch（main/ipc-handlers.ts，validateSiyuanPatch 先例 :191-194 同族函数）——`path.isAbsolute(dir)` 且 dir 不在 kbRoot 内（`path.relative(kbRoot, dir)` 非空且以 `..` 开头或为绝对路径——跨盘符情形 relative 返回绝对路径视为库外）；违规 → ValidationError 中文（VALIDATION 信封）。**执行期复核**：kbRoot 可经配置切换（main/index.ts:380-390 rebuildVault 先例），调度器每次执行前以当前 kbRoot 重跑同一校验——失格 → 不执行 + 状态栏披露（INVALID_PATH 族文案「备份目录已位于知识库内或不可用，请重新设置」）。
2. **时间戳子目录先例延续**：产物命名 `<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]` 零改动（BACKUP_DIR_SUFFIX/BACKUP_MANIFEST_FILE 常量，constants.ts:164-166；tsStamp 本地时间零填充字典序即时间序，backup-service.ts:94-100）——dir 只是产物父目录，BackupService 产物逻辑零触碰。
3. **失败分类披露不静默**：§2.4。
4. **「最近备份」行联动**：§2.5。

**Spec §6 小改登记**（编排者执行）：Spec §6 存储清单「config backup 段」行 `{enabled?, frequency?, retention?}` 补第四键 `dir?`（理由：定时执行必须有持久化目标目录；C06 会话内存目录无法支撑；键仍全可选，零键增量惯例不变）——属小改（更新 spec.md §6 表 + §13 变更记录行，不改核心流程）。设置面 delta：设计师 SETTINGS_ROWS +3（backup-enabled/backup-frequency/backup-retention，DESIGN.md §2 行表）基础上 **+1 行 backup-dir「备份目录」**（dialog:chooseDir 既有频道选目录 + 路径文本展示；开关关闭时与频率/保留行同置灰，DESIGN.md §2「开关关闭 → 频控 disabled」同族联动）；settings-search 行清单同步 +1（settings-search.ts:21-45 行清单惯例；DESIGN.md §2「SETTINGS_ROWS 增补 +3 行」口径修正为 +4）。

**校验规则汇总**（保存期，validateBackupPatch）：

| 键 | 规则 | 违规处理 |
|---|---|---|
| enabled | boolean | ValidationError |
| frequency | 'daily' \| 'weekly'（PRD 锁定两档，DESIGN.md §2 radio-group 同族） | ValidationError |
| retention | 整数 1-99（N≥1 校验 + 上界 99 防误输入；缺省 = 不淘汰） | ValidationError（设置行 form-hint-error 近场提示 + 值回落，DESIGN.md §2 组件结构段「非法 N → form-hint 近场提示 + 值回落」） |
| dir | enabled=true 时必填；绝对路径；库外（§2.1 约束 1） | ValidationError |
| 组合 | enabled=true 而 frequency/dir 缺失 → 拒绝保存（UI 近场引导 + 信封双闸） | ValidationError |

### 2.2 主进程调度设计（BackupScheduler）

**落位**：`src/main/backup-scheduler.ts`（main 层系统能力——定时器/进程态；core 保持纯 Node 零 Electron，架构 §1.3 边界纪律）。装配于 main/index.ts createCoreServices 同址（ipc-handlers.ts:150-177 先例），deps 注入：`getConfig`（ConfigStore 内存态读取——最新已存值为基底纪律，config-store.ts:1-10）、`services`（BackupService/PrefsService，经**当前服务容器访问器**闭包——kbRoot 切换 rebuildVault 后不持陈旧引用，main/index.ts:380-390 先例）、`isWriteTaskBusy`（bulk/import/思源拉取三管理器运行态查询闭包——各管理器既有 busy/运行态语义，组装层装配）、`broadcast`（broadcastBackupProgress，ipc-handlers.ts:245 导出复用）。

**定时器**：`setInterval` tick **30s**（思源自动推送防抖常量同量级先例：SIYUAN_AUTO_PUSH_DEBOUNCE_MS = 30_000，constants.ts:117-118——进程内定时器族的既有时基参照）+ **注册后立即首查一次**（应用启动于计划时刻之后也能当次补齐）。tick 内判定全内存（config 内存态 + prefs 内存态），未启用时零 IO 开销。before-quit clearInterval（mcp-manager.ts:193-207 子进程回收同址先例——定时器与 MCP 回收同属退出清理面）。

**计划到期判定**（每 tick）：

```
cfg = getConfig().backup
若 !cfg?.enabled || !cfg.frequency || !cfg.dir → 跳过（零 IO）
lastAt = prefs.get().lastBackupAt   // ISO|null——prefs-service.ts:41/203-205/328-330
daily  到期 ⟺ lastAt === null || 本地日期(lastAt) < 本地日期(now)
weekly 到期 ⟺ lastAt === null || lastAt < 本周一 00:00（本地时区）
```

语义裁定：**截止时刻制**（日界/周界越过即到期），非定点时刻制——Spec §6 段无时刻键，且截止制天然覆盖「应用未在计划时刻运行」场景（下次启动首查补齐）；时区口径 = 用户本机本地时钟（设置分区文案如实披露「按本机时钟」）。手动备份成功同样刷新 lastBackupAt（BackupService 内部记录，§2.5）→ 「今日已手动备份」当日不再自动重复（诚实口径：计划语义 = 「本周期尚无备份则补齐」，设置行文案登记）。

**执行前三道门**（编辑锁避让 + 单任务锁互斥，Spec §10 并发「自动备份 × 手动备份 × 编辑写路径三方互斥」）：

| 门 | 判定 | 避让动作 | 披露 |
|---|---|---|---|
| 1 备份任务占用 | BackupService busy（手动备份/还原进行中——既有单任务锁，backup-service.ts:35-37「单任务锁：备份与还原互斥」；rename-refs-service.ts:31-57 busy 先例同构） | 推迟至下一 tick；本次到期记入内存「已避让」集防 30s 刷屏 | 状态栏一次性「手动备份进行中，自动备份已推迟」（每 occurrence 一次，去重） |
| 2 写任务占用 | isWriteTaskBusy()（bulk/导入/思源拉取运行态） | 同门 1 | 「知识库正在执行批量任务，自动备份已推迟」 |
| 3 编辑活跃信号 | **历史快照联动**：.kbmeta/history/ 下任一快照文件名 ts 距今 < 60s（文件名编码 ts__source，字典序即时间序——history-service.ts:34-57；constants.ts:153-156）→ 判定用户近一分钟内有保存动作 = 编辑活跃 | 同门 1（下一 tick 重查） | 「知识库正在编辑中，自动备份已推迟」 |

门 3 说明（「编辑锁避让——与 history 快照联动提示」的落地）：本应用无独立「编辑锁」实体（prefs.locks 为 C55 防误改锁，非写互斥——prefs-service.ts:345-348）；编辑活动的磁盘侧影 = 保存动作产生的历史快照（NoteService 写路径钩子自动快照，note-service.ts:151-160）。快照新鲜度即编辑活跃度信号，main 层直读 .kbmeta/history 文件名（零笔记内容读取），仅在「已到期」事件时扫描一次（非每 tick），IO 有界。残余边界如实登记：用户编辑未保存期间，磁盘态 = 上次保存态（原子写纪律保证备份读侧只见完整旧态或完整新态——safe-fs.ts:106-121 tmp+rename），备份不产生损坏，仅不含未保存内容——设置分区文案披露「自动备份反映知识库已保存状态」。

**执行**：过三门后调 `services.backup.start({ dir: cfg.dir }, ctx)`——与手动备份**同一路径**（busy 锁/manifest/白名单/进度回调全复用，零新写路径——backup-service.ts:1-5 头注纪律）；ctx.onProgress 接线 broadcast（ipc-handlers.ts:749-797 backup:start 同款编排），取消语义沿用 backup:cancel 幂等（ipc-handlers.ts:798-803）。**自动来源判别**：不给 BackupProgressEvent 加字段（载荷类型零变更）——终态 message 文本自带「自动备份」前缀（message 为自由文本，ipc-handlers.ts:777-785 组装先例），渲染层状态栏文案按 message 呈现；未来若需程序化判别，走只增字段变更另批评估。

**重试**：失败（含三门避让耗尽）→ 本计划周期键（如 `daily:2026-12-23`）记入内存失败集，同周期不再重试；**下次计划时刻自动重试**（EARS「于下次计划重试、不静默」）；应用重启后失败集清空 = 重启即再试一次（用户可能已修复磁盘——诚实且无害）。

### 2.3 保留 N 代滚动淘汰

触发时机：自动备份**成功终态后**（manifest 已写 = 产物有身份）且 cfg.retention 存在。

```
产物目录 = cfg.dir
匹配模式：^<basename(kbRoot)>-backup-\d{8}-\d{6}(-\d+)?$   // BACKUP_DIR_SUFFIX 命名式，constants.ts:165-166 / backup-service.ts:13/94-100
身份门禁：候选目录内存在可解析 backup-manifest.json 才纳入淘汰候选   // manifest = 身份锚，backup-service.ts:14-16/20-22 还原门禁同款思想——防误删用户目录（rm recursive 是不可逆操作，身份门禁是硬前置）
排序：目录名字典序 = 时间序（tsStamp 零填充，同秒序号后缀 '…-000000' < '…-000000-1' 字典序自然成立）
保留最近 N 个；其余 fsp.rm(dir, { recursive: true }) 淘汰
无 manifest 的匹配目录：不删（身份不明），计入 issues 口径披露一次
```

删除失败：best-effort 不阻断（HISTORY_KEEP_MAX 淘汰「删除失败静默不阻断」先例，constants.ts:155-156）——但备份淘汰影响用户磁盘可见面，失败时状态栏一次性披露「部分旧备份未能删除」，不重试不阻断下次计划。

**范围披露**（设置分区文案）：保留策略只作用于 cfg.dir 内产物；手动备份若选了其他目录，其产物不受本策略淘汰（两目录语义隔离，诚实披露）。**备份白名单零改动**：.kbmeta/summaries/（C92）不入备份白名单（backup-service.ts:8-11 白名单：notes/ + media/ + siyuan-sync.json + prefs.json + templates/ 整树）——摘要缓存为可重算派生数据，还原后重算零数据损失，白名单零触碰。

### 2.4 失败分类披露与重试

错误分类对齐 SafeFs 错误族（safe-fs.ts:12-55：CoreError/ConflictError/InvalidPathError/NotFoundError/ValidationError；IpcResult 五类错误码 ipc.ts:229-230）：

| 失败类 | 判定来源 | 状态栏文案（简体中文，不暴露技术细节——uiux §5.1 #4） | 后续 |
|---|---|---|---|
| 磁盘不足 | 复制流 ENOSPC（node 错误码族） | 「自动备份失败：磁盘空间不足」 | 下次计划重试（§2.2） |
| 目标不可写 | EPERM/EACCES/ENOTDIR/目标路径不存在 | 「自动备份失败：备份目录不可写」 | 同上 |
| 目录库内/失格 | 执行期复核（§2.1 约束 1） | 「备份目录已位于知识库内或不可用，请重新设置」 | 修复配置前每 tick 跳过（到期判定仍真但门拒止） |
| 任务占用避让 | 三门（§2.2） | 门对应文案 | 下一 tick |
| 其他 core 异常 | CoreError 族其余 | 「自动备份失败：<中文原因>」（err.message 已中文——ipc-handlers.ts:772 同口径） | 下次计划重试 |
| 单文件失败（任务级成功） | manifest failCount > 0 | 「自动备份完成：笔记 N · 媒体 M · 大小；失败 K 条（详见清单）」（ipc-handlers.ts:777-785 终态 message 组装同构 + 「自动备份」前缀） | 保留策略照常（产物有 manifest） |

披露通道：执行期进度 + 终态统一经 **backup:progress 既有推送频道**（Spec §5 C91 复用锁定；preload onBackupProgress 白名单已有——preload/index.ts:129-135 推送封装模式先例）；状态栏常驻指示位（视频下载先例 StatusBar.tsx:40-54：阶段/进度/内联操作）+ 一次性结果 run() 落 statusMessage 5s 自清（StatusBar.tsx:17-22）。

### 2.5 lastBackupAt 联动与「最近备份」行

**零新机制**：BackupService 已注入 PrefsService 并在备份成功终态 best-effort 记录 lastBackupAt（backup-service.ts:148-173 注入 + :362-366 `prefs.setLastBackupAt(new Date().toISOString())`，catch 吞错「备份成功不因 prefs 写失败而失败」UNCLEAR-6 口径；装配注释 ipc-handlers.ts:166-170）。自动备份走同一 start() 路径 → lastBackupAt 自动记录 → 设置分区「最近备份」行（storage-last-backup 迁移行，DESIGN.md §2）与启动提醒（BACKUP_REMIND_DAYS=30 轻提示，constants.ts:147-150；backup-status.ts:41-45 backupReminderText 纯函数）自动反映自动备份成果——**既有披露面零改动即联动成立**。调度器计划判定复用同一 lastBackupAt（§2.2），单一事实源无分叉。

### 2.6 设置面与零新增频道

- IPC：零新增（Spec §5 C91 复用锁定）——config:get/config:set（backup 段经 ConfigPatch 扩展，ipc.ts ConfigPatch 类型同步）、backup:start/backup:progress（既有）、dialog:chooseDir（目录选择，config+dialog 域既有频道 ipc.ts:112）。
- 设置对话框：新分区「备份」四行（backup-enabled/backup-frequency/backup-retention/backup-dir，DESIGN.md §2 + 本文 §2.1 delta）；「数据备份」（立即备份入口）行留「存储体检」分区（设计师 C-4 裁定，编排者已批准——DECISION-LOG Phase 2 批1 行）；storage-last-backup 行 section 迁「备份」（DESIGN.md §2）。
- 窄窗走查：设置对话框分区截图 960px/1024×600（DESIGN.md §2 走查段）；form-row 族既有 flex 防御。
- ConfigStore 四纪律全守（config-store.ts:1-10）：最新已存值为基底/原子写/.bak/未知键保留——backup 段并入即受保护；0.5.1「设置被改回默认值」事故同构风险（Spec §11 坑 #6）由既有机制覆盖，零新代码。

### 2.7 C91 明确不做

- 不做备份时刻自定义（Schema 无时刻键；截止时刻制裁定见 §2.2）；不做备份压缩/加密（C06 字节级忠实副本语义零改动）；不做备份产物浏览/差异对比 UI；不做多目录轮转；不做云端备份（C107 观察池）；不做「编辑中实时互斥写锁」（备份只读 + 原子写纪律已消除损坏面，§2.2 门 3 为避让提示非写锁）。

---

## 3. C83 属性编辑器（front-matter 自定义属性）

### 3.1 数据模型与键名白名单

**类型扩展**（shared/types.ts FrontMatter 接口，types.ts:11-30 追加）：

```ts
/** 自定义属性值（v1 标量三型；数组/对象不支持——属性面板文案如实披露） */
export type CustomAttrValue = string | number | boolean;

export interface FrontMatter {
  // …既有九键零改动（FRONTMATTER_KEYS，constants.ts:70-80）…
  /** 自定义属性（C83；键 = kebab-case 白名单校验；序列化置固定键之后按字母序——§3.2 键序分区） */
  custom?: Record<string, CustomAttrValue>;
}
```

**键名白名单规则**（FrontmatterCodec 校验，写路径严格）：

| 规则 | 值 | 理由锚点 |
|---|---|---|
| 形态 | `/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/`（kebab-case，小写 ASCII） | Spec §4 图标命名同族 kebab-case 纪律；小写形态与全部固定键（camelCase 或纯小写）天然低碰撞 |
| 长度 | 2-64 码点 | 有界防 abuse |
| 碰撞禁止 | 不得属于 FRONTMATTER_KEYS 集合（constants.ts:70-80）——kebab-case 允许 'id'/'type' 等单词形，显式集合判定兜底 | 固定键语义不可侵占 |
| 前缀保留 | 不得以 `custom-kb-` 开头 | 思源身份属性命名空间（SIYUAN_ATTR_*，constants.ts:98-106）——本地保留前缀防未来互通歧义 |
| 数量上限 | 单篇 ≤ 20 键 | front-matter 体积有界（diff/解析/备份复制面） |

**值规则**（写路径严格）：string ≤ 500 码点且不含控制字符（C0/C1 全拒，含 \n——标量属性纪律，多行内容属正文）；number 有限且 |v| ≤ 1e15（序列化安全域）；boolean true/false。

### 3.2 FrontmatterCodec 扩展（宽读严写 · 键序分区 · diff 稳定）

**读路径宽**（normalizeMeta，frontmatter.ts:56-94 扩展）：

- 固定键校验零改动（id/type/title 严格、时间戳容错归一 :100-108、tags 规范化 :116-129）。
- custom 键逐键宽判定：键名形态非法/值类型非法 → **该键剔除**，不抛错不断整篇（既有纪律：固定键非法抛 ValidationError 是「本应用写出的文件」契约；外部手改/旧版本文件带非法自定义键时整篇不可读 = 数据可达性灾难——宽读剔除与 ImportService「宽限解析永不丢内容」哲学同族，import-service.ts:12-21；剔除即「不写回」，保存后该键消失——属性面板对「保存后属性减少」零感知风险登记：外部工具写入的非法键属边缘场景，宽读保正文安全优先）。
- 值类型保真：YAML 原生标量（number/boolean 不带引号解析）按解析类型保留；字符串一律保留。

**写路径严**（新增公开方法，NoteService 写前调用）：

```ts
/** 自定义属性严格校验：非法即 ValidationError（中文，含键名与原因）——调用点须在 atomicWrite 之前（不写半态，EARS C83） */
validateCustom(custom: Record<string, CustomAttrValue> | undefined): void;
```

**序列化键序分区**（serialize，frontmatter.ts:135-146 扩展）：

```
---                                          // 固定键段：FRONTMATTER_KEYS 序零改动（:138-142 循环不动）
id/type/title/tags/url/summary/favicon/createdAt/updatedAt（已定义者）
status: "reading"        // 自定义键段：custom 键按字母序（ASCII < 比较——字节级稳定，
priority: 2              // 同键集恒同序 = diff 稳定纪律，与固定键「键序固定保 diff 稳定」
---                      // 同一设计意图，frontmatter.ts:1-4 头注口径）
```

- 自定义键字母序裁定理由：插入序随 UI 操作路径漂移（先加 status 再加 priority 与反之产出不同文件）——字母序使「同键集 → 同字节序」，diff 稳定纪律在自定义段同样成立；kebab-case 小写键 ASCII 排序确定无 locale 歧义。
- yamlLine 扩展（frontmatter.ts:27-33）：string → yamlQuote 双引号（既有 :22-24 转义）；number/boolean → 无引号原生标量（YAML 反解析类型保真，读路径保真闭环）。
- buildMeta 扩展（frontmatter.ts:152-178）：接受 partial.custom（经 validateCustom），create 路径与 update 路径校验同闸。

**diff 稳定纪律验收**（QA 用例方向）：同 meta 两次 serialize 字节全等；键集相同插入序不同 serialize 字节全等；custom 空对象/undefined 零输出行（未定义可选键自动省略惯例 :133 注释同款）。

### 3.3 NoteService 写路径扩展

- `pickMutableMeta`（note-service.ts:167-176）追加：`patch.meta.custom !== undefined → result.custom = patch.meta.custom`——**整对象替换语义**：`{}` = 清空全部自定义属性；缺键 = 删该键；undefined = 本次不动（patch 未携带）。渲染层属性面板保存时提交完整 custom 对象（面板内编辑态即全量）。
- `update`（note-service.ts:126-164）：merged 构造（:137-144）后、atomicWrite（:161）前插入 `codec.validateCustom(merged.custom)`——非法值 ValidationError 在写盘前抛出，**不写半态**（EARS C83「不得写入半态」；原子写纪律本就保证盘上无非完整态，此闸保证语义非法态不落盘）。
- merged 展开链验证：`{ ...current.meta, ...pickMutableMeta(patch.meta) }`（:137-139）——current.meta 经 codec 宽读保留 custom（§3.2）→ patch 未携带 custom 时磁盘既有 custom 键存活（思源拉取覆盖路径的关键，§3.6）。
- 快照/回收站附带：snapshotToTrash 展开 note.meta（note-service.ts:198-202）→ custom 键随回收站快照天然保留（codec 序列化段支持后自动成立）。

### 3.4 校验规则与 VALIDATION 披露

违规 → ValidationError（safe-fs.ts 错误族）→ toError 转 VALIDATION 信封（ipc-handlers.ts:180-189 既有机制，IpcResult 五类错误码 ipc.ts:229-238）→ 渲染层属性面板近场披露（form-hint-error 族，SettingsDialog 同族手法）+ 不写半态。中文消息规范：「属性键不合法：<键名>（须为小写字母数字连字符）」/「属性值超长：<键名>（上限 500 字）」/「自定义属性数量超限（上限 20）」——不暴露技术细节（uiux §5.1 #4）。

### 3.5 检索索引影响评估（OQ7 子项一）

**现状**：索引 Doc.content = summary + tags + url + body（search-service.ts:36-41 toDoc；types.ts:44-50 Doc 注释「front-matter 摘要/标签 + 正文」）；标题为独立字段。

**裁定：自定义属性不入倒排索引（v1）**。理由：① 属性是元数据非检索对象——检索语法（search-syntax.ts 操作符族）无属性维度，入索引即产生「可搜不可语法表达」的暗面；② toDoc 零改动 = reindexDoc/persist 热点路径零影响（search-service.ts:80 persist 频率不变；Spec §10 性能纪律「新功能默认不入热点路径」）；③ Doc 形状零变更 → INDEX_FILE_VERSION=1 不动（constants.ts:46；变更 = 万级库全量重建，架构 §3 维度 3「变更」档红线）。**披露口径**：属性面板/文档登记「自定义属性暂不参与检索」；未来属性检索需求走 search-syntax 操作符扩展另批评估（批 2+ 议题）。**MCP search_knowledge 同口径**（索引同源，tools-read.ts:80-120 零改动）。

### 3.6 思源同步兼容（OQ7 子项二 · 证据链）

| 同步方向 | 机制锚点 | 自定义键行为 | 结论 |
|---|---|---|---|
| 推送（本→思源） | 引擎仅映射固定键至 custom-kb-* 属性（siyuan-sync-engine.ts:1490-1499 创建 / :1603-1612 更新） | 自定义键**不推送**——思源侧不可见（本地元数据） | 兼容：正文与固定字段不变，推送行为零变化 |
| 内容指纹 | noteFingerprint 固定七字段：title/tags(排序)/type/url/summary/createdAt/body（siyuan-sync-planner.ts:127-143） | 自定义键**不参与指纹** | 兼容核心结论：增改自定义属性**不触发误推送**（零同步副作用） |
| 拉取覆盖（思源→本） | applyLocalUpdate patch meta 仅固定键（siyuan-sync-engine.ts:1856-1875）；但 NoteService.update merged = { ...current.meta, ...pickMutable }（note-service.ts:137-144），current.meta 经 codec 宽读保留 custom（§3.2） | 自定义键**存活**于拉取覆盖（前提：本批 codec 保留扩展落地——已排本批） | 兼容：拉取不丢自定义键（快照兜底另有 snapshotToTrash :1855 前置） |
| 思源导出剥离 | fromSiyuanMarkdown 剥 front-matter（siyuan-convert.ts:396-419，yfm=false 常态） | 自定义键随 front-matter 整体不带入思源导出面 | 既有口径（固定键同待遇），零新增退化 |

**披露文案**（属性面板脚注，简体中文）：「自定义属性为本地元数据：不参与检索、不随思源同步推送；思源拉取覆盖时保留。」

### 3.7 MCP 只读输出扩展点

- `get_note`（tools-read.ts:122-148）：textResult 显式字段清单（:133-146）追加 `customAttributes?: Record<string, CustomAttrValue>`——仅非空时携带（只增可选字段，缺省零回归；RestorePreview badCount 可选字段先例 types.ts:723-724 同构「只增可选字段」纪律）。
- `list_notes` / `list_trash`（tools-read.ts:150-167/218-236 共用 toSummary :64）：toSummary 追加同键（非空携带）——EARS「MCP get_note/list_notes 只读输出必须含自定义属性」覆盖两工具（list_trash 顺带一致，快照回收站条目 custom 存活 §3.3）。
- 工具 description 文案同步（get_note 描述追加自定义属性口径）；mcp-tools.test.ts 契约断言同步更新（输出形状断言 + 可选字段缺省断言）；**工具数零变化**（14 → 批 3 才 17，Spec §5）；写工具零改动（save_note/update_note 经 NoteService 既有路径，custom 经 payload meta 自然流转——NoteUpdatePayload.patch: Note（ipc.ts:249-253）类型自动携带）。
- MCP 进程 esbuild 可达性：类型扩展在 shared/types.ts（双端同源模块），零新增 import 面。

### 3.8 OQ7 复核结论（C83 新键 + C92 存储口径 · 架构师纪律执行）

架构 §3 维度 3 纪律：数据影响「变更」档（front-matter 新键）须回架构师复核一次再进批次（Spec §11 OQ7 行；DECISION-LOG Phase 1→1.5 行 OQ7 = 编排者执行复核流程）。本复核即该流程的架构师侧结论：

**C83 front-matter 自定义键——复核通过**，附三硬约束（已内嵌 §3.1-§3.6 设计）：

1. **宽读严写**：读路径剔除非法键不断篇（数据可达性优先）；写路径 validateCustom 前置 atomicWrite（不写半态）。
2. **指纹零涉及**：自定义键不入 noteFingerprint（siyuan-sync-planner.ts:132-143 零改动）——同步零副作用是「兼容」的判定核心，已实证（§3.6 表行 2）。
3. **键序分区稳定**：固定键段 FRONTMATTER_KEYS 零改动 + 自定义段字母序——diff 稳定纪律全键覆盖（§3.2）。

风险登记（可接受）：① 既有实库 38 笔记零自定义键 = 零迁移零回归面；② 外部工具（思源/手改）写入的自定义键经宽读保留、非法键保存后消失（边缘场景，披露于属性面板脚注）；③ 备份白名单 notes/ 整树复制 → 自定义键随备份天然保全（backup-service.ts:8-9）；④ .trash 快照随 meta 展开保留（note-service.ts:198-202）。

**C92 摘要存储口径裁定——维持 .kbmeta/summaries/<noteId>.json 侧车（Spec §6 锁定结构），不动 front-matter summary 键**。裁定依据（数据影响对比）：

| 口径 | 判定 |
|---|---|
| 写 front-matter summary 键（被否决候选） | **红线级否决**：summary 是既有手动字段（types.ts:23），机算内容写入 = 机器污染用户数据字段；summary **参与 noteFingerprint**（siyuan-sync-planner.ts:138）→ 每次自动摘要刷新都变更指纹 → 触发误推送风暴 + 覆盖思源侧 summary 属性（siyuan-sync-engine.ts:1499/1612 映射）——双重越界 |
| .kbmeta/summaries 侧车（锁定口径） | 三重隔离自动成立（architecture §1.7：.kbmeta 对 watcher/倒排索引/MCP listAll 天然不可见；vault-watcher.ts:33-57 仅监听 notes/ 与 .trash/）；手动优先规则物理分离无仲裁歧义（front-matter summary 非空 = 手动，侧车 = 自动）；派生数据可重算，备份白名单零触碰（§2.3 披露） |

**复核结论：两项均通过，批 1 放行**。C105/C106（批 4 front-matter/格式变更档）复核保持 OPEN 至批 4 前（DECISION-LOG Phase 2 批1 启动行口径），不在本文范围。

---

## 4. C88 智能相关笔记（零模型共现）

### 4.1 shared/related-notes.ts 接口签名

落位 `src/shared/related-notes.ts`（Spec §5 锁定；方案 B 单文件纯函数模块——双端共用：main note:related 与批 3 MCP get_related 同源消费，wiki-links/search-syntax 迁移先例 C49/C66）。纯函数零 IO 零 Electron 零 DOM（esbuild MCP bundle 可达性硬约束，架构 §2 方案 B）。

```ts
import type { Note } from './types';
import { buildLinkGraph, type LinkGraph } from './wiki-links';   // 双链图同源复用（wiki-links.ts:295）

/** 分词器注入签名（依赖倒置——Tokenizer 在 core/search/tokenizer.ts:12-41，
 *  shared 不得 import core（方向纪律 constants.ts:28-30）；调用方注入实例方法，2-gram 口径单一来源） */
export type TokenizeFn = (text: string) => string[];

/** 单篇共现特征（buildRelatedIndex 产物） */
export interface NoteFeature {
  id: string;
  title: string;
  tags: string[];
  /** 解析成功出链目标 id 集（LinkGraph.outBySource 口径，wiki-links.ts:77-78） */
  outLinkIds: Set<string>;
  /** 标题+正文 token 集（注入分词 2-gram 口径，去重） */
  tokens: Set<string>;
}

/** 共现索引（全库一次构建；core 服务持增量缓存，§4.3） */
export interface RelatedIndex {
  features: Map<string, NoteFeature>;
  builtAt: string;  // ISO 8601 UTC
}

/** 理由维度（EARS C88：共链/共标签/token 重叠维度标注） */
export type RelatedDimension = 'shared-link' | 'shared-tag' | 'token-overlap';

export interface RelatedReason {
  dimension: RelatedDimension;
  /** 简体中文可读明细（共标签名 / 共链 N 条 / 重叠 token 计数）——可解释理由的「解释」本体 */
  detail: string;
}

/** 理由强度（EARS「孤立笔记 token 兜底须披露理由强度、不得呈虚假关联」） */
export type RelatedStrength = 'strong' | 'medium' | 'weak';

/** top-N 单项（note:related 载荷元素；MCP get_related 同构复用） */
export interface RelatedItem {
  id: string;
  title: string;
  score: number;
  strength: RelatedStrength;
  reasons: RelatedReason[];
}

/** 构建全库索引（内部 buildLinkGraph(notes) 一次；tokenize 注入） */
export function buildRelatedIndex(notes: Note[], tokenize: TokenizeFn): RelatedIndex;

/** 对目标笔记评分排序，返回 top-N（N 缺省 = RELATED_TOP_N；limit 可覆盖） */
export function scoreRelated(index: RelatedIndex, targetId: string, limit?: number): RelatedItem[];
```

常量（shared/constants.ts 追加）：`RELATED_TOP_N = 8`（C-7 锁定：设计侧建议 8，架构批准——top-N 上限属 PRD §10 边界值「相关 top-N 上限」；8 = 面板一屏半可读量，与 RECENT_MAX=20/HISTORY_KEEP_MAX=20 容量族同量级克制）。

### 4.2 共现算法定义

**三维度**（EARS 锁定维度；「共链邻居的邻居」= 出链目标交集——A 与 B 同指 X 即经 X 互联）：

| 维度 | 计算 | 权重 | 理由 detail 形态 |
|---|---|---|---|
| shared-tag | \|tags(A) ∩ tags(B)\| | ×3/标签 | 「共标签：方法论、阅读」 |
| shared-link | \|outLinkIds(A) ∩ outLinkIds(B)\| | ×2/条 | 「共引用 2 篇笔记」 |
| token-overlap | \|tokens(A) ∩ tokens(B)\|（标题+正文 2-gram token 集，注入分词——tokenizer.ts:7-41 口径：拉丁连续串 + CJK 2-gram 重叠，复用不重造） | ×1/个 | 「词面重叠 14 处」 |

score = 三维度加权和。**候选剪枝**（性能）：候选集 = 至少命中一个维度的笔记（三集合交集均空 → 零分不候选）——Map 桶化：tagId→notes、linkTargetId→notes 两张倒排桶（构建期一次），候选 = 桶并集，评分只算候选（万级库下单次请求候选集远小于全库）。

**强度判定**（可解释性收口）：命中维度数 ≥2 → strong；恰 1 个且非 token-overlap → medium；仅 token-overlap → **weak**（EARS 孤立笔记兜底场景：零链接零标签笔记仅词面相似——weak 档 UI 文案「文本相似（弱关联）」如实披露，不呈虚假关联）。

**排序与稳定 tie-break**：score 降序 → updatedAt 降序 → id 字典序（确定性排序纪律，倒排索引 index.ts:222 同款口径——生成式代码沉默逻辑错误防线：同输入恒同输出）。

**复杂度**（性能审查，generated-code-failure-modes §5）：构建 O(Σ笔记体积)（一次 listAll + LinkGraph + 分词，冷路径一次性，§4.3）；单次请求 O(候选集 × 集合交)（内存操作，无 IO）——万级库单请求毫秒级，面板打开/刷新场景可接受。

### 4.3 增量更新策略（watcher 联动 · 避开 listAll 热点路径）

**落位**：`src/core/related-notes-service.ts`（纯 Node core 服务——数据与业务规则、批 3 MCP 双端要用，架构 §1.10 判定表行 1；TagGovernanceService/RenameRefsService 先例）。依赖倒置注入（note-service.ts:19-31 先例族）：构造注入 NoteService + TokenizeFn + 增量失效入口。

```ts
export class RelatedNotesService {
  constructor(notes: NoteService, tokenize: TokenizeFn);
  /** 取目标笔记 top-N：索引未建 → 全量构建（await，冷路径一次性）；已建 → 增量校验后内存评分 */
  related(noteId: string, limit?: number): Promise<RelatedItem[]>;
  /** watcher 联动失效：kb:changed 文件清单 → notes/<id>.md 解析出变更 id 集，剔除对应特征条目（§4.3） */
  invalidateChanged(relPaths: string[]): void;
}
```

**增量机制**（EARS「库发生编辑，相关数据必须增量更新、不得入全量热点路径」）：

1. **特征缓存**：`Map<noteId, NoteFeature>` 内存态（不落盘——派生数据零存储纪律；重启重建 = 冷路径一次构建）。
2. **失效联动**：main/index.ts:72-79 watcher → KbChanged 转发点**同址**调用 `related.invalidateChanged(files)`（一行接线，零新 IPC 零新监听——watcher 300ms 防抖窗已合并风暴，vault-watcher.ts:10-11/74）：变更 id 剔除特征条目；新增笔记无条目（下次评分时懒构建——单篇 read + tokenize，局部常数开销）；删除笔记剔条目。
3. **懒重建**：related(noteId) 请求时，目标与候选中缺条目者按需单篇构建（read + extractFeature）——编辑后首次请求为「局部重建 + 内存评分」，非全量 listAll 重跑。
4. **热点路径隔离论证**：listAll（note-service.ts:248-263）/索引 persist（search-service.ts:80）/watcher 防抖窗（vault-watcher.ts:74）三条热点路径**零触碰**——相关计算全部发生在用户显式打开面板/面板刷新时（note:related 请求驱动），编辑事件仅触发 O(变更数) 的缓存剔除。性能影响档位 = 「局部」（架构 §3 维度 5）。
5. **冷构建成本披露**：首次请求全量构建 = 一次 listAll + LinkGraph + 逐篇分词（38 笔记实库亚秒级；万级库秒级——note:related 为面板打开动作，渲染层面板 loading 态承接（loading ≠ empty 语义区分，ViewerEditor.tsx:328-329 注释先例），IpcResult 信封等待期天然覆盖，无需中间进度通道）。

**MCP 批 3 同源预留**：get_related 复用 buildRelatedIndex/scoreRelated 纯函数（MCP 进程无状态——每次调用构建或经 mcp/bin.ts 装配的 RelatedNotesService 实例，批 3 定夺；本文只锁 shared 纯函数面 = 双端同源契约，tools-read.ts:90-92 同源编排先例口径）。

### 4.4 note:related IPC 契约

```ts
// shared/ipc.ts IPC 常量表追加（note 域，ipc.ts:69-84 族）
/** 相关笔记（0.17.0 批 1 C88；载荷 = noteId 字符串直传——note:reveal/note:copyPath 同构先例 ipc.ts:81-84；
 *  返回 top-N RelatedItem[]；笔记不存在 NotFoundError 中文；零写入） */
NoteRelated: 'note:related',

// KbApi 追加（ipc.ts:616-621 note 族）
noteRelated(noteId: string): Promise<IpcResult<RelatedItem[]>>;
```

- 载荷：in = noteId 字符串直传（与 note:reveal 同构——单参数频道不造 payload 对象，ipc.ts:81-84 先例）；out = `RelatedItem[]`（shared/related-notes.ts 类型，ipc.ts 类型转出惯例 :46-62 re-export 面同步）。
- 错误码：NOT_FOUND（笔记不存在——NotFoundError 中文消息既有族）/ INTERNAL（兜底）；VALIDATION 不预期（noteId 形态由 vault.assertNoteId 族守卫，vault.ts:96-100）。
- main 注册：ipc-handlers.ts note 域追加 `handle(async (_e, noteId: string) => ctx.services.related.related(noteId))`（toError 信封既有 :180-189）。
- preload 白名单：`noteRelated: (noteId) => invoke(IPC.NoteRelated, noteId)`（preload/index.ts:13-174 白名单模式；不暴露 ipcRenderer 本体）。
- 渲染层消费：相关面板打开 → kb.noteRelated(id) → 拆信封（api/kb.ts:64-79 KbError 惯例）；kb:changed → 面板开启时重取（App.tsx:234 刷新泵同址语义）。

### 4.5 面板落位裁定（C-5：互斥组第五成员）

**裁定：采纳设计师建议——相关面板入 setViewerPanel 三面板互斥组，为第五成员**（编排者中转②；设计师 DESIGN.md §4.1 理由四点 + C-5；DECISION-LOG 编排者已批准同口径）。

理由（架构侧确认）：① 物理同槽位——大纲/链接/历史/命中四成员同为阅读区右侧 z-45 族、同宽面板（ViewerEditor.tsx:426-463 互斥组注释；global.css 面板配方 L2336-2351 族），独立声明必然几何重叠；② setViewerPanel 互斥语义零新逻辑（store.ts:695-703 组实现，uiux §5.1 #8「新右侧面板要么入互斥组要么显式声明独立」）；③ 独立先例（同步面板 z-60 独立）的前提是不同阶梯不同形态——相关面板不满足；④ 互斥组扩员对既有四成员零行为变化（开新关旧语义天然覆盖）。

契约面衔接（本文职责边界）：面板数据 = note:related（§4.4）；面板空态 = EmptyState + network 图标（§1.6 D 表；「无相关呈空态文案」EARS）；Esc 序表插位与四处同步纪律（序表注释/closeTopLayer 实现/overlayOpen 判定/设计文档）按设计师 §4.5 锁定执行（hitsPreview 后非模态插位族；shortcut-table.ts:7-26 头注释同步惯例；uiux §5.2 登记规则②——面板族不入 overlayOpen）；动作行「相关」按钮 = network 图标 md 档 + 命令面板动作 note.related 双入口（OQ9 双入口原则，commands.ts:18-20 注释）；动作行拥挤度如实登记（现 16 按钮，ViewerEditor.tsx:496-498 登记先例；viewer-actions flex-wrap 防御已在位，global.css:1162 Bug #3 修复）。

---

## 5. C92 摘录式自动摘要（零模型）

### 5.1 shared/summary.ts 接口签名与算法

落位 `src/shared/summary.ts`（Spec §5 锁定；纯函数双端同源——批 3 MCP get_summaries 复用）。分词注入同 §4.1 TokenizeFn（tokenizer 2-gram 口径复用，PRD C92 行「中文 2-gram 分词复用 tokenizer.ts」）。

```ts
export interface SummaryRequest {
  title: string;
  /** Markdown 正文（front-matter 已剥离——NoteService codec 产出形态） */
  body: string;
  tokenize: TokenizeFn;
}

export interface SummaryOutput {
  /** 摘要文本（选句拼接；degraded=true 时恒空串） */
  text: string;
  /** 降级标记：空笔记/纯媒体笔记——无可摘文本（PRD 定稿文案「无文本内容」由调用方呈现） */
  degraded: boolean;
}

/** 摘录式摘要：首句优先 + 词频选句 + 标题词权重（纯函数，零 IO） */
export function extractSummary(req: SummaryRequest, options?: { maxChars?: number; maxSentences?: number }): SummaryOutput;
```

常量（shared/constants.ts 追加）：`SUMMARY_MAX_CHARS = 160`（摘要总长上限，句界截断）、`SUMMARY_MAX_SENTENCES = 2`（选句数缺省，上限 3）。

**算法五步**（实现级定义，QA 变异测试靶点）：

1. **块清洗**：剥围栏代码块（FENCE_RE 口径 `^ {0,3}(`{3,}|~{3,})`，wiki-links.ts:84 同款「headings.ts / preview-text.ts 同款口径」族）；剥标题行（# 前缀——标题词进权重不进选句池，§5.1 步 4）；剥表格行/图片与视频引用行（媒体引用检测复用 detectMediaReferences 同族口径，preview-text.ts:132）；链接语法取锚文本（extractPreviewText 同族口径，preview-text.ts:101）；行内反引号剥记号留文本。
2. **分句**：按 。！？；!?; 及换行边界切分；trim；过滤 < 4 码点碎句；同句去重（保留首现）。
3. **词频**：清洗后全文（段落池）经注入分词 → token 频次 Map；**标题 token 权重 ×2**（标题词权重——EARS/Spec §2「词频选句+标题词权重」）。
4. **句评分**：`score = (Σ 句内 token 频次[标题词×2] + 首句加成 1.5) / √(句码点数)`——长度归一防长句偏置（分母取平方根为克制折中：完全归一惩罚信息密度高的长句，纯频次奖励灌水长句）；**首句加成 +1.5 分子加法**（erratum ②：原文「×1.5」乘法读法与夹具断言集数学不可满足——iter-5 A1 裁定取分子加法读法（Σ首句+1.5 再除 √码点数），24 例全绿；实值 FIRST_SENTENCE_BONUS=1.5，详见 §10）（首句优先——第一段第一句，摘录式摘要的导语语义）；其余句无位置衰减（首句信号已足，防过度工程）。
5. **选句与拼接**：top maxSentences（缺省 2）按**原句序**恢复排列（摘录可读性——乱序拼接是沉默逻辑错误高发区，定向测试钉死）；句间直接拼接（中文句自带标点）；总长 ≤ SUMMARY_MAX_CHARS 句界截断；清洗后零句 → `{ text: '', degraded: true }`。

**确定性**：同输入恒同输出（无随机无时序依赖）；评分平手按句序前者优先（稳定排序纪律）。

### 5.2 .kbmeta/summaries/ 缓存结构与 SummaryService

**落位**：`src/core/summary-service.ts`（core 纯 Node；.kbmeta 新目录独占写惯例——PrefsService/HistoryService/TemplateService 先例族，constants.ts:132-133/153-154/159-160 独占写注释同款纪律）。

```ts
// shared/constants.ts 追加
export const SUMMARIES_DIR = 'summaries';        // .kbmeta/summaries/
export const SUMMARY_CACHE_VERSION = 1;          // 结构版本化（PREFS_VERSION/SIYUAN_RECORD_VERSION 同款）

// core/summary-service.ts
export interface SummaryCacheEntry {
  version: 1;              // SUMMARY_CACHE_VERSION
  noteId: string;
  /** 摘要文本；空串 = 降级标记条目（该笔记无可摘文本——有效缓存非错误，避免降级笔记每启动重复检测） */
  text: string;
  generatedAt: string;     // ISO 8601 UTC
  sourceMtimeMs: number;   // 源笔记文件 mtime——失效判定基准
}

export class SummaryService {
  constructor(kbRoot: string, safeFs: SafeFs);
  /** 读缓存：损坏（JSON 解析失败/结构非法）→ 隔离改名 *.corrupt-<ts> 后返回 null（prefs-service 损坏隔离惯例族） */
  get(noteId: string): Promise<SummaryCacheEntry | null>;
  /** 批量读（listAll 载荷合并消费）：缺失/损坏条目跳过不报错 */
  getMany(ids: string[]): Promise<Map<string, SummaryCacheEntry>>;
  /** 原子写（SafeFs.atomicWrite tmp+rename，safe-fs.ts:106-121）；version 恒 SUMMARY_CACHE_VERSION */
  set(noteId: string, entry: Omit<SummaryCacheEntry, 'version'>): Promise<void>;
  /** watcher 联动失效：删除缓存文件（best-effort，失败静默——下次读侧 mtime 比对兜底） */
  invalidateChanged(relPaths: string[]): Promise<void>;
}
```

**三重隔离自动成立**（architecture §1.7 .kbmeta 口径推论）：watcher 不监听 .kbmeta（vault-watcher.ts:33-57 仅 notes/ 与 .trash/）→ 缓存写不触发刷新风暴；倒排索引不枚举 .kbmeta → 摘要不进检索；MCP listAll 走 notes/ → 不被误读。Spec §6「三重隔离」锁定项零额外代码。

**mtime 失效链**（EARS「笔记 mtime 变化必须失效缓存重算；不得呈陈旧摘要」）：

- 写侧：缓存条目携带 sourceMtimeMs；生成时以当时 stat 为准。
- 失效侧（双保险）：① 主链 = watcher 联动——main/index.ts:72-79 KbChanged 转发点同址调 `summaryService.invalidateChanged(files)`（先失效后转发，时序保证渲染层随后刷新读不到陈旧缓存）；② 兜底 = 读侧比对——note:read 详情路径 get() 后比对 sourceMtimeMs 与当前 stat，不符 → 同步重算单篇（读路径冷路径，单篇重算毫秒级）后写回。列表路径（note:list 合并）只读有效缓存不比对（避免逐篇 stat 入热点——失效由主链保证，竞态窗口 = watcher 防抖 300ms 内的刷新，展示至多滞后一个防抖窗，诚实可接受）。

### 5.3 listAll/read 载荷扩展（手动优先 · 降级次序）

**note:list 响应形状变更**（Spec §5「C92 listAll/read 载荷扩展 summary」的契约落地——现形状 `IpcResult<Note[]>`，ipc.ts:618）：

```ts
// shared/ipc.ts 追加
/** 自动摘要载荷条目（text 空串 = 降级标记；generatedAt 供「自动生成」标注悬浮态） */
export interface AutoSummaryEntry { text: string; generatedAt: string; }

/** note:list 响应（0.17.0 批 1 C92 载荷扩展：笔记清单 + 自动摘要缓存 + 首算进度） */
export interface NoteListPayload {
  notes: Note[];
  /** key = noteId；仅携带有效缓存条目（失效/缺失不带——渲染层回落链见下） */
  autoSummaries?: Record<string, AutoSummaryEntry>;
  /** 首算进度：缺省/null = 无任务；渲染层状态栏指示位 + 刷新泵消费（§5.4） */
  summaryGen?: { done: number; total: number } | null;
}
// KbApi.noteList: Promise<IpcResult<NoteListPayload>>（形状变更——渲染层 api/kb.ts 拆包；erratum ③：「store 同步更新」处方以实落机制替代 = lib/summary-state.ts 模块级 observable 共享面——store.ts 零触碰纪律，iter-5 已实落，详见 §10）
```

**note:read 响应扩展**（NoteReadResult，ipc.ts:243-246 只增可选字段）：`autoSummary?: AutoSummaryEntry | null`——详情路径携带（读侧 mtime 兜底比对后产出，§5.2）。

**渲染层摘要显示优先链**（EARS「手动 front-matter summary 优先」+ C-3 降级落位）：

| 序 | 条件 | 呈现 |
|---|---|---|
| 1 | meta.summary 非空（手动） | 手动摘要，无标注（既有行为零回归——ItemList.tsx:328/374 现状 `meta.summary ?? …` 首支） |
| 2 | autoSummaries[id].text 非空 | 自动摘要 + 「自动生成」标注（列表卡 meta 行首微标，DESIGN.md §5 三理由落位；详情摘要行同款） |
| 3 | 缓存缺失（首算窗口期/新建未及生成） | 既有回落：正文前 60 字符切片（ItemList.tsx:328 现状二支，零回归窗口期行为） |
| 4 | 降级条目（text 空串：空笔记/纯媒体） | 详情「无文本内容」；列表卡 snippet 行隐藏（C-3 裁定：扫描面零噪音；PRD 定稿文案） |

**热点路径披露**（Spec §10「入者先测后改并披露」）：note:list 合并新增「逐缓存文件小 JSON 读」——listAll 本已逐篇全量读 .md（note-service.ts:248-263），缓存读为同数量级小文件附加；Phase 3 施工时以种子库（38 笔记）实测 note:list 前后耗时并记录迭代报告；若万级库回归超阈，缓解序 = summaryGen 泵间隔放宽（§5.4）→ 列表卡摘要延后批 4 C100 虚拟滚动协同重估（**不**回退 EARS 列表卡呈现要求）。

### 5.4 首次全库计算（异步分片 · 进度披露）

**落位**：`src/main/summary-scheduler.ts`（main 层编排；与 BackupScheduler 同族先例——进程内任务编排留 main，core 服务纯数据）。

**触发**：应用启动（窗口 ready + 首次列表加载后）自动启动，条件 = 库非空且存在「无有效缓存且非降级标记」笔记（首装/新笔记积压/失效积压统一走此队列）。无手动入口（批 1 范围克制；Spec 未锁手动触发）。

**分片循环**：

```
待算队列 = 活跃笔记 −（有效缓存 ∪ 降级标记）；排序：无缓存者优先，组内 updatedAt 降序
分片大小 SHARD_SIZE = 10 篇/片；片间 setTimeout(0) 让出事件循环（单线程主进程礼貌性——UI/IPC 响应优先）
单篇 = notes.read（取 body+mtime）→ extractSummary（注入 Tokenizer）→ summaryService.set（原子写）
片完成 → 进度节流泵（≥2s 间隔，SIYUAN_PROGRESS_THROTTLE_MS=300 节流常量同族思想放大——constants.ts:119-120）：
  webContents.send(IPC.KbChanged, ['.kbmeta/summaries/'])   // 既有推送频道零新增（Spec §5 C92 复用锁定）
渲染层 App.tsx:234 既有 onKbChanged → refreshNotes 泵即进度泵：刷新 note:list → 载荷携带
  summaryGen{done,total} + 增量 autoSummaries → 状态栏指示位更新（视频下载常驻指示位先例 StatusBar.tsx:40-54）
  + 列表卡摘要渐进出现（无需任何新频道/新轮询定时器）
```

**kb:changed 泵语义论证**：KbChanged 载荷为 string[]（变更文件路径），App.tsx:234 处理器不校验内容直接 refreshNotes——发送 .kbmeta 标记路径语义诚实（库内元数据变更）且零契约改动；.kbmeta 写不触 watcher（§5.2）故无回环风险。泵频率下限 2s = 万级库 listAll 重取的最坏间隔有界；38 笔记实库单次 listAll 毫秒级，泵开销可忽略。

**取消语义**：无取消按钮（设计师 C-8 裁定：系统内部计算非用户批量操作——与 bulk/video 用户发起任务的取消语义区分）；应用退出 = 任务终止，缓存已写部分天然保留（逐篇原子写，中断零半态）；下次启动队列续算（「无有效缓存」判定天然幂等续传）。

**并发边界**：生成期与用户编辑并发——生成只读笔记 + 写 .kbmeta（watcher 不可见）；编辑写笔记经 NoteService → watcher → invalidateChanged 删陈旧缓存 → 泵刷新后该篇回落序 3（窗口期切片）→ 队列下轮重算。竞态窗口内最坏呈现 = 陈旧摘要短暂可见（失效先于转发的时序保证下窗口极小）+ 诚实登记：列表路径不做逐篇 mtime 比对（§5.2 热点纪律），详情路径有兜底。

### 5.5 降级态与隔离纪律

- 空笔记/纯媒体笔记：extractSummary 返回 degraded → 缓存条目 text=''（有效标记，§5.2）→ 呈现「无文本内容」（详情）/ snippet 隐藏（列表卡）——EARS「不得报错」成立（全链零 throw：codec 解析失败笔记走 listAll 既有容错跳过口径 note-service.ts:256-259）。
- 缓存文件纪律：原子写（SafeFs）+ 损坏隔离（*.corrupt-<ts> 改名后降级 null，prefs-service 惯例）+ 服务独占写（SummaryService；main 编排层不直接触碰目录——history-service.ts:16 口径推论同款注释登记）。
- 备份/同步边界：缓存不入备份白名单（§2.3）；不入思源同步面（.kbmeta 非 notes/）；不入倒排索引（§5.2 三重隔离）。

### 5.6 C92 明确不做

- 不做 LLM/向量摘要（Spec §3 红线：引擎/向量库为新依赖；形态② opt-in 属批 3 AI 通道议题）；不做手动「重新生成摘要」按钮（无手动入口，队列自愈）；不做摘要编辑（自动摘要只读呈现，手动摘要编辑走既有 front-matter summary 字段——属性面板外既有通道）；不做摘要长度用户配置（常量缺省，P2 观察）；不做 MCP get_summaries（批 3 C94，本文 §4.3/§5.1 已预留同源纯函数面）。

---

## 6. IPC 受控登记表（批 1 终版）

**批 1 唯一新增频道：note:related**（Spec §5 新增频道表行 1；其余四特性全部复用既有频道——编排者中转口径确认）。

| 项 | 内容 |
|---|---|
| 频道名 | `note:related`（IPC.NoteRelated；命名规范 `<域>:<动作>`，ipc.ts:64-67 头注；正则 `/^[a-z]+:[a-zA-Z]+$/` 合规——ipc-contract.test.ts:37 断言面） |
| 载荷 in | noteId 字符串直传（note:reveal/note:copyPath 同构先例，ipc.ts:81-84） |
| 载荷 out | `RelatedItem[]`（shared/related-notes.ts 类型；ipc.ts 类型转出面 :46-62 同步 re-export） |
| 错误码 | NOT_FOUND（笔记不存在）/ INTERNAL（兜底）；VALIDATION 不预期（§4.4） |
| preload 白名单 | `noteRelated(noteId)` → invoke(IPC.NoteRelated)（preload/index.ts:13-174 白名单模式；KbApi 接口 ipc.ts:616-621 族同步） |
| main 注册 | ipc-handlers.ts note 域 handle + toError 信封（:180-189 既有） |
| ipc-contract.test.ts 更新点 | ① 通用断言自动覆盖（Object.entries(IPC) 迭代——preload 引用 :33-39 / handler 注册 :41-53 / 命名正则 / 值唯一性 :68-71，新频道零额外代码即入网）；② 增专属受控登记断言（C75 先例 :55-66 形态：`expect(IPC.NoteRelated).toBe('note:related')` + handlers 含 `ipcMain.handle(IPC.NoteRelated` + preload 含 `invoke(IPC.NoteRelated`）——频道值钉死防命名漂移 |
| 载荷类型变更（非新频道，受控登记同表） | note:list 响应 `Note[]` → `NoteListPayload`（§5.3，KbApi/ipc-contract 类型面同步）；note:read NoteReadResult 增可选 autoSummary（只增字段）；note:update 载荷经 FrontMatter.custom 类型扩展自动携带（零显式改动）；config:get/set 经 AppConfig.backup 段扩展（ConfigPatch 类型同步） |

**复用既有频道清单**（零新增佐证，Spec §5 复用行逐特性对应）：C91 = config:get/set + backup:start/backup:progress + dialog:chooseDir；C83 = note:read/note:update（载荷扩展）；C88 = note:related（新）+ kb:changed（失效泵复用）；C92 = note:list/note:read（载荷扩展）+ kb:changed（进度泵复用）。推送频道总数维持 7 条不变（ipc 域盘点 architecture §1.4）。

**命令面板动作**（Spec §7 通用纪律「每批新增动作 ≤3」）：note.attributes（C83，阅读区文本按钮 + 面板动作双入口）+ note.related（C88，§4.5）= 2 枚，限额内；命名 domain.verb + 中英 keywords + when 守卫（commands.ts:380-383 note.exportHtml 先例）。

---

## 7. 已知坑与纪律对照（Spec §11 批 1 相关项）

| 坑 # | 批 1 触点 | 本设计防线 |
|---|---|---|
| #1 连续保存自冲突假 CONFLICT | C83 属性保存 / C92 摘要重算读路径 | 新写路径零新增——custom 经 NoteService.update 既有乐观锁（note-service.ts:126-134）；摘要重算只读 + .kbmeta 写（不经笔记写路径）；「写成功后 best-effort 重读基准」纪律对属性面板保存流天然沿用（面板保存 = 既有 note:update 提交链） |
| #3 窄窗竖排 | C110 动作行 +2 按钮（相关/属性）；C91 设置分区 | viewer-actions flex-wrap 已在位（global.css:1162 Bug #3 修复）；文本标签 nowrap；960px/1024×600/1280×720 三档走查（Spec §9 批次级） |
| #4 watcher 防抖竞态 | C88/C92 失效联动 | 失效调用挂在 KbChanged 转发点同址（main/index.ts:72-79）——防抖窗后单次触发，先失效后转发时序固定；内部写 *.tmp 过滤既有（vault-watcher.ts:64-66）；.kbmeta 写不触 watcher（天然隔离） |
| #6 设置被改回默认值 | C91 backup 段 | ConfigStore 四纪律全守（config-store.ts:1-10）；零键增量惯例（main/index.ts:120-124 先例注释）；validateBackupPatch 挂 ConfigSet 既有校验缝（validateSiyuanPatch :191-194 同族） |
| #9 测试计数凭记忆 | 全部 | 一律当轮实跑/grep（Spec §9 批次级口径；architecture §1.9 当前基线 93 文件/约 1778 例为 2026-12-23 grep 实测） |
| #10 沉默逻辑错误 | C88 评分 / C92 选句 | §4.2/§5.1 确定性排序与稳定 tie-break 钉死；QA 变异靶点：评分平手序/句序恢复/长度归一/降级判定；未覆盖行为定向测试（shared/__tests__ 10 文件族新增 related-notes.test.ts / summary.test.ts） |
| #12 大文件堆砌 | icon-paths.ts / 各新服务 | §1.1 拆分预案（250 行预警/300 行硬上限）；新服务全部新文件（core/related-notes-service.ts、core/summary-service.ts、main/backup-scheduler.ts、main/summary-scheduler.ts）——不向 store.ts/global.css 存量堆砌（global.css 仅 token 分区增三枚，C18 程序） |
| 生成式失效模式 §3 幻觉依赖 | 全部 | 零新增 npm 依赖（ADR-001）；shared 纯函数 TokenizeFn 注入避免 shared→core 反向依赖（方向纪律 constants.ts:28-30）；接口签名全部对照实读源码（本文锚点） |

---

## 8. 端到端验证锚点（Phase 3 施工 / Phase 4 测试交接）

Spec §12 批 1 段的实现级展开（核心成功流 + 关键错误流）：

```bash
# 0. 基线实跑（每迭代第一步）：npm run typecheck && npm test（受保护基线零弱化记录）
# 1. C110：node 级结构断言（icon-governance.test）红→绿；空态/动作行图标 SVG 渲染走查（rig 双档截图）
# 2. C91：设置启用每日备份+选目录 → 临时改系统日期或直调调度器判定函数（测试注入时钟）→
#    种子库出现 <库名>-backup-<ts> 产物 + manifest 可校验；retention=2 时三产物淘汰至二；
#    只读目录 → 分类披露「备份目录不可写」+ 下周期重试
# 3. C83：属性面板加 status: reading → 保存 → 种子库 front-matter 键序稳定（固定段+字母序自定义段）；
#    非法值（超长/非法键名）→ VALIDATION 信封 + 盘上零变化；思源指纹零变化（noteFingerprint 前后全等）
# 4. C88：打开双链笔记 → 相关面板 top-N + 理由维度标注；改标签 → kb:changed → 面板增量刷新；
#    孤立笔记（零链零签）→ weak 档「文本相似（弱关联）」披露
# 5. C92：列表卡「自动生成」标注出现（首算泵渐进）；改正文 → 摘要重算（mtime 失效）；
#    手动 summary 笔记 → 手动优先无标注；纯媒体笔记 → 「无文本内容」/ snippet 隐藏
# 6. 窄窗走查：960px 边界 + 1024×600/1280×720 双档（动作行/设置分区/状态栏三处）
# 7. P0 全量扫描：icon-governance 断言 + emoji 正则/紫粉渐变/AI 模板味（编排者门禁）
```

测试落位清单（新增文件）：shared/__tests__/related-notes.test.ts、shared/__tests__/summary.test.ts、core/__tests__/related-notes-service.test.ts、core/__tests__/summary-service.test.ts、core/__tests__/frontmatter-custom.test.ts（C83 codec 宽读严写/键序）、main/__tests__/backup-scheduler.test.ts（注入时钟 + ConfigFs 注入先例 config-store.ts:19-27）、renderer/components/__tests__/icon-governance.test.ts（§1.5）；契约更新：ipc-contract.test.ts（§6）、mcp-tools.test.ts（§3.7 输出扩展断言）、tokens.test.ts NEW_TOKENS（§1.7 建议项）。

---

## 9. RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "Spec §6 小改登记：config backup 段补 dir? 键", 理由: "定时备份必须有持久化目标目录；C06 backupLastDir 为会话内存不落盘（BackupDialog.tsx:5/store.ts:213）无法支撑主进程调度；固定默认目录对备份特性是危险默认——设置分区显式选目录并持久化是唯一诚实形态（§2.1 C-6 锁定，四约束逐条落地）"}
  - {建议项: "C92 列表合并的逐缓存读属热点路径附加项，施工时实测披露", 理由: "listAll 本已逐篇全量读，缓存读为同数量级小文件附加（Spec §10 入者先测后改并披露）；万级库回归超阈时缓解序已定（§5.3），不回退 EARS"}
  - {建议项: "C88 冷构建（首次打开面板全量建索引）在万级库为秒级，面板 loading 态承接", 理由: "构建为一次性冷路径且用户显式动作触发（§4.3 第 5 点）；若体验反馈差，批 4 C100 协同做启动期后台预建（另批评估，不入批 1）"}
  - {建议项: "tokens.test NEW_TOKENS 清单追加三枚 --icon-size token（强化非弱化）", 理由: "清单保持全量盘点口径；断言②持续通过（§1.7）；是否执行由 QA 落仓版决定"}
  - {建议项: "C83 外部非法自定义键「保存后消失」为宽读剔除的既定代价", 理由: "数据可达性优先（不断篇）；边缘场景已披露于属性面板脚注（§3.2/§3.6）；若用户反馈需要「保留现场」，升级路径 = 非法键原文保留字段（另批）"}
evidence:
  - {artifact_ref: "batch1/system-design.md", line: "§1.6 迁移点位终表（20 站点）", 说明: "编排者批准口径：动作行 8（ViewerEditor.tsx:434/444/453/463/468/476/478/523）+ 空态 11 + 置顶行标 1（ItemList.tsx:323）；图标名 = DESIGN.md §1.3 十五名 + network/sliders-horizontal 两新增"}
  - {artifact_ref: "batch1/system-design.md", line: "§2.1 backup 段 Schema 终稿", 说明: "C-6 锁定 dir? 键 + 四约束（库外校验双闸/时间戳子目录先例/失败分类/lastBackupAt 联动）；候选否决理由挂锚点"}
  - {artifact_ref: "batch1/system-design.md", line: "§3.8 OQ7 复核结论", 说明: "C83 三硬约束（宽读严写/指纹零涉及/键序分区）+ C92 侧车裁定（front-matter summary 参与 noteFingerprint siyuan-sync-planner.ts:138 = 红线否决写回方案）"}
  - {artifact_ref: "batch1/system-design.md", line: "§4.5 面板落位裁定", 说明: "互斥组第五成员（与设计师 C-5 一致；四成员同槽位 z-45 几何重叠事实 ViewerEditor.tsx:426-463）"}
  - {artifact_ref: "batch1/system-design.md", line: "§6 IPC 受控登记表", 说明: "批 1 唯一新增 note:related；载荷/错误码/preload 白名单/ipc-contract 更新点（通用断言自动覆盖 + C75 形态专属登记 :55-66）"}
  - {artifact_ref: "src/core/siyuan/siyuan-sync-planner.ts", line: "127-143", 说明: "noteFingerprint 固定七字段——C83 自定义键与 C92 侧车口径的同步零副作用证据"}
  - {artifact_ref: "src/core/note-service.ts", line: "137-144/167-176", 说明: "update merged 展开 + pickMutableMeta——C83 custom 存活链（拉取覆盖不丢键）与扩展点证据"}
  - {artifact_ref: "src/core/backup-service.ts", line: "35-37/148-173/362-366", 说明: "单任务锁/prefs 注入/lastBackupAt best-effort——C91 三门与联动零新机制证据"}
  - {artifact_ref: "src/main/ipc-handlers.ts", line: "150-177/191-194/245/749-797", 说明: "createCoreServices 装配面/validateSiyuanPatch 校验缝先例/broadcastBackupProgress/backup:start 编排——C91 调度器与 C88/C92 服务装配落点"}
  - {artifact_ref: "src/shared/wiki-links.ts + src/core/search/tokenizer.ts", line: "wiki-links.ts:70-81/295；tokenizer.ts:7-41", 说明: "LinkGraph（outBySource 出链解析）与 2-gram 分词口径——C88 共现算法与 TokenizeFn 注入设计的复用基座"}
```

## 10. 批 2 设计轮勘误修订登记（2026-12-24 · 批 2 架构师轮就地修订）

> 登记性质：批 1 文档勘误修订项仅三枚（任务书授权面 + QA test-report §6-2/§6-4 + iter-1 notes §3-1 + DECISION-LOG iter-4 A1/iter-5 A1·A3 在案）；本节为唯一登记面（置于 RoleVerdict 后——勘误登记不改动既有节号），修订均在对应章节就地执行并加 erratum 标注；本文档其余章节保持 2026-12-23 定稿原文零改动。

| # | 勘误项 | 位置 | 原文（要旨） | 修订 | 权威链 |
|---|---|---|---|---|---|
| ① | 站点 16 码位笔误 | §1.6 表 B 行 16 | U+1F3D6 [禁用示例] | U+1F4D6（book 形实际值） | iter-1 notes §3-1（QA 双佐证：DESIGN §1.3 行 14 + icon-governance.test 头注；测试钉死 \u{1F4D6 断言）；iter-1 已按实际值施工（ViewerEditor.tsx:391 注释在册）；零行为影响（文档笔误） |
| ② | 句评分公式读法 | §5.1 步 4 | 「首句加成 ×1.5」乘法读法 | 分子加法 +1.5：score = (Σ 句内 token 频次[标题词×2] + 1.5) / √(句码点数) | QA test-report §6-2（iter-5 §5-1/A1 批复）：乘法读法与「标题词 ×2」夹具断言集数学不可满足（乘法下 S1 首位加成 3.402 恒胜 S2 标题句 3.0 与断言矛盾）；加法读法 24 例全绿（编排者放行——任务书「算法口径以断言反推为准」+ test-plan §5.1「不得弱化断言」双依据）；实落 summary.ts:24-35 头注偏差登记 + :84 FIRST_SENTENCE_BONUS=1.5。边界：若日后裁定回归乘法读法，夹具断言需 QA 侧修订（非施工域可裁定） |
| ③ | store 处方 | §5.3 KbApi.noteList 注释 | 「渲染层 api/kb.ts 拆包与 store 同步更新」 | 实落机制 = api/kb.ts 拆包记录面 + lib/summary-state.ts 模块级 observable（useSyncExternalStore）——store.ts 零触碰纪律下唯一共享面；DESIGN §4.1「setViewerPanel 联合类型扩展」处方同族勘误见 batch1/DESIGN.md §4.1 勘误脚注 | QA test-report §6-4 + DECISION-LOG iter-4 A1（本地态机制裁定通过）/iter-5 A3（「应升格为标准模式」）；设计师 batch2/DESIGN.md §8.2 C-16 文案采纳；机制族裁定 = ADR-003（三档表 + store 动作层受控增项惯例）；ipc.ts:271-274 NoteListPayload 头注自证面 |

补充登记：勘误③ 之共享面先例三族（lib/attributes-toggle / lib/related-panel 信号源 + lib/summary-state observable）经 ADR-003 升格为批 2+ 标准机制；批 2 应用面与三档表见 batch2/system-design.md §0.3。QA advisory 其余各项（种子分隔符/夹具互检/待办框/文案微调/动作计数/C83-③ 补登）之批 2 处置对照见 batch2/system-design.md §8.5——均非本文档勘误项，本文档零改动。

---

*本文档为批 1 实现级设计唯一交接依据。全部现状引用实读源码核验（文件:行号，HEAD 4d90f4d 只读）；设计不修改任何产品源代码与样式；与 DESIGN.md（呈现层）冲突时以本文（数据/契约/编排面）与 Spec 裁决为准。*