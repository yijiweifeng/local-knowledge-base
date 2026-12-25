# LocalKnowledgeBase v0.21.0 易用性专项 · 五迭代集成细化设计 — system-design（expert-team-21 Phase 2）

> 生成日期：2026-12-25 ｜ 角色：高见远（首席架构师，MVP 开发专家团）｜ 阶段：Phase 2 集成细化轮（施工轮可直接消费粒度）
> 上游依据（权威按序实读）：① docs/spec.md（本轮契约：§2 五迭代 / §5 契约清单 / §7 九件视图清单 / §8 token 锁定 / §9 AC-G1~G5 + AC-01~11 / §11 已知坑十条）② docs/architecture.md（Phase 1 架构评估：§0 契约面基线 / §1-§4 四方向 / §5 R1-R15 风险总表 / §6 五迭代拆分 / §7 Effort 核定）③ design/DESIGN.md（设计师契约轮同批产物：§0.2 裁定汇总表 R1-R12 + §1-§3 细化节——**截断状态披露见 §0.2**）④ expert-team-20/batch4/system-design.md + batch4/DESIGN.md §7.4（先例体例 + 分歧登记 D1-D7 原文）⑤ v0.20.0 源码实读（E:\workspace\商城\knowledge-base\src\ 七面——本文全部行号引证为 2026-12-25 当轮实读核定，零改动）
> 下游消费方：编排者（§6.1 D6 裁定 + §0.3 blocking 发现确认）/ 前端子代理（按迭代节直读消费：插入点/签名/数据面/受控登记逐件在册）/ QA（AC 设计面对齐——design/test-plan.md 同批契约）
> 硬约束复述：本阶段零源码改动（本文全部「建议/裁定/预登记」为 Phase 3 施工轮输入）；不启动应用；零新增 npm 依赖；受保护基线零弱化；真实库 E:\tool\zsk 与其 data 零触达；P0 三规则生效（零 emoji 功能图标 / 零紫粉渐变 / 零 AI 模板味）；产物写入一律 UTF-8。
> 符号纪律：正文以文字指称符号字符（U+XXXX 码位表述），零字形直打；色值以 token 变量名指称，零 hex 字面量；文案定稿以设计师线 DESIGN.md 文案表逐字为准（本文不另拟文案，仅登记数据面与落位）。

---

## 0. 总览 · 纪律基线 · 本轮新发现

### 0.1 文档定位

本文 = 五迭代逐件集成细化设计：把 spec §2 的每一件功能拆到「施工轮可直接消费」粒度——组件挂载形态与插入点行号、lib/api 包装签名、数据面来源与口径、状态机与编排单点、受控更新登记、守护钉碰撞预检、裁定建议（附理由与裁定权归属）。体例承 batch4 system-design（现状锚点 / 设计面 / EARS 技术映射 / 受保护基线影响四段族），本轮增量 = 每迭代附「契约守护面碰撞预检」小节 + 横切三章（§6 分歧闭合 / 风险映射 / 热区图）。

施工轮消费指南：每迭代节自含（锚点→设计→受控登记），迭代间依赖见 §7.1 施工序；凡标注「裁定建议」处 = 架构师立场 + 裁定权归属披露，编排者/设计师可否决；凡标注「核验登记」处 = 施工轮实读确认项（本文行号引证基于 2026-12-25 只读快照，施工开工时以当轮实读为准）。

### 0.2 上游产物状态与截断披露

| 上游产物 | 状态 | 对本文的影响 |
|---|---|---|
| spec.md（197 行） | 完整（§1-§13 全节在位） | 契约权威——本文全部 AC/契约引用以 spec 为准 |
| architecture.md（290 行） | 完整（§0-§8 全节在位） | R1-R15 风险表与契约面基线权威——§6.2 映射表承接其编号 |
| design/DESIGN.md（332 行，设计师线） | **截断**：§0.2 裁定汇总表 R1-R12 完整 + §1 NoteKeyDialog / §2 kbd 徽章族 / §3 WeeklyView 细化节完整；§0.2/§0.3 前向引用的 §4（ReviewView）/§5（TabBar）/§6（分屏）/§7（StatusBar 到期位）/§8（badge-enc）/§9（token/CSS 七枚/rig 走查）各节**缺失**（文件止于 §3.8） | 本文对 ReviewView/TabBar/分屏/到期位/badge-enc 的设计以 spec §7 + batch4 承接面 + 设计师 §0.2 裁定行（R1-R12 在位）为据自足成文；设计师 §4-§9 细化工面（340px 卡面算式 §4.2 / 空态单面文案 §4.x / TabBar 溢出选型 §5 / CSS 七枚全表 §9.4 / rig 走查 §9.7）= 补全义务登记（§7.2），本文涉及处均标注「设计师面定稿」让渡 |
| design/test-plan.md（86KB，QA 线） | 完整（基线实测登记：124 文件 / 2200 例全绿当轮实跑） | 测试契约权威——本文受控登记与 test-plan 碰撞面预登记同谱对齐 |

### 0.3 本轮源码复核新发现（blocking 级——编排者确认义务）

本轮集成细化对五件承载面做全量源码复核，发现两处**批 4 延期登记面在本轮迭代内升级为 blocking**的断链（非本文引入、非施工轮可绕开——不修则对应迭代 AC 死端）：

**F-1 SRS 注册链断链（iter-3 · blocking）**：srs.json 唯一写入点 = SrsService.grade()（core/srs-service.ts:160-170），而 grade 前置存在性校验 :161-164（`cards[cardId] === undefined → throw NotFoundError「卡片不存在」`）；写期调和 reconcileNote（:167 调用 / :178-191 体）为 **prune-only**（头注 :172-177 逐字「同笔记 stale entry（ordinal ∉ 集）剔除」——只删旧卡不负新卡）。srs:due handler（main/ipc-handlers.ts:1354-1371）消费 getCards()（srs-service.ts:138-140）——**新建 ```srs 标记卡零注册 → 队列恒空 → grade 恒抛 NotFoundError → AC-05 真实流死端**（复习视图永远空态）。批 4 登记口径 = 头注 :26-30「全库调和注册链（due 拉取期逐笔记扫描）= 深化候选登记」+ srs-service.test 头注「行为回环归施工轮/rig」（test-plan §7.1 缺口承接）——本轮 ReviewView 施工使该缺口从「深化候选」升级为「AC 死端」。**修复设计 = §3.2（core 层注册方法 + due 拉取期装配，双端同源收敛）**；工作量增量与范围升级披露 = 编排者确认义务。MCP 端同构缺口 = tools-read.ts:528（list_due_cards getCards().filter 同谱）——§3.2 修复面双端同源一次闭合。

**F-2 prefs viewMode normalize 值域断链（iter-2 · blocking，iter-3 同面）**：core/prefs-service.ts:176-178 `normalizeViewMode` 值域仅 {list, calendar, database}——weekly/review 持久化写入即回落 'list'（DEFAULT_VIEW_MODE）。ListViewMode 五值类型已建（shared/types.ts:189），批 4 登记「normalize 校验扩展零 bump」延期面。**不修后果**：view.weekly/view.review 会话内可用但重启回落列表（持久化读回断链）——AC-04「分段控件第四段进入即见周度内容」的持久面死端。**修复设计 = §2.5（值域扩五值，PREFS_VERSION=4 零 bump——读侧 normalize 放宽非结构增量）**；测试碰撞核验：prefs-service.test 六个 getData toEqual 例（:63/:81/:106/:121/:307/:350）全 viewMode:'list' 路径——值域扩展零碰撞（当轮实读核定）。

两项发现的完整证据链与修复设计分别在 §3.1-§3.2 / §2.5；本文 RoleVerdict 以 advisory 级向上披露（修复设计已内嵌，非本文产物缺陷——属迭代范围升级确认事项）。

### 0.4 机制口径（ADR-003 三档表本轮应用面）

| 档 | 本轮承载 | 纪律 |
|---|---|---|
| 档一：模块级信号源（useSyncExternalStore） | lib/review-session.ts 新建（五态会话）；lib/tab-state.ts 信号源壳增补（纯核 13 例零触——壳 = 施工轮承载面，tab-state.ts:6-10 头注逐字）；既有 note-key-dialog.ts / view-state.ts / clip-dialog 族零改动消费 | 状态直持 + subscribe/notify + hook；tryClose 族仅浮层态适用（会话态非浮层——§3.3） |
| 档二：prefs 持久 | viewState.split{enabled,ratio}（v4 读齐已建——prefs-service.ts:107-199/:560-591 后端全链在位）；viewMode 五值（F-2 修复面）；recent（RECENT_MAX=20——constants.ts:175） | fire-and-forget 写 + 启动拆包读齐；主侧 normalize 为值域权威（渲染层零重复 normalize） |
| 档三：store.ts | **AppState 状态字段零新增红线**；函数体伴生增量两处 = 批 4 登记承载面（selectNote 错误路由 iter-1 / 伴生接线 iter-4——§1.4/§4.2）；shortcutHelpOpen 既有字段零新增消费（commands.ts:669 先例） | 伴生 = 只增不改既有语义；T07 返回值签名族（false = 拦截接管）先例承接 |

受控更新三族法（批 4 纪律承用，spec §11 坑十条在册）：语义保持 + 锚点字面量受控更新 + 行为例只增——本轮三处碰撞面预登记：item-list-search.test.ts:27（§5.8）/ bulk-pdf-plan.test.ts:57（§4.6，若 D6 纳入）/ item-list-lock-badge.test.ts:41「接入点数=3」（零触碰确认——§1.5）。

### 0.5 P0 合规声明

本文零 emoji 功能图标建议（图标面 = icon-paths 30 名零新增纪律，spec §8）；零紫粉渐变（色面 = 既有 token 分区零增量，设计师 §0.4 零增补判定同谱）；零 AI 模板味（空态/引导文案一律「简体中文 + 行动引导」口径，定稿权在设计师线文案表——本文仅登记数据面与落位，不拟文案）。

---

## 1. iter-1 NoteKeyDialog 全链接线 + C122 键位提示（缺陷修复首发件）

### 1.1 现状锚点与 R1 死入口修复面

在位面（全量实读核定）：

- 信号源 lib/note-key-dialog.ts（122 行，C106）：open/mode/busy/noteId 四键直持 + useNoteKeyDialogState hook + tryCloseNoteKeyDialog（:118-122——Esc 序表工具对话框族段末 importDialog → clipDialog → noteKeyDialog → lightbox；busy 期 no-op 口径）。头注 :17-20 层序登记（overlayOpen 第 21 项 App plain 读取）；:22-24「NoteKeyDialog.tsx 组件 = 施工轮承载登记」；:92-93 多入口登记（palette note.encrypt / 阅读区动作行「加密」按钮 / 锁定态自动面解锁浮层——OQ9）；表单态纪律 = 组件本地 state（条件挂载天然重开净态——:14 头注）。
- palette 动作：commands.ts:387-398 note.encrypt 第 44 动作（when = 有选中；run → openNoteKeyDialog('encrypt', selectedId) :395）；D6 顶格裁定登记注 :380-386。
- IPC 全链：note:encrypt / note:decrypt——shared/ipc.ts 载荷 NoteEncryptPayload{noteId, passphrase}（:879-884）/ NoteDecryptPayload{noteId, passphrase, mode?: 'unlock'|'decrypt'}（mode 缺省 'unlock' = 密钥校验 + 会话密钥注册 + 文件保持密文；'decrypt' = 文件级解密落盘 + 会话密钥删除；:890-897）；preload 白名单 preload/index.ts:129-130 在位；main handlers ipc-handlers.ts:1398-1421（再加密拒绝 :1410-1412「笔记已加密——请先解密或经解密面处理」词族；会话密钥注册 :1418）/ :1422-1455（unlock 幂等 no-op :1431-1433；明文拒绝「笔记未加密」VALIDATION :1437-1439）。
- 核心面：core/note-crypto.ts（AES-256-GCM 整文件 / sentinel `%%kb-enc:v1%%` / scryptSync 派生；NoteCryptoError kind 三分类 :68-84——wrong-passphrase→VALIDATION / corrupt→INTERNAL / unsupported-version→INTERNAL；**EncryptedNoteError :93-98**——message「笔记已加密，密文对外部工具不可读」/ code=VALIDATION，头注 :90-91「渲染层施工轮按 message 词族『笔记已加密』路由解锁浮层，登记 §5.5」）；note-service.ts 读写钩子（toNoteWithCrypto :159-169——密钥缺 throw EncryptedNoteError :165 / 有密钥透明解密 + encrypted:true :168；update 密钥缺锁定态零写 :256；listAll 加密占位 :367-369——title「加密笔记」/ body='' / encrypted=true，encryptedPlaceholder :389-399）。
- overlayOpen 21 项：App.tsx:256-259 isNoteKeyDialogOpen 第 21 项在位（keydown 时刻 plain 读取）。

**R1 死入口缺陷（修复面定义）**：palette note.encrypt 动作在 44 枚名单内且 run() 置信号源状态，但 NoteKeyDialog.tsx 组件与 App 挂载缺位——用户触发动作 = 不可见状态变更（Esc 可关不可见对话框）。v0.20.0 已发布面缺陷（architecture.md:134 裁定逐字）。iter-1 首件接线 = 组件 + 挂载 + 双入口 + 锁定态 + 徽标 + 包装六面同批闭合。

### 1.2 NoteKeyDialog.tsx 组件（新建 components/NoteKeyDialog.tsx）

- **挂载形态**：App.tsx 条件渲染 `{useNoteKeyDialogState().open && <NoteKeyDialog />}`——clip-dialog 同族挂载先例（对话框族形态面）；overlayOpen 21 项零增量（第 21 项已在位）；Esc = closeTopLayer 既有层序（noteKeyDialog 段）零新监听；busy 期不关 = 信号源内建纪律（closeNoteKeyDialog :101-104 busy 不关 + tryClose :118-122 busy no-op——组件零 guard 代码）。
- **三态表单**（mode 消费信号源 noteId/mode 字段；表单态 = 组件本地 useState——重开净态纪律 :14）：
  - encrypt：口令输入 + 确认复输 + 不可恢复性披露硬闸文案（「密钥丢失将无法恢复此笔记」词族——设计师 §1.6 文案表定稿 / batch4 §5.8 承接）；提交 → kb.noteEncrypt(noteId, passphrase)。
  - unlock：锁定披露 + 口令输入；提交 → kb.noteDecrypt(noteId, passphrase)（mode 缺省 'unlock'）；成功 → §1.4 重试联动。
  - decrypt：明文落盘确认（「解密后笔记将以明文保存」词族——ipc.ts:893-895 注释逐字）；提交 → kb.noteDecrypt(noteId, passphrase, 'decrypt')。
- **busy 锁**：提交 → setNoteKeyBusy(true) → await 包装 → finally setNoteKeyBusy(false)；busy 期表单禁用 + 关闭钮零响应（信号源纪律承接）。
- **错误三分类披露**（数据面 = kb.ts unwrap 抛 KbError(code, message)——api/kb.ts:86-89）：组件按 code + message 词族分派（设计师 §1.3 映射表逐字承接——wrong-passphrase/VALIDATION → 近场 form-hint-error「密钥不正确，请重新输入。」输入保留；corrupt/unsupported-version/INTERNAL → 近场零重试文案；其他 IO 类 → statusMessage 分类披露）。主侧 message = 诊断面，近场文案以设计师词族为准（构造轮 kind→文案映射单点承载）。
- **成功面**：encrypt 成功 → 关对话框 + statusMessage 轻提示 + badge-enc 即时呈现（加密 = 文件写 → watcher kb:changed 泵 → listAll 占位刷新——既有链零新增）；unlock 成功 → 会话密钥注册（main note-key-store）→ §1.4 selectNote 重试；decrypt 成功 → 关对话框（正文 note:read 重读透明可达）。
- **零内容丢失纪律**：失败读/失败解密零写面——密文文件零触达零半成品落盘（batch4 §5.5 承接逐字）。
- 图标面：零新增名（icon-paths 30 名纪律；对话框族零图标或既有名——设计师 §1.7 截断面让渡）。

### 1.3 App.tsx 挂载与层序零增量

插入点 = App.tsx 对话框挂载区（clip-dialog 同族条件渲染段）；overlayOpen 21 项名单零触碰（isNoteKeyDialogOpen :256-259 已读）；closeTopLayer 序表零改动（note-key-dialog.ts:17-20 层序登记面已建）。App.tsx iter-1 增量 = 挂载一行 + 信号源 hook 订阅（热区归属：App.tsx iter-1/iter-4 两迭代——区域分离见 §6.3）。

### 1.4 动作行双入口（OQ9）+ 锁定态渲染 + selectNote 错误路由

**动作行双入口（设计师 R7 四路入口表承接）**：

1. palette note.encrypt（既有 :387-398 零改动——死入口修复即本件）。
2. 阅读区动作行「加密」按钮：ViewerEditor.tsx 动作行区 :925-979 插入——状态依赖单按钮双态文案（未加密 →「加密」= openNoteKeyDialog('encrypt', noteId)；已加密 →「解密」= openNoteKeyDialog('decrypt', noteId)）——锁定/解锁双态文案先例 :961-967（`{locked ? '解锁' : '锁定'}`）同族形态；插入位 = 笔记保护语义邻位（锁定/解锁 :961-967 附近）；按钮计数 17→18 拥挤度 = 设计师 R7 已登记面。数据面 = Note.encrypted 运行时派生（listAll 占位 encrypted:true :367-369 / 透明解密 :168——零新 IPC）。
3. unlock 自动触发（下述 selectNote 路由）。
4. decrypt 邻位入口 = viewer-meta badge-enc 徽标邻位（§1.5 落位面；设计师 §1.1 四路表截断——以 R7 行「decrypt meta 徽标邻位」逐字为据）。

**锁定态渲染（AC-02「打开加密笔记且会话无密钥 → unlock 锁定态」）——store.selectNote 错误路由最小增量**：

现状：store.ts:596 `const { note, mtimeMs } = await kb.readNote(id);` 无 try/catch——EncryptedNoteError（KbError VALIDATION，message 词族「笔记已加密」）裸抛至调用方（未处理 rejection）。增量设计（函数体最小增量——批 4 登记承载面）：

```typescript
// selectNote :596 改造（词族命中 → unlock 路由；未命中 → 原样 rethrow 零回归）
try {
  ({ note, mtimeMs } = await kb.readNote(id));
} catch (err) {
  if (err instanceof KbError && err.message.includes('笔记已加密')) {
    openNoteKeyDialog('unlock', id); // lib import 先例族 :33-55（templates/note-lock/video-task 等九族在册）
    return false; // T07 返回值签名族：false = 对话框接管（脏草稿守卫 :586-595 同款语义）
  }
  throw err; // 其余错误面零回归（现状裸抛语义不变）
}
```

- KbError 已导入（store.ts:32 实读）；openNoteKeyDialog import 自 lib/note-key-dialog（store→lib 方向先例 ample）。
- 选择态零变更纪律：路由分支零 store.set——旧笔记保持选中（ViewerEditor 零新锁定占位渲染——R10 热区保护；unlock 对话框 = 锁定态全承载）。设计师面若要求正文区锁定占位 = 扩展面登记。
- **unlock 成功重试联动**：NoteKeyDialog 组件 unlock 成功回调 → selectNote(noteId) 重入（会话密钥已注册 → toNoteWithCrypto 透明解密可达）——组件侧成功回调单点承载（信号源零改动——closeNoteKeyDialog 无结果回调面，重试挂组件提交成功路径）。
- 边缘核验登记（R14 族）：当前选中笔记被他窗加密（watcher 回流 → selected body 陈旧/占位）——施工轮核验呈现语义。

### 1.5 badge-enc 徽标（「接入点数=3」钉零触碰——独立结构类名）

- **类名裁定**：独立结构类名 badge-enc（spec §7 逐字 + architecture.md:141 建议已采纳 + R6 处置）——item-list-lock-badge.test.ts:41「badge-lock 接入点数=3」钉（普通置顶组行 + 回收站行 + 待办行 meta 区）零触碰；复用 badge-lock 类名 = 4 例守护碰撞（否决面在册）。
- **落位四点**（设计师 §0.3 行实测面）：ItemList 三分支——renderNoteRow 标题行徽标段 :353-361（badge type :358 / badge-lock :359 邻位）+ 回收站行 :421 + 待办行 :490；ViewerEditor viewer-meta :1003 邻位（badge type :987 / badge-sync :994 / badge-warn :996-997 族）。行内徽标 = 文本「已加密」纯文本徽标（badge-lock 文本形态先例同构——:2042-2045 类族 :75/:262 token 邻位新类，暗色双底 token 纪律）。
- **数据源**：Note.encrypted 运行时派生面零新 IPC（listAll 占位 :367-369 encrypted=true / 透明解密 :168 encrypted:true）——渲染条件 `{note.encrypted && <span className="badge badge-enc">已加密</span>}`（结构类名组合纪律：badge 基类 + badge-enc 结构类——与 badge-lock 组合形态同谱，施工轮按既有徽标 DOM 形态对齐）。
- **搜索索引侧密文行为**（architecture.md:146 核验项）：密文文件在搜索索引的呈现 = 施工轮核验登记（占位 title「加密笔记」入索引面——零新增机制，核验即登记）。

### 1.6 kb.ts noteEncrypt / noteDecrypt 包装签名（渲染层类型化增量）

api/kb.ts 现状：对象字面量 `export const kb = {...}`（576 行）+ 统一拆信封 unwrap（:86-89——ok=false 抛 KbError(code, message)）+ api() 守卫（:93-95 preload 缺失 INTERNAL）。note 族段 :101-141（noteCreate :105 / noteRead :111 / noteUpdate :120 / noteDelete :124 / noteRewriteRefs :128 / noteReveal :132 / noteCopyPath :136 / noteRelated :141）。增量签名（零新 IPC——preload 白名单 :129-130 已在位）：

```typescript
/** 加密笔记（note:encrypt——passphrase 传输面即弃零渲染层密钥材料纪律；
 *  已加密拒绝/口令空 = KbError 中文信封词族 §1.2 三分类分派数据面） */
noteEncrypt(noteId: string, passphrase: string): Promise<void> {
  return unwrap<void>(api().noteEncrypt({ noteId, passphrase }));
}
/** 解密/解锁（note:decrypt——mode 缺省 'unlock'；'decrypt' = 文件级解密落盘面；
 *  unlock 幂等 no-op / 明文拒绝「笔记未加密」= KbError 中文信封） */
noteDecrypt(noteId: string, passphrase: string, mode?: 'unlock' | 'decrypt'): Promise<void> {
  return unwrap<void>(api().noteDecrypt({ noteId, passphrase, mode }));
}
```

落位 = note 族段邻位（noteRelated :141 同族尾追加）；类型 import 自 shared/ipc.ts（NoteEncryptPayload/NoteDecryptPayload 零新类型——包装层参数展开为既有载荷形状）。

### 1.7 C122 键位提示体系（.kbd 族数据源 / 三面增量 / 第二暴露面 / 覆盖审计）

设计师裁定承接（DESIGN.md R8/R12/§2.1-§2.6 完整节在位）：**案 B 裁定 = 统一键帽语言 .kbd 类族**（search-kbd 五要素泛化——global.css:516-530 .search-kbd 为 position:absolute 搜索框专属锚 :517，inline 行内复用不可行，五要素泛化 = 案 A 血统与案 B 载体合一）；防通胀纪律四篇（§2.4：有绑定者显徽章 / 非键盘面零键帽 / formatCombo 单一来源 / 既有面零触）。架构侧集成细化如下。

**① kbd 徽章数据源（shortcutRegistry 读取路径）**——关键事实：注册表 id 空间（shortcut-table.ts buildShortcutTable :344-452 九枚：search.focus/mod+f、editor.save/mod+s、overlay.close/esc、help.open/?、palette.open/mod+k、switcher.open/mod+o、focus.toggle/mod+e、daily.open/mod+d、capture.open/mod+j）**与 palette 动作 id 空间（commands.ts 44 枚）非同构**——仅 help.open 同 id 重合，其余三枚为跨 id 映射（view.focus↔focus.toggle / note.daily↔daily.open / note.capture↔capture.open）。设计师 §2.3① 语义映射表（四枚）逐字承接：

| palette 动作（id · label） | 注册表绑定（id · keys） | 徽章产出 |
|---|---|---|
| help.open · 快捷键帮助（commands.ts:664 族） | help.open · ? | ? |
| view.focus · 切换焦点模式（commands.ts:236） | focus.toggle · mod+e（when 有选中非编辑无批量） | formatCombo 产出 |
| note.daily · 每日笔记（commands.ts:98） | daily.open · mod+d | formatCombo 产出 |
| note.capture · 快速收集（commands.ts:609） | capture.open · mod+j | formatCombo 产出 |

其余 40 动作零绑定零徽章（search.focus/editor.save/overlay.close/palette.open/switcher.open 五枚注册绑定无 palette 动作对应面——搜索框/topbar/浮层自指面；笔记条目行零绑定）。**读取路径设计**：lib/shortcut-table.ts 新增导出纯函数 `actionBindingFor(paletteActionId: string): { keys: string } | null`——内置四枚显式映射常量表（Map paletteId→registryId）+ shortcutRegistry（:452 单例）查绑定 + formatCombo（shared/shortcuts.ts:119-130 平台判别单点——零手写键位字符串纪律）产出文本。**落位裁定 = shortcut-table.ts 同域新导出**（理由：注册表域内聚——映射本质 = 注册表侧与动作侧跨域关系，与 formatCombo 单一来源同谱；commands.ts 44 动作表零触碰 = 与 iter-4 view.split 增量同文件碰撞规避——串行纪律红利；shortcut-table.test 守护面零触碰——新导出 additive 纪律）。

**② palette 条目渲染增量面**：CommandPalette.tsx renderRow 动作面（:172 区——现仅 tag-color-dot + palette-row-title）行尾 .kbd 徽章（title flex:1 min-width:0 自然推徽章至行尾——global.css:2261-2274 零布局子类新增；设计师 §2.3① 逐字）。**QuickSwitcher = 零徽章面诚实登记**（QuickSwitcher.tsx 113L 行 = badge+title+time 纯笔记条目零键位绑定——AC-03 假徽章禁令同谱：审计结果诚实登记非缺失；扩展面 = 未来笔记条目键位绑定面消费同 .kbd 族）。

**③ 快捷键表第二暴露面（落位约束）**：设计师 R9 已裁定 **StatusBar 面**（vs 设置面）——常驻可见可发现性 + 视频任务位点击先例（StatusBar.tsx:44-59 cursor pointer + onClick + title）+ 与到期位同面知识状态族 + 960px 累加宽可行；形态 = .status-link 可点击文本「快捷键」+ title 引导 + click = help.open 同信号源。架构侧落位约束：

- 触发链核验：help.open 动作 run = store.set({ shortcutHelpOpen: true })（commands.ts:664-669 实读）——StatusBar 点击面直调 store.set 同款（既有 AppState 字段零新增——shortcutHelpOpen 在位）；不经 commands 动作表（避免组件→commands 依赖面）。
- 插入位 = StatusBar 右组 summaryGen 条件块（:67-71）之后、MCP 状态项（:72-75）之前——与 iter-3 到期位同区（右组顺序设计：summaryGen → 到期位 → 快捷键链接 → MCP 末位零触——设计师 §0.3「右组 MCP 末位零触 L71-74」口径承接）。
- 相对序守护零碰撞：video-task-indicator.test.ts:57-62 iMsg<iTask<iMcp indexOf 相对序断言——新 span 插入 summaryGen 与 MCP 之间不改变三者相对序（论证成立：断言锚 = 三既有 span 的indexOf 序，新类名零字面量碰撞）。
- 960px 累加宽走查义务 = AC-G2 rig 面（设计师 R9「可行」判定的施工轮实证承接）；设置面 = 否决面在册（模态内面可发现性低——需先开设置；R9 理由逐字）。

**④ 高频动作键位覆盖审计**（spec iter-1「高频动作键位覆盖审计」+ prd C122「至少：搜索/快速切换/palette/视图切换/复习/快收集」）：设计师 §2.4 审计表结论承接——**零新键位**（三段键链全部承载于既有注册面：搜索 mod+f 同键两义分派 / 快速切换 mod+o / palette mod+k / 视图切换 = 分段控件指针面 / 复习 = 会话局部键 1/2/3（§3.5 承载）/ 快收集 mod+j）。AC-03「零鼠标」= 可发现性问题非可达性问题——C122 键帽徽章 + 帮助表面 + 第二暴露面三通道解决。C123（ItemList 行级键盘流）= spec §3 不做清单在册（v0.22 候选）——本旅程不经 ItemList 行（palette 路径替代），零依赖。

**⑤ 会话局部键头注登记义务前置**：ReviewView 1/2/3 = 会话局部键非注册面（spec §5 逐字）——AC-G5「局部键非注册面须头注登记」义务随 lib/review-session.ts 施工履行（§3.3 头注纪律预登记）；shortcuts 131 例零弱化（零注册表增量——九枚注册面零触碰）。

### 1.8 受保护基线影响与受控登记（iter-1）

| 守护面 | 现值 | iter-1 触碰判定 |
|---|---|---|
| item-list-lock-badge.test.ts:41「接入点数=3」 | badge-lock 三点位 | **零触碰**——badge-enc 独立结构类名（§1.5）；4 例守护全绿零弱化 |
| overlayOpen 21 项 | App.tsx:256-259 | **零增量**——挂载即用既有槽位 |
| bulk-pdf-plan.test.ts:57（44） | palette 动作数 | **零触碰**——iter-1 零动作增量 |
| shortcuts 131 例 | 九枚注册面 | **零触碰**——零新键位（④审计承接）；局部键头注登记义务 = iter-3 面 |
| tokens.test 13 例 | global.css 静态检查 | 新增 .kbd/.badge-enc/.status-link 类全引既有 token（设计师 §0.4 零增补）；结构值豁免 C-20 口径（宽高族不在 ④ 治理面） |
| IPC 93 频道 | batch4-contract-guards:107 | **零新增**——noteEncrypt/noteDecrypt 为既有频道渲染层包装（preload 白名单 :129-130 已在位） |
| note-service 30 例 | 受保护基线 | **零触碰**——note-crypto 钩子面零改动（消费方） |
---

## 2. iter-2 WeeklyView 周度回顾（S 级 · 死端消除）

### 2.1 现状锚点

在位面：纯函数 lib/weekly-stats.ts（109 行，C101）——computeWeekRange（ISO 周一起始 / 本地时区 / 半开窗 / setDate 借位）+ countWeeklyActivity（Date.parse 周窗毫秒比较 / NaN 零计入 / 空集双零），weekly-stats.test 9 例；入口 commands.ts:191 view.weekly（label「周度回顾」:192——41→42 受控登记先例）；ListViewMode 值域含 'weekly'（shared/types.ts:189 五值已建）；view-state setViewMode 编排单点（互斥收敛 viewTrash/viewTodos :78 + prefsSetViewState fire-and-forget :79）；数据面 = notes 全量内存（watcher 泵）+ prefs.recent（RECENT_MAX=20——constants.ts:175）+ todo-extract collectTodos 先例（ItemList.tsx:257）+ 随机回顾 view.randomReview 已接 pickRandomNote（commands.ts:250-257，shared/random-review.ts）。设计师定稿承接：iconNode = calendar-days 既有名复用（batch4 DESIGN L320）；【随机回顾】按钮纯文本；四计数项语义与文案 = batch4 §3.7 表逐字（「最近回顾」= prefs.recent 零时间戳面现状计数诚实口径；「待办完成」无「本周」前缀 = EARS 文本逐字口径存量语义诚实——设计师 §3.2 承接）。缺口 = WeeklyView.tsx 组件本体 + ItemList weekly 分支 + 空态 + ViewModeSwitch 档数 + F-2 持久化断链（§2.5）。

### 2.2 ItemList weekly 分支插入点（分支族同构）

分支链现状（实读）：searchHits 搜索分支 :502-574 优先 → 日历分支 :580-590 → 数据库分支 :598-609（`if (viewMode === 'database')` 块）→ 普通列表 :611+。**weekly 分支插入点 = 数据库分支块之后、普通列表注释块（:611-614）之前**——分支族同构（设计师 §0.3「database 分支 L601-613 后插」口径承接）：

```tsx
// ---- 周度回顾视图（iter-2 C101——分支体外提 WeeklyView.tsx：DatabaseView 外提先例同族
//      （坑 #12 纪律——DbSubViewSwitch 同文件导出 = ViewModeSwitch 落位纪律同族））----
if (viewMode === 'weekly') {
  return (
    <section className={sectionClass} data-density={density}>
      <div className="list-header">
        <ViewModeSwitch />
      </div>
      <WeeklyView notes={filtered} />
    </section>
  );
}
```

- 分支 header = ViewModeSwitch 单控件（「共 N 条」/排序/批量零渲染——周面零列表语义；设计师 §3.5 单行承载算式：weekly/review 分支 header 单控件 266px < 308px 列表列内容宽 ✓）。
- 选择集清理自动生效：viewSignature 已含 viewMode 增量（architecture.md:97 实读核定）——切换清选择集零新增机制。
- 周面是否入窗口化范围（architecture.md:99 风险面）：**裁定 = weekly/review 分支不入 iter-5 行窗口化**（窗口化 = 普通列表行面 + 搜索命中行面两模式；周面计数卡/回顾列表非行族——数据面聚合量小（recent ≤20 + todo 聚合），零窗口化必要；登记：若周面回顾列表超阈值 = 截断披露扩展面）。

### 2.3 四计数聚合数据面（逐计数源诚实登记——batch4 §3.2 裁定承接）

| 计数 | 数据源 | 口径诚实登记 |
|---|---|---|
| 本周新增 / 本周编辑 | store notes 全量内存（watcher 泵）+ computeWeekRange(new Date()) + countWeeklyActivity | 周窗 ISO 8601 契约（周一起始半开窗）；NaN 零计入既有纯核语义 |
| 最近回顾 | prefs.recentIds（store 消费面——prefsRecordRecent 链 :612-616 全打开路径单一记录点覆盖） | 现状计数 = 至多 RECENT_MAX=20 条快照——**零时间戳面**，「最近回顾」词义 = 最近访问集合计数诚实口径（batch4 §3.2 裁定逐字承接，非「本周回顾」） |
| 待办完成 | todo-extract collectTodos 聚合（ItemList.tsx:257 先例同谱——现状聚合面） | 无「本周」前缀 = EARS 文本逐字口径存量语义诚实（batch4 §3.7 定稿承接） |
| 随机回顾入口 | view.randomReview 动作（commands.ts:250-257 pickRandomNote——shared/random-review.ts 纯函数既有） | 按钮 = 动作 run 面复用（OQ9 双入口同谱——palette 动作与周面按钮同信号源）；构造轮按既有命令执行导出面落位 |

性能面：每渲染期 O(n) notes 扫描（万级库）——缓解 = useMemo 依赖 [notes, 周窗] 单点（重算仅 notes 变更）；与 iter-5 交互 = 周面不入窗口化（§2.2 裁定）；万级库实测 = rig 种子库验证载体（AC 量化轨③同谱）。

### 2.4 ViewModeSwitch 四段增量（五段联动预登记）

CalendarView.tsx:77-99 ViewModeSwitch（同文件导出——segments 数组 :79-83 三段内联联合类型；onClick setViewMode :92；aria-pressed 双通道 :88-93 role="group" 容器零改动）。增量 = segments 类型扩 ListViewMode 五值 + 两枚条目（weekly 段 iter-2 / review 段 iter-3——设计师 §3.5 五段联动裁定承接：档数终态 = 五段「列表/日历/数据库/周度回顾/复习视图」，段标签 = palette label 逐字 commands.ts:192/207）。**iter-2 施工 = 四段落地（weekly 枚入），review 段 iter-3 同数组追加**——两迭代同文件区域（segments 数组）串行触碰（§6.3 热区图登记）。960px 算式：五段单行 266px < 308px ✓（设计师 §3.5）；普通列表 header 五段 + 共 N 条 + 排序 + 批量 = list-header-bulk flex-wrap 既有防御（global.css:2088-2096 Bug #4 口径——控件组整块折行）→ 双行如实登记（rig 走查面）。

### 2.5 F-2 修复：normalizeViewMode 值域五值（blocking 伴生件）

core/prefs-service.ts:176-178 现值：

```typescript
function normalizeViewMode(value: unknown): ListViewMode {
  return value === 'list' || value === 'calendar' || value === 'database' ? value : DEFAULT_VIEW_MODE;
}
```

修复设计（一行值域扩展 + 测试例增）：

- 值域 = {list, calendar, database, weekly, review} 五值（与 shared/types.ts:189 ListViewMode 类型域对齐——normalize 校验收敛类型域单一来源语义；越界值仍回落 DEFAULT_VIEW_MODE='list' 宽容口径不变）。
- **PREFS_VERSION=4 零 bump**（batch4-contract-guards:175-176 三理由钉零触碰——值域放宽 = 读侧 normalize 松弛非结构增量；批 4「normalize 校验扩展零 bump」延期面承接闭合）。
- 读侧写侧同函数收敛：normalizeViewState :190-202 消费面零改动（split 子键 normalizeSplitFromDisk :198-200 在位零触）。
- 测试面：prefs-service.test 六个 getData toEqual 例（:63/:81/:106/:121/:307/:350）全 'list' 路径零碰撞（当轮实读核定）；**行为例只增**：setViewState({viewMode:'weekly'}) → getData().viewState.viewMode === 'weekly' 回环断言 + review 同谱 + 越界值回落 'list' 防御例（test-plan 碰撞面同谱登记）。
- 落位迭代 = iter-2 一次修复覆盖双值（weekly 先落 / review iter-3 零再触——同函数域串行纪律）。

### 2.6 空态与入口双轨（OQ9）

- 空态：四计数全零（新库/零活动周）→ EmptyState 统一形态——iconNode = calendar-days（24px lg 档 52px 容器既有体系）+ title/description 定稿逐字 =「本周还没有动静」词族（batch4 DESIGN L234 判据 + 设计师 §3.7 文案表——行动引导口径：新建笔记/随机回顾动作按钮建议面 = 设计师 §3.3/§3.4 承载）。
- 入口双轨：palette view.weekly（既有 :191 零改动）+ 分段控件第四段（§2.4）——OQ9 双入口原则（两入口同信号源 setViewMode 编排单点皆合法；architecture.md:95 设计师面裁定 = 分段控件入段——设计师 §3.5 五段裁定承接闭合）。
- 死端消除验证面（AC-04）：palette「周度回顾」→ 死端消除见周度内容；分段第四段进入即见；零活动周空态 + 引导；重启持久读回（F-2 修复后 weekly 值不落 'list'）。

### 2.7 受保护基线影响（iter-2）

weekly-stats.ts 9 例零改动消费；view-state setViewMode 编排单点零改动；prefs-service.test 例增只增不改；IPC/动作数/快捷键/overlayOpen 全零触碰；commands.ts 零改动（view.weekly 既有）。热区：ItemList.tsx 分支插入区（§6.3 区域②）+ CalendarView.tsx segments 数组 + prefs-service.ts normalize 函数。

---

## 3. iter-3 ReviewView 复习卡 UI（L 级 · 五件最大件 + F-1 修复）

### 3.1 现状锚点与 F-1 证据链（blocking——§0.3 披露承接）

在位面：shared/srs.ts（262 行三端同源——头注 :5-9 声明含「渲染层 ReviewView（施工轮承载）」）：SrsGrade = 'again'|'hard'|'good'（:38——UI 文案映射 忘记/模糊/掌握 = 渲染层承载 D8 裁定，ipc.ts:836-838 注释逐字）；SrsCardState 九字段形（:42-59——noteId/ordinal/repetitions/easeFactor 缺省 2.5/interval 缺省 0/nextDue/lastGrade/lastReviewed/lapses；头注 :40-41「新卡缺省排期 nextDue=今日 Anki 语义——零复习历史当日入队」）；SrsFile{version:1, cards}（:62-65）；SrsCardMark（:68+ parseSrsCards 产出——ordinal 有效卡 0 起空围栏跳过）；todayISO :110-112；scheduleCard（SM-2 简化 :130-161——EF cap 3.0/floor 1.3 先行序）；filterDueCards :170-188（nextDue≤今日 + 排序 + limit 截断）；parseSrsCards :216-261。core/srs-service.ts：SRS_FILE='srs.json' :40；load :111-135；getCards :138-140；getDue :150-152（filterDueCards 包装——limit 缺省 SRS_DUE_MAX）；grade :160-170（存在性校验 :161-164 → scheduleCard → 同步内存先行 :166 → reconcileNote :167 → enqueuePersist）；reconcileNote :178-191（prune-only）；persist :202-205（全量 cards 写盘——SafeFs tmp+rename）。IPC：srs:due handler :1354-1371（active = getCards().filter(byId.has) :1361 → dueAll → {due, total: dueAll.length, generatedAt} :1369）；srs:grade handler :1372-1390（dueRemaining :1385-1387 = getCards().filter(activeIds.has && nextDue≤today).length）；normalizeSrsLimit :304-310（1-SRS_DUE_MAX 整数否则 ValidationError——limit 校验上界单一来源；SRS_DUE_MAX=200 constants.ts:275，头注 :273-274「filterDueCards limit 缺省 SRS_DUE_MAX；MCP list_due_cards」）。载荷形状：SrsDueCardView extends SrsDueCard + noteTitle + questionExcerpt（正文 ```srs 围栏问题面前 120 字符解析——标记缺失 null 宽容；加密笔记披露字段边界文案同源；srsDueCardView helper ipc-handlers.ts:324-330 parseSrsCards(note.body)——**body 常驻 listAll 内存证据**）；SrsDueResult{due, total（全量到期数截断前口径——C76 截断披露先例语义）, generatedAt}；SrsGradeResult{cardId, nextDue, interval, repetitions, dueRemaining}；SrsGradePayload{cardId, grade}（cardId = noteId#ordinal 组合约定）。MCP：list_due_cards 第 18 工具（tools-read.ts:513-543——:528 getCards().filter 同构缺口；excerpt join :534-538 加密卡 null 披露在位）。测试：srs-service.test 9 例（**无 grade-absent NotFoundError 断言例**——头注 :37 仅「提案」登记；seedSrs 直写夹具 :90）。

**F-1 证据链闭合**（§0.3 承接）：唯一写入点 grade :166 ← 唯一前置 = 存在性校验 :161-164 throw ← reconcileNote 为 prune-only（:178-191 只删不增）← srs:due/list_due_cards 消费 getCards()（零注册即零卡）⟹ 新建标记卡全链死端。批 4 登记 = 头注 :26-30「全库调和注册链（due 拉取期逐笔记扫描）= 深化候选」+ test 头注「行为回环归施工轮/rig」。

### 3.2 F-1 修复设计：core 层注册方法 + due 拉取期全库调和装配（双端同源收敛）

**修复面选型**（三案对比，裁定 = 案 B）：

| 案 | 形态 | 判定 |
|---|---|---|
| A 渲染层自救 | ReviewView 自拉标记卡自行构造队列 | **否决**——违反 SrsService 独占写纪律（spec §6「ReviewView 只消费不直写」逐字）；grade 仍抛 NotFoundError 死端不解 |
| B core 层注册方法 + handler 装配 | SrsService 增公开注册方法；srs:due handler 拉取前全库扫描装配；MCP 工具同调 | **采纳**——侧车独占写纪律保持；双端一次闭合（C94 双端同源纪律——shared/srs 三端同源声明面）；core 可测（node 环境单测纪律） |
| C grade 内惰性注册 | grade 前置自动注册再排期 | **否决**——cardId 组合件要求调用方已知 ordinal（grade 入参即 cardId）；惰性注册语义倒置（评分动作不承担注册职责）；srs:due 队列面仍死端（grade 不可达则注册不可达） |

**案 B 设计**：

1. **SrsService 新公开方法**（srs-service.ts 增——additive 零既有函数触碰）：

```typescript
/** 标记卡注册（F-1 修复面——due 拉取期全库调和装配承载）：parseSrsCards(body) ordinal 集
 *  → 缺失 cardId（noteId#ordinal）以新卡缺省态注册（repetitions 0 / easeFactor 2.5 /
 *  interval 0 / nextDue=todayISO()——shared/srs.ts SrsCardState 头注 Anki 语义逐字）
 *  → 返回注册数（0 = 零新卡幂等）；有注册 → enqueuePersist（注册 = 写面，落盘纪律同 grade）；
 *  已存在 cardId 零触碰（既有进度保全——prune 面 reconcileNote 零交叉）。 */
registerCardsFromMark(noteId: string, body: string, todayISOStr: string): number
```

- 同步纯内存方法（body 由调用方注入——**零文件重读**：listAll 内存 body 常驻证据 ipc-handlers.ts:324-330 helper 同谱；性能面 O(标记卡数) 而非 O(文件大小)）。
- 加密卡自然排除：调用方扫描源 = listAll Note 流——加密占位 body=''（note-service.ts:367-369）→ parseSrsCards 零围栏 → 零注册（**零额外判别代码**——AC-06「密文卡不入队」数据面天然闭合；残留卡面 = §3.7 双重保险）。
- todayISOStr 参数化（todayISO 注入——测试可控日期纪律同 grade 谱）。

2. **srs:due handler 装配**（ipc-handlers.ts:1354-1371 改造——getDue 调用前置扫描）：

```typescript
// handler 内：due 拉取前全库调和注册（F-1——批 4 深化候选落地；扫描源 = note-service listAll
// 内存流；加密占位 body='' 天然零围栏排除；注册 dirty → persist 排队 best-effort）
for (const n of ctx.services.notes.listAll(...)) {
  ctx.services.srs.registerCardsFromMark(n.meta.id, n.body, today);
}
const dueAll = ctx.services.srs.getDue(today, limit);  // 既有 :1364 语义零改动
```

- 性能披露：万级库全库扫描 O(n) parseSrsCards（围栏解析）——srs:due 为低频操作（复习入口 + 到期位拉取）非热点路径（spec §10「新功能默认不入热点路径」纪律合规）；**缓存增量面登记**：noteId→mtimeMs 比对跳过（Note.mtimeMs 面在位则增量 O(变更)）——施工轮按实测量级评估（首版全扫描诚实面优先）。
- total 口径零改动：total = dueAll.length（截断前全量到期数）——注册链修复后 total 真实反映今日到期（含新注册卡 nextDue=今日当日入队语义）。

3. **MCP list_due_cards 同谱装配**（tools-read.ts:513-543——:528 getCards().filter 前置同调 registerCardsFromMark 扫描）：**双端同源一次闭合**（C94 纪律——零漂移面；MCP 18 工具计数零增量——方法体内部增量）；excerpt join 加密卡 null 披露既有 :534-538 零触碰。

4. **grade dueRemaining 口径自洽**（:1385-1387 零改动确认）：注册链修复后 getCards() 含新注册卡——dueRemaining（activeIds.has && nextDue≤today）计入新卡当日到期面 = 终泵语义正确（§3.3 队列前进判定数据源）。

5. **测试面（行为例只增）**：srs-service.test 增 registerCardsFromMark 例族——新卡注册（nextDue=今日/缺省九字段形）/重复注册幂等（既有进度保全）/零围栏零注册/加密占位 body='' 零注册/注册后 getDue 含新卡（**行为回环例——批 4 头注「行为回环归施工轮/rig」缺口闭合**）/grade-absent NotFoundError 断言例补位（头注 :37「提案」登记落地）；srs:due handler 装配回环例（main 测试面——构造轮按既有 handler 测试谱落位）。**范围升级披露**：iter-3 增量 = core 方法 + 双端装配 + 测试例族（L 级已含状态机主面——此为 blocking 伴生件，编排者确认义务；若拒 → AC-05 真实流死端不可交付，advisory 重申）。

### 3.3 lib/review-session.ts 五态状态机（新建 · C-19 信号源族同构）

**契约五态**（batch4 DESIGN L733 规划逐字）：idle / cardFront / cardBack / graded / sessionDone——零增量收敛（零第六态；空态/完成态由 phase + total + gradedCount 判别面承载——设计师 R11 单面收敛裁定承接）。

```typescript
// lib/review-session.ts（新建 ~140-180 行规模——note-key-dialog 122L / tab-state 164L 同族量级）
// 头注登记义务（AC-G5）：会话局部键 1/2/3 + Space/Enter + Esc = 组件局部 keydown 非注册面
// （spec §5 逐字 + SlashMenu 局部键先例族）；零 overlayOpen 增量（会话态非浮层——tryClose 不适用）。

type ReviewPhase = 'idle' | 'cardFront' | 'cardBack' | 'graded' | 'sessionDone';

interface ReviewSessionState {
  phase: ReviewPhase;
  queue: SrsDueCardView[];        // srs:due 拉取队列（limit 缺省 = 主侧 SRS_DUE_MAX=200）
  cursor: number;                  // 当前卡索引（queue 内）
  total: number;                   // 今日到期总数（截断前口径——StatusBar 到期位数据源）
  gradedCount: number;             // 本会话已评分卡数（sessionDone 空态/完成态判别面）
  busy: boolean;                   // grade 在途锁（防重——重复评分零效果）
  lastGrade: SrsGradeResult | null; // 排期回显面（nextDue 披露——statusMessage 数据源）
}
```

- **状态机转移**：idle → openReviewSession()（srs:due 拉取 → due.length>0 ? cardFront（cursor=0）: sessionDone（total=0 → 空态判别面））；cardFront → flip()（Space/Enter → cardBack）；cardBack → grade(g: SrsGrade)（1/2/3 键或点击 → busy 置位 → kb.srsGrade({cardId: `${noteId}#${ordinal}`, grade}) → lastGrade 回显 + phase=graded + total=dueRemaining 回写（终泵——零额外拉取）+ gradedCount++ → 停留窗口 → cursor+1：dueRemaining>0 ? cardFront : sessionDone）；graded → 自动前进（停留 1.5s 定时器或 Space/Enter/评分键提前前进——微交互参数施工轮按设计师面标定；**定时器纪律**：unmount/abort/phase 转移 clearTimeout 零泄漏 + busy 期重复键零效果 guard）；任意态 → abort()（Esc：零确认中止 → idle；**评分已落盘语义**——srs:grade 经 enqueuePersist 即时落盘零回滚；**未评分卡零写**——cardFront/cardBack 态零 srs 写面；total 保留零清（StatusBar 到期位持续显示）；焦点回还——组件挂载期 activeElement 记录 + abort 恢复）；sessionDone → 重开 openReviewSession()（净态重拉）。
- **C-19 信号源族同构**：模块级 state 直持 + subscribe/notify + useReviewSession()（useSyncExternalStore）；actions = openReviewSession/flip/grade/abort/fetchDueTotal；**tryClose 不适用**（会话态非浮层——零 overlayOpen 触碰；Esc 承载 = ReviewView 组件局部 keydown，§3.5）。
- **fetchDueTotal() 轻拉面**：srs:due limit=1 → 仅取 total（limit 只截断 due 数组——total = 截断前全量口径 ipc handler :1364/:1369 实读——payload 最小面）；调用时机 = App 挂载一次（到期位初值）+ 会话 open（队列拉取同次回写）——**零轮询零 watcher 新增**；grade 终泵走 dueRemaining 回写（零额外拉取）。
- **卡面数据源（answer 面）**：SrsDueCardView 仅携 questionExcerpt（前 120 字符正面）——背面 answer = 渲染层 parseSrsCards 直解（**三端同源声明承载面**——shared/srs.ts:5-9 头注「渲染层 ReviewView（施工轮承载）」逐字；parseSrsCards 导出消费零新 IPC）：优先 store notes 内存 body 直解（listAll body 常驻——§3.2 证据）；未命中/加密解锁面 = kb.readNote 回退（既有通道——note-service 零触碰纪律）；ordinal 匹配 cardId 组合件抽取（noteId#ordinal split('#') 单点）。
- 1/2/3 → SrsGrade 映射 = 1→again（忘记）/ 2→hard（模糊）/ 3→good（掌握）——D8 裁定渲染层承载（ipc.ts:836-838 + srs.ts:36-37 注释逐字）；映射单点 = review-session grade 入参转换层（UI 键值→频道契约线名档权威）。

### 3.4 kb.ts srsDue / srsGrade 包装签名（limit 校验上界单一来源）

```typescript
/** 今日到期队列（srs:due——limit 可选；校验上界单一来源 = 主侧 normalizeSrsLimit
 *  （ipc-handlers.ts:304-310：1-SRS_DUE_MAX=200 整数否则 ValidationError）——渲染层
 *  透传零本地重复校验；缺省 = 主侧 filterDueCards limit 缺省 SRS_DUE_MAX（constants.ts:273-275） */
srsDue(limit?: number): Promise<SrsDueResult> {
  return unwrap<SrsDueResult>(api().srsDue(limit === undefined ? {} : { limit }));
}
/** 三档评分（srs:grade——cardId = noteId#ordinal 组合约定；grade 值域 SrsGrade 字面量联合
 *  编译期强制 + handler 运行时值域防御双层；响应携 nextDue 排期回显 + dueRemaining 终泵） */
srsGrade(payload: { cardId: string; grade: SrsGrade }): Promise<SrsGradeResult> {
  return unwrap<SrsGradeResult>(api().srsGrade(payload));
}
```

落位 = kb.ts 对象尾族组追加（srs 族独立小节——现零 srs 族；构造轮按既有族组序落位，clipSave :550 后追加面）；类型 import 自 shared/ipc.ts（SrsDueResult/SrsGradeResult/SrsGradePayload/SrsGrade 零新类型）。preload 白名单 :124-125 已在位（architecture.md:106 实读）——零新 IPC 零新频道（93 钉零触）。

### 3.5 ReviewView.tsx 卡片面 + 局部键 + Esc 会话语义

- **落位**：components/ReviewView.tsx 新建（分支体外提纪律——DatabaseView/WeeklyView 同族先例）+ ItemList viewMode==='review' 分支（§2.2 同构插入——weekly 分支之后；header = ViewModeSwitch 五段单控件）。340px 列表列窄列卡面承载算式 + 五段窄窗走查修订 = 设计师 §4.2/§3.5（**截断缺失——补全义务 §7.2**；架构面约束：卡面容器 = section 内滚动面既有 .item-list overflow-y:auto 族；评分行三键 + 翻面 hint 行 = 设计师 §4 定稿面）。
- **渲染分支**（phase 消费）：idle = 零渲染（会话外——ItemList review 分支入口面：openReviewSession 触发按钮/自动拉取——设计师 §4 定稿）；cardFront = 卡正面（noteTitle + questionExcerpt + 翻面提示）；cardBack = 揭示面（answer 段 + 评分行 1/2/3 键帽 .kbd 族——设计师 §2.1 适用面「ReviewView 数字键帽」逐字）；graded = 排期回显停留面（「下次复习：{nextDue}」——statusMessage 一次性轻提示同谱，设计师 R10 数据面 = SrsGradeResult.nextDue 在位）；sessionDone = total===0 && gradedCount===0 ? 空态单面（设计师 R11 逐字：title「今天没有要复习的卡片」+ description「在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习」+ 零动作——srs:due 数据面不可区分「零卡」与「有卡零到期」诚实收敛）: 完成面（gradedCount 披露 + 重开引导）。
- **局部 keydown 面（R12 合规）**：ReviewView 根容器 tabIndex=0 + 会话启动 autofocus（焦点管理：open → 卡面容器聚焦）→ onKeyDown 合成事件分派（1/2/3/Space/Enter/Esc）——**零 window 级监听**（spec §5「组件局部 keydown，SlashMenu 先例族」逐字；closeTopLayer 单入口纪律零冲突——会话态非 overlay 非注册面；App.tsx:223-269 全局 keydown 面零触碰）。busy 期键零效果（信号源 busy guard）。
- **Esc 会话语义（AC 面）**：零确认中止（abort——§3.3 转移表）；焦点回还（activeElement 记录/恢复单点）；已评分落盘零回滚披露（statusMessage 轻提示面——设计师 §4 定稿词族让渡）。
- **StatusBar 到期位**（C126/AC-06——落位与插入位见 §1.7③ 同区设计）：数据源 = useReviewSession().total（fetchDueTotal 轻拉 + dueRemaining 终泵双写面——单信号源双消费者：卡面队列 + 状态栏计数同源零漂移）；显示纪律 = total>0 渲染「今日 N 卡待复习」纯文本（C-8 零点击语义先例——architecture.md:216 到期位建议逐字）+ title 引导（palette/分段入口指引——iter-5 引导轻面审计闭合）；**total===0 零渲染**（AC-06 条件面「When 到期卡数>0」逐字——零值不显示 = 噪声纪律）；分段徽章备选披露面 = 扩展面首版零（单披露面纪律）。

### 3.6 ItemList review 分支与队列拉取时机

review 分支 = §2.2 同构（viewMode==='review' → ReviewView 承载）；队列拉取时机 = 分支挂载 effect openReviewSession()（viewMode 切入即拉取——F-1 修复后真实队列可达）；F-2 修复后 review 值持久读回（§2.5 一次修复覆盖）。viewSignature 清选择集自动生效（§2.2 同谱）。

### 3.7 加密笔记 × SRS 交互面（AC-06 P1——密文卡不入队 + 披露边界）

三层防线（数据面天然排除为主，披露面兜底）：

1. **注册期排除（数据面天然闭合）**：F-1 装配扫描源 = listAll Note 流——加密占位 body=''（note-service.ts:367-369）→ parseSrsCards 零围栏 → registerCardsFromMark 零注册（§3.2 设计 1 逐字）——密文卡 noteId 零入队零可评。
2. **残留卡卡面失败跳过（兜底披露）**：加密前已注册卡残留 srs.json（先标记后加密时序面）→ 队列含卡而卡面 readNote/notes body 不可达（EncryptedNoteError 词族「笔记已加密」）→ 会话卡面加载失败处理 = 跳过该卡 + 队列前进（cursor++ 零中止）+ statusMessage 一次性轻提示词族（「复习队列中存在加密笔记，已跳过」——文案设计师面定稿让渡）——零会话中断诚实披露。
3. **MCP 端披露边界既有**：list_due_cards excerpt join 加密卡 null 披露（tools-read.ts:534-538 在位）——双端语义同谱（§3.2 装配后 MCP 端同样零密文卡入队）。
4. **SrsGradeResult stale 边缘**：跳过/残留面 cardId stale（评分时卡已删）——handler NotFoundError 中文信封既有面（「卡片不存在」词族）→ 会话 grade 失败处理 = 跳过前进 + 轻提示（stale 调和边缘诚实口径——ipc.ts:864-866 注释「stale 调和边缘诚实口径 ITERATION-NOTES 登记」承接）。

### 3.8 受保护基线影响（iter-3）

shared/srs.ts 15 例零改动消费（三端同源声明承载）；srs-service.test 9 例零弱化 + 行为例只增（§3.2-5）；IPC 93 / SRS_VERSION=1（batch4-contract-guards:156-159）零触；MCP 18 工具计数零增（方法体内部增量）；overlayOpen 21 零增（会话态非浮层）；shortcuts 131 零触（局部键非注册面 + 头注登记义务履行）；tokens.test 零新类（键帽消费 .kbd iter-1 已建族）。热区：srs-service.ts / ipc-handlers.ts / tools-read.ts（core+main 面零渲染热区交叉）+ ItemList 分支区（§6.3 区域②串行）+ StatusBar 右组（§1.7③ 同区）+ kb.ts（srs 族小节）。

---

## 4. iter-4 TabBar 多标签 + 分屏双 pane（L 级 · R10/R11/R13 三风险集中件）

### 4.1 现状锚点

在位面：lib/tab-state.ts（164 行，C99）六纯函数 state-in/state-out 族——openTab :91-99（幂等唯一集：同 noteId 已存在 → 重新激活不入二次集；已激活再开 = 原样引用零变更 no-op；tabId=`${noteId}#${state.tabs.length}` instanceSeq=集合序）/ closeTab :106-116（右邻激活优先，无左回落 → null，paneBNoteId 零联动）/ activateTab :120-124 / setSplit :131-143（部分合并 + 键形 normalize：enabled 非布尔→false / ratio 非有限→0.5 / clamp [0.2,0.8]——SPLIT_RATIO_MIN/MAX/DEFAULT :82-84 模块私有；零变更原样引用）/ findDualPaneNote :150-154（paneA 激活笔记===paneB → 双开 noteId；否则 null）/ shouldLoadContent :160-164（激活 tab 笔记 + paneB 笔记加载，其余降载——**不消费 split**，实读核定）；TabModel :50-56 / TabSplitState :60-65（split 字段头注 :77-78「分屏布局会话镜像——持久化面归 prefs viewState.split；本态 = 渲染层会话面」逐字）/ TabModelState :68-78 {tabs, activeTabId, paneBNoteId, split}；头注 :6-10「承载裁定 ADR-003 第一档…store.ts 零触碰（打开集合不入 AppState）…信号源壳（useSyncExternalStore 订阅族 + TabBar 组件 + store.selectNote 伴生接线）= 施工轮承载面」；tab-state.test 13 例。持久化后端全链在位：prefs-service.ts:107-199（normalizeSplitFromDisk/normalizeSplitPatch——split 子键 v4 读齐零主动补写）/ :560-591（setViewState split 子载荷合并写入，非法值字段级回落 false/0.5 松弛静默零 VALIDATION）；shared/ipc.ts:598 PrefsViewStatePayload.split?: {enabled?, ratio?}；prefs-split-layout.test 专测。App.tsx 现状：.app-body :410-414 = Sidebar/ItemList/ViewerEditor/BulkActionBar 四子（ViewerEditor 单实例直接子元素零分屏容器）；selectNote store.ts:582-617（脏草稿守卫 :586-595 → readNote :596 → store.set 十一键 :597-611 → prefsRecordRecent :612-616 → return true）；commands.ts 44 枚零 view.split；view-state.ts ViewStateSlice :22-27 仅 {viewMode, dbSubView}（R13 断链）。

### 4.2 selectNote 伴生接线裁定（R11——推荐案 B 函数体最小增量）

**R11 两案**（architecture.md:53「lib 层 wrapper 或函数体最小增量，system_design L149 施工轮择一登记」）：

| 案 | 形态 | 判定 |
|---|---|---|
| A lib 层 wrapper | lib/tab-state 侧导出 selectNoteWithTabs wrapper，调用方逐个改接 | **否决**——调用点覆盖不全风险：selectNote 为唯一打开路径（store.ts:612-616 头注「所有打开路径（列表/搜索/面板/切换器/最近分区/新建后选中）都经本函数，单一记录点天然全覆盖」同款论证结构），wrapper 需改每个调用点（列表行/搜索命中/palette/切换器/最近分区/新建后选中/openNoteAndLocate :645-649——七族调用面），漏改一处 = tab 集合静默缺失（openTab 幂等不报错——不可观测缺陷）；且调用点改造面远超两行增量 |
| B 函数体最小增量 | selectNote 成功路径 store.set 后追加伴生两行 | **采纳（推荐）**——①覆盖完整性：单点天然全覆盖（头注论证同谱）；②红线合规：ADR-003 红线 = AppState 状态字段零新增——函数体伴生 = 批 4 登记承载面（tab-state.ts:6-10 头注「store.selectNote 伴生接线 = 施工轮承载面」逐字 + architecture.md:26 L149 择一登记）；③增量面最小：成功路径两行（openTab(id) + activateTab(id)）；④失败路径零伴生：脏草稿守卫 :586-595 return false 路径零 tab 追加（选择失败语义正确）+ §1.4 加密路由 return false 路径零伴生（同族纪律）；⑤与 iter-1 错误路由增量同函数体同批手术顺序 = iter-1 先行（错误路由）→ iter-4 追加（伴生）——热区串行（§6.3） |

```typescript
// selectNote 成功路径增量（store.set 十一键之后、prefsRecordRecent 之前或后——零依赖序；return true 前）：
openTab(id);       // 幂等唯一集——重复打开零新增（已激活再开 = 原样引用零 notify）
activateTab(id);   // tab 激活镜像同步——store.selectedId 为激活真源（§4.3 纪律），activeTabId = 镜像
```

- **联动回路防御（构造轮核验项）**：tab 点击面 = TabBar onClick → activateTab(id)（镜像）→ selectNote(id)（真源驱动）→ 伴生 openTab/activateTab 同值幂等（openTab 已激活再开 = 原样引用 :96 实读——零 notify 回路收敛）；activateTab 同值零写零 notify 语义 = tab-state.test 13 例保护面（构造轮核验登记）。
- clearSelection 伴生面：closeTab 末标签 → null → clearSelection()（:622-637 既有导出——TabBar 组件侧编排，§4.3）；clearSelection 零 tab 联动追加（打开集合语义：末标签关闭 = 集合空——closeTab 纯核已删末元素，零 store 伴生必要）。
- 双开合法态（D3）：openTab 幂等唯一集 = 同 noteId 不共现双 tab；窗格级双开承载 = paneBNoteId 独立选择（tab-state 头注 D3 裁定自证 :17-20——设计师 R3 逐字承接零增量）。

### 4.3 TabBar 落位（.app-body 中栏顶部——设计师 R2 裁定承接）+ 溢出承载约束

**落位手术（App.tsx:410-414）**：中栏包裹容器增量——

```tsx
<div className="app-body">
  <Sidebar />
  <div className="list-column">   {/* 新增包裹：TabBar + ItemList 同列容器（设计师 R2：.app-body 中栏顶部 = 列表列顶部 340px） */}
    <TabBar />
    <ItemList />
  </div>
  <ViewerEditor />                {/* iter-4 改造点：右区双 pane 容器（§4.5） */}
  <BulkActionBar />
</div>
```

- .list-column CSS 族（新增类——设计师 §9.4 七枚面之一，截断补全义务）：display:flex / flex-direction:column / width: var(--layout-list-width)（340px 既有 token :897 邻位——ItemList width 声明零改动，容器同宽零溢出）/ flex-shrink:0 / min-height:0；ItemList flex:1 滚动区语义保留（.item-list :897-904 既有零触——sticky header :906-917 负 margin 豁免面零影响核验）。
- **退化形态（AC-07）**：零标签 = TabBar 整行隐藏（零高度零分隔线——「明确退化形态」诚实面）；单标签 = 单 tab 呈现（关闭钮保留——closeTab 末标签 → null → clearSelection 回落合法）；标签条高 = 单行固定档（结构值豁免 C-20 口径）。
- **溢出承载方案约束（960px 高频面）**：设计师 R2 容量算式 ≈2.3 枚（308px 可用宽 / tab 均宽）→ 溢出为常态（AC-07 高频面）。**架构侧建议 = 滚动式承载**（VS Code 三式参照中 scrollable 式）：flex row + overflow-x:auto + tab flex-shrink:0 自然宽 + title max-width 截断（结构值豁免面）——理由：①零测量零 ResizeObserver 依赖（压缩等宽式需宽度测量与重算——滚动式纯 CSS）；②tab 宽 = 内容自然宽 + max-width 截断（title 省略号既有 text-overflow 族）；③960px 走查义务（AC-G2 rig 面）。**设计师 §5 选型节截断缺失——选型终决权在设计师线补全**（本文建议面 = 约束登记：无论何式，tab-state 纯核零触碰 + 关闭钮可达性 a11y 面 + 中键关闭候选 = architecture.md:52 辅助交互登记）。
- 关闭编排面（TabBar 组件侧）：closeTab(tabId) 返回 → null ? clearSelection() : selectNote(返回激活 tab 的 noteId)（TabModel.noteId 字段直读——instanceSeq 后缀零抽取）；关闭钮 = 行内小钮（设计师 §5 定稿面）；paneBNoteId 零联动（closeTab 纯核语义——分屏 paneB 独立选择面保持）。
- **切换键族裁定 = 首版零键位新增**：mod+数字族候选（architecture.md:54）= v0.22 候选面登记——理由：①设计师防通胀纪律第 2 篇「非键盘面零键帽（TabBar/分屏面零键帽语义）」逐字——TabBar = 纯指针面；②九枚注册面零触碰 = shortcuts 131 例零弱化零预检负担（R7 义务面归零——若未来入键须过注册表冲突预检 + 头注登记）；③键位发现性已由 C122 kbd 体系承载（§1.7）。

### 4.4 view-state split 切片设计（R13 断链修复——单源裁定）

**split 状态归属裁定（双候选收敛）**：tab-state.ts 头注 :77-78 已定架构意图——「split 布局会话镜像——持久化面归 prefs viewState.split；本态 = 渲染层会话面」；R13 修复面指向 view-state 增 split 消费/写面。**裁定 = 职责分工单源设计（非双反应源）**：

| 面 | 归属 | 依据 |
|---|---|---|
| 持久化真源 | prefs viewState.split{enabled, ratio}（v4——主侧 normalizeSplitFromDisk :198-200 / normalizeSplitPatch / setStateView 合并写 :560-591 后端全链在位） | 批 4 已建；零新存储面（spec §6 逐字） |
| 渲染消费真源（反应式） | tab-state.split 会话镜像（App 右区容器唯一订阅点 useTabState().split） | 头注 :77-78 逐字；setSplit 纯核 clamp/normalize 现成（:131-143——SPLIT_RATIO_MIN/MAX 模块私有界值零重复实现）；tab-state.test 13 例保护面零触 |
| 编排/写面 + 启动快照（R13 修复面） | view-state.ts split 切片 | ViewStateSlice += split 字段（recordViewStateSlice :59-67 拆包读齐——启动 prefsGet 磁盘真相快照）；setSplitEnabled(patch) 编排单点 = tab-state 信号源壳 setSplit 纯核调用（镜像写 + notify）+ prefsSetViewState({split: patch}) fire-and-forget（持久化）——**setViewMode :75-80 本地状态 + prefs 持久双面板点先例逐字同构**；启动镜像同步 = App 挂载 effect 一次性 setSplit(磁盘快照)（盘缺省 false/零残留 → 幂等零写零 notify） |

- **tab-state.ts 触碰面 = 信号源壳增补**（useSyncExternalStore 订阅族 + actions 包装——头注 :6-10 登记承载面；纯核六函数与 13 例测试零触碰 additive 纪律）；壳内 setSplitEnabled 编排调用壳 action 面（view-state → tab-state 壳 import 方向 = lib→lib 合法——view-state 头注 :6-9 纪律「允许 import store/kb 禁 import 组件」——lib 间 import 无禁面；零循环：tab-state 零 import view-state）。
- 启动装载链路（architecture.md:79 风险面）：prefsGet → recordViewStateSlice split 拆包 → App 挂载镜像同步 → 重启装载 = viewMode 既有链路同批核验（构造轮核验项——viewMode 拆包先例 :59-67 同谱）。
- ViewStateSlice.split 消费面 = 启动快照读取（镜像同步源）；反应式消费面唯一 = useTabState().split（**双反应源分歧风险面消除**——单一订阅点纪律）。

### 4.5 App 右区双 pane 容器（ratio 栅格）+ ViewerEditor noteId 参数化（R10）

**双 pane 容器（App.tsx ViewerEditor 位 :413 改造）**：

```tsx
{split.enabled ? (
  <div className="viewer-panes" data-split-ratio={split.ratio}>
    <ViewerEditor />                          {/* paneA = 激活 tab（缺省 prop → store selectedId 消费——§4.6） */}
    {paneBNoteId !== null && <ViewerEditor noteId={paneBNoteId} />}  {/* paneB 独立选择 */}
    <div className="split-divider" />          {/* D4 只读等分：1px border-strong 纯视觉不可拖（设计师 R4 承接） */}
  </div>
) : (
  <ViewerEditor />
)}
```

- .viewer-panes CSS 族（新增类——设计师 §9.4 面）：flex row（或 grid）+ 两 pane flex:1 min-width:0 + divider 1px border-strong——**ratio 只读等分**（设计师 R4 裁定承接：divider 不可拖纯视觉；ratio 持久化 = prefs 缺省 0.5 只读消费；grid-template-columns 若按 ratio 驱动 = `${ratio}fr 1fr` 形态预留——首版 1fr 1fr 等分与 ratio 0.5 语义等价，拖拽把手 = 扩展面登记（S4/用户反馈触发——spec §3 不做清单「若 Phase 2 裁定只读比例」条件面成立：设计师 R4 已裁只读））。
- 960px 算式防御（batch4 §2.4 异议承接）：列表列 340 + 右区余量 → 双栏各 ≈210px（设计师 R2「阅读区 420px/双栏 210px 算式零改动保留」）；ratio 0.2 极端 → 窗格 84px 窄窗防御面 = 只读等分裁定下零触发（clamp [0.2,0.8] 纯核与 prefs 后端 = 未来拖拽面预留——R4 理由逐字）。
- paneB 渲染守卫：paneBNoteId===null → 单 pane（split.enabled && 零 paneB 选择 = paneA 全宽 + divider 隐藏——退化诚实面）；shouldLoadContent(tab-state :160-164) 降载判定 = pane 内容加载 gate（激活 tab 笔记 + paneB 笔记加载，其余降载——三层降载数据面；实例上限 2 消费面）。
- paneB 与 HoverPreviewCard 交互面核验（R10/spec §7）：悬浮预览卡定位面 = 列表列锚（.item-list 域）——paneB（右区）零交叉（构造轮核验登记：预览卡 z 序与双 pane 容器层叠面）。

**ViewerEditor noteId prop 参数化（R10——本方向最大重构面，缺省分支零行为变化纪律）**：

- prop 签名：`noteId?: string | null`——**缺省（undefined）分支 = 现行为零变化**（store selectedId 消费面原样）；显式传值分支 = pane 注入面。
- 内部收敛单点：selectedId 读取选择器 → `noteId ?? selectedId` 单点收敛（订阅 selector 改造面 = 组件内唯一收敛点；effect 依赖数组同步 noteId 源——构造轮实读改造）。
- 降载 gate：pane 实例内容加载 = shouldLoadContent 消费（noteId 非激活非 paneB → 占位轻渲染零 readNote 派发——effect guard 单点）；paneA/paneB 实例切换笔记 = effect 依赖 noteId 重拉（既有 readNote 通道零新机制）。
- 分片调度 per-instance 内聚（R3 处置承接——architecture.md:235「分片调度 per-instance 内聚设计使双 pane 零适配」）：iter-5 分片状态 = 组件实例本地（§5.2）——双 pane 各自调度零共享状态；ViewerEditor 热区顺序 1→4→5（iter-1 动作行/锁定态 → iter-4 参数化 → iter-5 分片——同文件三迭代串行物理分区 §6.3）。
- 双开冲突（AC-08）：findDualPaneNote（paneA===paneB → 双开 noteId）= ConflictError 既有乐观锁触发判定面——D5 交互 = window.confirm 逐字（§4.7）；只读并存合法态（D3——同笔记双窗格 = 单标签两窗格，零视觉禁止面）。

### 4.6 view.split 动作设计（D6——推荐纳入 44→45 受控；裁定权披露）

**架构侧裁定建议 = 纳入（view.split 第 45 动作）**，与设计师 R6「零新增建议（44 顶格维持——分屏入口 = 标签条条尾常驻按钮）」相对——**裁定权归属披露**：spec §5 逐字「view.split 若入批 = 44→45 受控更新 + 本轮独立 D6 裁定（不得援引批 4 先例自动放行——架构师 advisory）」+ spec §2 iter-4 范围行「view.split 动作 44→45 受控 + D6 独立裁定」——编排者终决；本文给推荐 + 理由 + 否决退路面全登记。

**推荐纳入理由**：

1. **可发现性主表面纪律**：本轮主题 =「能力在、用户不可见」断点接成可见可用（spec §1 一句话描述逐字）——分屏 = 批 4 C99 需求侧已确认能力（spec §2 目标用户行）；palette 为应用主入口面（44 动作族），分屏仅条尾按钮单入口 = 可发现性回归风险面（与 C122 键位提示体系同谱矛盾——键位可发现而分屏动作不可见）。
2. **TabBar 退化面入口消失**：AC-07 零标签退化形态 = TabBar 隐藏（§4.3）——条尾按钮随退化消失；palette 入口独立于 tab 数（零标签态 split 可启——双空态退化诚实合法）。
3. **OQ9 双入口原则**：palette 动作 + 条尾按钮双入口同信号源 setSplitEnabled 皆合法（批 4 note.encrypt 先例：palette 动作 + 动作行按钮同对话框信号源——设计师 R7 四路表同谱）；纳入不与条尾按钮互斥（两入口并存 = 双通道）。
4. **受控成本已登记**：三点套（下）零弱化达成；零键位绑定 → palette 行零 kbd 徽章（AC-03 假徽章禁令——设计师 R6 预登记面承接）。

**动作设计（commands.ts 落位）**：

```typescript
{
  id: 'view.split',
  label: '分屏',            // palette label = 段标签逐字纪律同谱（设计师 §3.5 口径）
  icon: /* icon-paths 既有名——30 名表零新增纪律；候选名构造轮按 icon-paths.ts:87 表核定（本文不预设名） */,
  // when = 恒可见（零守卫）：布局开关独立于选择态——architecture.md:199 Phase 1 评估建议
  // 逐字「view.split 建议 when 恒可见（互斥收敛 view.trash 先例族，DESIGN L495 规划口径）」；
  // 零选中启 split = 双空态退化合法面（§4.5 paneB null 守卫）
  run: () => { setSplitEnabled({ enabled: !当前态 }); },  // view-state 编排单点（§4.4）——零确认
}
```

- 落位 = commands.ts view.* 族区（view.weekly :191 / view.review :206 邻位——族组序纪律）；互斥收敛语义：view.split 非 viewMode 动作（零 setViewMode 互斥面——view.trash/viewTodos 收敛族不适用；布局开关语义与 C94 写权限开关同族「零确认——可逆非破坏开关」，batch4 DESIGN §2.3 分屏切换裁定逐字承接）。
- 条尾按钮（设计师 R6 面）= 同 run 信号源（setSplitEnabled 取反）——OQ9 双入口。

**受控更新三点套（若编排者裁纳入）**：

1. commands.ts 动作追加 + 头注受控登记（note.encrypt 43→44 先例 :380-386 D6 裁定登记注格式同款）。
2. bulk-pdf-plan.test.ts:57 toHaveLength(44) → toHaveLength(45)——计数断言值受控更新（语义零弱化：精确计数纪律保持；R5 处置承接）。
3. AC-G3 登记（spec §5「D6 登记在册」）+ test-plan 碰撞面预登记同谱（批 4 三次受控 41→42→43→44 先例每次独立登记纪律）。

**否决退路面（若编排者采设计师 R6 零新增）**：本节整体转储备面（动作设计零执行）；入口 = 标签条条尾按钮单入口（§4.3 面）；44 顶格维持零受控；**风险登记**：理由 2 退化面入口消失 + 理由 1 可发现性回归——advisory 重申。

### 4.7 D5 CONFLICT 交互落位 + D3 双开语义（收敛确认）

- **D5（设计师 R5 裁定承接——架构侧确认）**：既有乐观锁 window.confirm 逐字零新文案（store.ts:941 实读核定：「该笔记已被其他程序（或 MCP 客户端）修改。\n\n确定「覆盖保存」？取消则放弃本次修改并重新加载。」——batch4 §2.5「确认文案逐字不变」纪律承用）；best-effort 刷新分态（B 非脏静默刷新 / B 脏草稿保留零强刷——R5 逐字）；状态栏辅助披露词族兼容面登记（架构师线 batch4「重新加载单动作 + 披露词族」案 = 备选面——「此笔记在其他视图已保存更新」词族融入 statusMessage 既有族零新机制）；watcher 回流协同（他窗格保存 → kb:changed → 列表行刷新既有；pane 内容 = 保存时点快照陈旧披露口径——两案同谱）；CONFLICT 捕获先例族零新机制（commitDraft 既有路径 :941 零改动——paneB 编辑分歧保存时点触发面同谱）。
- **D3（设计师 R3 裁定承接）**：tab-state.ts 实现面逐字（openTab 幂等唯一集 + tabId=noteId#instanceSeq + 窗格级双开 paneBNoteId 独立选择）——架构侧零增量确认；findDualPaneNote = 冲突触发判定数据面（§4.5）。

### 4.8 受保护基线影响（iter-4）

tab-state.test 13 例零弱化（纯核零触——壳增补 additive）；prefs-split-layout.test 零触（后端零改动）；bulk-pdf-plan.test :57（若 D6 纳入 = 受控 45 三点套；否决 = 零触）；PREFS_VERSION=4 零 bump（split 子键 v4 读齐已建——batch4-contract-guards:175-176 三理由钉①即此面）；IPC 93 零新增（prefs:setViewState 既有频道 split 子载荷 :598 在位）；shortcuts 131 零触（§4.3 零键位裁定）；overlayOpen 21 零触（TabBar/分屏皆非浮层）；store.ts AppState 字段零新增（伴生 = 函数体增量——R11 案 B 红线合规面）。热区：App.tsx（:410-414 中栏包裹 + :413 右区容器——iter-1 挂载区区域分离）/ ViewerEditor（参数化区）/ view-state.ts / commands.ts / store.ts（selectNote 同函数体 iter-1 先行 iter-4 追加）/ tab-state.ts（壳增补 additive）/ global.css（.list-column/.tab-bar 族/.viewer-panes/.split-divider 新类——§9.4 七枚面）。
---

## 5. iter-5 长文分片 + 虚拟滚动 + 实测基线三点 + 引导轻面（M 内含 · 保护位/容量位）

### 5.1 现状锚点（纯函数面与常量登记）

在位纯函数（零改动消费面）：lib/virtual-list.ts（80 行，C100）computeWindow——firstVisible=floor(scrollTop/rowHeight) / visibleCount=ceil(viewportHeight/rowHeight) / start=max(0, firstVisible−overscan) / end=min(itemCount, firstVisible+visibleCount+overscan) / padTop/padBottom spacer 技法（零绝对定位）；overscan 缺省 VIRTUAL_OVERSCAN=5（constants.ts:264）；virtual-list.test 16 例。lib/viewer-chunk.ts（83 行，C100）chunkBodyByBlocks——块边界 = 围栏外空行；FENCE_RE=/^ {0,3}(`{3,}|~{3,})/ 状态机（围栏内空行不界分 / 闭合容忍 / 表格连续 | 行自然一块 / CRLF \r 随行尾）；viewer-chunk.test 围栏例族。常量登记面：constants.ts:261-263 注释「施工轮承载面登记零预置：行高常量族 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE = 施工轮 CSS 实测标定义务（§1.2）；分片常量族 VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS」——**本文预置值建议 = §5.2/§5.4（标定义务承接，实测为准）**。ViewerEditor 现状：segments = useMemo(splitBodyForEmbed(body, ...)) 全量（:208 计算区）+ 渲染面 article.viewer-body ref=bodyRef / segments.map（:1052-1057——C86 块级拆分段序渲染既有先例）+ 折叠重放 useLayoutEffect 两遍（:223-240——重置 display+data-kb-collapsed → computeCollapseSpans 区间兄弟序隐藏，:scope > [data-kb-key] 锚）+ headings 全量（:185）+ 空态面 :530-545 / locked :552。ItemList 现状：普通分支行面 pinnedNotes.map :673（renderNoteRow(note, true)）+ restNotes.map :676（renderNoteRow(note, false)）+ 置顶标题行「置顶」:670-672；section onScroll={previewEnabled ? hidePreview : undefined} :622；搜索分支 visibleHits :509 / truncationNotice :512 / onScroll :514 / header「N 条命中」:515-518 / 截断提示行 :519-521 / {visibleHits.map((hit: SearchHit) :538。renderNoteRow :342-388（徽标语义零改动面——窗口化不动行内）。批 4 施工轮登记承接（system_design L91-100/L105-106）：ItemList 接线 ≤50 行（两模式 onScroll 既有挂点叠加 + rAF 节流 + slice）；ViewerEditor 增量 ≤50 行（per-chunk react-markdown 管线复用零改动）；实测基线三点①先行。

### 5.2 ViewerEditor 首屏优先分片调度（C121/AC-09）

**常量预置值建议**（constants.ts:261-263 登记位落地——shared/constants.ts export）：

| 常量 | 建议值 | 标定依据 |
|---|---|---|
| VIEWER_FIRST_CHUNK_BLOCKS | 30 | 首屏覆盖算式：视口 600-720px 两档 / 块均高估 40-60px（body 行高 1.6-1.8 × font-size token 族）≈ 10-15 块首屏可见——30 块 ≈ 2-3 倍首屏覆盖（滚动惯性缓冲 + 追加间隙零闪烁余量） |
| VIEWER_CHUNK_BLOCKS | 25 | idle 单批承载预算：react-markdown per-chunk 管线 25 块 ≈ 50-150ms 批（requestIdleCallback 时间切片纪律——单批过长阻塞输入面）；批数 = (总块数−30)/25 向上取整 |
| 短笔记阈值 | = VIEWER_FIRST_CHUNK_BLOCKS | body 块数 ≤ 阈值 → 单次全量渲染路径零调度零劣化（AC-09「短笔记低于阈值必须单次全量路径不劣化」逐字） |

**标定义务（先测后改——AC-09 逐字）**：接入前基线读数（≥2 万字夹具首屏耗时/FCB 类指标——rig 实测）入迭代笔记；接入后同法复测对比披露；实测偏差超预设依据（块均高/批耗时估算 ±50% 外）→ 常量修订登记（零结构变化——常量单点修订面）。

**调度设计（segments.map :1057 之上叠加——既有渲染面零重写）**：

1. **两层结构**：既有 segments（splitBodyForEmbed C86 块级拆分段序——:208 useMemo 全量零改动）→ per-segment chunkBodyByBlocks 分片（围栏原子契约 FENCE_RE 状态机——跨分片边界围栏保持原子，AC-09 逐字；chunkBodyByBlocks 既有纯核 16+ 例保护）→ 渲染状态 renderedBlocks（组件本地 useState/useReducer——渲染调度态非共享态，ADR-003 档三组件本地面；初值 = min(总块数, FIRST)）。
2. **增量追加**：requestIdleCallback（可用性 guard——不支持环境回落 setTimeout 谱系既有惯例；timeout 选项防饿死）循环：每空闲批追加 CHUNK 块至全量 → 追加 = 底部 DOM 插入 → **零跳动天然满足**（append-only 语义：视口上方零重排；scroll anchoring 浏览器原生 + 底部追加不动存量节点偏移）；全量达成后调度终止（零常驻 idle 回调）。
3. **滚动触发面（可选加速——登记）**：首版 = idle 自动追加（AC-09「滚动至底部分片追加零跳动」语义由 append-only 天然承载）；滚动近底阈值触发即时追加 = 扩展面登记（若 rig 实测 idle 追加滞后于滚动速度——体验面修订登记）。
4. **折叠 C03/DOM 隐藏面核验（批 4 system_design L100 登记承接）**：折叠 = 整文档渲染 + DOM 级隐藏（computeCollapseSpans 区间兄弟序隐藏 :223-240）——**裁定：折叠重放延后至全量追加完成单次执行**（「分片照常、DOM 隐藏面分片后生效」批 4 口径逐字承接）；追加期折叠交互面零响应 = 诚实登记（长文追加期通常 <2s——idle 批完成即重放）；computeCollapseSpans 全量 interval 计算单次（零逐批重复 O(n) 重复面）；重放触发 = renderedBlocks 全量达成 effect 单点（useLayoutEffect 依赖数组增 renderedBlocks===total 判别——:223-240 两遍逻辑零改动）。
5. **大纲/字数/graph 零影响**：headings :185 全量计算（body 全文源——非渲染分片面）/ wc :188 / graph :204 全量零触（分片仅渲染层——数据面零变更）；bodyRef :1052 滚动容器既有零触。
6. **双 pane 适配零面（R3 承接）**：调度状态 = 实例本地（§4.5 per-instance 内聚）——paneA/paneB 各自独立调度零共享。
7. **C95 流式长文协同面（system_design L99/L625 登记）**：AI 面板流式追加卡顿面 = 调度器协同候选（零硬依赖零阻塞——施工轮核验登记项）。

### 5.3 ItemList 行窗口化（C120/AC-10——≤50 行）

**窗口模型（统一索引空间单窗——批 4 L91-100「置顶组恒顶 + 组内排序 C33 既有须窗口计算含偏移」口径字面承接）**：

- 索引空间 = [pinnedNotes(0..P-1), restNotes(P..P+R-1)]（P=置顶组数 / R=余组数；showPins=false 时 P=0 退化单组——:615-616 既有判定零改动）。
- computeWindow 输入 = 统一 total（P+R）+ scrollTop/viewportHeight/rowHeight/overscan（纯核零改动消费——16 例保护面）；输出 {start, end, padTop, padBottom}。
- 渲染映射：slice [start, end) 索引回映两组——idx < P → pinnedNotes[idx] renderNoteRow(note, true)；idx ≥ P → restNotes[idx−P] renderNoteRow(note, false)（**renderNoteRow :342-388 本体零改动——徽标接入点/badge-enc（iter-1）零触碰**；badge-lock 三点位钉零碰撞前提成立：窗口化不动行内）。
- spacer 技法：padTop/padBottom 撑开行（零绝对定位——virtual-list.ts 既有设计）；**置顶标题行「置顶」:670-672 高度 = 窗口计算常量偏移**（start===0 分支 padTop += 标题行高 H_TITLE——标定族同批实测 :5.4）。
- **≤50 行约束达成面**：visibleCount = ceil(viewportHeight/rowHeight)——720px/最小行高档 ≈ 15-18 行 + 2×overscan(5) ≈ 25-28 行 < 50 **天然成立**（computeWindow 零改动纪律——零 clamp 追加；≤50 = rig 走查实测量证面，非常量钳制面）。
- 滚动状态 = 组件本地 useState {scrollTop, viewportHeight}（非信号源——列表局部滚动态；viewportHeight = 容器 ref 测量一次 + resize 监听既有惯例面构造轮对齐）。

**onScroll 挂点叠加（:514/:623 既有挂载——零新监听器）**：

- 普通分支 :622 现值 `onScroll={previewEnabled ? hidePreview : undefined}`——**叠加 = 复合 handler 语义**（hidePreview 既有悬浮卡隐藏语义保留 + 窗口计算增量；条件挂载形态调整：窗口化启用后 onScroll 恒挂——复合 handler 内 previewEnabled 判定保持 hidePreview 条件语义零变化）。
- 搜索分支 :514 同谱叠加（visibleHits 窗口化——§5.8 受控面）。
- **rAF 节流**：pendingRef.current ??= requestAnimationFrame(() => { 计算 + setWindow; pendingRef.current = null })——单挂点单 rAF 在途（滚动事件风暴收敛帧率；零新 listener 零 addEventListener 面）。

**搜索分支受控更新（item-list-search.test.ts:27——R4 三族法）**：

- 现状钉：断言以 `{visibleHits.map((hit: SearchHit)` indexOf 钉截断提示行落点（提示行 :519-521 先于命中行 map :538）。
- 窗口化改造：命中行面 = visibleHits 统一索引空间窗口 slice（搜索命中零置顶组——单组窗口 P=0 退化面同谱）；**DOM 顺序纪律：header「N 条命中」:515-518 → 截断提示行 :519-521 → 窗口行面（padTop spacer → slice 行 → padBottom spacer）——「提示行先于命中行」语义零变化**。
- 受控三点套：① 锚点字面量更新（map 目标改 slice 形态——indexOf 目标同步 test :27）；② 语义断言保持（提示行落点先于命中行首元素——indexOf 相对序判定零弱化）；③ 行为例只增（窗口化行为例：滚动 → start/end 变化 → padTop/padBottom 值断言 + 窗口外行零 DOM 断言）。
- item-list-search.test.ts:40-44「.search-trunc-hint 全 var() 引用」断言作用域 = 该 CSS 规则块（TSX 内联 style px 不在范围——spacer 行高 px 结构值豁免 C-20 口径：宽高族不在 tokens.test ④ 治理面）。

### 5.4 行高常量族三密度档标定方法（R8）

- 常量族落地：VIRTUAL_ROW_HEIGHT_COMPACT / STANDARD / LOOSE（constants.ts:261 登记位——与分片常量同批 export）；**三密度档映射面 = 既有 data-density 属性族**（ItemList section data-density={density} :599/:622 实读——密度设置面既有；行高三档 = 密度三档映射）。
- 标定方法（三步——施工轮①先行义务）：① CSS 结构估算（.list-item :919-925 padding 族 + 标题行 :353-361 + snippet 行 :363-369 + meta 行 :370-385 行高 token 族——估算区间入迭代笔记）；② rig 实测（种子库 + DevTools getBoundingClientRect 三密度档抽样 N≥20 行/档——中位数 + 极差披露）；③ 常量修订定稿（实测值落地——估算值仅登记参考；**置顶标题行 H_TITLE 同批实测**）。
- 披露纪律：三档实测数据表入迭代笔记 + CHANGELOG（R8 处置逐字——与基线三点同谱披露面）。
- 密度切换交互面：density 变更 → 行高常量切换 → 窗口重算（padTop/padBottom 重算零跳动面——切换即重算语义；scroll 位置保持口径构造轮核验）。

### 5.5 分片调度器外提裁定（viewer-chunk.ts 族增补 vs virtual-list.ts 并入）

**裁定 = viewer-chunk.ts 族增补**（任务面择一——给裁定 + 理由）：

1. **域内聚**：chunkBodyByBlocks/FENCE_RE 分片族在 viewer-chunk.ts——调度器（分片批序列编排纯核）= 分片族消费编排，同域内聚；virtual-list.ts = 行窗口域（computeWindow/spacer）——两域消费者正交（ViewerEditor vs ItemList），跨域混装违背单职责头注纪律（batch4 头注族纪律承用）。
2. **测试同族**：viewer-chunk.test 围栏例族在册——调度纯核测试同文件同族增补（node 环境单测纪律）；virtual-list.test 16 例域零交叉。
3. **外提形态**：调度器纯核 = viewer-chunk.ts 新导出纯函数（如 planChunks(chunks, firstN, chunkN) → {initialCount, batches} 批序列计划——纯函数可测面）；**effect 编排 hook = ViewerEditor 组件内聚**（requestIdleCallback 生命周期与组件挂载/卸载/unmount cleanup 内聚——lib hook 外提为可选面登记：首版组件内聚 = 最小增量面 ≤50 行登记承接；若双消费者出现再外提——YAGNI 纪律）。
4. virtual-list.ts 零触碰确认：computeWindow 消费面 = ItemList 侧（零改动消费——16 例保护）。

### 5.6 实测基线三点（AC-11——插桩位置与载体）

| 测点 | 插桩位置（main/core 面） | 口径 |
|---|---|---|
| buildAll | 索引构建入口（index-service buildAll 调用面——冷启动全量重建 + watcher 触发重建两路径） | performance.now 单耗时 + 种子库量级分档（1000/5000/10000） |
| persist | 索引 persist 写表面（watcher 防抖链下游） | 单次耗时 + 触发频率计数（防抖窗口期聚合面） |
| listAll | note-service.listAll（note:list handler main 侧耗时） | 单次耗时 + 万级库分档（渲染层零感知面——main 侧插桩） |

- **时序 = 批首插桩先测**（architecture.md:261「实测基线三点为全批①先行步骤可提前至批首插桩」承接）：iter-1 开工第一步插桩基线读数 → iter-5 复测对比（AC-09「先测后改：接入前基线读数入迭代笔记」逐字——前后对比披露）。
- 载体：rig 种子库扩容脚本或合成库面（system_design L647 登记承接）+ 长文 2 万/5 万/10 万字夹具（spec §9.3 量化轨③）；真实库零触达（R15）。
- 披露：数据表入迭代笔记 + CHANGELOG（AC-11 逐字）；插桩形态 = 施工轮测量工具面（临时插桩测后撤除建议——零产品面常驻增量；若常驻 = debug 旗标纪律登记，构造轮择一）。
- 万条笔记检索 <1s 基线零退化（spec §10 性能纪律）：listAll 测点即守门面（零退化实证 = 基线对比面）。

### 5.7 引导轻面（空态行动引导审计 + 状态栏引导位）

- **空态文案行动引导审计**（spec §2 iter-5「空态文案『行动引导』达成审计」）：既有 EmptyState 体系 17 调用点（六槽位类名族——architecture.md:208）全表审计——逐空态核「行动引导」达成（title/description/actions 三件面；本轮新增空态 = weekly「本周还没有动静」/review「今天没有要复习的卡片」两面已随 iter-2/iter-3 落地带引导——审计表登记面）；审计产出 = 迭代笔记表（QA 评估表同谱）。
- **状态栏引导位**：到期位 title 引导（hover「palette 或分段控件进入复习视图」——iter-3 落位面本文 §3.5 已预登记）+ 快捷键链接 title 引导（§1.7③）——iter-5 = 文案定稿审计闭合（设计师面让渡）零结构增量。
- **重 tour 面零做**（spec §3 C125 不做清单——overlayOpen 21→22 受控 + closeTopLayer 插位成本非零；architecture.md:224「以空态动作按钮 + 状态栏引导轻面替代重 tour」建议逐字承接）。

### 5.8 受保护基线影响（iter-5）

| 守护面 | 判定 |
|---|---|
| item-list-search.test.ts:27 字面量钉 | **受控三点套**（§5.3——语义保持 + 锚点更新 + 行为例只增；R4 处置） |
| item-list-lock-badge.test.ts 4 例 | **零触碰**（renderNoteRow 本体零改动——窗口化不动行内；badge-enc iter-1 面零交叉） |
| virtual-list.test 16 例 / viewer-chunk.test 围栏例族 | **零触碰**（纯核零改动消费；调度纯核新导出 additive） |
| batch4-contract-guards（INDEX_FILE_VERSION=1 :181-182） | **零触**（只优化读路径零索引格式变更——C100 红线） |
| IPC 93 / MCP 18 / palette 44（若 §4.6 纳入 = 45 已登记）/ shortcuts 131 / overlayOpen 21 | **全零触**（虚拟滚动/分片零面板动作零频道零键位零浮层） |
| tokens.test 13 例 | spacer/padTop/padBottom = 内联结构值（宽高族豁免 C-20 口径——不在 ④ 间距治理面）；新 CSS 类零增量（窗口化零新类——spacer 为内联 style 既有族形态） |

---

## 6. 横切：分歧闭合 · 风险映射 · 热区图 · 守护面总表

### 6.1 batch4 DESIGN §7.4 分歧五面架构侧裁定建议（闭合表）

> 裁定权归属总披露：batch4 §7.4 各分歧「编排者裁定」；设计师线本轮 DESIGN.md §0.2 已落定设计侧裁定（R1-R12）；本文 = 架构侧确认/建议面——三面一致项即闭合，相左项给推荐 + 退路。

| 面 | batch4 两案原文（DESIGN §7.4 登记） | 本轮状态 | 架构侧裁定建议 |
|---|---|---|---|
| **D1 C105 落位** | 设计侧 = 独立入口（reviewActive 信号源驱动阅读区列表面置换）vs 架构师线 §4.5 = 列表列视图模式第五段（ListViewMode += 'review' + ReviewView.tsx 分支） | **spec §7 已裁五段**（「components/ 新建+ItemList viewMode==='review' 分支」逐字）+ 设计师 R1 承接（适配承诺：340px 卡面算式 + 五段 flex-wrap 走查修订） | **闭合确认五段**——架构线原案胜出（spec 权威）；适配义务登记：§3.5 卡面 340px 承载 + §2.4 五段单行算式 266px<308px + 普通列表 header flex-wrap 双行如实登记；设计师 §4.2 算式节截断 = 补全义务（§7.2） |
| **D2 标签条落位** | 设计侧 = 阅读区列顶部单条（横跨分屏窗格组之上）vs 架构师线 §2.2 = app-body 顶部全宽横条 | **spec §7 已裁「App.tsx .app-body 中栏顶部」** + 设计师 R2 适配 = 中栏顶部即列表列顶部（340px 与 ItemList 同列容器；容量算式 ≈2.3 枚溢出常态） | **闭合确认中栏顶部（列表列容器）**——.list-column 包裹手术设计 = §4.3；batch4 两案（阅读区列顶/全宽横条）均非本轮裁定面——容器宽度随裁定适配成本近零（batch4 D2 登记逐字）兑现；阅读区 420px/双栏 210px 算式零改动保留 |
| **D4 ratio 交互** | 架构师线 §2.3 = ratio 拖拽 0.2-0.8 clamp + 拖止落盘首版纳入 vs 设计侧 960 算式异议（ratio 0.2 → 窗格 84px 窄窗防御面）首版等分不可拖 | 设计师 R4 裁定 = **只读等分**（divider 不可拖纯视觉 1px border-strong；ratio 缺省 0.5 只读消费；拖拽把手 = 扩展面登记）；spec §3 不做清单条件面成立（「若 Phase 2 裁定只读比例」） | **闭合确认只读等分——架构线 batch4「拖拽首版纳入」立场撤回**（理由：① 960px 算式异议成立——双栏 210px 基线下 clamp 下界 0.2 → 84px 窗格不可用面；② setSplit clamp 纯核 + prefs 后端已建 = 预留面（未来拖拽 = 纯渲染层增量零后端变更——§4.5 ratio 栅格预留）；③ spec §3 范围克制纪律） |
| **D5 冲突交互** | 架构师线 §2.5 = 重新加载单动作 + 披露词族 vs 设计侧 = 保存路径冲突先例 commitDraft window.confirm 逐字（既有 confirm 放弃分支 = 重新加载语义子集） | 设计师 R5 裁定 = **window.confirm 逐字**（store.ts:941 当轮实读核定原文在位）+ best-effort 刷新分态 + 状态栏辅助披露词族兼容面登记 | **闭合确认设计侧案**——架构线案（披露词族）融入 statusMessage 既有族兼容面（零新机制）；「确认文案逐字不变」纪律承用；watcher 回流协同两案同谱（§4.7） |
| **D6 palette 分屏动作** | 设计侧案 = 分屏入口 = 标签条按钮 + 拖拽，palette 零新增（view.splitToggle 收敛裁定 §6.1）vs 架构师线 §6.7 = view.split 纳入 | 设计师本轮 R6 = **零新增建议**（44 顶格维持——条尾常驻按钮；若纳入 → 44→45 受控三点套预登记 + 零键位零徽章）；spec §5 = 「若入批受控 + 本轮独立 D6 裁定（不得援引批 4 先例自动放行）」 | **架构侧建议 = 纳入（44→45 受控）**——四理由见 §4.6（可发现性主表面/退化面入口消失/OQ9 双入口/受控成本已登记）；**裁定权 = 编排者**（spec §5 advisory 逐字）；否决退路 = 设计师 R6 条尾按钮单入口预登记面全册（§4.6 末段）——两案设计均已施工就绪，随裁定取一 |
| D3 双开语义（收敛登记） | 架构师线 = noteId#instanceSeq 双开 vs 设计侧 = id 唯一集 + 窗格级双开 | tab-state.ts 实现面已定（头注 D3 裁定自证 :17-20）+ 设计师 R3 逐字承接 | **已收敛零增量**——实现面 = 唯一权威（openTab 幂等唯一集 + paneBNoteId 窗格级双开）；冲突交互面 = D5 承接 |
| D7 C106 入口面（收敛登记） | 设计侧 = palette note.encrypt 动作 vs 架构师线 §5.5 = 动作行按钮 + 零 palette | palette 动作已建（commands.ts:387 第 44 枚——既成事实）+ 设计师 R7 四路入口表闭合（palette + 动作行 + unlock 自动 + decrypt 邻位） | **已收敛零增量**——spec iter-1「动作行双入口」逐字闭合（§1.4 四路落位）；R1 死入口修复 = 组件接线（§1.1-§1.3） |

### 6.2 R1-R15 风险到迭代映射与缓解落位（architecture.md §5 承接）

| # | 风险（architecture.md §5 逐字要旨） | 落位迭代 | 缓解落位（本文节） |
|---|---|---|---|
| R1 | note.encrypt 死入口缺陷（palette 在位组件缺位） | iter-1 | §1.1-§1.3 六面同批闭合（组件+挂载+双入口+锁定态+徽标+包装）；摘除动作案否决登记（44→43 受控且损 OQ9） |
| R2 | ItemList 单文件四迭代触碰 | ①②③⑤ | §6.3 热区图区域划分（分支插入区/行渲染函数区/section 挂点区/行面 map 区物理分离）+ 串行纪律（§7.1）；压缩并行案 = iter-2/iter-3 分支区同族形态低冲突（architecture.md:263 口径承接 + 文件级预检义务） |
| R3 | ViewerEditor 三迭代触碰（锁定态/参数化/分片） | ①④⑤ | 顺序 1→4→5 硬纪律（§6.3）；分片 per-instance 内聚使双 pane 零适配（§5.2-7） |
| R4 | item-list-search.test.ts:27 字面量钉 | iter-5 | §5.3 受控三点套（语义保持 + 锚点更新 + 行为例只增） |
| R5 | bulk-pdf-plan.test.ts:57 动作钉 44 | iter-4 | §4.6 受控三点套（若 D6 纳入）；否决案零触 |
| R6 | item-list-lock-badge 4 例（接入点数=3） | ①⑤ | §1.5 badge-enc 独立结构类名零触碰；§5.3 renderNoteRow 零改动前提 |
| R7 | shortcuts 131 零弱化 + 注册表冲突预检 | ①③④ | §1.7④⑤ 零新键位 + 局部键头注登记义务；§4.3 tab 切换键族首版零键位裁定（预检义务面归零）；§3.3 会话局部键非注册面 |
| R8 | 行高常量族三密度档 CSS 实测标定 | iter-5 | §5.4 三步标定方法（估算→rig 实测→定稿）+ H_TITLE 同批 + 披露纪律 |
| R9 | 实测基线三点先行步骤 | iter-5（插桩提前批首） | §5.6 批首插桩先测 + iter-5 复测对比 + 载体 rig 种子库/合成库 |
| R10 | 分屏双实例 ViewerEditor 参数化重构面 | iter-4 | §4.5 noteId prop 缺省分支零行为变化 + 收敛单点 + shouldLoadContent 降载 gate + paneB/HoverPreviewCard 核验登记 |
| R11 | store.ts 零触碰红线 vs selectNote 伴生接线 | iter-4 | §4.2 案 B 函数体最小增量裁定（红线 = 状态字段零新增合规；批 4 登记承载面逐字；两案对比理由全册） |
| R12 | 会话 Esc vs closeTopLayer 单入口 | iter-3 | §3.5 组件局部 keydown（SlashMenu 先例族）零 window 级 + §3.3 tryClose 不适用登记 |
| R13 | view-state split 切片缺失（持久化在位渲染断链） | iter-4 | §4.4 三表裁定（持久真源/反应镜像/编排切片职责分工）+ 启动拆包读齐 + 镜像同步幂等 |
| R14 | 加密笔记 × 搜索索引/周聚合/SRS 卡面交互 | ①②③ | §1.4 选中加密路由 + §1.5 搜索索引侧核验登记 + §2.3 周聚合占位诚实口径 + §3.7 三层防线（注册期排除/卡面跳过披露/MCP 边界） |
| R15 | 真实库零触达 + Windows 中文输出乱码文件落盘为准 | 全程 | §7.1 rig 隔离纪律（--user-data-dir 金丝雀 + PID-scoped 树杀 + 种子库）；产物 UTF-8 工具落盘（本文即承） |

### 6.3 触碰文件热区图（串行纪律物理分区依据）

**热区总表**（行号 = 2026-12-25 只读快照；迭代归属列 = 该文件被触碰的迭代与区域）：

| 文件 | iter-1 | iter-2 | iter-3 | iter-4 | iter-5 | 分区纪律 |
|---|---|---|---|---|---|---|
| ItemList.tsx | 徽标区：renderNoteRow :353-361/:421/:490 | 分支插入区：database 块后 :609-611 间 | 分支插入区：weekly 分支后同族 | — | 行面区 :670-676 + 搜索区 :514-538 + onScroll :514/:622 | 四区域物理分离（徽标行内/分支链/section 挂点/行面 map）——R2 串行依据 |
| ViewerEditor.tsx | 动作行 :925-979 + viewer-meta :1003 + 锁定态零增量（§1.4 选择态零变更裁定） | — | — | 参数化区：selector 收敛单点 + effect guard + props | 分片区：:208 memo 区叠加 + :1052-1057 渲染面 + :223-240 折叠重放触发 | 顺序 1→4→5 硬纪律（R3）；三区域正交（动作行/meta/渲染管线） |
| App.tsx | 挂载区：对话框条件渲染段（:256-259 邻域） | — | — | 布局区：:410-414 中栏包裹 + :413 右区双 pane 容器 + 挂载镜像同步 effect | — | 挂载区与布局区分离；iter-1 先 iter-4 后 |
| StatusBar.tsx | 快捷键链接 .status-link（右组 :67-75 区） | — | 到期位（同区——顺序：summaryGen → 到期位 → 快捷键链接 → MCP 末位零触） | — | 引导 title 文案定稿（零结构增量） | 右组单区两迭代——iter-3 结构 + iter-5 文案（结构先固化） |
| store.ts | selectNote :596 错误路由（try/catch 增量） | — | — | selectNote :611-617 伴生两行（同函数体——iter-1 先行 iter-4 追加） | — | 同函数体两迭代串行（§1.4/§4.2 顺序硬纪律） |
| api/kb.ts | noteEncrypt/noteDecrypt（note 族段 :141 邻位） | — | srsDue/srsGrade（对象尾 srs 族小节） | — | — | 族组小节互斥（note 族/新 srs 族） |
| lib/shortcut-table.ts | actionBindingFor 新导出（尾部 additive） | — | — | — | — | 单迭代单点 |
| CalendarView.tsx | — | ViewModeSwitch segments :79-83 四段 | review 段追加（同数组） | — | — | 同数组两迭代串行（iter-2 先） |
| lib/view-state.ts | — | — | — | split 切片（ViewStateSlice :22-27 + recordViewStateSlice :59-67 + setSplitEnabled 新导出） | — | 单迭代多点同文件（additive 族） |
| lib/tab-state.ts | — | — | — | 信号源壳增补（纯核零触——additive） | — | 壳增补单迭代（13 例保护面） |
| lib/review-session.ts | — | — | 新建（全新文件零热区） | — | — | — |
| components/（NoteKeyDialog/WeeklyView/ReviewView/TabBar） | 新建 | 新建 | 新建 | 新建 | — | 全新文件零热区交叉 |
| core/prefs-service.ts | — | normalizeViewMode :176-178 值域五值 + 测试例增 | （review 值同面零再触） | — | — | 单迭代单函数 |
| core/srs-service.ts | — | — | registerCardsFromMark 新导出（F-1） | — | — | 单迭代单点 additive |
| main/ipc-handlers.ts | — | — | srs:due handler 装配 :1354-1371 | — | — | 单迭代单点 |
| mcp/tools-read.ts | — | — | list_due_cards 装配 :513-543（双端同源） | — | — | 单迭代单点 |
| shared/constants.ts | — | — | — | — | 常量族预置 :261-263 登记位落地 | 单迭代单点 |
| global.css | .kbd/.badge-enc/.status-link 新类 | 计数卡类族（设计师 §3.8 token 面） | — | .list-column/.tab-bar 族/.viewer-panes/.split-divider | — | 类族分区追加纪律（batch4 CSS 追加先例）；tokens.test 13 例全引既有 token + 结构值豁免 C-20 |
| 测试面 | — | prefs-service.test 例增 | srs-service.test 例增 | bulk-pdf-plan.test :57 受控（若纳入） | item-list-search.test :27 受控 | 受控三点套各归其迭代（只增不改纪律） |

**并行面结论**（architecture.md:263 承接更新）：热区重叠事实不变（ItemList 四迭代/ViewerEditor 三迭代/store.selectNote 两迭代/StatusBar 两迭代/kb.ts 两迭代/CalendarView 两迭代/global.css 四迭代）——**维持全串行 1→5 建议**；iter-4 ∥ iter-5 文件正交面（App/commands/view-state/tab-state vs ItemList/constants/chunk）在「分片调度宜见双 pane 终态」价值下仍不推荐并行（R3 承接）；工期压力压缩案 = iter-2 ∥ iter-3 分支区并行（两分支同族代码形态插入点物理相邻但语句独立——冲突概率低 + 文件级预检义务 + ViewModeSwitch segments 数组两迭代触碰为唯一共享点——并行则 segments 四段/五段一次落位归并，施工轮择一登记）。

### 6.4 契约守护面碰撞清单（受控更新登记总表）

| 守护钉 | 现值 | 本轮触碰判定 | 受控动作 |
|---|---|---|---|
| batch4-contract-guards.test.ts:107 | IPC 93 频道 | **零新增**（iter-1/iter-3 全既有频道包装消费） | 无 |
| 同上 :133-139 | MCP 18 工具 | **零增量**（§3.2 方法体内部增量） | 无 |
| 同上 :142-154 | 思源同步排除 canary（加密面） | 零触（note-crypto 消费面） | 无 |
| 同上 :156-159 / :175-176 / :181-182 | SRS_VERSION=1 / PREFS_VERSION=4 / INDEX_FILE_VERSION=1 | **全零触**（§2.5 值域放宽零 bump / split v4 读齐已建 / 只优化读路径） | 无 |
| bulk-pdf-plan.test.ts:57 | palette 44 | iter-4 若 D6 纳入 = 45 | 受控三点套（§4.6）；否决 = 零触 |
| item-list-lock-badge.test.ts:41 | badge-lock 接入点数=3 | **零触碰**（badge-enc 独立类名 + renderNoteRow 零改动） | 无 |
| item-list-search.test.ts:27 | {visibleHits.map((hit: SearchHit) 字面量 | iter-5 窗口化 slice 形态 | 受控三点套（§5.3） |
| shortcuts 131 例 | 九枚注册面 + 冲突静态检测 | **零触碰**（零新键位三裁定：§1.7④/§3.3 局部键/§4.3 tab 键族零增） | 局部键头注登记义务（AC-G5——review-session.ts 头注） |
| overlayOpen 21 项 | App.tsx:256-259 族 | **零增量**（NoteKeyDialog 第 21 项已在位；ReviewView/TabBar/分屏皆非浮层） | 无 |
| video-task-indicator.test.ts:57-62 | iMsg<iTask<iMcp 相对序 | 零碰撞（新 span 插 summaryGen 与 MCP 间——三既有锚相对序不变；论证 §1.7③） | 无 |
| tokens.test 13 例 | global.css 静态检查（分区外零 hex/必备 token 只增不改/裸 px 治理/豁免清单） | 新 CSS 类族（.kbd/.badge-enc/.status-link/.list-column/.tab-bar 族/.viewer-panes/.split-divider/计数卡族——设计师 §9.4 七枚面 + 截断补全义务）全引既有 token；结构值（宽高/行高/spacer px）豁免 C-20 口径（④ 治理面 = 间距属性标准刻度——宽高族不在内） | 无（零 token 增量——设计师 §0.4 判定承接） |
| note-service 30 / bulk-service 31 / siyuan 族 192 / history-service 24 / draft-guard 8 | 受保护基线 | 全零触（消费面零改动） | 无 |
| tab-state.test 13 例 / weekly-stats.test 9 例 / virtual-list.test 16 例 / srs.test 15 例 / note-crypto.test 13 例 / prefs-split-layout.test | 纯核保护面 | 全零触（纯核零改动消费；壳增补/新导出 additive） | 无 |

---

## 7. 施工序与交接

### 7.1 施工顺序（串行纪律 + 预检义务清单）

**全串行 iter-1 → iter-5**（§6.3 并行面结论承接；architecture.md:263 建议维持）。开工前置义务（每迭代第一步）：

1. **基线实跑**：npm run typecheck + npm test 全量（期望 0 错 + 2200+ 例全绿——test-plan §0.1 当轮基线 124 文件/2200 例承接；随迭代增长口径）。
2. **快照锚点**：deliverables/expert-team-21/snapshots/ 每迭代源文件镜像强制（spec §10 发布纪律——git 不可用快照 = 回滚锚点）。
3. **热区预检**：按 §6.3 当迭代归属区实读确认行号漂移（本文行号 = 2026-12-25 快照；施工开工以当轮实读为准）。
4. **批首插桩**（可提前）：§5.6 基线三点插桩先测（architecture.md:261 承接）。

**迭代内预检义务清单**：

| 迭代 | 预检义务 |
|---|---|
| iter-1 | lock-badge 4 例零触确认（badge-enc 独立类名）；overlayOpen 21 名单零触；selectNote 增量与 iter-4 伴生的顺序登记（本文 §1.4 先行）；EncryptedNoteError 词族路由实文核对（「笔记已加密」includes 判定 vs message 全文「笔记已加密，密文对外部工具不可读」——词族前缀命中面） |
| iter-2 | F-2 值域扩展测试例增（weekly/review 回环 + 越界回落）；segments 四段 960px 走查（AC-G2）；WeeklyView 数据面 useMemo 依赖核验 |
| iter-3 | **F-1 编排者确认**（§0.3/§3.2 范围升级——blocking 披露）；局部键头注登记（AC-G5）；dueRemaining 终泵与 total 口径一致性例；加密卡三层防线回环例（rig）；activateTab/parseSrsCards 渲染层消费 import 链核验（shared→renderer 方向既有先例族） |
| iter-4 | **D6 编排者裁定**（§4.6 推荐纳入 vs 设计师零新增——两案设计均就绪）；伴生接线回路防御核验（openTab 幂等原样引用 + activateTab 同值零 notify——13 例保护面实读确认）；Note.body 字段 listAll 内存常驻核验（§3.2/§3.3 数据面前提）；shouldLoadContent 不消费 split 实读确认（§4.4 裁定前提——本文已核 :160-164） |
| iter-5 | 行高三档实测（R8——H_TITLE 同批）；搜索分支受控三点套（:27 锚点更新 + 语义保持 + 行为例增）；折叠重放延后裁定构造轮实装核验（C03 面）；rAF 节流与 hidePreview 复合 handler 语义保持例 |

**rig 走查纪律（全程——spec §10/§11 坑十条承接）**：--user-data-dir 金丝雀 + 种子库（SET APPDATA 隔离无效教训在册）+ PID-scoped taskkill（严禁 /IM）+ --disable-features=CalculateNativeWinOcclusion + CDP keyDown type:'rawKeyDown'+modifiers:2 + 视口仿真 Emulation.setDeviceMetricsOverride（窗口尺寸读 window.outerWidth）+ 真实库 E:\tool\zsk 与其 data 前后全等（AC-G4）+ 960px 硬边界 + 1024×600/1280×720 双档 + 明暗双主题 + findstr 中文不可靠 node -e 优先 + npm notice JSON 污染首 { 截取 + harness 脚本路径正斜杠。

### 7.2 上游产物消费指引与补全义务登记

- **设计师 DESIGN.md 截断补全义务（advisory）**：§4（ReviewView——340px 卡面算式 §4.2/评分行/翻面面/空态完成面文案）/§5（TabBar——溢出选型终决/关闭钮形态/中键关闭/a11y）/§6（分屏——pane 交互面/ratio 预留栅格细节）/§7（StatusBar 到期位——文案定稿/title 引导词族）/§8（badge-enc——徽标文案与 DOM 形态细节）/§9（token/CSS 七枚全表 §9.4/rig 走查 §9.7）各节缺失（文件止于 §3.8；§0.2 裁定表 R1-R12 与 §0.3 映射行完整在位可消费）。本文对应设计节（§3.5/§4.3/§4.5/§3.5 到期位/§1.5）已以 spec §7 + batch4 承接 + 裁定行自足成文——设计师补全后冲突处 **D-1 纪律承接：设计锁定文本与本文冲突时设计师文案/形态面胜、架构结构面以本文为准**（test-plan 头注同款双向让渡纪律）；补全前施工轮按本文 + 裁定行消费。
- **test-plan.md 消费面**：QA 契约（用例级设计文本）与本文受控登记同谱对齐——碰撞面三处（search:27/pdf-plan:57/lock-badge:41）处置一致；D-1 纪律「设计文本与测试契约冲突时测试胜」承用。
- **spec/prd 冲突仲裁**：本文一切 AC 引用以 spec §9 为唯一依据（QA 同谱）；EARS 编号映射逐件在册（§1-§5 各节末行）。

### 7.3 遗留登记面汇总（施工轮核验项清单——本文全部「登记/核验」字面收敛）

1. F-1/F-2 编排者确认（§0.3——blocking 披露；修复设计已内嵌）。
2. D6 终决（§4.6——推荐纳入 + 退路全册）。
3. Note.body listAll 内存常驻核验（§3.2/§3.3 前提——ipc-handlers :324-330 helper 旁证）。
4. activateTab 同值零写零 notify 语义核验（§4.2 回路防御前提）。
5. 搜索索引侧密文行为核验（§1.5——占位 title 入索引面）。
6. 当前选中笔记被他窗加密的 watcher 回流呈现（§1.4 边缘——R14 族）。
7. paneB 与 HoverPreviewCard z 序层叠面（§4.5）。
8. 滚动近底即时追加扩展面触发判定（§5.2-3——rig 实测 idle 滞后性）。
9. density 切换窗口重算跳动面（§5.4）。
10. C95 流式长文调度协同核验（§5.2-7）。
11. 设计师 §4-§9 补全后冲突面仲裁（§7.2）。
12. 万级库 due 拉取全扫描量级评估（§3.2 缓存增量面触发判定）。

—— 高见远（首席架构师）· expert-team-21 · 2026-12-25 · 本文只读评估零源码改动；全部裁定/建议为 Phase 3 施工轮输入，裁定权归属逐节披露
