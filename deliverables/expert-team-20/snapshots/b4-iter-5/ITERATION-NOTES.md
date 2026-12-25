# 批 4 迭代 5 快照笔记 — C106 笔记加密（note-crypto.ts AES-256-GCM 哨兵信封纯函数 + NoteService 三读写面钩子 + 思源排除三件套 + note:encrypt/note:decrypt 双频道 + NoteKeyStore 会话内存 + note-key-dialog 信号源 + note.encrypt palette 动作 43→44 + overlayOpen 20→21）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官 v0.20.0）Phase 3 施工序 · iter-5（C106 笔记加密——批 4 施工序末迭代）
- 角色：实施代理 ｜ 日期：2026-12-24
- 范围纪律：恰 16 文件（新建 3 + 源码修改 10 + 受控同步 3——足迹口径调和 §4-①）零 stray；零新依赖（9 runtime 红线——package.json mtime 2026-12-23T21:53Z 窗口外实证，node:crypto 内置零依赖）/零推送频道（note 双枚皆 invoke——batch1 推送钉 8 零碰撞自证）/front-matter 零新键（OQ7——Note.encrypted = Note 层运行时派生面零持久化）/note-service 30 + siyuan 族 192 + shortcuts 131 + ipc-contract 59 + batch1 10 零弱化（本轮亲跑全绿实证）/store.ts 零触碰（ADR-003）/note-crypto.test.ts·batch4-guards·ipc-contract·batch1-guards·siyuan 族测试·mcp 三测试只读零触碰（mtime 窗口外实证）/MCP 三文件零触碰（it10 绿守护——密文对外部工具不可读边界经 EncryptedNoteError extends CoreError guard 捕获天然承载）/快照含源文件镜像（iter-1g/iter-2/iter-3/iter-4 教训承接——13 镜像 + 3 新建件登记）。
- 依据：批 4 架构师线 system-design.md §5 C106（L359-446——§5.1 现状锚点/§5.2 密钥管理裁定/§5.3 文件形态与密码学面/§5.4 NoteService 钩子/§5.5 频道与 UI 面/§5.6 思源排除与外部边界/§5.7 EARS 映射/§5.8 明确不做）+ ADR-007 Accepted（会话内存主案 + 哨兵密文格式 + 排除三件套 + 零密钥材料纪律）+ QA 测试契约面（note-crypto.test.ts 10 例移址 core 受控更新对齐版——信封格式重写 + 三分类对齐 + 落位 core 裁定）。
- 回滚锚点：本快照目录 13 镜像源文件施工前状态（SHA256 前 16：note-service 9ac9daa0de43c37f / siyuan-sync-engine b63552510c62a431 / siyuan-sync-planner e4e0b1ee6d8cf3e7 / ipc-handlers 4f866de360c3a360 / preload f8a26c60fdb71d2d / App.tsx 1bba02722a5c5d8c / commands 3fe11a99cf181b45 / shortcut-table 2aa04aa314edbae2 / shortcuts.test 8b4b5007785981f3 / bulk-pdf-plan.test 852a2ee1da4cff33 / ipc 0513359703f5dbea / types 70d8ab9569592beb / batch3-guards 0f598038bd240053——七文件与 iter-4 笔记终态记录逐字全等交叉核验（ipc-handlers/preload/commands/bulk-pdf-plan/ipc/types/batch3-guards）；镜像回环自证 13/13 镜像≠终态（施工真实落点））；note-crypto.ts/note-key-store.ts/note-key-dialog.ts 施工前状态 = 不存在（新建件——回滚 = 删除三文件 + 13 镜像回退 + 三受控钉回退 20/43/91 + batch4-guards 预期红六钉回归）。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮亲跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2200 | **2200** | ✓（2190 iter-4 终态 + 10 note-crypto 收集失败消解） |
| 通过 | 2194 | **2200** | ✓（超越——任务书算术 2184+10=2194 只计 note-crypto 转绿；实测另含 batch4-guards it2/it3/it4/it5/it7/it8 六钉预期红转绿（2184+10+6=2200）——六钉全数 C106 iter-5 面在册预期红，本轮施工闭合即绿，「或更优」条款兑现 §4 登记） |
| 失败 | 0 | **0** | ✓（6→0：六钉全绿；pending 0 零漂移） |
| 测试文件 | 124 | **124（124 passed / 0 failed / 0 收集失败）** | ✓（收集失败 1→0：note-crypto TS2307 消解建件；124 文件全数可收集全数通过） |
| 10 例转绿 | note-crypto 10 | **10/10 全绿**（一次通过零返工——首次目标跑即 10/10，719ms scrypt 实算族） | ✓ |
| batch4-guards 六钉 | it2/it3/it4/it5/it7/it8 转绿 | **12/12 全绿**（六钉全数转绿 + it1/it6/it9/it11/it12 存量绿零回归——只读零触碰） | ✓ |
| overlayOpen 钉 | 20→21 受控 | **21**（shortcuts 131/131 全绿——toBe(20)→toBe(21) 钉碰撞模板第六实例候选 L49 预登记兑现；测试例数零漂移） | ✓ |
| palette 动作计数 | 43→44 受控（D6 顶格） | **44**（bulk-pdf-plan 7/7 全绿——toHaveLength(43)→(44)；测试例数零漂移） | ✓ |
| 频道总数钉 | 91→93 受控（iter-4 交接二次登记） | **93**（batch3-guards 9/9 全绿 + batch4-guards it3 93 钉同源互证；测试例数零漂移） | ✓ |
| typecheck | 1→0（note-crypto TS2307 消解） | **0**（tsc --noEmit -p tsconfig.json 全 src 零错——1→0 兑现） | ✓ |
| 足迹 | 5-6 文件（功能组口径）零 stray | **恰 16 文件**（新建 3 + 源码修改 10 + 受控同步 3——面积级映射调和 §4-①；mtime 窗口 09:23-09:25 核验；窗口外 iter-3/4 终态十文件 SHA 逐字零漂移实证） | ✓（零 stray——偏差登记 §4-①） |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（mtime 2026-12-23T21:53:18Z 窗口外；runtime deps 计数 9 不变——node:crypto 内置能力面 architecture §1.1 在册） | ✓ |
| 零测试面触碰 | note-crypto.test.ts 只读；三钉受控预登记 | note-crypto.test.ts/batch4-guards/ipc-contract/batch1-guards/siyuan 族/mcp 三测试 mtime 窗口外零漂移实证；受控同步 3 文件 = 任务书预登记全数（无实测发现新钉——iter-4 教训②③族零复发） | ✓ |
| 快照 | b4-iter-5 含源文件镜像 | 13 镜像（SHA256 七文件 iter-4 终态逐字交叉核验 + 13/13 回环全等自证）+ 3 新建件登记 + 本笔记（iter-1g/iter-2/iter-3/iter-4 教训承接） | ✓ |
| 桌面推演 | 建议 b4i5-desksim.js | **双脚本 58/58 PASS 0 FAIL**（b4i5-desksim.js 29/29 纯函数密码学面 H1-H11 族建件前执行 + b4i5-hooksim.mts 29/29 钩子行为回环 A/B/C 族建件后兑现——仓外 _scratch-b4 落位零 stray） | ✓ |
| 受保护基线 | 30+192+131+59+10 零弱化 | 亲跑全绿：note-service 30/30 + siyuan 族 192/192（planner 67+convert 43+store 11+client 23+engine 48）+ shortcuts 131/131 + ipc-contract 59/59 + batch1-guards 10/10 | ✓ |

## 1. 文件清单（恰 16 = 新建 3 + 源码修改 10 + 受控同步 3；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | 行数（前→后） | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/core/note-crypto.ts | 新建 | —→168 | 9a41c0b4eb84e5ae | C106 整文件 AES-256-GCM 纯函数面（§5.3 架构师锁定——node:crypto 内置零依赖；QA 落位裁定 core 而非 shared：主进程独占域逻辑，密钥材料永达渲染层 = ADR-007 零密钥材料纪律）：encryptNote(plainContent, passphrase)→{fileContent, salt}（scryptSync(passphrase, randomBytes(16), 32) 派生 + createCipheriv('aes-256-gcm') + getAuthTag + 哨兵信封拼装 `${SENTINEL}\n${base64(salt16‖iv12‖tag16‖ct)}`——行1 明文哨兵 %%kb-enc:v1%% + 行2 单行 base64 零明文 front-matter 泄漏零知识边界）+ decryptNote（哨兵检测 + scrypt 再派生 + createDecipheriv + setAuthTag + final——三分类 NoteCryptoError：版本段先判 ≠1 → unsupported-version / 载荷长度闸 <44 → corrupt / authTag final 失败 → wrong-passphrase（篡改与异口令密码学不可区分披露层合并——测试第 7 例钉死）；零写面失败即止密文零触达半成品纪律）+ isEncryptedFile（首行正则 ^%%kb-enc:v1%%$ 严格 v1 判别 + trim CRLF 容忍——listAll/read/watcher 刷新链零 front-matter 解析依赖；v2 → false 不排除分类披露归解密面）+ 错误族二枚（NoteCryptoError extends CoreError——code 随 kind 映射 wrong-passphrase→VALIDATION 用户可重输面/corrupt·unsupported-version→INTERNAL 数据格式面，toError 映射既有链零特设 + MCP businessErrorResult guard instanceof 同族捕获；EncryptedNoteError extends CoreError reason='locked' code VALIDATION message「笔记已加密，密文对外部工具不可读」EARS 边界披露文案 verbatim——§5.6 MCP isError 词族天然承载）；字节序实算 b4i5-desksim H1 族建件前兑现（'x'→ct1→payload 45→base64 60 字符；空明文→payload 44 空 ct 合法） |
| 2 | src/core/note-service.ts | 修改 | 328→460（+132） | f3eb4165daabc052 | C106 钩子可选依赖三读写面（§5.4——坑 #12 纪律：受保护基线 30 例零弱化）：NoteKeyStore 接口导出（依赖倒置——IndexWriter/NoteHistoryHook 同族惯例；get/set/delete 三方法；生命周期 §5.2 encrypt/unlock=set、decrypt 文件级=delete、退出零出）+ keyStore 私有字段 + setNoteKeyStore 晚注入（setHistoryHook 同序惯例——构造签名零变更全既有构造点零风险）+ read 面钩子 toNoteWithCrypto（read/readWithMtime 双入口共用：isEncryptedFile 哨兵判定恒活跃（纯函数零依赖）→ 命中密钥在 = decryptNote 透明解密（body/front-matter 还原渲染层零感知既有 Note 形态 + encrypted=true 派生标志 additive）；密钥缺（含 keyStore 未注入——MCP 零密钥面天然不可达）= EncryptedNoteError('locked')；未命中 = 既有 toNote 链零变更）+ update 面钩子（mtime 乐观锁既有链零触碰——基准比对先行为加密分支：isEncryptedFile(content) 命中 → updateEncrypted 再加密链（解密当前态 → mergePatch 合并 → 序列化 → encryptNote 再加密 → atomicWrite——编辑透明承载用户无感；历史钩子 content 参数 = 密文态快照忠实副本语义 §5.6 备份含密文零明文泄漏）；密钥缺 = EncryptedNoteError 锁定态零写解锁前置）+ mergePatch 提取重构（update 明文链与 updateEncrypted 共用单一来源——语义零变更纯判定面提取：id/createdAt/type 不可变 + 可变字段覆盖 + 标题非空闸 + tags 清洗 + custom 严写闸 C83 §3.3 原语义逐字承用——30 例行为全等自证面）+ listAll 面钩子（哨兵先判命中 → encryptedPlaceholder 占位 Note：title「加密笔记」占位词族 + encrypted=true + body=''（密文不可检索诚实边界——索引 buildAll/摘要调度器天然零命中面 §5.6）+ createdAt/updatedAt = 文件 mtime 派生 ISO（密文内真时间戳不可读诚实登记）+ id 文件名派生 noteIdFromNoteRel 同源 + type 缺省 'note'（真实类型密文内不可读）——零 front-matter 解析触达；思源排除面数据源 §5.6①）；create 面零加密语义（新笔记 = 明文——加密 = 既有笔记显式动作；再加密拒绝归 handler 原面包闸 §5.4） |
| 3 | src/core/siyuan/siyuan-sync-engine.ts | 修改 | 2186→2199（+13） | d94ed179db9cd9f9 | C106 范围排除供给面（§5.6①——受控增项 siyuan 族 192 零弱化）：scan() listAll 供给面后增 encryptedIds 集合（notes.filter(n => n.encrypted === true)——NoteService listAll 哨兵判别占位面标志来源）+ plannerNotes 过滤面（encryptedIds 空集 = notes 原引用零回归快路径）；PlanInput.notes = plannerNotes + encryptedIds 入上下文（§5.6② S4 范围外删除护栏豁免集供给）；ctx.notes/noteTitles/activeIds 维持全面三重理由：skip 披露标题解析（noteTitles.get 加密 id 可达）+ 身份重建可认领（1.8 标记匹配 activeIds 含加密 id）+ S2 复核天然豁免（activeIds.has → continue——加密笔记零 getBlockAttrs API 调用零 identitiesVerified 误伤）；解密恢复一致性（§5.6③）零代码自然面：store 零触碰记录存续 + 指纹链既有（b4i5-hooksim C 族实算互证） |
| 4 | src/core/siyuan/siyuan-sync-planner.ts | 修改 | 593→625（+32） | e37ec52880da6bf9 | C106 S4 范围外删除护栏（§5.6②——closed 先例 :46-47 同构承载）：PlanInput += encryptedIds?: string[]（可选键缺席 = 空集零回归坑 #12 纪律——192 受保护例未加密夹具零行为变更；字段注释谱系登记 core/note-crypto isEncryptedFile 判别来源——it7 canary 承载面 §4-③）+ planPush 删除候选循环加密豁免闸（activeIds 检查后 closedNotebooks 检查前——加密笔记不算悬挂不触发删除，skip 披露「笔记已加密，已排除出同步范围」词族 :378 同构）+ planPull 双闸（主循环 !note 分支——引擎供给面剔除致 noteById 不可见：加密笔记 skip 词族披露非「本地已删除」误披露 + 未记录文档 noteIdMark 分支——标记指向加密笔记豁免披露边缘面）+ planPull 删除候选零改动自证（!activeIds.has → continue 天然豁免——trash-local 零触发）；it7 canary 扫描面 /note-crypto\|isEncryptedFile/ 命中（PlanInput 字段注释谱系——消费实质 = encryptedIds 集合三闸，§4-③ 口径登记） |
| 5 | src/shared/types.ts | 修改 | 995→1001（+6） | e7bc61102a2ae89e | Note += encrypted?: boolean（§5.4 Note 层运行时派生面——meta(FrontMatter)/body 同级可选键零键增量；零 front-matter 持久化键 OQ7 零触发——整文件密文 front-matter 全数密文内；listAll 占位 + read/update 透明解密面 = true；渲染层列表徽标「已加密」/MCP 序列化面携带 additive；明文笔记 undefined 零回归——只增可选键缺省零回归惯例同款；codec.serialize 只序列化 meta——encrypted 零持久化路径自证） |
| 6 | src/shared/ipc.ts | 修改 | 1089→1135（+46） | c3b23b2a6af14df0 | note 域双频道受控登记（§5.5/§7.1——91→93 批 4 增量后二枚）：IPC.NoteEncrypt='note:encrypt' / IPC.NoteDecrypt='note:decrypt'（note 域段 NoteRelated 后插位——域分组维持；零推送——batch1 推送钉 8 零碰撞；ADR-007 密钥材料主进程会话内存纪律头注）+ 载荷类型二枚（NoteEncryptPayload{noteId, passphrase}——口令一次性输入传输面即弃 + 不可恢复性披露硬闸词族注 + 已加密拒绝/密钥轮换 batch 4+ 登记；NoteDecryptPayload{noteId, passphrase, mode?: 'unlock'\|'decrypt'}——缺省 unlock 文件保持密文/decrypt 文件级落盘 + 幂等面 no-op + 「笔记未加密」词族）+ KbApi.noteEncrypt/noteDecrypt 白名单方法（受理信封 IpcResult<{noteId}>——it4 正则面 /noteEncrypt\s*\(/ 承载）；batch4-guards it5 载荷类型名钉同源（NoteEncryptPayload/NoteDecryptPayload 字面量在位） |
| 7 | src/preload/index.ts | 修改 | 204→209（+5） | 6d225c08bedbeefb | note 域白名单两枚（noteEncrypt/noteDecrypt invoke 转发——srs 域两枚先例同构；ADR-007 头注：passphrase IPC 传输面即弃零渲染层密钥材料；it4 canary /noteEncrypt[\s\S]{0,120}IPC\.NoteEncrypt/ 承载；ipc-contract 通用断言「preload 覆盖全部 IPC 频道」自动入网实证——59/59 全绿零编辑） |
| 8 | src/main/ipc-handlers.ts | 修改 | 1362→1463（+101） | 4c47ad7ee8e01de6 | C106 双频道编排 + 密钥库装配：import 增量（note-crypto 三件 decryptNote/encryptNote/isEncryptedFile + NoteKeyStoreMemory + NoteDecryptPayload/NoteEncryptPayload 类型——字母序位）+ CoreServiceBundle += noteKeys 字段（ADR-007 会话内存主案——永驻 main 进程内存；rebuildVault Object.assign 原地替换自动跟随换库会话密钥零残留）+ createCoreServices 装配（notes 先建 → NoteKeyStoreMemory → setNoteKeyStore 晚注入 setHistoryHook 同序惯例 → return 末位 noteKeys——全既有消费点 Object.assign 流自动纳管零改动）+ 模块级 noteCryptoSafeFs 单例（atomicWrite tmp+rename 纪律——relatedTokenizer/summaryTokenize 单例先例同构；写锁面零使用 §5.2 坑 #7 登记）+ readNoteRawForCrypto helper（vault.assertNoteId UUID 形态闸 + resolveSafe 路径穿越防护 + readFile + NotFoundError 中文信封 requireNoteAbsPath 同源词族——原面包零序列化漂移：整文件加密 = front-matter+body 原始全文密文内；已加密拒绝判别独立于会话密钥在位 §4-⑤）+ IPC.NoteEncrypt handler（VALIDATION：noteId 空/口令空/已加密拒绝「笔记已加密——请先解密或经解密面处理」词族 §5.4 密钥轮换 batch 4+ → encryptNote 原面包加密 → atomicWrite 密文 → noteKeys.set 注册——加密后本会话仍可读会话密钥保留语义 → {noteId}）+ IPC.NoteDecrypt handler（mode 缺省 unlock 判定 → VALIDATION noteId/口令 → 幂等面 unlock 密钥已在 no-op 文件面零触达 ai:cancel 先例族 → 原面包读取 → 明文拒绝「笔记未加密」词族 → decrypt 模式：decryptNote 原子写明文原始字节还原零内容丢失 + noteKeys.delete 注销（失败 NoteCryptoError 三分类抛错零写面半成品纪律）/ unlock 模式：decryptNote authTag 试验（文件保持密文——正文经 note:read 重读透明解密面可达）+ noteKeys.set 注册本会话有效）；it4 canary IPC.NoteEncrypt 注册面承载 |
| 9 | src/main/note-key-store.ts | 新建 | —→40 | c81888bd776dbc54 | NoteKeyStoreMemory 会话密钥库内存实现（ADR-007 会话内存主案——Map<noteId, passphrase> 进程生命周期零磁盘面 §5.2 五理由裁定；NoteKeyStore 接口 core/note-service.ts 依赖倒置 type-only import 零运行时环；渲染层零密钥材料纪律头注——实例永驻 main 内存 + hasKey 类布尔披露面零需要；MCP 零注入 = 零密钥面天然不可达 architecture §1.5；safeStorage 持久化升级路径 batch 4+ ADR 候选登记——userData/enc-keys.json 四纪律同族 ai-key-store 先例；跨 vault 语义：Bundle 重建换库密钥零残留诚实披露） |
| 10 | src/renderer/lib/note-key-dialog.ts | 新建 | —→122 | e0ad1f1a8674e0b1 | C106 密钥对话框模块级信号源（§5.5——clip-dialog.ts 105 行先例同族 C-19 裁定承接：状态直持 + tryClose 层消费 + useSyncExternalStore 消费面；store.ts 零触碰红线延续）：NoteKeyDialogMode 三态（encrypt=口令输入+确认复输+不可恢复性披露硬闸/unlock=口令输入+锁定披露/decrypt=明文落盘确认——组件文案词族注记设计师线定稿）+ 状态四键 {open, mode, busy, noteId} + 七函数面（get/subscribe/use hook/isNoteKeyDialogOpen overlayOpen 名单消费/openNoteKeyDialog 任务锁 no-op/closeNoteKeyDialog busy 不关/setNoteKeyBusy/tryCloseNoteKeyDialog 层消费语义 clipDialog 先例同口径）；NoteKeyDialog.tsx 组件 = 施工轮承载登记（iter-4 ReviewView 组件施工轮承载先例同构——信号源/Esc 层/overlayOpen 项/palette 入口本轮在位，组件/阅读区锁定态/列表徽标渲染面随施工轮） |
| 11 | src/renderer/lib/commands.ts | 修改 | 671→693（+22） | 8312705c7b2e42cf | note.encrypt palette 动作（D6 裁定顶格——设计 §5.5④ 首案「零 palette 动作（低频敏感操作面动作行+自动浮层承载）」vs 任务书 D6 裁定 44 顶格位动作增量：任务书权威承接 §4-⑥；同信号源 lib/note-key-dialog openNoteKeyDialog（OQ9 双入口原则防行为分叉——clip.open 先例同构；阅读区动作行「加密」按钮施工轮承载同信号源双入口）；label「加密笔记」/keywords 六枚['加密','密钥','密文','encrypt','crypto','passphrase']/group 动作/when 有选中守卫（加密前置目标笔记——note.lockToggle 同族）；run = openNoteKeyDialog('encrypt', selected.meta.id)；置 note.lockToggle 后（锁定/加密语义邻位）；头注增量行一枚（批 4 iter-5 43→44 D6 顶格 bulk-pdf-plan 计数守护随批受控更新）；动作块注释五要点（D6 裁定承接/OQ9 双入口/when 守卫/组件施工轮/计数登记） |
| 12 | src/renderer/lib/shortcut-table.ts | 修改 | 432→455（+23） | eb54d53e048c9e89 | C106 Esc 层序四处同步之①②（§5.5 verbatim 插位：importDialog → clipDialog → noteKeyDialog → lightbox 工具对话框族段末新插位）：头注演化链增行一枚（四处同步义务①——插位理由/任务锁纪律/信号源族登记）+ closeTopLayer JSDoc 终态序表注释同步（noteKeyDialog 锁定——clipDialog 之后 lightbox 之前）+ closeTopLayer 实现插位（clipDialog 块后 lightbox 块前——isNoteKeyDialogOpen() → tryCloseNoteKeyDialog() 层消费语义；任务锁 busy 期内部 no-op + 层已消费 renameConfirm 先例同口径；Esc = 取消/关闭零写面语义）+ overlay.close label 增「笔记密钥」词族（网页剪藏/笔记密钥邻位——toContain 断言族全数安全 additive）+ import 增量（isNoteKeyDialogOpen/tryCloseNoteKeyDialog）；四处同步义务④ DESIGN §11 序表摘录 = 编排者侧（本代理零触达） |
| 13 | src/renderer/App.tsx | 修改 | 449→456（+7） | 50a7434afdc7b84d | overlayOpen 名单第 21 项（四处同步义务③——钉碰撞模板第六实例候选 L49 预登记在册）：import isNoteKeyDialogOpen（lib/note-key-dialog——C-19 裁定 clipDialog 同族承接注记；useNoteKeyDialogState 未消费不 import——noUnusedLocals 纪律，组件施工轮承载）+ overlayOpen 表达式 isClipDialogOpen() 后增 isNoteKeyDialogOpen() 项（keydown 时刻 plain 读取零订阅——isClipDialogOpen/isAiReplaceConfirmOpen 同款消费面；模态纪律 clipDialog 同族工具对话框；'||' 计数 19→20 + 1 = 21 钉面承载）；NoteKeyDialog 组件挂载条件渲染 = 施工轮承载（信号源消费面本轮在位） |
| 14 | src/renderer/lib/__tests__/shortcuts.test.ts | 受控同步 | 2014→2014（±0） | bb451e2310dab4e2 | overlayOpen 计数钉 20→21（任务书预登记——钉碰撞模板第六实例候选 L49 在册；设计 §5.5 四处同步义务钉面）：it 标题「20 项（…19→20）」→「21 项（…+ 批 4 iter-5 C106 noteKeyDialog 受控同步 20→21）」+ expect(count).toBe(20)→toBe(21) + 行注释更新（既有 20 项 + noteKeyDialog = 21——第六实例候选 L49 预登记在册；§5.5 四处同步义务③ isNoteKeyDialogOpen() 信号源消费；模态族入名单 clipDialog 同纪律）；块成员断言（renameConfirm/mergeConfirm toContain + 三非模态 not.toContain）零触碰；测试例数零漂移 131/131 |
| 15 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控同步 | 59→59（±0） | 18183b7af7d77e52 | 命令面板动作表计数钉 43→44（D6 裁定顶格义务——第四触发族体例四点最小 diff：describe 标题前插条目 + it 标题 + toHaveLength + 行注释）：describe 标题前插「0.20.0 批 4 iter-5 C106 受控更新 43→44——note.encrypt 笔记加密动作唯一增量（任务书 D6 裁定顶格预登记 + system-design §5.5 入口面；批 4 预算 44 顶格位）」+ it 标题「= 43」→「= 44」（列表增 C106 笔记加密动作）+ toHaveLength(43)→(44) + 行注释更新（C101/C105/C109/C95/C108/C85/C84/C88/C83/C82 先例同纪律——断言仍为精确计数零弱化）；头注历史叙事（0.15.0 批 4 C69 口径）零改写先例同族；测试例数零漂移 7/7 |
| 16 | src/shared/__tests__/batch3-contract-guards.test.ts | 受控同步 | 142→142（±0） | 9102c636eb34af51 | 频道总数钉 91→93（iter-4 交接二次受控登记——笔记 #17 iter-5 交接登记「91→93 二次受控（note 双频道落地时）」兑现；钉碰撞模板批 3 频道总数钉首碰撞实例 + 二次碰撞）：it 标题「89 + 2 = 91（批 4 iter-4…）」→「89 + 4 = 93（批 4 iter-5 C106 二次受控登记——note:encrypt/note:decrypt 笔记双频道增量落地（iter-4 交接登记在册：91→93）…batch4-guards it3 93 终态钉同源互证。历史链：…89 终态 + iter-4 srs 双 = 91；三数（84 基线/+5 增量/89 终态）test-plan §台账在册）」+ expect 消息同步（新增 4 = spec §5 L105-106 批 4 行全量 srs 二枚 iter-4 + note 二枚 iter-5；零新频道裁定 L108 维持；QA 碰撞表补登记候选 + 二次受控登记）+ toBe(91)→toBe(93)；历史链叙事（编排者 2026-12-24 基线勘正/82→83 漏计勘误/双通道核验）全数保留零改写；测试例数零漂移 9/9 |

P0 自检：足迹 16 文件轻量扫描（emoji 代理对区 U+1F300-1FAFF/U+2600-27BF/✓✗☑☐ 字形字面量/紫粉 hex 族 D946EF·F472B6·8B5CF6·7C3AED/cubic-bezier(0.68/sparkle·魔法棒·lorem）——**16 文件全 CLEAN 零命中**（iter-3/iter-4 口径延续；ipc.ts「main ↔ renderer」U+2194 数学箭头 = 施工前镜像同载既有头注零新增——假阳性排除登记延续）。消费者涟漪自证：note-crypto 全 src 消费面 = note-service.ts/ipc-handlers.ts/note-crypto.test.ts 三点（钩子面+编排面+契约面——MCP 三文件零消费 it10 绿守护实证）；NoteKeyStore 接口消费面 = note-key-store.ts/ipc-handlers.ts 二点；isEncryptedFile 消费面 = note-service/ipc-handlers/planner 注释谱系三点；Note.encrypted 消费面 = note-service（三读写面产出）/engine（filter 消费）/types（声明）三点；encrypted 键零 front-matter 持久化路径（codec.serialize 只序列化 meta——OQ7 自证）；tsc 零新错实证（类型流无断点——1→0 消解；noUnusedLocals 零触发——note-key-dialog 导出面豁免 + useNoteKeyDialogState 施工轮消费登记）。

## 2. 设计决策（设计面实读消费 + 裁定登记）

### 2.1 note-crypto core 落位与密码学面（§5.3 + ADR-007 + QA 落位裁定）

- **落位 core 而非 shared**（QA 自主裁定——测试头注 A 清单在册「架构师 §5.3 锁定 core/note-crypto.ts，NoteService 写路径钩子同层 core」）：主进程独占域逻辑——密钥材料永达渲染层违反 ADR-007 零密钥材料纪律（备选否决面「渲染层派生案」同族理由）；shared = 三端同源纯函数域（srs.ts 先例——渲染层消费面），note-crypto 零渲染层消费面（IPC 载荷面 passphrase 字符串——密文操作全 main 侧）；与 core/srs-service 同层 core 服务族体例。
- 哨兵信封格式 verbatim 承载（§5.3 L386-388）：行1 `%%kb-enc:v1%%` 明文哨兵 + 行2 单行 base64(salt16‖iv12‖tag16‖ct)；版本段 v1 单版本（多版本并存零面——版本判别面预留演进 §5.8）；salt 随机存文件头明文非敏感面（§5.2）；scryptSync N=16384 缺省（r=8/p=1 node 内置——施工轮可调登记；实测 25ms 单发——设计「~100ms 级」登记口径裕量内，b4i5-desksim H11c 实算）。
- 三分类 code 映射（§5.3 L392「note-crypto 错误族 → ipc-handlers 映射 IpcResult error code + 中文 message 词族」）：wrong-passphrase→VALIDATION（用户可重输面——「密钥不正确」词族）/corrupt→INTERNAL（「密文数据损坏」词族）/unsupported-version→INTERNAL（「不支持的加密版本」词族）；NoteCryptoError extends CoreError——toError 既有链零特设透传 + MCP businessErrorResult guard instanceof 同族捕获（§5.6 边界披露——MCP 零文件触碰红线与 guard 捕获语义兼得的关键设计点）。
- 篡改 vs 异口令密码学不可区分（测试第 7 例契约）：载荷 tag 段改字节 → authTag final 失败 → wrong-passphrase 同类归披露（登记：无 key 不可判别篡改 vs 异口令——披露层合并）。
- isEncryptedFile 严格 v1 判别（测试第 10 例契约）：版本段 ≠ v1 → false（不支持版本不排除——分类披露归解密面 unsupported-version；排除面只认受支持格式——语义分立诚实登记）。

### 2.2 NoteService 钩子架构（§5.4 坑 #12 纪律 + 依赖倒置体例）

- **setter 注入而非构造可选参**：setNoteKeyStore 晚注入——setIndexWriter/setHistoryHook 同文件同序惯例（构造签名零变更 = 全既有构造点零风险：fixtures.ts createTestEnv/mcp bin.ts/测试夹具——30 受保护例构造面零触碰）；「构造可选依赖」语义（§5.4 原文）由 setter 缺省 null 承载（键缺失 = 现状零回归）。
- **哨兵判别恒活跃 vs 密钥能力面分立**：isEncryptedFile 纯函数判定不依赖 keyStore 注入（未注入时加密文件 read/update = EncryptedNoteError('locked')——MCP 进程零注入天然承载 §5.6「MCP 进程 NoteService 零密钥面 → read EncryptedNoteError → guard 捕获 → isError」全链零特设）；listAll 占位面零密钥依赖（占位不解密——性能面：listAll 全量读取零 scrypt 逐篇成本）。
- **read 面 encrypted=true 派生标志裁定**：透明解密成功仍携带 encrypted=true（运行时派生真相——文件即密文；渲染层徽标/解密入口施工轮消费面 additive；「渲染层零感知既有 Note 形态」= meta/body 形状兼容既有消费链零改动，可选键零回归）。
- **mergePatch 提取重构**：update 明文链与 updateEncrypted 再加密链共用单一合并判定面（语义零变更纯提取——id/createdAt/type 不可变 + 标题非空闸 + tags 清洗 + custom 严写闸原语义逐字承用；30 受保护例行为全等自证面——本轮亲跑 30/30 绿实证）。
- 历史钩子密文态语义：onBeforeOverwrite content 参数 = 磁盘当前密文（快照忠实副本——§5.6「备份含密文零明文泄漏」同构；history restore 边缘面 §4-⑧ 登记）。

### 2.3 handler 原面包编排裁定（§5.5 偏差登记 §4-⑤）

- **readNoteRawForCrypto 原面包读取**（vault.assertNoteId + resolveSafe + readFile + NotFoundError 同源词族）而非设计原文「read 明文面（note-service read 既有链）」二理由：①会话密钥在位时 note-service read 透明解密——已加密拒绝闸（「笔记已加密——请先解密或经解密面处理」）会被绕过（设计 §5.4 再加密拒绝语义要求判别独立于密钥在位）；②codec.serialize(meta, body) 往返存在序列化漂移风险（外部创建笔记格式边缘）——原面包 = 整文件加密零漂移（front-matter+body 原始全文密文内——§5.3 零明文元数据泄漏语义最稳满足）。NotFoundError/ValidationError 词族与 note-service 链同源（requireNoteAbsPath 同构）。
- note:decrypt 编排：幂等面 unlock 密钥已在 = no-op（ai:cancel 先例族——文件面零触达）；unlock/decrypt 两模式明文笔记均拒绝「笔记未加密」（设计原文仅列 decrypt 模式——unlock 以密文面为前提同闸承载，登记 §4-⑦）；decrypt 模式失败零写面（decryptNote 抛错先于 atomicWrite——密文零触达半成品纪律 §5.3）。
- noteCryptoSafeFs 模块单例（atomicWrite 纪律消费——写锁面零使用：加密/解密单发低频面 + note:encrypt 原面包闸 + mtime 链天然收敛并发面）。

### 2.4 思源排除三件套（§5.6——受控增项 192 零弱化）

- **供给面过滤 + encryptedIds 上下文**（设计①② verbatim）：engine scan() encryptedIds 集合 + plannerNotes 过滤（空集快路径原引用零回归）；PlanInput.encryptedIds 可选键（坑 #12——缺席 = 空集零回归，192 受保护例零行为变更自证：planner 67/67 + engine 48/48 本轮亲跑全绿）。
- **三闸插位**：planPush 删除候选循环（activeIds 后 closedNotebooks 前——加密闸先于关闭闸：本地加密态为笔记级更特异语义）+ planPull 主循环 !note 分支（引擎过滤致 noteById 不可见——skip 词族披露非「本地已删除」误披露）+ planPull noteIdMark 分支（标记指向加密笔记豁免——记录关联丢失边缘面披露一致性）。planPull 删除候选循环零改动（!activeIds.has → continue 天然豁免——trash-local 零触发）。
- **ctx.notes/noteTitles/activeIds 维持全面三重理由**（§1 文件清单 #3 承载）：skip 披露标题解析 + 身份重建可认领 + S2 复核天然豁免（零 getBlockAttrs 冗余 API 调用）。
- **记录零删除完整性（设计③）零代码兑现**：store 零触碰（siyuan-sync-store.ts mtime 窗口外实证）——加密期 docId↔noteId 映射存续；解密恢复一致性 = 原始字节还原 → noteFingerprint 七字段与记录 syncedHash 全等 → 下次同步 skip 零误推送（自然面——b4i5-hooksim C 族 2 断言实算互证：往返指纹恒等零内容漂移）。
- **两「加密」语义分立诚实登记**（§5.6 在册）：思源侧笔记本加密（PlanNotebook.encrypted——引擎不读取既有语义零触碰）vs 本地笔记加密（新面——范围排除）；engine notebooks 组装 encrypted 字段透传零改动。

### 2.5 密钥库落位与渲染层信号源

- **CoreServiceBundle.noteKeys 而非 AppContext**（aiKeys AppContext 先例对比裁定）：Bundle 随 kbRoot 切换重建（rebuildVault Object.assign 原地替换——新库新空密钥库换库会话密钥零残留自动跟随）；AppContext 面则进程生命周期跨库残留陈旧条目（无害但语义浑浊）；createCoreServices 单点装配注入 NoteService（setNoteKeyStore）+ return 末位 additive——main/index.ts 零触碰（Object.assign 流自动纳管）。
- **note-key-dialog 信号源 C-19 承接**（clip-dialog 105 行先例逐字同构——状态直持 open/mode/busy/noteId 四键 + 七函数面；store.ts 零触碰红线）；busy 任务锁 = 密钥处理中不关（importDialog/clipDialog 锁定族先例）；层序插位 clipDialog 后 lightbox 前（§5.5 verbatim——工具对话框族段末新插位）。
- **四处同步义务承载**：①shortcut-table 头注演化链 + 序表注释②closeTopLayer 实现插位③App.tsx overlayOpen isNoteKeyDialogOpen() 项④DESIGN §11 编排者侧（本代理零触达——deliverables 禁触面纪律延续）。

### 2.6 palette note.encrypt D6 裁定顶格（任务书权威承接）

- 设计 §5.5④ 首案「零 palette 动作（低频敏感操作面——动作行+自动浮层承载；§6.7 预算盘点登记）」vs 任务书「note.encrypt palette 动作 43→44 受控（D6 裁定顶格）」——**任务书权威承接**（编排者 D6 裁定在册；批 4 预算盘点「view.weekly(42)+view.review(43)+view.split(C99 iter-2 延期 44)→44 顶格」——44 位本为 C99 view.split 延期候选，D6 裁定归 note.encrypt 本轮消费，view.split 延期状态延续登记 §5 交接）。
- when 守卫 = 有选中（加密前置目标笔记——note.lockToggle/note.attributes 同族）；run 双防御（when 外快照再检——面板打开至点击窗口期 selected 清空防御）。

## 3. 测试转绿证据 + 受控同步登记（当轮亲跑）

### 3.1 转绿面（目标跑一次通过零返工）

- **note-crypto.test.ts 10/10**（收集失败消解——TS2307 零；719ms 实算族：往返四样本含 50KB 长文/字节序形状钉 45+60/双随机/明文零泄漏/scrypt 容错四口令/三分类四例/哨兵判别五例）；
- **batch4-contract-guards 12/12**（六钉预期红全转绿：it2 note 双频道线名/it3 频道总数 93/it4 KbApi 四方法+preload+handlers 接线/it5 载荷类型面/it7 思源排除 canary（planner 注释谱系+encryptedIds 消费 §4-③）/it8 NoteService 钩子 canary（note-crypto import+encryptNote+isEncryptedFile 三面命中）；it1/it6/it9/it11/it12 存量绿零回归——零触碰实证）；
- **受控三钉全绿**：shortcuts 131/131（overlayOpen 21 项——第六实例候选兑现）+ bulk-pdf-plan 7/7（44 动作——D6 顶格）+ batch3-guards 9/9（93 频道——二次受控登记）。

### 3.2 受保护基线回归（零弱化亲跑实证）

note-service 30/30（钩子加性挂载未加密路径零变更）+ siyuan 族 192/192（planner 67 + convert 43 + store 11 + client 23 + engine 48——供给面过滤未加密夹具零行为变更）+ shortcuts 131/131 + ipc-contract 59/59（通用断言自动入网 note 双频道——preload/handlers/main 三覆盖实证）+ batch1-guards 10/10（推送钉 8 零碰撞——note 双枚皆 invoke）。

### 3.3 台账全量（2026-12-24 09:26 当轮亲跑）

vitest 全量 --reporter=json：**124 文件 / 2200 收集 / 2200 通过 / 0 失败 / 0 pending**（守恒：2190 iter-4 终态 + 10 note-crypto = 2200 收集；2184 + 6 六钉转绿 + 10 新绿 = 2200 通过——任务书 2194 算术未计六钉转绿，「或更优」条款兑现）；tsc --noEmit -p tsconfig.json：**0 错**（1→0——note-crypto TS2307 消解）。JSON 落仓外 _scratch-b4/b4i5-vitest.json（相对路径 stray 教训延续）。

### 3.4 桌面推演双脚本（仓外 _scratch-b4 落位零 stray）

- **b4i5-desksim.js 29/29 PASS 0 FAIL**（建件前执行纪律——H1 信封字节序 H2 往返四样本 H3 双随机 H4 异口令 H5 篡改 tag H6 长度闸 H7 版本段 H8 口令容错含空串 H9 哨兵判别含 CRLF H10 空明文 GCM 边界 H11 零泄漏+scrypt 25ms 实测量级）；
- **b4i5-hooksim.mts 29/29 PASS 0 FAIL**（建件后钩子行为回环——A 族 19 断言：A1 明文零回归/A2 read 透明解密四例/A3 readWithMtime/A4 update 再加密三例（文件仍密文+解密含更新内容）/A5 listAll 占位四例/A6 锁定态四例（read+update EncryptedNoteError+占位不变+零写面）/A7 错密钥 wrong-passphrase/A8 重注册恢复/A9 明文混排零回归；B 族 7 断言：B1 push 零 delete-remote+skip 词族+零删除计数/B2 encryptedIds 缺席对照 delete-remote 照常（坑 #12 零回归）/B3 pull skip 词族+零 update·trash-local/B4 pull 远端已删零 trash-local；C 族 2 断言：解密恢复指纹可复算+往返指纹恒等——§5.6③ skip 零误推送自然面实算互证）。tsx 直跑（.mts ESM——CJS top-level await 坑一轮自纠登记 §4-⑨）。

## 4. 踩坑记录 / 偏差登记 / 可复用经验

- **① 足迹口径调和**：任务书「足迹预期 5-6 文件」为功能组口径（note-crypto+NoteService 钩子+思源排除+IPC 接线+palette+App.tsx 六组）；实际 16 文件 = 新建 3（note-crypto/note-key-store/note-key-dialog）+ 源码修改 10（note-service/engine/planner/types/ipc/preload/handlers/commands/shortcut-table/App）+ 受控同步 3——IPC 接线一组即 4 文件（ipc/types/preload/handlers），四处同步义务①②（shortcut-table）与依赖倒置实现面（note-key-store）/信号源面（note-key-dialog）为设计明文承载件；**零 stray 严格闸兑现**（mtime 窗口 09:23-09:25 恰 16 文件；窗口外 iter-3/4 终态十文件 SHA 逐字零漂移 + package.json/store.ts/README/mcp 族零出现）。iter-4「恰 17 文件（源码 12+受控 5）」同族面积级映射先例。
- **② 零实测发现新钉**（iter-4 教训②③族零复发）：施工前全仓 grep toBe(N)/toHaveLength(N)/Object.keys(IPC).length 钉清单三族扫描（IPC.length 钉 = batch3 L87 + batch4 L108 二枚在册；toHaveLength(43) = bulk-pdf L57 一枚；overlayOpen toBe(20) = shortcuts L1145 一枚）——受控同步恰三枚 = 任务书预登记全数，无漏登无超登。
- **③ it7 canary 满足口径登记**（诚实披露）：canary 正则 /note-crypto|isEncryptedFile/ 扫描 planner+manager 二文件——本实现判别消费单点 = NoteService.listAll 占位面（isEncryptedFile 调用处），planner/manager 侧承载 = PlanInput.encryptedIds 集合三闸实消费（push 删除候选/pull 主循环/pull 标记分支）+ planner 字段注释谱系引用（「引擎 listAll 供给面哨兵判别（core/note-crypto isEncryptedFile）加密行占位面聚合」——canary 命中面）。设计 §5.6 架构（engine 过滤 + encryptedIds 入 planner 上下文）下判别函数本体零 planner 侧真实调用点（planner 纯函数零 IO 无文件内容面）——canary 语义「排除链接线在位」经谱系引用+集合消费承载，行为回环 = b4i5-hooksim B 族 7 断言 + rig/e2e（test-plan §7.1 口径延续）。
- **④ MCP 边界部分满足登记**：get_note isError ✓（EncryptedNoteError extends CoreError——businessErrorResult guard 捕获零特设，「操作失败（VALIDATION）：笔记已加密，密文对外部工具不可读」）/ list_notes 占位 title「加密笔记」✓ 但 toSummary encrypted 标志未携带（MCP 三文件零触碰红线——it10 绿守护 + 任务书足迹面；Note.encrypted → MCP NoteSummary 投影增补 = batch 4+ 登记）/ search_knowledge 零命中 ✓ 自然面（占位 body=''）/ 隔离边界天然不可达 ✓（MCP bin.ts NoteService 零密钥注入实证——mcp 族测试全绿零触碰）。
- **⑤ handler 原面包偏差**（§2.3 承载）：设计原文「read 明文面（note-service read 既有链）」vs 实现 readNoteRawForCrypto——再加密拒绝独立于密钥在位 + 零序列化漂移二理由；词族/信封/纪律全同源。
- **⑥ D6 顶格 vs 设计零 palette**（§2.6 承载）：任务书权威承接；view.split(44 延期候选) 位让渡登记。
- **⑦ unlock 模式明文拒绝扩展**：设计原文 VALIDATION 仅列「明文笔记 decrypt 模式拒绝」——实现 unlock/decrypt 两模式同闸（unlock 以密文面为前提语义一致；「笔记未加密」词族统一）。
- **⑧ 边缘面登记**（零代码承载诚实披露）：listTrash/restore 加密行 = parse 降级现状（三读写面范围纪律——回收站面 batch 4+ 登记）；bulk 打标/ tag 治理加密笔记 = update 面 EncryptedNoteError 单品失败（诚实面——解锁前置）；history restore 加密笔记边缘（快照密文忠实副本——解锁态可经 update 链再加密）；NoteKeyDialog 组件/阅读区锁定态/ItemList「已加密」徽标 = 施工轮承载（iter-4 ReviewView 先例同构——信号源/频道/palette 入口/信号源消费面本轮在位）。
- **⑨ tsx CJS top-level await 坑**（一轮自纠）：scratch 脚本 .ts 落仓外无 package.json type:module 语境 → tsx CJS 输出 format top-level await 23 错——改 .mts ESM 后缀一轮兑现（仓外 scratch 工具链坑，项目仓零涉）。
- **可复用经验**：错误族 extends CoreError 是「MCP guard 捕获 + IPC toError 映射 + core 抛出」三点零特设兼得的锚点设计（EncryptedNoteError/NoteCryptoError 二例实证）；可选键条件增纪律（坑 #12）在 PlanInput/Note.encrypted/KbApi 三面同构零回归自证；原面包编排（raw read + 哨兵闸）较服务链编排（read + serialize）在「内容保真 + 状态判别独立」二面稳胜——加密类特性通用先例；setter 晚注入 vs 构造可选参 = 既有构造点零风险面的体例选择依据。
- **iter-5 后批 4 状态**：五特性全交付（C100 iter-1/C102 iter-1g/C101 iter-3/C105 iter-4/C106 iter-5）+ C99 split 设计面 iter-2 落地（prefs bump 4 在册）——批 4 施工序收官；rig Phase 4 走查面 + 收敛轮候选（P2 七项 §6.2）+ view.split(44 位) + MCP encrypted 投影/回收站加密面/密钥持久化 safeStorage ADR 候选 = 批 4+ 登记族。

## 5. RoleVerdict

**PASS**——阻塞项清单：零。

- 核心交付七项全数兑现：①note-crypto.ts core 落位（10/10 转绿一次通过）②note 双频道 IPC 接线（ipc/preload/handlers 三件——it2/it4/it5 钉绿）③NoteService 钩子三读写面（it8 canary + 30 例零弱化 + hooksim A 族 19 断言）④思源排除三件套（engine 过滤+planner 护栏+store 零触碰——it7 canary + 192 例零弱化 + hooksim B/C 族 9 断言）⑤overlayOpen 20→21 四处同步（第六实例候选兑现——shortcuts 131 全绿）⑥note.encrypt palette 动作 43→44（D6 顶格——bulk-pdf 7/7 全绿）⑦batch3 频道总数钉 91→93（iter-4 交接二次受控登记兑现——batch3 9/9 + batch4 it3 互证）。
- 台账目标兑现或超越：2200 收集/2200 过/0 败（任务书 2194 算术未计六钉转绿——「或更优」）+ tsc 1→0；安全红线三闸全守（密钥材料永驻 main 内存——渲染层零密钥面；MCP 零密钥面不可达——零注入实证；isError 边界披露文案 verbatim——guard 捕获承载）。
- 快照回滚锚点齐套（13 镜像源文件 + SHA256 七文件 iter-4 终态交叉核验 + 回环自证 + 三新建件回滚指引）；桌面推演双脚本 58/58；P0 质量闸 16 文件全 CLEAN。

## 6. 交接登记（批 4+ 候选族）

1. NoteKeyDialog.tsx 组件 + ViewerEditor 阅读区锁定态（EncryptedError 路由解锁浮层）+ ItemList badge-lock「已加密」徽标 + MarkdownEditor 密文锁定态只读呈现 = 施工轮承载（信号源/频道/词族面本轮在位——§5.5 入口面①②③设计原文）。
2. view.split palette 动作（44 顶格位 D6 让渡——C99 iter-2 延期状态延续；批 4+ 议题）。
3. MCP NoteSummary encrypted 标志投影增补（§4-④）+ 回收站/还原加密面（§4-⑧）+ 历史链加密边缘测试例。
4. safeStorage per-note 密钥持久化（免重输升级路径——ADR 候选 §5.2 理由五；userData/enc-keys.json 四纪律同族）。
5. 密钥轮换面（再加密拒绝的解除——batch 4+ 登记 §5.4）+ scrypt 异步化（N 参数施工轮可调 §5.2）。
6. rig Phase 4 走查面（C106 视觉/UX 核验）+ P2 收敛轮清单（§6.2 议题②在册）+ 思源排除行为回环 rig/e2e 例（test-plan §7.1）。