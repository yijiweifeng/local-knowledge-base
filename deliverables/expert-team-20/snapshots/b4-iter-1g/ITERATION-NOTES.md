# 批 4 迭代 1g 快照笔记 — C96 自定义指令输入态自关修复（P1-1）+ C102 收集窗 affordance 微行（D2#3）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官）Phase 3 施工序 · 治理修复微迭代 iter-1g
- 角色：实施代理（双微修单点交付）｜ 日期：2026-12-24
- 范围纪律：恰 2 文件（selection-ai.ts + CaptureWindow.tsx）零 stray；零新机制/零新导出/零新依赖（9 runtime 红线）/零测试面触碰（existing 116 files zero drift）/零新测试（回归断言 = rig-0.20.0 走查面 + Phase 4 QA 承接——测试面纪律保持）。
- 依据：批 4 架构师线 §6.1 L452（P1-1 根因实读核验）+ §6.1 L453（最小设计建议——零新机制）+ 设计师线 D2#3（batch4/DESIGN.md L651/L655——affordance 补行建议在册）+ rig-0.19.0 evidence c96-evidence.json customInstructionDefect（鼠标+键盘双路径复现在册）。
- 回滚锚点：本快照目录 src/ 两文件施工前镜像（b4-iter-1g）为唯一回滚锚点。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2134 | **2134** | ✓ |
| 通过 | 2118 | **2118** | ✓ |
| 失败 | 16 | **16**（prefs-split-layout 6 + batch4-contract-guards 10——批 4 预期红谱系不变，「预期红：Phase 3 落地转绿」在册口径） | ✓ |
| 测试文件零漂移 | existing 116 files zero drift | **116 passed** / 8 failed（124 总）——8 失败文件 = 6 收集失败套件 + 2 RED 测试文件；116 绿文件零触碰零漂移 | ✓ |
| 收集失败套件 | （在册 RED-first 面） | 6 套件（note-crypto/srs-service/srs/tab-state/virtual-list/weekly-stats——Failed to load url：目标模块未建，批 4 后续迭代施工面） | ✓ 零触碰 |
| typecheck | 29 错误不变 | **29**（note-crypto 1 / prefs-split-layout 16 / srs-service 3 / tab-state 1 / virtual-list 2 / weekly-stats 1 / srs 5——全部批 4 RED 测试文件；施工面 2 文件零错误） | ✓ tc29 |
| 足迹 | 恰 2 文件零 stray | src mtime 窗口核验：本会话施工窗口（08:38）恰 2 文件（§1） | ✓ |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（dependencies 9 枚不变） | ✓ |
| 零测试面触碰 | existing 零编辑 | 测试文件零编辑零受控更新（本轮无碰撞面——修复不涉任何测试断言域） | ✓ |
| 快照 | b4-iter-1g 施工前镜像 | 2 文件 src/ 相对路径镜像 + 本笔记 | ✓ |

## 1. 文件清单（恰 2 = 修改源 2；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/selection-ai.ts | 修改 | 486（463→486，+23） | f4391fc61f871755 | P1-1 焦点保持守卫：新增模块私有 `customInstructionInputHoldsFocus()`（document.activeElement × selection-ai-custom 类名只读判定）；`dismissSelectionMenuIfCollapsed` custom 分支增守卫——输入框持焦时跳过自关；menu 态分支语义零触碰（摘要/扩写/翻译/替换确认影响面保持——L48 在册口径）。代码面净增 ~9 行 + 注释面 ~14 行（根因/设计/纪律注记） |
| 2 | src/renderer/components/CaptureWindow.tsx | 修改 | 104（102→104，+2） | f574dcbea446611c | D2#3 affordance 微行：状态行默认文案「收集内容将追加到收件箱笔记」→「收集内容将追加到收件箱笔记 · Enter 收集」（JSX 面单行替换零行数增量）；头注三态文案表同步登记（+2 行——来源 + 双通道纪律注记）。结构/类名/CSS 零变化（global.css 零触碰） |

## 2. P1-1 修复设计（任务一——根因 → 守卫语义 → 边界自证）

### 2.1 触发链（实读核验——rig-0.19.0 c96-evidence.json customInstructionDefect 双路径复现互证）

1. 自定义指令菜单行选中（**鼠标路径** = CDP trusted 真点击 option；**键盘路径** = ArrowDown roving + Enter——SelectionAi.tsx `choose('custom')`）→ `enterCustomInstruction()` → phase='custom'；
2. SelectionAi.tsx L279-286 自定义 `<input autoFocus>` 挂载 → 焦点接管（activeElement 自宿主容器/textarea 转移至输入框）；
3. 文档选区上下文被输入面接管：ViewerEditor `evaluateViewerSelection`（L381-404）判 `withinArticle=false`（sel.anchorNode 脱离 article）→ text='' → `dismissSelectionMenuIfCollapsed()`；MarkdownEditor `evaluateEditorSelection`（L243-266）`extractSelectionText` null 同族路径；
4. 旧自关域（原 L195-198 `phase === 'menu' || phase === 'custom'`）将 custom 与 menu 同域自关 → `closeSelectionAi()` → **输入态开启即自毁**（evidence：afterClick menu=false/customInput=false/selectionLen=0）。

### 2.2 守卫语义（架构师 §6.1 L453 最小设计——零新机制）

- **判定**：`customInstructionInputHoldsFocus()` = `document.activeElement` 为携带 `selection-ai-custom` 类名的输入面（SelectionAi.tsx L280 输入框 className 单源耦合——注释面同源登记）；
- **语义修正**：custom 态输入框持焦时的选区塌缩源于**焦点接管**非**用户清除选区**——持焦跳过自关；焦点离开浮层输入面（点击他处等）→ 自关如前（瞬态面自清语义不变）；
- **menu 态零触碰**：menu 分支独立承载原语义（塌缩自关——选区保留浏览器原生零干预）；处理中/结果态零干预口径不变；
- **零新机制自证**：无新状态字段/无新 IPC 频道/无新导出（helper 模块私有）/无新依赖/无新 DOM 写入——状态机零 DOM 写入纪律保持（选区读取仍归宿主触发面 ViewerEditor/MarkdownEditor）。

### 2.3 边界自证（十例走查——代码面推演；桌面推演脚本未触发的理由见 §4.3）

| # | 场景 | 期望 | 守卫判定 |
|---|---|---|---|
| 1 | custom 态输入框持焦 + 选区塌缩（autoFocus 焦点接管） | 跳过自关（修复目标） | 持焦=true → skip ✓ |
| 2 | custom 态焦点离开（点击他处/侧栏输入框）+ 塌缩 | 自关如前 | 持焦=false → close ✓ |
| 3 | menu 态塌缩 | 自关（选区保留） | menu 分支独立——零触碰 ✓ |
| 4 | processing/result 态 | 零干预 | 相位早退——原语义 ✓ |
| 5 | custom 态 Esc | 回菜单清空输入（closeTopLayer phase-aware 注册通道） | 不涉 dismiss 路径——零影响 ✓ |
| 6 | 输入框内点击置 caret（selectionchange 触发） | 浮层存续 | 持焦=true → skip ✓ |
| 7 | 键盘路径进入 custom（roving+Enter） | 输入态可达 | 焦点接管同链——守卫覆盖 ✓ |
| 8 | 鼠标路径进入 custom（真点击） | 输入态可达 | 同上（mousedown preventDefault 选区保持既有）✓ |
| 9 | node 测试环境导入本模块 | 零 ReferenceError | 模块顶层零 DOM 触达；守卫仅 dismiss×custom 相位运行时可达（测试面零引用实证）✓ |
| 10 | 编辑区 scope（MarkdownEditor 触发面） | 同族覆盖 | 守卫相位级非 scope 级——双作用域同覆盖 ✓ |

## 3. C102 affordance 微行（任务二——D2#3 建议消费）

- **文案来源（设计师权威——batch4/DESIGN.md 实读）**：L651 D2#3 行「affordance 补强建议（批 4 小搭载候选——编排者裁定）：状态行默认文案追加 Enter 提示『收集内容将追加到收件箱笔记 · Enter 收集』——buttonCount=0 结构下文本 affordance 通道必须承载提交语义（双通道纪律：提交不靠按钮形态单通道）」+ L655 D2 总结论「一项 affordance 微行搭载建议（编排者可选小搭载——『收集内容将追加到收件箱笔记 · Enter 收集』文案变体，成本一行）」；
- **落位纪律**：状态行 = 收集窗 UI 底部/输入框下方（既有结构位——零结构变化零新类零 CSS）；buttonCount=0 结构下文本通道唯一承载面；
- **三态语义保持**：默认态承载 affordance；成功「已收集」/失败「收集失败，输入已保留：{原因中文}」不变（设计师 scope = 默认文案追加；用户完成首次提交后已进入交互心智——affordance 使命完成）；role=status aria-live=polite a11y 双通道面不变；
- **测试面互证**：全测试面零「收集内容将追加」断言命中（findstr 实证零涉入——capture-inbox/quick-capture 测试契约面零触碰）。

## 4. 偏差登记（诚实披露）

| # | 偏差/观察 | 登记 |
|---|---|---|
| ① | 纯模块纪律边界——守卫引入只读 DOM 焦点查询 | 原模块头「零 DOM」纪律语义 = 状态机零 DOM 写入零落盘（选区读取归宿主触发面）；本守卫为**只读查询**（document.activeElement + classList 判定）且架构师 §6.1 L453 设计明确指定 `document.activeElement === 输入框引用` 条件——状态机零 DOM 写入纪律保持；输入面标识 = selection-ai-custom 类名单源耦合（SelectionAi.tsx L280 同源——后续重构须同步，advisory #3） |
| ② | 行数口径 | selection-ai.ts +23 行（代码面 ~9 行 + 注释面 ~14 行——任务书「~10-20 行」口径 = 代码面达成）；CaptureWindow.tsx +2 行（头注同步；JSX 面「成本一行」单行替换零增量） |
| ③ | 会话窗口外既有变更面 | 8 枚批 4 RED 测试文件 mtime 08:21-08:30（施工前——note-crypto/prefs-split-layout/srs-service/tab-state/virtual-list/weekly-stats/batch4-contract-guards/srs）；非 iter-1g 足迹（本会话施工窗口 08:38 恰 2 文件 §1）；台账基线 2134/2118/16+tc29 已含该面（实跑对账全中）——如实登记不越权处置 |
| ④ | 桌面推演脚本未触发 | 任务书「可选——若修复逻辑复杂」条件面：守卫为单点无状态判定（零状态迁移新增/零相位变换变更）——b4i1g-desksim.js 镜像脚本不触发；验证面 = 台账对账（§0 全中）+ 边界十例走查（§2.3）+ rig-0.20.0 走查承接（advisory #1） |
| ⑤ | P0 自检口径 | 两文件轻量扫描（emoji 代理对区/紫粉 hex 族/bounce-elastic-cubic-bezier 关键字/lorem）全零命中；「·」（U+00B7）= 代码库既有排版记号族（selection-ai-hint「预览 · 未改动原文」同族先例）非 P0 命中面 |

## 5. 台账实测明细（当轮实跑——2026-12-24 08:38 窗口）

- 全量 vitest（npm test）：124 文件 / 收集 2134 / 通过 2118 / 失败 16 / Duration 8.87s；
- 失败谱系（16 = 批 4 预期红不变）：prefs-split-layout 6 例（C99 分屏布局 prefs 持久化——spec §9 L203 + §5 L101 + 架构师 §2.3/§2.4 viewState.split 键形锁定）+ batch4-contract-guards 10 例（srs/note 双频道线名钉 + 频道总数 93 钉 + KbApi/preload 接线钉 + 载荷类型钉 + MCP 18 钉 + 思源排除面 canary + NoteService 写路径钩子 canary + SRS_VERSION 钉 + PREFS_VERSION 3→4 bump 钉）；
- 收集失败 6 套件（0 例计入 2134）：note-crypto/srs-service/srs/tab-state/virtual-list/weekly-stats——Failed to load url（目标模块未建——批 4 后续迭代施工面 RED-first 前置）；
- typecheck（tsc --noEmit -p tsconfig.json）：29 错误（分布 §0 表——全批 4 RED 测试文件；施工面 2 文件零错误零 TS7006）；
- 消费者零涟漪自证：selection-ai 模块测试面零引用（findstr 全 src 测试目录零命中——间接引入面核验：组件测试 12 枚均 jsdom 环境且零触 dismiss×custom 路径）；CaptureWindow 测试面零断言涉入（§3 互证）。

## 6. 禁触合规声明

- **测试面**：零编辑零受控更新零新增（零新测试纪律——回归断言归 rig-0.20.0 走查面 + Phase 4 QA）；批 4 RED 测试文件（6 收集失败套件 + 2 RED 文件）零触碰零弱化；
- **package.json**：零改动（零新增依赖——9 runtime 红线）；
- **global.css**：零触碰零追加（affordance 微行 = 既有状态行类名面文案变体——零新类）；
- **deliverables 文档**：只读——DESIGN/system-design/test-plan/OPEN-DECISIONS 零编辑；快照落盘面 snapshots/b4-iter-1g/ 为任务书指定写入点（b2-iter-1g/b3-iter-3g 先例同构）；
- **SelectionAi.tsx/ViewerEditor.tsx/MarkdownEditor.tsx**：零触碰（守卫单点收口 selection-ai.ts——触发面/组件面零涟漪）；
- **git**：零操作（无 commit/push/分支动作；提交信息草拟 §8 供 Phase 4 汇编）；
- **受保护面弱化自查**：断言删除零/skip 零/预期红消解零（16 红 + 6 收集失败套件 + tc29 原样保留）。

## 7. 临时产物处置

- 台账日志临时文件（_vitest-b4i1g.log/_tsc-b4i1g.log——项目根）：读数入账（§5）后即删——零 stray 纪律（快照区/笔记面为唯一留痕面）。

## 8. 提交信息草拟（Phase 4 汇编用——本迭代零 git 操作；按实际定稿）

```
fix(renderer): 批4-iter1g 治理微修——C96 自定义指令输入态自关修复 + C102 收集窗 affordance 微行

- selection-ai.ts dismissSelectionMenuIfCollapsed 焦点保持守卫（P1-1——批 4 架构师线 §6.1 L453）：custom 态输入 autoFocus 焦点接管塌缩 ≠ 用户清除选区——自定义输入框持焦（activeElement × selection-ai-custom 只读判定）时跳过自关；menu 态既有自关语义零触碰；rig-0.19.0 c96-evidence 双路径复现根因闭环（零新机制/零新导出/零新依赖）
- CaptureWindow.tsx 状态行默认文案 affordance 微行（设计师 D2#3——batch4/DESIGN.md L651）：「收集内容将追加到收件箱笔记」→「收集内容将追加到收件箱笔记 · Enter 收集」——buttonCount=0 结构下文本通道承载提交语义（双通道纪律）；三态语义保持/零结构变化/零 CSS
- 对账：vitest 124 文件/2134 收集/2118 过/16 败（批 4 预期红谱系不变——prefs-split-layout 6 + batch4-contract-guards 10）/116 文件零漂移；typecheck 29 不变（施工面零错误）；足迹恰 2 文件零 stray；零测试面触碰；零新增依赖
```

## 9. advisory（建议项——归编排者/后续迭代）

1. **rig-0.20.0 走查面承接**：C96 自定义指令输入变换态双路径（鼠标真点击/键盘 roving+Enter）焦点保持验证（修复目标面——输入中菜单不自关）+ menu 态既有自关语义回归（摘要/扩写/翻译/替换确认影响面——L48 在册口径）+ C102 收集窗默认态 affordance 文案走查（明暗双底）；
2. **Phase 4 QA 承接**：P1-1 闭环核验（customInstructionDefect 复现路径 → 修复后行为断言）；
3. **selection-ai-custom 类名单源耦合**：守卫标识与 SelectionAi.tsx L280 输入框 className 同源耦合（注释面已登记）——后续输入面类名重构须同步守卫判定（单点——helper 函数体）；
4. **批 4 RED 测试文件**（6 收集失败套件 + prefs-split-layout/batch4-contract-guards 2 文件 16 例）= 批 4 后续迭代施工面责任——本迭代零触碰零弱化；
5. **D2 其余四项**（batch4/DESIGN.md L655 总结论——五项维持收敛登记零改批 4 施工面清单）：非本迭代范围面（affordance 微行为唯一搭载候选消费项）。

## 10. RoleVerdict

- **PASS**——双微修交付（selection-ai.ts 焦点保持守卫 + CaptureWindow.tsx affordance 微行）；台账对账全中（2134/2118/16 + tc29 + 116 文件零漂移）；足迹恰 2 文件零 stray；零新机制/零新依赖/零测试面触碰；回滚锚点在位（快照 2 文件施工前镜像）。
- 阻塞项清单：**空**（blocking = 零；偏差登记 5 项全为诚实披露面——§4）。