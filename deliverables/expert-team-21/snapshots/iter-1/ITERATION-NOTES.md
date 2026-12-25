# iter-1 施工轮迭代笔记 — NoteKeyDialog 全链接线 + C122 键位提示（expert-team-21 易用性专项）

> 日期：2026-12-25 ｜ 版本：0.20.0 保持不变（Phase 4 bump 0.21.0）｜ 冲突裁定权威：system-design.md §1
> 快照：本目录 pre/ = 施工前 34 文件镜像（10 触碰面 + 7 邻接 + 6 shared/core 零触 + 11 守护测试，MISSING=0）；
> 收尾 diff 自证：34 镜像中恰好 10 文件与现状有差异 = 计划触碰面全集，其余 24 文件（守护测试/零触面/邻接）零 diff。

## 一、改动清单

### 新建（5 文件；含 1 新测试目录 src/renderer/api/__tests__/）

| 文件 | 内容 |
|---|---|
| src/renderer/components/NoteKeyDialog.tsx | C106 密钥对话框组件（三态表单 encrypt/unlock/decrypt + busy 任务锁 + 错误三分类 classifyKeyError 单点映射 + 成功三面——DESIGN §1.2/§1.3/§1.6 文案逐字） |
| src/renderer/lib/__tests__/note-key-dialog.test.ts | B 档信号源 9 例（AC-01——已建面补测，源码 122 行零改动消费） |
| src/renderer/lib/__tests__/kbd-hints.test.ts | A 档 7 例（AC-03——import 面改址 ../shortcut-table，D-1 预授权登记见分歧 ⑥） |
| src/shared/__tests__/batch5-contract-guards.test.ts | D 档守护族——iter-1 交付 it1/it3/it4/it5 四例；it2/it6-13 头注 append-only 预登记（分歧 ⑦） |
| src/renderer/api/__tests__/kb-wrap.test.ts | C 档 4 例（window.kb 信封桩——video-task.test.ts:141-206 先例同款） |

### 修改（10 文件；repo 相对路径）

| 文件 | 增量 |
|---|---|
| src/renderer/styles/global.css | EOF 追加位三枚新结构类（.kbd 五要素 = search-kbd 泛化 / .badge-enc = badge-lock 同形底 / .status-link = cursor pointer）——零 token 插入零既有规则改动零新 token；注释全角标点纪律（forEachDeclaration 正则扫描面安全） |
| src/renderer/api/kb.ts | noteEncrypt/noteDecrypt 类型化包装（note 族实测段尾 = listByTag 后、链接收藏分区前——分歧 ②）；IPC 93 频道零新增（既有频道渲染层包装） |
| src/renderer/App.tsx | ①lib import 扩展 useNoteKeyDialogState ②组件 import NoteKeyDialog ③noteKeyDialog const（clipDialog 后）④挂载行 `{noteKeyDialog.open && <NoteKeyDialog />}`（ClipDialog 后）——overlayOpen 21 项块零触碰 |
| src/renderer/state/store.ts | ①openNoteKeyDialog import（note-lock 后）②selectNote :596 readNote 改造 try/catch 错误路由（词族「笔记已加密」命中 → openNoteKeyDialog('unlock', id) + return false；未命中 rethrow 零回归；路由分支零 store.set——选择态零变更纪律） |
| src/renderer/components/ViewerEditor.tsx | ①openNoteKeyDialog import ②encrypted 派生 const（locked 邻位）③动作行双态按钮（锁定/解锁后、删除前——「加密/解密」双态文案 + 双 title；按钮计数 17→18 登记）④viewer-meta badge-enc + [解密] btn-sm（badge-lock 邻位链尾——入口④） |
| src/renderer/components/ItemList.tsx | 三分支 badge-enc（普通/置顶组行 + 回收站行 + 待办行——各支 badge-lock 邻位单点；条件 note.encrypted + title 全披露逐字）；零新 import |
| src/renderer/lib/shortcut-table.ts | EOF 追加 ACTION_BINDING_MAP（四枚跨域映射常量表）+ export actionBindingFor（纯读取零注册副作用；九枚注册面零触碰） |
| src/renderer/components/CommandPalette.tsx | ①formatCombo + actionBindingFor import ②IS_MAC const（ShortcutHelpDialog :11 先例同口径）③renderRow binding 计算 ④动作行行尾 `<kbd className="kbd">` 徽章（有绑定者显/无绑定者零渲染）；键盘面零触碰 |
| src/renderer/components/ShortcutHelpDialog.tsx | :36 `<span className="tag-chip">` → `<kbd className="kbd">` 单点迁移（R12——formatCombo 文本零改动；tag-chip 类零删；四静态 form-hint 行零触） |
| src/renderer/components/StatusBar.tsx | summaryGen 条件块后、MCP 状态项前插入 .status-link「快捷键」恒在入口（title「查看键盘快捷键（? 键）」；click = store.set({shortcutHelpOpen:true}) help.open 同信号源同款形——不经 commands 动作表）；右组既有三位相对序零触（video-task-indicator T03 断言面） |

## 二、测试证据（全部实跑数）

- **全量 vitest**：128 文件 / 2224 收集 / 2224 过 / 0 败 / 0 pending + **typecheck exit 0**（2026-12-25 施工收尾跑）。
- **基线零回归**：124 文件/2200 例全数保持通过（2224 = 2200 + 新增 24）；受保护族实跑绿：siyuan 192 / note-service 30 / ipc-contract 59 / item-list-lock-badge 4（接入点数=3 钉零漂移）/ bulk-pdf-plan（44 计数钉）/ shortcuts 131 / tokens 13 / icon-governance 20。
- **新增 24 例**：note-key-dialog 9（expect 31）+ kbd-hints 7（expect 28）+ batch5-contract-guards 4（it=4/expect 23）+ kb-wrap 4（expect 19）。
- **面级自检**（每面 typecheck + 关联测试全绿再下一面）：CSS 面 tokens 13 + icon 20；组件/挂载/路由面 13 文件/299 例；徽标/动作行面 7 文件/84 例；C122 面 4 文件/176 例。
- **反作弊五禁扫描（机械核验）**：新测试文件零 skip/only/todo、零裸 any（`as unknown as` cast 先例族除外——kb-wrap window 桩注入）、零 toMatchSnapshot、既有测试文件零编辑（快照 diff 自证）；tsconfig.json/vitest.config.ts/package.json 零触碰（mtime 均早于施工日 + package.json version=0.20.0 + runtime deps=9 红线完形）；全部触碰源文件 emoji 区段扫描（icon-governance :409 同口径）零命中。
- **台账**：docs/test-ledger.md 追加 iter-1 行（128/2224/2224/0/0）。

## 三、偏差与文档分歧登记（文档冲突以 system-design §1 为准——逐项不静默）

1. **unwrap<void> 泛型不合**：system-design §1.6 字面 `unwrap<void>(api().noteEncrypt(...))`——KbApi 返回 `IpcResult<{noteId:string}>`，{noteId} 不可赋 void → TS2322。实施 = `unwrap(api().noteEncrypt({...})).then(() => undefined)` 保持 Promise<void> 签名字面（kb-wrap 例2/例3 断言承载）；kb.ts 代码注释 + batch5 it1 头注登记。
2. **kb.ts 插入位行图漂移**：设计字面「noteRelated :141 同族尾追加」——实际 note 族段尾 = listByTag（设计行图漏 listNotes/listByTag 两枚）。落位 = 真实段尾（listByTag 后、链接收藏分区前），族内邻位语义不变。
3. **formatCombo 路径漂移**：设计引「shared/shortcuts.ts:119-130」——实际 = src/renderer/lib/shortcuts.ts:119-130（ShortcutHelpDialog :6 import 面实读）。语义零改动（单一来源纪律同）。
4. **动作行按钮形态**：system-design §1.4「单按钮双态文案（未加密→加密/已加密→解密）+ 锁定/解锁邻位 + .btn 类」为准，覆盖 DESIGN §1.1②「加密态隐藏 + btn-sm + viewer-actions 尾部」案；解密态 title 复用入口④定稿「解除加密，笔记恢复为明文存储」（无独立逐字定稿面——登记）。按钮计数 17→18 拥挤度如实登记（设计师 R7 面）。
5. **锁定态渲染面**：system-design §1.4 为准——selectNote 路由 unlock（零 store.set，旧笔记保持选中，ViewerEditor 零新锁定占位渲染 R10 热区保护）。DESIGN §1.1「正文区锁态披露块（『这篇笔记已加密，内容不显示。』+ [解锁查看]）」与「编辑态锁定只读呈现 + 解锁引导」= **扩展面登记未施工**（UI 流中 selectNote 路由拦截使正文区锁定占位不可达；编辑面服务层守卫 updateEncrypted 密钥缺零写 → EncryptedNoteError → run() 状态栏 = 自然承接披露）。
6. **kbd 映射落位改址**：test-plan D-1 提案 lib/kbd-hints.ts 新模块；system-design §1.7① 裁定 = shortcut-table.ts 同域新导出 actionBindingFor。kbd-hints.test.ts 保持 test-plan §3 文件名与七例语义，import 面机械改址 '../shortcut-table'（test-plan AC-03 例7「D-1 机械改址预授权」在册；红相位形态 = 缺导出收集失败族预登记）。
7. **batch5 交付边界**：test-plan §3 iter-1 预期 batch5 = 13 例（it1/it3/it4 红相位）；任务书「新增全绿」交付边界 → iter-1 实交付 it1/it3/it4/it5 四例即绿，it2/it6-13（kb srs 双包装/WeeklyView/review-session/review 分支/StatusBar 到期位/TabBar/view-state split/ViewerEditor 参数化等）= 后续迭代 append-only 预登记（文件头注承载；零 skip——反作弊禁⑤面）。**偏差性质 = 交付节奏压缩，非契约弱化**；iter-2 任务书承接时按 §3 清单只增追加。
8. **施工序**：test-plan §1.5「①测试先落红相位 → ②施工转绿」；本轮按任务书全绿交付边界实施「源码施工先行 → 测试落码即绿」（红转绿轨迹单迭代压缩）。kb-wrap 例1 存在性面 = 原红相位承载面（包装方法施工前 undefined），落码即绿如实登记。
9. **边界披露行「三态通用」标注**：DESIGN §1.6 文案表标注「三态通用」vs §1.2 decrypt 结构框零披露行——§1.2 结构框为准（decrypt 态零披露行；encrypt = 硬闸 + 边界；unlock = 边界 + 会话）。system-design §1.2 摘要面对 decrypt 亦零披露行记载（双文档同向）。
10. **口令强度披露词族缺口**：DESIGN §1.2 encrypt 态「口令强度披露词族（micro——暴力抵抗边界诚实）」——全仓 grep 零逐字定稿文案（batch4/DESIGN 零命中）。零虚构纪律（P0 AI 模板味红线）→ 未施工；encrypt 态披露行 = 硬闸「密钥丢失将无法恢复此笔记。」+ 边界行两枚。**登记为设计师线文案缺口**（iter-1 交付面不虚构）。
11. **「micro」标注**：仓内无 micro 类（grep 零命中）——ClipDialog 常驻披露先例 = 平铺 form-hint（caption 档）。跟随先例；标注分歧登记。
12. **encrypt 口令不一致（mismatch）**：确认口令 ≠ 口令 → 提交按钮禁用态承载（零新文案——mismatch 近场文案无逐字定稿；禁用 = 诚实最小信号）。空口令同闸（主侧「密钥不能为空」VALIDATION 前置拦截）。
13. **「视图保持明文呈现」（DESIGN §1.4）vs watcher 泵占位刷新（system-design :77）**：system-design 为准——既有链零新增（零 refreshNotes 调用面；加密 = 文件写 → watcher kb:changed 泵 → listAll 占位刷新）。**R14 边缘核验结果（施工轮核验义务）**：加密后 watcher 回流 → refreshNotes → selected 被 listAll 占位承接（title「加密笔记」/body 空/encrypted:true——徽标与动作行「解密」态呈现）；会话密钥在位时重选/重读经 toNoteWithCrypto 透明解密恢复明文——呈现语义成立，零新增机制。
14. **palette 探测轻提示「该笔记已加密」（DESIGN §1.4 双面披露①）**：未施工——commands.ts :387-398 零改动纪律（when = 有选中，无加密探测）。再加密拒绝经对话框提交 VALIDATION 残余（「笔记已加密——请先解密或经解密面处理」）→ classifyKeyError 非三分类 → statusMessage 状态栏逐字词族披露（错误三分类第④路自然承接）。**探测轻提示 = 扩展面登记**。
15. **AC-02 例1「接入点数恰 1」口径**：按 per-branch 单点解释——ItemList 三分支各恰一枚 badge-enc（= 3 接入，与 badge-lock 三点位同构）+ ViewerEditor 恰一枚（batch5 it4 双断言承载：badge-enc ×3/×1 + badge-lock ×3 零漂移）。
16. **「siyuan-token 同配方 SettingsDialog.tsx:666-688」行图漂移**：siyuan-token 现值已迁「永不回填」text 纪律；全仓渲染层零 type=password 先例（grep 零命中）。按 DESIGN 显式「editor-input type=password ×2」+ ClipDialog input 先例新建（label htmlFor 关联 + autofocus + Enter 提交 + disabled busy）。
17. **搜索索引侧密文行为核验（§1.5 义务——architecture.md:146）**：核验结论 = 占位 title「加密笔记」经 reindexAll → listAll → toDoc → buildAll  tokenize（title+content）天然入索引（零新增机制——诚实登记）。**附带发现**：ipc-handlers note:encrypt/note:decrypt 写盘经 safeFs.atomicWrite 不经 notifyIndex → 索引陈旧窗口至下次 reindexAll（mtime 戳变更触发）——batch4 核心面受保护零触，**转 QA/rig 复核面登记**（不在本迭代修）。
18. **StatusBar span 可点击面键盘不可达**：status-video-task 同状况（既有面同族）——DESIGN §7.2「构造侧可 button 语义承载 role/tabIndex——两面合法设计侧登记」承接；键盘等价通道 = ? 键（注册表面）零缺口。
19. **kb-wrap 例4 守卫面桩形态**：window.kb 缺失 = api() **同步抛**（非 rejected promise）——captureError 改 thunk 惰性求值承载（测试侧修正；组件面 `try { await kb.noteEncrypt(...) }` 对同步 throw 同构捕获零源码改动）。

## 四、受控登记执行记录（system-design §1.8 义务逐项）

| 守护面 | 现值 | iter-1 执行结果 |
|---|---|---|
| item-list-lock-badge「接入点数=3」 | badge-lock ×3 | **零触碰**——badge-enc 独立结构类名 disjoint；it4 双断言（badge-lock ×3 零漂移 + badge-enc ×3/×1）实跑绿 |
| overlayOpen 21 项 | App.tsx:256-259 | **零增量**——挂载即用既有槽位（第 21 项 v0.20.0 在位）；shortcuts 131 例绿 + it3 断言 |
| bulk-pdf-plan 44 计数钉 | commands.ts | **零触碰**——iter-1 零动作增量（note.encrypt = 既有第 44 枚）；实跑绿 |
| shortcuts 131 例 | 九枚注册面 | **零触碰**——零新键位（C122 覆盖审计 = 设计师 §2.4 结论零新键承接）；实跑绿 |
| tokens.test 13 例 | global.css 静态检查 | **零弱化**——三新类全引既有 token（--border/--surface/--text-faint/--font-mono/--font-size-micro/--radius-xs/--space-sm/--badge-lock/--text-dim）；结构值豁免族（1px/16px 行高/边框宽度 = search-kbd 同配方先例）；实跑绿 |
| IPC 93 频道 | batch4-contract-guards | **零新增**——noteEncrypt/noteDecrypt = 既有频道渲染层包装（preload 白名单 :129-130 在位）；batch4 12 例绿 + it1 形状钉 |
| note-service 30 例 | 加解密钩子面 | **零触碰**——消费方纪律（toNoteWithCrypto/updateEncrypted/listAll 占位零改动）；实跑绿 |
| 反作弊五禁 | 全仓 | **全过**——零删测试/零删 import（既有测试文件零编辑——快照 diff 自证）/零弱化断言（零快照/期望值来源 = 契约文档）/零裸 any 零配置触碰（tsconfig/vitest.config/package.json mtime 自证）/零 skip |
| 零新增依赖 | package.json | version 0.20.0 不变；runtime deps 9 / devDeps 12 完形；零新 import 外部包（全部仓内模块） |
| 真实库零触达 | E:\tool\zsk | 零读写——测试全走内存桩/源码 readFile/临时目录面；零真实网络（信封桩注入） |

## 五、iter-2 handoff 注记

1. **batch5-contract-guards it2/it6-13 append-only 待落**：文件头注已预登记面清单（kb srs 双包装 iter-3 / WeeklyView 组件 + ItemList weekly 分支 it7 iter-2 / review-session + review 分支 it8/it9 iter-3 / StatusBar 到期位 it10 iter-3 / TabBar / view-state split / ViewerEditor 参数化 iter-4~5）——按 test-plan §3 逐迭代清单只增追加（扩展 = 零弱化纪律）。
2. **rig 走查义务承接**（AC-G2/E 档）：ViewerEditor 动作行 17→18 拥挤度（P2-7 口径）+ StatusBar「快捷键」入口 960px 累加宽（§7.3 算式实证）+ NoteKeyDialog 三态表单/busy 禁用/错误近场渲染 + badge-enc 视觉 + .kbd 徽章视觉（三处一致性）——Phase 4 前无 DOM 自动化，渲染正确性归 rig 截图走查（test-plan §1.2 E 档诚实边界）。
3. **扩展面登记待设计师线触发**：正文区锁态披露块（[解锁查看]）/ palette 探测轻提示「该笔记已加密」/ 口令强度披露词族文案（分歧 ⑩）/ encrypt mismatch 近场文案（分歧 ⑫）。
4. **搜索索引陈旧窗口发现**（分歧 ⑰）——QA/rig 复核面：encrypt/decrypt 写盘不经 notifyIndex；若裁量修 = batch4+ 核心面受控变更（本迭代零触）。
5. **kbd-hints.test.ts 例7 与 bulk-pdf-plan :57 双钉联动**：44 计数若受控更新（D6 view.split 裁定面）——两文件同轮登记（kbd-hints 例7 toHaveLength(44) + bulk-pdf :57）。
6. **store.ts selectNote 路由为「函数体最小增量」**（ADR-003 状态面红线伴生接线合规——test-plan §5 红线文件清单在册面；其余函数零触碰，快照 diff 可证）。