# ITERATION-NOTES — iter-5b（Phase 3.5 外科修复轮）

> 角色：后端专家（主进程写路径 / 索引面）｜ LocalKnowledgeBase expert-team-21
> 批末终态：134 测试文件 / 2307 例全绿 / typecheck exit 0 ｜ version 0.20.0（bump 归 ops 轮——本轮零触）
> 两工作项：D-1 受控修复（主）+ OBS-1 归因判别（次，time-boxed）
> 权威依据：docs/decisions/OPEN-DECISIONS.md:35（D-1 裁决「受控变更修复」）+ rig-report.md §3.6/§4 + 设计 system-design §1.5/§1.6 / DESIGN §1.6

---

## 1. D-1 受控修复（加密承诺披露窗口矛盾闭合）

### 1.1 根因链 + 设计终态语义（核验登记，零发明）

**根因链**（rig 报告 §3.6 证据）：
- `ipc note:encrypt`/`note:decrypt` 走原始字节整文件加密（`noteCryptoSafeFs.atomicWrite`），**旁路 NoteService** → 零 `notifyIndex` 回调。
- `SearchService.refreshChanged` 的 `codec.parseFull` 对密文抛「front-matter 缺少 id」→ catch 跳过 → **陈旧明文条目永不移除**（until reindexAll/decrypt）。
- MCP 进程共享索引目录（`src/mcp/bin.ts:118`）→ 陈旧明文经 MCP 搜索命中 → 披露词族「密文对外部工具与 MCP 不可读。」**为假**（P1 承诺级矛盾）。
- 取证实证（修复前）：`GUI_LEAK_CONFIRMED`，snippet「# 陈旧窗口实证 甲午机密数据片段——…」（rig-report §3.6）。

**设计终态语义**（权威源核验——沿用既有设计零发明新语义）：
- 加密笔记 = **占位条目**（标题「加密笔记」/ body='' / encrypted=true / tags=[] / type='note' / timestamps=mtime 派生）入 listAll / 索引 / 切换器三面——**非移除**。
- 依据：system-design §1.5「占位 title 入索引面——零新增机制」/ §1.6 + DESIGN §1.6 文案表 + Cognee 坑 #4 在册 + OBS-5。
- 关键核验：`reindexAll → listAll → toDoc` **已原生产生此形状**（note-service.encryptedPlaceholder）→ 索引占位面与 listAll 占位面**同形零新增机制**。

### 1.2 修复面 file:line + 机制（三收敛点）

**① `src/core/search/search-service.ts` reindexDoc（:82-113）——加密面占位收敛**
- 会话密钥在（透明解密 `note.encrypted === true`，:88-90）→ `encryptedPlaceholderDoc` 占位 doc。
- 锁定态（`EncryptedNoteError` 零密钥面，:100-106）→ `encryptedPlaceholderDoc` 占位 doc。
- `NotFoundError`（:98-99）→ `index.remove(id)`（既有契约零触）。
- 其余异常 `throw err`（:107-108，零吞）。
- 私有构造器 `encryptedPlaceholderDoc`（:121-125）：meta 经 `encryptedPlaceholderMeta` 单源，Doc 形状与 reindexAll→listAll→toDoc 同构（body='' 零明文分词面）。

**② `src/core/search/search-service.ts` refreshChanged（:170-175）——密文面哨兵先判占位替换**
- `isEncryptedFile(raw)` 哨兵**先判**（parseFull 对密文零触达——「front-matter 缺少 id」异常面在册）→ 占位 doc 替换陈旧明文条目 + `setStamp` 推进至密文 mtime（占位 doc 后续刷新稳定 skip——重复刷新零 churn）。
- 非密文解析失败（损坏文件）仍零行为变化跳过（:181-183）——**D-1 范围外不扩修复面**。
- 文件读取失败独立 try/catch 跳过（:158-164，零行为变化）。
- 此收敛点覆盖**所有进程**（每次 search 均经 `ensureFresh → refreshChanged`）——闭合应用懒刷新面 + MCP 长驻进程内存陈旧面（M2）。

**③ `src/main/ipc-handlers.ts` note:encrypt handler（:1428-1440）——定向索引刷新 best-effort**
- 密文落盘（:1426）+ 会话密钥注册（:1427）后，定向 `await ctx.services.search.reindexDoc(noteId)`（:1437）。
- best-effort 纪律：`try/catch → console.error`（:1436-1440）——**索引失败不回滚已落盘密文**（同 note-service.notifyIndex 先例 :445-452）。
- 检索端 `ensureFresh → refreshChanged` 密文占位面懒兜底（收敛点②）——不变量「加密后搜索索引无陈旧明文条目」于搜索面恒成立。

### 1.3 相邻泄漏面闭合披露（updateEncrypted 再加密编辑路径）

- **发现**（分析期，非运行时错误——设计级泄漏）：原 reindexDoc 在会话密钥在时 upsert **透明解密的明文**（影响 encrypt 写路径 + `updateEncrypted` 再加密编辑路径 note-service.ts:247-271 双泄漏面）。
- **闭合**：`encrypted:true` 分支 → 占位 doc 收敛，**双泄漏面同时闭合**（encrypt 写路径 + updateEncrypted 再加密编辑路径）。
- **爆炸半径**：search-service.reindexDoc 单点（note-service.updateEncrypted 的 notifyIndex → reindexDoc 收敛，**note-service 逻辑零改动**——仅 :407-413 占位 meta 提取重构）。

### 1.4 解密面复核判定 = 自愈充分零改动（在册）

- `selfHealOnDecrypt = true` 在册（取证证据 JSON verdict 自证）。
- **判定**：解密后明文重解析面 `refreshChanged` 自愈——所有搜索路径首经 `ensureFresh → refreshChanged`，mtime stamp 不一致触发重解析 → 真实 doc。取证证据 `afterDecrypt.plaintextRestored = true`（自愈有效实证）。
- **decrypt handler（ipc-handlers.ts:1444+）零改动**——登记「自愈充分零改动判定」。

### 1.5 MCP 面（bin.ts:118 共享索引）零改动理由

- `src/mcp/bin.ts` **零改动**。SearchService 层三收敛点覆盖 MCP 共享索引：
  - refreshChanged 哨兵先判占位替换（收敛点②）覆盖所有进程——每次 search 均经 ensureFresh→refreshChanged。
  - reindexDoc 加密面（收敛点①）覆盖 encrypt handler 定向刷新。
- MCP 长驻进程内存陈旧面（M2：loaded=true，refreshChanged 原对密文 skip）由收敛点②占位替换闭合——**search-service.test.ts 例4 守护验证**（独立 reader 实例共享索引目录，加密后 reader 搜索零明文命中）。
- 披露词族「密文对外部工具与 MCP 不可读。」修复后**为真**（搜索/切换器/MCP 三面零陈旧明文片段）。

### 1.6 取证脚本零触理由 + 陈旧注释登记

- `design/.scratch/rig-forensic-stale.ts` verdict 逻辑**零触改**（最纯验证锚——as-is 复跑翻转 leakConfirmed false）。mkdtemp 临时目录面——真实库 E:\tool\zsk 与 data 绝对零触达。
- **陈旧注释登记**：脚本头部「handler 零 notifyIndex」描述系 rig 轮 artefact（本轮 encrypt handler 已接 reindexDoc 定向刷新）；verdict 逻辑不受影响（leakConfirmed 基于加密后搜索面明文命中判定，非 handler 接线）。在此登记，脚本文件零触（取证锚纯度优先——不复跑即不改）。

### 1.7 单一来源纪律（encryptedPlaceholderMeta，C94 双端同源模式）

- `src/core/note-service.ts:67` `export function encryptedPlaceholderMeta(id: string, updatedAtIso: string): FrontMatter`——标题词族「加密笔记」单一来源。
- `src/core/note-service.ts:407-413` `encryptedPlaceholder` 重构消费 `encryptedPlaceholderMeta`（:413 `const meta = encryptedPlaceholderMeta(id, iso);`）——**零行为变化**（受保护基线 30 例未加密路径零触；listAll 占位面输出全等自证）。
- 收益：listAll 占位面与索引占位面**同源**——标题字面量零双源漂移。

### 1.8 D-1 守护接线（append-only 零弱化）

- **note-service 家族**：`src/core/__tests__/search-service.test.ts:130-251`「D-1 索引陈旧窗口守护」describe——**六例**（不变量「加密后搜索索引无陈旧明文条目」）：
  - 例1（:170）refreshChanged 面（取证不变量同谱）：加密后搜索零命中明文标题/片段，占位「加密笔记」可命中。
  - 例2（:188）reindexDoc 锁定态面（EncryptedNoteError 零密钥分支）。
  - 例3（:198）reindexDoc 会话密钥在面（encrypted:true 透明解密分支——handler encrypt 成功后刷新/updateEncrypted 同谱）。
  - 例4（:213）MCP 长驻进程面（reader 共享索引目录 bin.ts:118——M2 内存陈旧面）。
  - 例5（:228）解密自愈面（selfHealOnDecrypt 保持——rig 在册判定零改动自证）。
  - 例6（:239）持久化索引磁盘面（索引 .idx.json 零明文片段/标题 + 含「加密笔记」）。
  - 上方四 describe 七例（端到端检索/增量跨进程刷新）**零触零改**——append-only。
- **batch5 契约守护家族**：`src/shared/__tests__/batch5-contract-guards.test.ts:267-286`「批 5 iter-5b 契约守护」describe——**it14**（编号从头注实读：it1~it13 十三面消费 + it6 保留位零指派零触 → 新例 = it14）。源码级 readFile + 正则断言（D 档结构断言），七钉：
  - ipc-handlers `await ctx.services.search.reindexDoc(noteId);`
  - search-service `if (isEncryptedFile(raw)) {` / `this.encryptedPlaceholderDoc(` / `err instanceof EncryptedNoteError` / import 行含 `encryptedPlaceholderMeta`
  - note-service `export function encryptedPlaceholderMeta(id: string, updatedAtIso: string): FrontMatter {` + `const meta = encryptedPlaceholderMeta(id, iso);`

---

## 2. OBS-1 归因判别（取消置顶点击路径，time-boxed）

### 2.1 现象（rig 报告 §4 在册）
- 取消置顶（unpin）**点击路径** 3 复现（S13b / 2b-3 / C-6，4.5s 窗口）**未落地** vs **Enter 键盘路径** 1.5s **落地**（pin-probe P-2）。
- 源登记：`CommandPalette.tsx:166-172` 行按钮 onClick 接线。机制未定 → 本轮源码分析判别。

### 2.2 源码分析（① 本批回归排除——证据固化）
- **点击路径**：row = `<button className="palette-row" onClick={() => execute(en)}>`（CommandPalette.tsx:168-172）→ `execute(en)`。
- **Enter 路径**：`onKeyDown → execute(entries[activeIndex])`（:212-215）。
- **收敛点**：两路径汇聚**同一** `execute()`（:144-151）→ `close()` + `action.run()`。`prefs.pin.toggle` 的 `run` 读**运行时** `store.getSnapshot().selected` → `togglePin(id)`（`src/renderer/lib/commands.ts:422-435`）。**无点击专属分支**。
- **iter-1 C122 kbd 徽标变更面**（:163-189）：仅增 `<kbd>` 子元素 + `binding` 计算——onClick/execute/row 接线/button 元素本身**零触**。非回归载体（任务书「优先排查 iter-1 kbd 徽标变更面」→ 排除）。
- **modal-mask close 干扰排除**：`.command-palette` `stopPropagation`（:198）+ `execute` 自调 `close()`——遮罩关闭不干扰行点击。
- **任务书假设逐条核验**：行 onClick vs 按钮 onClick = 单一 button 元素（无分离）；事件冒泡/stopPropagation = .command-palette 保护正确；选择面吞没 = execute(en) 用点击项非 activeIndex（无吞没）；iter-1 kbd 回归 = 仅子元素增量（排除）。

### 2.3 三向判定
- **① 本批回归**：**排除**（点击/Enter 代码同构收敛 + iter-1 kbd 变更仅子元素增量接线零触——点击专属回归不可能存在）。
- **③ 既有产品缺陷**：**排除**（点击路径与实证落地的 Enter 路径代码同构；unpin 逻辑 togglePin/store set/pin-section 重渲染正确；pin-probe P-2 `pinTitleCount 1→0` 单列表 listCount=1 验证落地）。
- **② rig 方法学伪影（观测面伪影）**：**证据支持**——与 pin-probe 自身 H2 假设（split 双载体残影 → `querySelectorAll('.pin-section-title')` 全局命中鬼影面 → pinSectionGone=false 观测伪影非产品缺陷）+ 虚拟列表窗口承载（`ItemList.tsx:778 showPinTitle`，C120）+ rig 点击对重渲染行的时序 confound 一致。

### 2.4 判定结论 + time-box 纪律
- **归因 = ② rig 方法学伪影（观测面伪影）**；① 排除（源码证据固化）；无点击专属产品缺陷。
- **子机制（H2 split 残影 / 虚拟窗口承载 / 点击时序）未逐一复现**——time-box 纪律「归因不明即登记『未定』闭合，不恋战不扩面」。GUI rig 复现需启动 Electron 长驻服务（本轮外科范围外；任务书「可选最小复现」为可选项）。
- **零代码改动**（无产品缺陷——做「修复」即虚构不存在缺陷，违反纪律；C121/C120 面零触——ItemList.tsx:778 仅观测面承载分析，零触）。
- **advisory 登记**（非产品修复面）：rig 轮 pin 消失观测方法学（split/虚拟窗口条件下 `querySelectorAll('.pin-section-title')`）本身不可靠——后续 rig 轮应登记 pane 状态感知 pin 观测面（分屏鬼影 + 虚拟窗口承载消歧）。

---

## 3. 六验证数据项（全义务闭合）

| # | 义务 | 结果 |
|---|---|---|
| 1 | 取证复跑（rig-forensic-stale.ts，mkdtemp 临时目录——真实库零触） | `leakConfirmed = false`（修复前 true）；afterEncrypt `plaintextLeak=false`/`fragmentHits=0`/`titleHits=0`；listAllPlaceholder=`{title:'加密笔记',bodyEmpty:true,encrypted:true}`；`selfHealOnDecrypt=true`；cipherParseFullBehavior="threw: front-matter 缺少 id"。证据：`snapshots/iter-5b/evidence/index-stale-forensic-iter5b.json` |
| 2 | vitest 全量 + tsc --noEmit | **134 文件 / 2307 收集 / 2307 过 / 0 败**（exit 0，12.68s）；baseline 2300 → +7。`tsc --noEmit -p tsconfig.json` exit 0 零诊断（测试件编辑后复跑） |
| 3 | P0 三禁自查（增量纪律） | diff 新增行真 emoji=**0**（PRE 镜像已含 80 处 `→` 箭头=房规基线；77 命中全为箭头/CJK 标点误报）；紫粉渐变=**0**；AI 模板味=不适用（后端/测试逻辑）。NEW=0 ✓ |
| 4 | 快照 diff 自证（pre/ 镜像 vs 当前） | **5 DIFF**（触达面全集：note-service.ts / search-service.ts / search-service.test.ts / ipc-handlers.ts / batch5-contract-guards.test.ts）+ **3 SAME**（受保护零触：note-crypto.ts / src/mcp/bin.ts / note-service.test.ts）。触达面全集自证 = 5 文件 |
| 5 | test-ledger.md iter-5b 行 | 追加（134/2307/2307/0/0 + 备注：baseline +7 = search-service 6 D-1 守护 + batch5 it14；守护钉状态） |
| 6 | 守护钉抽查自报 | bulk-pdf-plan:57 `toHaveLength(45)` ✓ / item-list-lock-badge 接入点数=3（batch5:75 encCount + :77 lockCount `toBe(3)`）✓ / shortcuts 131（shortcuts.test.ts 131 例）✓ / srs 族 3 文件（srs-service/srs-due-hint/srs）✓ / note-service 30 例 ✓ / siyuan 族 192（batch1:72 `toBe(192)` 族级口径 23+43+48+67+11）✓ / tab-state.test.ts 13 例零触 ✓ / batch5 既有 it1~it13（it6 保留位）+ it14 新 = 13 it() 例绿 ✓ |

**受保护基线零弱化**（反作弊五禁：禁删 import / 禁删测试 / 禁弱化断言 / 禁加 any / 禁 tsconfig 弱化 / 禁 skip）：note-service 30 / batch5 家族 / siyuan 192 / shortcuts 131 全 intact。

---

## 4. CHANGELOG 增量建议（ops 轮承载——本轮 version/package.json 零触）

建议 **1 条 Fixed** 入口：

> **Fixed**: 笔记加密后搜索索引陈旧明文条目——加密写路径定向索引刷新（reindexDoc 加密面占位收敛：会话密钥在/锁定态双分支）+ refreshChanged 密文面哨兵先判占位替换，闭合「加密承诺披露窗口」P1 矛盾（披露词族「密文对外部工具与 MCP 不可读。」修复后为真）；解密面自愈充分零改动。依据 OPEN-DECISIONS D-1 裁决「受控变更修复」（iter-5b）；取证 leakConfirmed true→false；不变量「加密后搜索索引无陈旧明文条目」六例守护 + batch5 it14 接线钉。

---

## 5. 触达面登记（file:line 全集 = 快照 diff 5 DIFF 自证）

| 文件 | 触达行 | 机制 |
|---|---|---|
| `src/core/note-service.ts` | :67（encryptedPlaceholderMeta 导出）+ :407-413（encryptedPlaceholder 重构消费） | 占位 meta 单一来源（零行为变化） |
| `src/core/search/search-service.ts` | :6-15（D-1 doc 块）/ :24-25（import）/ :82-113（reindexDoc 加密面）/ :121-125（encryptedPlaceholderDoc）/ :170-175（refreshChanged 密文面） | 三收敛点核心修复 |
| `src/main/ipc-handlers.ts` | :1428-1440（note:encrypt 定向刷新 best-effort） | 收敛点③接线 |
| `src/core/__tests__/search-service.test.ts` | :130-251（D-1 六例守护，append-only） | 不变量守护 |
| `src/shared/__tests__/batch5-contract-guards.test.ts` | :267-286（it14 接线钉，append-only） | 契约守护家族 |

**零触受保护面**（快照 SAME 自证）：`src/core/note-crypto.ts` / `src/mcp/bin.ts` / `src/core/__tests__/note-service.test.ts`。

---

## 6. 约束遵循自证

- **零新增依赖**（9 runtime 红线；version/package.json 零触——bump 归 ops）✓
- **受保护基线零弱化**（反作弊五禁）✓（note-service 30 / batch5 / siyuan 192 / shortcuts 131 intact）
- **真实库 E:\tool\zsk 与 E:\tool\zsk\data（junction→33.3GB）零触达**（取证/测试全 mkdtemp 临时目录面）✓
- **测试零真实网络**（mock/注入端点；回环 127.0.0.1 mock only）✓（本轮新例全本地 fs + 内存密钥库桩，零网络）
- **无 git；不执行任何关机动作** ✓
- **中文写文件一律 Write/Edit 工具** ✓（本文件 + test-ledger 行均 Write/Edit）
- **C121/C120 面零触**（ViewerEditor 分片 / constants 分片常量 / ItemList / list-window 虚拟滚动——C121 ruled KEEP；OBS-1 归因**不落在该面**——ItemList.tsx:778 仅观测面承载分析，零触）✓
- **不前台启动长驻服务**（vitest 一次性运行非长驻）✓
- **不写 DECISION-LOG**（编排者门禁闭合时落册）✓

---

## 7. 遗留 / advisory（非阻塞）

1. **OBS-1 子机制未定**（time-box 闭合）：点击路径产品代码正确（① 排除），观测伪影子机制（H2 split 残影 / 虚拟窗口承载 / 点击时序）未逐一 GUI 复现——登记「未定」闭合。后续 rig 轮若需定论，应启动 pane 状态感知 pin 观测（分屏鬼影消歧），非产品修复面。
2. **取证脚本陈旧注释**（rig-forensic-stale.ts 头部「handler 零 notifyIndex」）：系 rig 轮 artefact，本轮 handler 已接 reindexDoc；verdict 逻辑不受影响。脚本零触（取证锚纯度优先），登记于此供后续轮参考。
3. **CHANGELOG Fixed 入口**（§4）：ops 轮承载——本轮 version/package.json 零触。