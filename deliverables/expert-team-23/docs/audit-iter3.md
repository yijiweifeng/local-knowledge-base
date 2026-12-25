# audit-iter3.md — expert-team-23 iter-3 U04 动效规则表定稿与入场统一审计台账（mask 审计 + JS 动效面 + reduced-motion 零触复核）

> 日期：2026-12-25 ｜ 作者：贾思敏（前端工程师）｜ 性质：iter-3 施工轮 U04②③④ 审计登记面（读多改少零结构触——modal 族消费面只读审计）
> **三口径并列披露**（DESIGN §3.4 格式——供编排者裁定在册口径更新，advisory 登记）：
> - 口径一（历史）：PRD「12 组件 modal 族骨架」= et22 期口径（prd §6.5 在册）；
> - 口径二（Phase 1 登记）：uiux §4.4「mask 族消费组件实读 = 16 文件」枚举；
> - 口径三（**当日实读 = 审计执行面**）：grep modal-mask 当日实读 = **18 文件 / 19 JSX 站点**。
> 处理：审计台账以 18 组件枚举为准（spec §7「审计台账用实读枚举为准」纪律延伸——实读以施工当日为权威）；16→18 口径差如实披露；零结构触碰不变。
> 配套件：design/DESIGN.md §3（动效规则表基线）+ design/design-tokens.md §3（消费面映射）+ global.css iter-3 分区 :5758-5864（动效规则表注释族承载面——定稿矩阵五行 × 五列 + 决策树①-⑤ + 不做清单六项）。

## 一、mask 族消费组件枚举（18 文件 / 19 JSX 站点——审计执行面）

**grep 三形态口径**（advisory-E 注入——QA 审计脚本口径；单形态 grep 必漏，本轮 17+1 实测佐证——contract-design §4.1 披露 1）：

1. `className="…"`（双引号形态——主流形态 17 站点）；
2. `className={`…`}`（反引号模板字面量形态——TagManageDialog.tsx:122 实证今日实读复核在位：`<div className={`modal-mask tag-manage-modal`}...>`——双引号模式漏检面）；
3. 多类组合形态（ShortcutHelpDialog.tsx:26「modal-mask shortcut-help」双类组合）。

测试文件断言面（__tests__/merge-confirm-dialog.test.ts:20 字符串 toContain）不计入消费面（DESIGN §3.4 在册）。

**枚举清单**（14 个 *Dialog.tsx + 4 非 Dialog 组件；VideoSaver 双站点 = 19 站点总数）：

| # | 组件（mask 站点行号） | mask 形态 | 面板面 |
|---|---|---|---|
| 1 | AiReplaceConfirmDialog.tsx:108 | 双引号 | .modal :113 |
| 2 | BackupDialog.tsx:252 | 双引号 | .modal :253 |
| 3 | ClipDialog.tsx:198 | 双引号 | .modal modal-wide :203 |
| 4 | CommandPalette.tsx:197 | 双引号 | .command-palette :198（非 .modal——见 §三） |
| 5 | ExportDialog.tsx:71 | 双引号 | .modal :72 |
| 6 | ImportDialog.tsx:174 | 双引号 | .modal :175 |
| 7 | LinkCollector.tsx:96 | 双引号 | .modal :97 |
| 8 | MergeConfirmDialog.tsx:24 | 双引号 | .modal :25 |
| 9 | NoteKeyDialog.tsx:114 | 双引号 | .modal :117 |
| 10 | QuickSwitcher.tsx:68 | 双引号 | .command-palette quick-switcher :69（非 .modal——见 §三） |
| 11 | RenameConfirmDialog.tsx:33 | 双引号 | .modal :34 |
| 12 | SettingsDialog.tsx:481 | 双引号 | .modal modal-wide :482 |
| 13 | ShortcutHelpDialog.tsx:26 | 多类组合（modal-mask shortcut-help） | .modal :27 |
| 14 | TagBatchDialog.tsx:85 | 双引号 | .modal :86 |
| 15 | TagManageDialog.tsx:122 | 反引号模板字面量（advisory-E 实证站点） | .modal :123 |
| 16 | TemplateDialog.tsx:66 | 双引号 | .modal :67 |
| 17 | UnsavedChangesDialog.tsx:99 | 双引号（mask 面无 onClick close——交互面差异非动效面差异，备注栏登记） | .modal :100 |
| 18 | VideoSaver.tsx:232 + :263（双站点——任务态视图 face :232 / 表单态视图 face :263，互斥分支） | 双引号 ×2 | .modal :233 + :264 |

## 二、18 组件 × 四栏逐格台账（覆盖率 100%——18 × 4 = 72 格全格对账，逐格豁免零）

栏定义（DESIGN §3.4 台账格式）：①mask 族消费？（className="modal-mask" 面有无）；②面板族入场消费？（.modal 子元素 kb-rise-in 继承面）；③动画属性落点（fade/rise + 时长档——经全局规则 :1630/:1643 自动继承登记）；④偏差登记？（无偏差 = 「统一」结论）；备注栏（交互面观察/双渲染面说明）。

| # | 组件 | ① mask 族消费 | ② 面板族入场消费 | ③ 动画属性落点 | ④ 偏差登记 | 备注 |
|---|---|---|---|---|---|---|
| 1 | AiReplaceConfirmDialog.tsx | 有（:108） | 有（.modal :113） | mask fade fast（:1630 继承）+ 面板 rise base（:1643 继承） | 统一 | — |
| 2 | BackupDialog.tsx | 有（:252） | 有（.modal :253） | 同格 1 | 统一 | — |
| 3 | ClipDialog.tsx | 有（:198） | 有（.modal modal-wide :203） | 同格 1（宽档变体继承天然覆盖——:1642 注释在册） | 统一 | 宽档变体例外面 |
| 4 | CommandPalette.tsx | 有（:197） | 面板面 = .command-palette :198（非 .modal 继承面） | mask fade fast（:1630 继承）；面板面零动画声明现状 | mask 面统一；面板面 = 现状登记面（§三 advisory） | palette 族 0.8.0 C24 产物 |
| 5 | ExportDialog.tsx | 有（:71） | 有（.modal :72） | 同格 1 | 统一 | — |
| 6 | ImportDialog.tsx | 有（:174） | 有（.modal :175） | 同格 1 | 统一 | — |
| 7 | LinkCollector.tsx | 有（:96） | 有（.modal :97） | 同格 1 | 统一 | — |
| 8 | MergeConfirmDialog.tsx | 有（:24） | 有（.modal :25） | 同格 1 | 统一 | 测试断言面 :20 不计消费面 |
| 9 | NoteKeyDialog.tsx | 有（:114） | 有（.modal :117） | 同格 1 | 统一 | 零 modal-wide（文件头注 :11 在册） |
| 10 | QuickSwitcher.tsx | 有（:68） | 面板面 = .command-palette quick-switcher :69（非 .modal 继承面） | mask fade fast（:1630 继承）；面板面零动画声明现状 | mask 面统一；面板面 = 现状登记面（§三 advisory） | 与 CommandPalette 同族 |
| 11 | RenameConfirmDialog.tsx | 有（:33） | 有（.modal :34） | 同格 1 | 统一 | — |
| 12 | SettingsDialog.tsx | 有（:481） | 有（.modal modal-wide :482） | 同格 1（宽档变体继承天然覆盖） | 统一 | 宽档变体 |
| 13 | ShortcutHelpDialog.tsx | 有（:26 多类组合） | 有（.modal :27） | 同格 1 | 统一 | 多类组合形态站点（advisory-E 口径 3） |
| 14 | TagBatchDialog.tsx | 有（:85） | 有（.modal :86） | 同格 1 | 统一 | — |
| 15 | TagManageDialog.tsx | 有（:122 反引号形态） | 有（.modal :123） | 同格 1 | 统一 | 双引号模式漏检面实证站点 |
| 16 | TemplateDialog.tsx | 有（:66） | 有（.modal :67） | 同格 1 | 统一 | — |
| 17 | UnsavedChangesDialog.tsx | 有（:99；mask 面无 onClick close） | 有（.modal :100） | 同格 1 | 统一 | C39 未保存更改确认框——交互面差异非动效面差异（DESIGN §3.4 备注登记） |
| 18 | VideoSaver.tsx | 有（:232 + :263 双站点） | 有（.modal :233 + :264） | 同格 1 | 统一 | 同文件双渲染面（任务态/表单态互斥分支） |

覆盖率声明：①栏 18/18 有；②栏 16/18 .modal 继承面 + 2/18 palette 族现状登记面（格 4/格 10）；③栏 18/18 全格登记（全局规则自动继承——组件级零个别消费）；④栏 16 格「统一」结论 + 2 格现状登记面（palette 面板面——mask 面统一、面板面事实登记，U06 承载范围裁定见 §三）。72 格全格对账，覆盖率 100%，逐格豁免零。

## 三、现状核验结论（U06 残余承载面——审计登记达标）

- 18 组件 mask 面经 .modal-mask 全局规则统一 kb-fade-in fast（:1630——`animation: kb-fade-in var(--duration-fast) var(--ease-out) both;` 当日实读在位）；
- 面板面 16 组件 .modal 族面经 .modal 全局规则统一 kb-rise-in base（:1643——`animation: kb-rise-in var(--duration-base) var(--ease-out) both;` 当日实读在位；modal-wide 变体继承天然覆盖 :1642 注释在册）；
- 组件级零个别消费（全局类继承）——**入场统一现状已达标；偏差面零**（.modal 族承载范围内）；
- CommandPalette:197 / QuickSwitcher:68 面板面 = .command-palette 族零动画声明现状登记面（palette 族 = 0.8.0 C24 产物，先于 C18 动效体系；矩阵面板面登记清单不含 palette 族；mask 面统一在位）——U06 承载结论「对话框入场统一」范围 = 对话框族 .modal 面；palette 面现状如实登记，是否纳入入场统一范围 = 编排者裁定面（advisory 登记，零施工——读多改少纪律）；
- **U06 残余承载结论 = 审计登记达标**（续延口径不变——et22 FINAL-REPORT.md:192「与 U07 同批承载更优」口径承接，本轮 U04 承载审计登记面）。

## 四、JS 动效面登记栏（U04④ 事实面——双面承载之事实面）

- OutlinePanel.tsx:66-67 = 全渲染层唯一 JS 动效面（当日实读逐字）：jumpTo 内 requestAnimationFrame 回调中 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 检查 → `el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })` 二选一；
- 登记面零触（iter-1 独占写面后零触复核——本轮只读零 TSX 触；it7 单测面 :66-67 既有字面量在位断言承载）；
- 本轮零 JS 动效新增；规范面 = 决策树⑤条款化（global.css iter-3 分区——编排者终裁采纳设计侧建议，DESIGN §3.5 双面承载：规范面 + 本栏事实面，不另立独立文档防文档碎片化）；
- 条款沿册：后续任何 scrollIntoView/动画 API 新增面须带组件侧 matchMedia 检查（CSS 媒体查询不覆盖 JS 动效 API 面——决策树⑤双通道语义）。

## 五、reduced-motion 零触面复核登记（U04③）

- global.css :455-460 `@media (prefers-reduced-motion: reduce)` 唯一媒体查询当日复核锚在位（全文件唯一媒体查询，零宽度断点现状延续——transition/animation 双 none !important 归零语义 :456-459 在位）；
- 零施工承诺沿册：本轮三迭代零新增 CSS 动效面（规则表轮 = 登记轮零施工）——零新面即零新核验义务；既有 15+2 消费面全部在 :456-459 通配选择器覆盖语义内，reduced-motion 匹配态全局归零自动覆盖零逐组件处理；
- rig 补走查 = 后续独立轮面（本轮零 GUI 动作）——系统「显示动画」关闭态 CSS 面零动效声明核验 + JS 面 matchMedia auto 路径核验（大纲跳转 behavior auto 实证——§四条款实证面，DESIGN §3.7 口径）。

## 六、动效规则表指针（CSS 面承载——本台账 = mask 审计 + JS 面 + 零触复核面）

- 定稿矩阵五行 × 五列（入场·浮层 / 入场·内联 / 退场 / hover/选择 / 按压 × 触发面/时长 token/位移 token/缓动/语义）+ 新面选型决策树①-⑤ + 不做清单六项（spring 物理动效 / FLIP 布局过渡 / scroll-linked 滚动联动 / 退场状态机 / stagger 交错入场 / 装饰性循环动画——[H-8] 词汇参照登记不引入）+ 七枚 token 全引对账 + 缓动面消费实读校正披露 = global.css iter-3 分区（:5758-5864）注释族承载；
- 分区性质 = 纯注释承载零规则零几何零 hex 零 rgb（DEF-1 注释平衡 425==425 施工后自证；token 分区 :12-250 零插入 124/67 行首口径零漂移）。

## 七、RoleVerdict（结构化裁决——施工侧）

```yaml
role: 贾思敏（前端工程师）
verdict: pass
blocking: []
advisory:
  - id: frontend-advisory-iter3-1
    item: mask 族口径差——PRD 12 组件 / uiux 16 文件 vs 当日实读 18 文件 / 19 JSX 站点
    suggestion: 台账以 18 组件枚举为准（spec「实读枚举为准」纪律延伸）；请编排者裁定在册口径是否同步更新（设计侧 design-advisory-1 同口径承接）
  - id: frontend-advisory-iter3-2
    item: CommandPalette/QuickSwitcher 面板面 .command-palette 零动画声明现状（mask 面统一在位）
    suggestion: U06 承载结论范围 = 对话框族 .modal 面（设计侧定稿结论「偏差面零」在该范围内成立）；palette 面板面是否纳入入场统一范围 = 编排者裁定面（零施工登记——纳入则属新施工面须另轮派发）
evidence:
  - artifact_ref: docs/audit-iter3.md（本文）+ global.css iter-3 分区 :5758-5864 + batch7-contract-guards.test.ts it6/it7
  - source_anchors: 18 组件 mask/面板站点行号（§一表——当日 grep 三形态机械核验）+ OutlinePanel.tsx:66-67 + global.css :1630/:1643/:455-460/:470-472/:229-238
  - coverage: 18 组件 × 四栏 = 72 格全格对账覆盖率 100%（逐格豁免零）
```