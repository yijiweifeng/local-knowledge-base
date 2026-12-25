# 迭代 2 快照笔记 — C91 定时备份与保留策略

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 1（v0.17.0）施工序第 2 迭代
- 角色：后端工程师 贝洛奇 + 前端工程师 贾思敏（双角色串行，MVP 开发专家团）｜ 日期：2026-12-23
- 范围纪律：本迭代只做 C91 + 授权基础设施修正（vitest.config.ts）；C83/C88/C92 实现面、store.ts、topbar、C110 产物（Icon.tsx/icon-paths.ts 17 名表/global.css 既有规则）零触达；package.json 零改动（版本 0.16.4 保持）。
- 依据：spec.md §2 批1②/§6 存储清单（config backup 段含 dir? 键）/§9 C91 EARS/§10/§11 + system-design §2（Schema 终稿/四约束/三道门/保留淘汰/失败六类/lastBackupAt 联动/设置面零新增频道）+ DESIGN.md §2（五行结构/开关联动/状态五态/文案口径/搜索兼容）+ test-plan §5 转绿责任表/§6 反作弊门 + ADR-001（零依赖路线）。

## 0. 授权基础设施修正（第一件事，先做先验）

**vitest.config.ts（新建，34 行）**：仓库此前无 vitest 配置，npm test 跑纯默认配置，deliverables 快照区 iter-1 tokens.test.ts 副本被误收集（修正前实测 103 文件/1877 例）。修正 = 新建根级 vitest.config.ts，test.exclude 全量重列 vitest 2.1 默认排除项（显式配置覆盖默认值）+ 追加 deliverables/out/dist-mcp 三区。修正后复跑实测 **102 文件/1864 例/34 失败/4 收集失败套件（82 例）——与编排者 2026-12-23 勘察基线精确一致**（先验通过后才开工）。

## 1. 文件清单（18 = 新增 2 + 修改 16；git 缺失，回滚锚点=本快照目录）

| # | 相对路径 | 类型 | 变更要点 |
|---|---|---|---|
| 1 | vitest.config.ts | 新增（34 行） | 收集边界修正（§0）：默认排除项全量重列 + deliverables/out/dist-mcp 追加；文件头注释登记修正缘由与日期 |
| 2 | src/shared/types.ts | 修改 | AppConfig 第十一段 backup?: BackupScheduleConfig（可选段零键增量口径注释）；新增 BackupScheduleConfig 接口（enabled/frequency/retention/dir 四键全可选，Schema 注释逐键挂 system-design §2.1 契约出处） |
| 3 | src/shared/ipc.ts | 修改 | ConfigPatch 增 backup?: Partial&lt;BackupScheduleConfig&gt;（templates 段同款字段级合并语义注释）；import 面 +BackupScheduleConfig |
| 4 | src/main/config-store.ts | 修改 | ① normalizeConfig backup 段字段级宽容归一（enabled 严格布尔/frequency 值域/retention 整数 1-99/dir trim 非空；非法字段省略键不连累同段其余字段；空段/全非法/非对象整段省略——window/templates 同款纪律；显式类型标注防字面量 widening）② mergeConfigPatch backup 段字段级合并（templates 先例；两侧均无 → 键省略不落空对象）③ writeConfig backup 段未知子键再合并（mcp/siyuan 同款纪律，版本升降级不丢设置） |
| 5 | src/main/backup-scheduler.ts | 新增（407 行/代码 292 行 ≤300） | BackupScheduler 调度器（§2.2 截止时刻制 daily 日界/weekly 周一周界；30s tick + 注册即首查；三道门 + 周期键去重披露；失败周期键集同周期不重试下次计划重试；dir 库外执行期复核 isBackupDirValid 单一来源导出；保留 N 代滚动淘汰命名式匹配 + manifest 身份门禁 + 字典序保留最近 N；失败六类分类 classifyBackupFailure；自动来源 = message「自动备份」前缀零载荷字段变更；deps 全注入时钟可测） |
| 6 | src/main/ipc-handlers.ts | 修改 | validateBackupPatch 保存期校验闸（validateSiyuanPatch 先例同族：值域/dir 绝对路径库外第一闸/enabled=true 组合规则——中文 ValidationError；dir 判定与调度器共用 isBackupDirValid 单一来源）+ ConfigSet 接线一行（先于 mergeConfigPatch） |
| 7 | src/main/index.ts | 修改 | BackupScheduler 装配（deps 闭包：getConfig 最新已存值/getServices 当前服务容器访问器——rebuildVault 后不持陈旧引用/prefs 端口同步切片 getData().lastBackupAt 单一事实源/isWriteTaskBusy 三管理器聚合可选链/broadcast 复用 broadcastBackupProgress）；whenReady 尾部 start()（注册即首查补齐）；before-quit stop()（定时器与 MCP 回收同址先例） |
| 8 | src/core/backup-service.ts | 修改（加量） | isBusy() 只读查询面（单任务锁 busy 同源；design §2.2 契约镜像注「Phase 3 增量」授权项；备份本体零触碰——C06 产物逻辑/白名单/manifest/lastBackupAt 记录零改动） |
| 9 | src/main/bulk-manager.ts | 修改（加量） | isBusy() 只读查询面（current 单任务占用同源——门2 判定） |
| 10 | src/main/siyuan-sync-manager.ts | 修改（加量） | isBusy() 只读查询面（active 占用同源，waiting-confirm 保持占用同口径——门2 判定） |
| 11 | src/core/import-service.ts | 修改（加量） | isBusy() 只读查询面（busy 单任务锁同源——门2 判定） |
| 12 | src/renderer/lib/settings-search.ts | 修改 | SETTINGS_ROWS +4 行（backup-enabled 定时备份/backup-frequency 备份频率/backup-retention 保留代数/backup-dir 备份目录，section=备份）；storage-last-backup 分区归属 存储体检→备份 迁移（行序 = 渲染序：备份分区居 storage-orphans 后、client-example 前，最近备份行居分区末——DESIGN §2.1 键序终稿） |
| 13 | src/renderer/components/SettingsDialog.tsx | 修改 | 「备份」分区（settings-divider + sidebar-title 同族零新样式）五行：backup-enabled checkbox（开关关闭时频率/保留/目录三行 disabled 联动）/backup-frequency radio-group 每日·每周/backup-retention number 输入（min=1 max=99，非法近场 form-hint-error + 值回落，空值静默回落）/backup-dir form-inline readOnly +「选择…」（kb-root 行同族；dialog:chooseDir 既有频道；取消不写入；校验拒绝近场披露）/storage-last-backup 迁移行展示联动零改动；commitBackup 走 kb.setConfig 既有链路（变更即持久化基线）；开启时 frequency 缺键随启写入建议默认 daily（DESIGN §2.1 设计侧建议值）；全 form-row/radio-group/editor-input/btn/form-hint 既有族零新样式类 |
| 14 | src/renderer/lib/backup-status.ts | 修改（加量） | autoBackupStatus 纯函数（message 来源标记判别：含「自动备份」或目录失格文案 → {kind,text}；失败/不可用 → error 余 info；手动备份消息与逐条进度零镜像）——零 store 零 DOM 依赖纪律沿用 |
| 15 | src/renderer/App.tsx | 修改 | onBackupProgress App 级常驻订阅（onBulkProgress/onVideoProgress 同款先例）→ autoBackupStatus 命中落一次性 statusMessage（StatusBar 5s 自清既有机制）——EARS「经状态栏披露成败」渲染端点；零新 store 字段 |
| 16 | src/main/__tests__/backup-scheduler.test.ts | 修改（QA 文件·最小类型标注修正） | L113 prefsStub 声明 get 类型收敛为联合（ReturnType&lt;typeof vi.fn&gt; \| 普通方法签名）——TS2740 Mock&lt;Procedure&gt; 噪声（任务书授权项）；断言语义与运行时行为零改动 |
| 17 | src/renderer/lib/__tests__/settings-search.test.ts | 修改（既有断言随批同步） | 行数钉死 23→27、分区名清单八→九（+备份）——DESIGN §2.8「随批更新」+ 附录 B-4 授权；精确计数守护语义不变（仅值同步至新契约）；「备份」query 混合命中用例零改动自然通过 |
| 18 | src/renderer/components/__tests__/settings-dialog.test.ts | 修改（既有断言随批同步） | ids 清单 +4（备份分区行）+ 标题 23→27 行；分隔线计数 6→7（C91 备份分区一处）+ sectionVisible('备份') 断言追加（强化）——DESIGN §2.8/附录 B-4 授权；逐 id show() 接线与精确计数守护语义不变 |

## 2. 测试与 typecheck 实测计数（2026-12-23 当轮实跑；非记忆值）

全量 `npm test`（终态代码复跑两次确认一致，vitest ^2.1.9，9.3s）：

| 项 | 修正前（默认配置） | 修正后基线复验 | 迭代 2 终态 |
|---|---|---|---|
| 测试文件 | 103（快照副本误收集） | **102** | 102（96 过 + 6 失败 = 3 红文件 + 3 收集失败套件） |
| 用例总数 | 1877 | **1864** | **1888**（= 1864 + backup-scheduler 24 入集） |
| 通过 | — | 1830 | **1864**（= 1830 + 34 转绿） |
| 失败 | — | 34 | **24**（frontmatter-custom 18 / batch1-contract-guards 4 / mcp-custom-attrs 2——全部非本迭代预期红） |
| 收集失败套件 | — | 4（82 例） | **3（58 例：related-notes 20 / summary 24 / summary-service 14）** |

本迭代责任文件（test-plan §5 转绿责任 = backup-schedule-config 10 红 + backup-scheduler 收集失败 24 例）：

| 文件 | 结果 |
|---|---|
| src/main/__tests__/backup-schedule-config.test.ts | **13/13 全绿**（3 绿守护保持 + 10 红全部转绿：零键增量/四键逐字段/enabled 严格布尔/frequency 值域/retention N≥1+上界 99/dir trim/段空整体省略/磁盘往返/未知子键保留/mergeConfigPatch ×3/validateBackupPatch 源码级接线守护） |
| src/main/__tests__/backup-scheduler.test.ts | **24/24 全绿**（收集失败 → 全数入集转绿：截止时刻制判定 ×5/生命周期 ×2/三道门 ×6/失败分类与重试 ×5/保留淘汰 ×4/错误族依赖 ×2） |

受保护基线（batch1-contract-guards 6 绿守护 + 实跑核验）：note-service 30 / bulk-service 31 / siyuan 族 192（23+43+48+67+11）/ history-service 24 / draft-guard 8 / tokens 13 —— **全绿零弱化**；推送频道 7 条不变断言绿（调度器零 webContents.send——经注入 broadcast）；FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=2 常量守护绿。

`npm run typecheck`（tsc --noEmit，终态复跑）：**15 错误**（基线 17 − backup-scheduler 2：TS2307 模块已建 + TS2740 标注修正；剩余 15 全部位于 4 个批 1 QA 红相位测试文件——frontmatter-custom 1 / summary-service 5 / related-notes 6 / summary 3，TS2307/TS2305/TS7006 未建模块族噪声）。**本迭代改动/新增文件零错误，零新增类型错误**；未以删 import/删测试/加 any 方式消除噪声（反作弊门第 1/2 类守纪）。

## 3. 偏差与勘误登记

1. **保留淘汰删除用 rmSync（设计文本 fsp.rm）**：§2.3 设计文本写 fsp.rm(dir, {recursive:true})，实现取 rmSync 同步删除——理由：QA 测试以 fake timers 冲刷窗断言淘汰落地（异步 IO 完成时机不保证在窗内，同步删除确定性成立）+ 门3/淘汰均为有界目录操作（设计「IO 有界」口径）。代价如实登记：超大产物树同步删除会短时阻塞主进程（仅自动备份成功终态且 retention 启用时发生）；若实测反馈差，升级路径 = 异步分批删除（需同步重议测试窗口径，另批评估）。
2. **门3 快照文件名 ts 宽提取**：QA 测试 seedHistorySnapshot 的 snapStamp 产出逐段连字符变体（yyyyMMdd-HH-mm-ss-SSS），其文件头注释称「history-service ENTRY_RE 同口径」但实现分隔符与 tsStamp 产物（yyyyMMdd-HHmmss-SSS）有差异（测试文件自身口径瑕疵，如实登记不改动测试）。实现取宽提取：__ 前段剔分隔符留数字（两形态数字序列相同，17 位解析 + 冲突序号 -N 截断 + <14 位不可解析防御）——生产文件（tsStamp 形态）与测试种子形态双兼容，判定语义（相对新鲜度 <60s）不变。
3. **任务书措辞差异**：任务书 §四.1「prefs.json v2 backup 段读写」——实际契约唯一来源为 system-design §2.1（userData/config.json 可选段）与 backup-schedule-config.test.ts import 面（ConfigStore/loadConfig/mergeConfigPatch/normalizeConfig），实现落 config.json；prefs.json（.kbmeta）零触碰（lastBackupAt 为既有字段零新机制）。按文档契约执行，登记措辞差异。
4. **既有结构断言随批同步**（#17/#18）：settings-search.test（行数/分区清单）与 settings-dialog.test（ids/分隔线计数）为 0.16.0 期既有测试——DESIGN §2.8「完整性断言同步……随批更新」与附录 B-4「settings-search 完整性单测更新（+4 行 id / 分区名清单 / 逐 id show() 接线）」明示授权；两文件均不在受保护基线清单（note-service/bulk-service/siyuan 族/history-service/draft-guard/tokens）。更新性质 = 精确计数守护的值同步（23→27、六→七、八→九分区），断言语义零弱化；另追加 sectionVisible('备份') 一条（强化）。
5. **backup-scheduler.test.ts 类型标注收敛**（#16）：任务书授权「最小类型标注修正（TS2740 Mock&lt;Procedure&gt; 噪声）」——L113 声明 get 联合类型容纳普通方法与 vi.fn 两种赋值形态；L124-138 对象字面量与 L130 重赋值零改动；断言语义零改动。
6. **存量大文件登记**（坑 #12 存量豁免、新增从严）：SettingsDialog.tsx 910→1083 行（备份分区按 DESIGN §2 落位既有文件，form-row 族同构）；config-store.ts 467→508 行（三段接线各 ~15 行同构追加）；新逻辑主体全部落新文件（backup-scheduler.ts 代码 292 行 ≤300 合规）。
7. **频率行 hint 文案**：DESIGN §2.1 该行 hint 注「具体触发时刻语义以架构锁定为准（设计侧锁形态族）」——按 system-design §2.2 截止时刻制语义落文案「按本机时钟的自然日/自然周（周一起）界限自动补齐备份；本周期已有备份（含手动）不重复」。
8. **状态栏镜像端点实现口径**：EARS「经状态栏披露成败」渲染端点 = App.tsx 订阅 + autoBackupStatus 纯函数判别（message 来源标记，载荷类型零变更纪律）+ 既有 statusMessage 一次性机制（5s 自清）；store.ts 零触碰（禁触清单守纪）；BackupDialog 自身终态订阅零改动（双消费方互不干扰——避让/提示类披露相位取 running 不触达对话框终态分支，防手动任务 UI 态被清）。rig 人工走查属 Phase 4 面（test-plan §7 缺口披露在册）。
9. **开启时频率建议值写入**：changeBackupEnabled(true) 且 frequency 缺键时随启写入 'daily'（DESIGN §2.1「frequency 默认每日」设计侧建议值；保存期组合规则 enabled=true 要求频率齐备——UI 引导而非依赖闸拒）。retention 不随启写入（缺省 = 全保留为合法配置语义，EARS「While 保留策略启用」光学）。
10. **C91 零新增图标**：备份分区全用既有控件族（checkbox/radio/number-input/文本按钮「选择…」）——icon-paths.ts 17 名表零触达（任务书例外授权未启用）。

## 4. 遗留预期红清单（test-plan §5 口径，保留不动——后续迭代转绿责任）

| 红余量 | 归属 | 迭代 |
|---|---|---|
| frontmatter-custom.test 18 红 + mcp-custom-attrs.test 2 红（typecheck 1 错误同文件） | C83 属性编辑器（FrontmatterCodec custom 键序/validateCustom/MCP 输出扩展） | 迭代 3 |
| batch1-contract-guards.test 4 红（note:related 契约钉 + 命令面板动作）+ related-notes.test 收集失败 20 例（typecheck 6 错误同文件） | C88 智能相关笔记（IPC/preload/handlers/commands） | 迭代 4 |
| summary.test 收集失败 24 例（typecheck 3）+ summary-service.test 收集失败 14 例（typecheck 5） | C92 摘录式摘要（shared 纯函数/缓存服务） | 迭代 5 |

合计：红 24 + 收集失败 58 例（3 套件）+ typecheck 15——与开工前台账（34 红 − 10 转绿 = 24；82 − 24 = 58；17 − 2 = 15）精确守恒。注：contract-guards 第 2 红用例内「ConfigPatch 应增 backup??:」断言面已随本迭代满足（该用例整体仍红——首断言 noteRelated 属迭代 4）。

## 5. P0 自检结果（实跑，python -I 扫描脚本，18 个改动/新增文件全量）

- **emoji 主正则**（U+1F300-1F9FF / U+2600-26FF / U+2700-27BF，含注释面）：**零命中**（新增注释零字形字面量；EARS-①②③/·/…/⟺ 等所用符号均在主正则区外——⟺ U+27FA > U+27BF、①-④ U+2460 > U+23FF、… U+2026；QA 测试文件 ⟺ 用法先例同款）。
- **紫粉渐变 hex**（#7C3AED/#A855F7/#EC4899）：**零命中**。
- **弹跳缓动**（cubic-bezier(0.68…)）：**零命中**（本迭代零新动效零新缓动）。
- **硬编码色值**：**零命中**（备份分区全既有类族零新样式声明；#fff/#000 豁免面未使用）。
- **Lorem**：**零命中**。
- 扩展区参考信息（EXT-INFO，非违规）：命中全部为既有注释面箭头族（U+2192/U+2194/U+21D7 等，uiux §4.1 C 类豁免——注释不属 UI 渲染字符串面；icon-governance.test 全 renderer 扫描绿佐证）。
- topbar：零新增（D8 纪律守住）；global.css：零触碰；store.ts：零触碰。
- 视觉 rig 走查（备份分区明暗双底 × 窄窗 960px/1024×600 截图，DESIGN §2.9/附录 B-2）属 Phase 4 执行面，本迭代未做（任务书口径；test-plan §7 缺口披露在册）。

## 6. git 缺失披露与待补提交

本环境 **git 不可用**（任务书明示禁止任何 git 操作）——未执行 commit/push/diff/回滚；回滚锚点=本快照目录（iter-2 全部 18 文件按相对路径落盘）。

单提交语义（本迭代逻辑上为一个提交）——待 git 恢复后按下述信息补提交：

```
feat(main): 迭代2 C91 定时备份与保留策略——config backup 段接线+BackupScheduler 调度器+设置面板备份分区五行+vitest 收集边界修正
```

## 7. 知识库纪律（AGENTS.md）

- recall：已执行（主题「C91 定时备份 调度器 backup 配置」，dataset project-LocalKnowledgeBase，CHUNKS+LEXICAL 模式 2 条命中——prefs.json 字段级 normalize/best-effort 回写持久化边界惯例（v1→v2 先例 prefs-service L140-205）+ Phase 1 三文档门禁记忆；纳入执行上下文：backup 段 normalize 走字段级宽容归一惯例、产物自检脚本化口径）。
- remember：本迭代结论沉淀 project-LocalKnowledgeBase（任务结束后经 MCP stdio 一次性脚本通道写入：日期/任务类型/关键结论/踩坑（vitest 快照误收集根因、块注释内 `**/` glob 字面量截断注释、fake timers 冲刷窗与异步 IO 确定性、QA 种子文件名分隔符变体）/可复用经验/相关命令）。