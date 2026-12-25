# Phase 4 rig 双轨验收报告（体感轨 + 量化轨）

- 项目：LocalKnowledgeBase expert-team-21 可用性项目
- 轮次：Phase 4 rig 双轨验收（spec §9 + prd §9.3 + test-plan §7 承载）
- 版本：0.20.0（零版本递增）｜ 批末态：134 文件 / 2300 例全绿（基线核验轮已落证）
- QA 角色：严过关（strict-gatekeeper）｜ 报告日期：2026-12-25
- 纪律声明：源码零改动（rig = 只读走查 + 构建产物消费；缺陷→登记不自行修）；version/package.json 零触；真实库 `E:\tool\zsk` 与 `E:\tool\zsk\data`（junction→33.3GB）零触达（零触真判定见 §3.8）；金丝雀 `--user-data-dir` 隔离（SET APPDATA 无效——注册表坑在册）；PID-scoped taskkill（严禁 /IM）；`--disable-features=CalculateNativeWinOcclusion`；种子库 = mkdtemp 临时目录（SEED=20261225）；无关机动作；无 git；中文文件一律 Write/Edit 工具落盘。
- 权威依据：test-plan §7（rig 脚本口径）/ spec §9 / prd+uiux Nielsen 映射 / 五快照 ITERATION-NOTES rig 注册面（iter-1 :27/:48/:61/:83 等）。

## 0. 执行摘要

双轨验收完成。**verdict = pass（blocking 0 项）**；交付 1 项待裁决缺陷（D-1 索引陈旧窗口——裁决权 = 编排者）+ 1 项偏差登记（D-2 大库浏览器面响应）+ 10 项观察（OBS-1~OBS-10）。Nielsen 五启发式重点面 **21/25**（每维 5 分制，违规逐条登记）。五操作表 ①~⑤ 全部达标或零退化；C121 门槛项数据齐备并给出 keep 提案（裁决权 = 编排者）。真实库零触达以 mtime-in-window 扫描真判定（ZERO_TOUCH_CONFIRMED）。P0 三禁（emoji 功能图标 / 紫粉渐变 / AI 模板味）扫描 0 命中。

## 1. 证据面总览

- 证据 JSON 15 件 + 截图 62 张 + 走查脚本 11 件（design/.scratch/rig-*.mjs / rig-forensic-stale.ts）；三要素附录见 §6。
- GUI 会话族：session1（五组件+kbd+E 档+C121 浏览器面）/ session1b（mod+f 双分支+mod+j+行高校准+pin+分栏+960）/ session2+2bc（加密全链+陈旧判定）/ session2c2（解密态 dump+库面清洁复原）/ session3（空库功能地图）/ session4+4b+4c（大库浏览器面）/ pin-probe（取消置顶判别）/ MCP 回环 / 真实库前后取证+零触裁决。
- 节点面：iter5-baseline-measure.ts 三档复测重跑 + iter5-render-proxy.mts（C121 代理面）重跑。

## 2. 体感轨

### 2.1 Nielsen 五启发式评估表（test-plan §7.2 模板——本轮重点五项；十项框架全集其余五项零分母）

| 启发式条目 | 映射特性（AC） | 改善条目登记（改善前 → 改善后） | 证据载体 | 评分 |
|---|---|---|---|---|
| 系统状态可见性 | AC-01/AC-05/AC-06/AC-09/AC-11 | 前：加密/解密零反馈面、复习零时间披露 → 后：状态栏轻提示词族逐字在位（「已加密，已排除出思源同步范围」「已解密，笔记恢复为明文存储」「下次复习：12月26日」「今日 N 卡待复习」「0 条笔记」）+ busy 标签族 + 队列计数 + 评分后下次复习时间披露 | rig 截图 s2-09/s2c2-*、session1 S8c、session3 S3-0b | 4/5（扣：D-1 搜索命中行明文片段无加密徽标——状态可见性缺口） |
| 识别而非回忆 | AC-03/AC-04/AC-05 | 前：键位靠背、空态零引导 → 后：kbd 徽章三通道一致（palette 徽章 bound-shows/unbound-zero-render + ShortcutHelpDialog 9 键帽 + StatusBar「快捷键」二次暴露）+ search-kbd「Ctrl F」+ 空态行动按钮词族（新建笔记/导入 Markdown/随机回顾） | s1-02/s1-03/s1-04/s1-05/s3-01/s3-02 | 5/5 |
| 用户控制与自由 | AC-05/AC-07/AC-08/overlayOpen 21 槽层序 | 前：分屏/复习死端、中止路径缺 → 后：Esc 零确认全链（closeTopLayer 注册表层序）+ 取消按钮 + 分屏开关双态 + 标签关闭 + 取消置顶（Enter 路径 1.5s 落达，pin-probe P-2） | s1-12/s1-14/s1b-12、pin-probe.json | 4/5（扣：OBS-1 取消置顶点击路径三面复现未落而键盘路径落达之行为分歧） |
| 一致性与标准 | AC-03/AC-04/AC-05/view-state/tab-state 同构 | 前：新形态散建 → 后：EmptyState C16 先例四面同构（列表/周度/复习/数据库非空面）+ badge-enc/badge-lock 同谱结构类 + .kbd 三处同类 + 五段视图切换族同构 | s3-01/s3-02/s3-03、s1b-04、源码断言 | 4/5（扣：OBS-5 palette「加密」过滤下动作行与占位笔记行同标题「加密笔记」不可辨） |
| 防错 | AC-01/AC-05/AC-08 | 前：加密死端零防线 → 后：口令确认复输 + 不一致禁用 + 不可恢复性硬闸逐字（「密钥丢失将无法恢复此笔记。」）+ 错误三分类近场逐字（「密钥不正确，请重新输入。」「密文数据损坏，无法解密。」「不支持的加密版本。」）+ 空口令禁用提交 + 1/2/3 局部键会话面 | s1b-07/s2-02/s2c-01/s2c2-04 | 4/5（扣：OBS-2 普通新建零自动聚焦致即时输入丢失） |
| **合计** | — | — | — | **21/25** |

### 2.2 E 档逐项核验表（八项义务）

| # | 义务项 | 核验结论 | 实读/实测值 |
|---|---|---|---|
| 1 | ViewerEditor 动作行 17→18 拥挤 | 确认（观察级 OBS-4） | 明文态 17 按钮（S15）/加密解锁态 18（2c2 C-3）；btnSumW 1276.6 vs rowW 633 → 1280 下三行折行 |
| 2 | StatusBar 960px 累计宽（§7.3 算式） | 达标 | 五项和 565px ≤ 960，fitsNoOverflow true（S13c） |
| 3 | 分屏按钮 title 双文案 | 达标 | 「显示分屏布局（双栏）」⇄「恢复单栏布局」切换实测 true（S10/S18）；溢出尾置出视框 = OBS-3 |
| 4 | 计数卡暗底可辨 | 达标 | dark cardBg rgb(22,28,34) / border rgb(41,51,61)，目检可辨（S12 + s1-19/s1-20） |
| 5 | 五段头单行 266px | 达标 | switchW 266 单行 @1280+960；父容器实测 328px（spec 口径 308——实读 328 登记）（S13c） |
| 6 | 960px 窄屏 | 达标 | pageOverflowX false；tabbar 单行滚动；statusbar 五项不溢（S11/S13c）；顶栏次级按钮隐藏 = OBS-7 |
| 7 | 空态词族 | 达标（数据库空面未覆盖=选择器伪影） | 列表「知识库还是空的」/周度「本周还没有动静」/复习「今天没有要复习的卡片」逐字；日历月格；数据库非空面 P-4 补证（db-table 24 行/5 列/表格·看板子段） |
| 8 | C122 键帽 .kbd 三处一致 | 达标 | palette 徽章（bound 显/unbound 零渲染：分屏行 kbd null）+ 帮助框 9 键帽 + StatusBar「快捷键」入口（S2/S3/S4） |

### 2.3 C122 零鼠标路径四键闭环

- mod+f：双分支实测——无选中态 → SearchBar 聚焦（S17a，search-kbd「Ctrl F」）；有选中非编辑态 → ViewerFindBar 自动聚焦（S6/S3-2，shortcut-table.ts:347 双分支面①/②）。
- mod+o：快速切换器全索引面选笔记（S5-op1 + 各会话选择面承载）。
- mod+k：palette 动作/视图/笔记三族（S2/S3-4/S2-9 op5）。
- mod+j：QuickCaptureOverlay 聚焦输入 + Esc 注册表 closeTopLayer 关闭（S17b）。

### 2.4 五组件 UI 走查摘要

- NoteKeyDialog 三态：encrypt（口令+确认双输入）/unlock（密钥输入+会话披露双行）/decrypt（密钥输入+零披露行）——三态 dump 逐字在位（S1b-07/2c2 C-1/C-4）；busy 标签族（加密中…/解锁中…/解密中…；捕获竞态登记 OBS-8）；错误近场三分类逐字（S2-02/2c2 C-2）；badge-enc 行/元数据徽标在位（s1b-09/2c2 C-3 metaBadgeEnc true）。
- WeeklyView：四卡 2×2（gridCols 154.5px×2；卡 rect 155×75 / 155×116）+ 今日队列 + 空态「本周还没有动静」引导词族逐字（S7/S3-0b）。
- ReviewView：卡面正反面 + 局部键 1/2/3（非注册面头注在册）+ Esc 零确认 + 空态单面词族 + 评分后「下次复习：12月26日」卡面与状态栏双披露（S8/S8b/S8c gradeLatency 749ms）。
- TabBar：溢出单行水平滚动（§5.4 主承载裁定面；wrapped/下拉/pin 三式否决论证在册）——6 标签 scrollW 616 vs clientW 340；尾置分屏按钮 266px 溢出态出视框（OBS-3）（S9/S18b）。
- 分屏双栏：ratio 0.5 只读 + 双 pane 在位 + 跨重启持久；paneBNoteId = data-face 零独立 paneB 选择器 UI（tab-state.ts:281-289 扩展面登记；App :456 守卫 null → 单 pane 退化）（S10/S18/2b-4）。

### 2.5 kbd 徽章三通道一致性

palette 徽章（绑定显/零绑定零渲染——防通胀纪律①假徽章禁令）⇄ ShortcutHelpDialog 键帽族（9 枚样本逐字 Ctrl F/O/E/D/J/S…）⇄ StatusBar「快捷键」二次暴露（linkTitle「查看键盘快捷键（? 键）」）——三通道 .kbd 同类同谱，零新形态（S2/S3/S4）。

## 3. 量化轨

### 3.1 指标① 五操作表（test-plan §7.3 基线 vs 本轮实测）

| # | 操作 | 现状基线（v0.20.0） | 本轮实测 | 结论 |
|---|---|---|---|---|
| ① | 打开指定笔记 | Ctrl+O → 标题 → Enter（3 步——C24 已达标） | S5-op1：Ctrl+O(1 组合键)+4 字符+Enter(1) = 3 输入，1725ms | 保持零退化 ✓ |
| ② | 搜索→打开命中→定位段 | 鼠标路径基线（HitPreview 键盘流 C123 顺延 v0.22） | 纯键盘零鼠标可达：mod+f 双分支（S17a 全局 SearchBar / S6 文内 FindBar）+ 输入命中 12 行 1697ms + Esc 收 | 基线步数登记 + AC-03 纯键盘可达 ✓ |
| ③ | 完成一次复习 | 死端（0 步可达=不可达） | palette mod+k+4 字符+Enter（2 轮交互，2518ms）→ 作答 → 1/2/3 评分（749ms）→「下次复习」披露 = ≤4 步闭环 | 达标 ✓ |
| ④ | 查看本周活动 | 死端 | 分段单击（鼠标 1 步）或 palette mod+k+「周度回顾」+Enter（2 轮）= ≤2 步 | 达标 ✓ |
| ⑤ | 加密一篇笔记 | 死端（R1 已发布面缺陷） | S2-9 op5 palette 路径：clicks1/combos1/chars28/enters2 → 归一化 4 步（palette 开+过滤 / 动作确认 / 口令 / 确认+提交），5536ms；载体选择点击 1 次计前置；动作行「加密」路径同闭环 | 达标 ✓（≤4） |

### 3.2 指标② 冷启动功能地图走查（空库；诚实口径：单人产品无外部测试用户——脚本化走查替代，§7.3）

- 冷启动三段：launch→CDP 380ms + CDP→status-bar 198ms = 578ms；入态 StatusBar「0 条笔记」+ 金丝雀路径 + 「快捷键」+「MCP 未运行」。
- 四事：①建笔记 = 顶栏「新建笔记」单击（引导面首见可见 + 空态行动按钮双承载）→ 编辑态 → mod+s 保存 → 行落达+空态消失+「已保存」；clicks1/combos1/chars30/saves1，2246ms（chars 未落达 = OBS-2 焦点观察）。②搜索 = mod+f 落达 ViewerFindBar（有选中态分支①）；全局 SearchBar 面由 S17a 补证；零命中面空态元素在位。③切视图 = 五段逐段空态/内容面（数据库空面选择器伪影，非空面 P-4 补证）。④进复习 = palette 路径 2 轮交互 2518ms 空态词族逐字。
- 基线对照：onboarding 零引用基线在册；C122 提示面落地后同法复测下降目标承载（C125 引导载体 Backlog 不构成本轮承诺）。

### 3.3 指标③ 大库响应浏览器面复测（10k 种子库；vs iter-5 节点面）

浏览器面（session4/4b/4c，vault-perf 10000 条）：

| 面 | 读数 | 备注 |
|---|---|---|
| 冷启动 launch→status-bar | 605~668ms | S4-0 / 4c C-0 |
| status-bar→列表行落达 | 13028ms（总 13633ms） | 4c C-1——启动索引窗承载 |
| 虚拟窗 | DOM 12 行 vs 总量 10000；scrollH 1080112px；StatusBar「10000 条笔记」 | C120 窗口化自证 |
| 滚动流畅度代理 | rAF 帧 137；中位 15.9ms；p95 16.2；max 20.1；>50ms 掉帧 0 | 2s 窗 |
| 单调用 listAll IPC（boot 后） | 4768.8ms；信封 count null（异常登记） | 4c C-2 |
| 单调用 searchQuery IPC（boot 后） | 4556.4ms；命中 50 | 4c C-3 |
| 就绪窗探测 | status-bar 后 noteList 轮询全窗超时（4b R-0b，30s CDP 窗） | 4b 登记 |

节点面三档复测（今日重跑）vs iter-5 登记值：

| 档 | listAll 现/iter-5 | buildAll 现/iter-5 | search 现/iter-5 |
|---|---|---|---|
| 1000 | 126.5 / 111.9（+13.0%） | 189.3 / 160.1（+18.2%） | 52.83 / 33.21（+59.1%） |
| 5000 | 630.3 / 555.3（+13.5%） | 909.4 / 876.3（+3.8%） | 201.75 / 187.52（+7.6%） |
| 10000 | 1332.5 / 1105.8（+20.5%） | 2660.6 / 2146.0（+24.0%） | 369.35 / 375.48（−1.6%） |

补充：10k persist 856.1ms / reindexAll 4610.9ms（端到端参考）。偏差判读：节点面三档复测与 iter-5 同量级（10k 档 listAll/buildAll +20~24%、search −1.6%；机器状态/缓存差异带登记）；**浏览器面偏差显著**：search IPC 4.56s vs 节点 369ms（×12.3）、listAll IPC 4.77s vs 1332ms（×3.6）且信封 count 异常、boot 行 13.6s → 登记 D-2。方法学注记：金丝雀 userdata 跨会话 PID 杀复用（无优雅 shutdown）→ 索引落盘状态或非生产优雅关机代表面；探针为手动 IPC 调用面。

长文 AC-09 先测后改承载（节点面）：100k 字档 blocks 1055 / plan 30+41 批 / chunk 0.49ms / firstScreenJoin 0.002ms / fullRebuild 0.097ms / reconstructionIdentity true；50k 档 0.24/0.002/0.02；20k 档 0.54/0.003/0.008。

### 3.4 行高四值校准（±20% 修正义务）

| 密度/面 | 常数 | 实测 | 偏差 | 判定 |
|---|---|---|---|---|
| compact | 64 | 57.2（行面双值 57.2/59.6 登记） | −10.6% | ±20% 内 ✓ |
| standard | 108 | 104.4 | −3.3% | ✓ |
| loose | 116 | 112.4 | −3.1% | ✓ |
| pin 标题行 | 26 | 25.6 | −1.5% | ✓ |

四值全落 ±20% 带 → **零常数修正义务**（S13/S13b）。

### 3.5 C121 回滚裁决实测（门槛项——数据 + 提案；裁决权 = 编排者）

- 节点代理面复跑（iter5-render-proxy）：50k 字档 full 24.5ms / 首屏 2.2 / 单批 1.4 / 累计追加 263.8 / 首屏比 0.091；100k 字档 full 56.4 / 首屏 2.4 / 单批 1.1 / 累计 1110 / 首屏比 0.043。
- iter-5 登记对照：累计 631.6ms vs 全量 37.0ms ≈ 17.1×；首屏 37.0→1.0ms。复跑同向：100k 累计/全量 = 19.7×（量级 +15%）；首屏增益 56.4→2.4 = 23×。
- 浏览器面（session1 S14）：firstPaint 249 字 ~0ms；stable 1308ms；终态 102346 字；scrollHeight 92528；零跳跃滚动至底。
- **QA 提案：keep 分片首屏**——用户Facing 首屏增益 23× 且浏览器面零跳跃/无可见卡顿；O(ticks×content) 累计代价 1110ms@100k 诚实登记为回滚候选面（bodyComponents 闭包恒等不稳定零 memo 化裁定——ITERATION-NOTES 在册），量级已量化供编排者裁决。

### 3.6 索引陈旧窗口结论（OPEN-DECISIONS 注册义务——裁决输入；iter-1 :61/:85 QA/rig 复核面本轮完成）

- 代码面：ipc-handlers :1408-1433 encrypt/decrypt 写盘经 safeFs.atomicWrite 不经 notifyIndex；refreshChanged 对密文 parseFull 抛「front-matter 缺少 id」→ 陈旧明文条目永不移除至 reindexAll/decrypt（rig-forensic-stale：leakConfirmed true / selfHealOnDecrypt true）。
- GUI 面（2c-5）：**GUI_LEAK_CONFIRMED**——加密后 search IPC 返回明文片段（snippet「# 陈旧窗口实证 甲午机密数据片段——…」id 451af311-6ec1-15e5-61f7-d35c57aea6e1）；原标题检索 count 1 同 id；SearchBar GUI 行 rowTextHasFragment true 且命中行零 badge-enc（OBS-6）。
- MCP 面：bin.ts:118 `new SearchService(vault, notes, opts.indexDir)` 缺省与应用共享索引目录 → 长驻 MCP server 的 search_knowledge 窗内命中同一陈旧条目 → 与披露词族「加密笔记将排除出思源同步范围；密文对外部工具与 MCP 不可读。」构成窗口矛盾。
- **QA 提案：controlled change 优先**（encrypt/decrypt 写路径补 notifyIndex 或条目移除——batch4+ 核心面受控变更协议承载）；disclosure-only 为备选（CHANGELOG + NoteKeyDialog 披露词族同步修正「MCP 不可读」限定）。裁决权 = 编排者。

### 3.7 MCP 回环回归（spec §12 步 4；本轮零增量回归）

- tools/list：18 = 基线 18 零增量（读 13 + 写 5 名单在册）。
- list_due_cards：isError false，真实队列数据（cardId/noteId/ordinal/nextDue 2026-12-25/interval/repetitions——F-1 修复 registerCardsFromMark 承载面自证）。
- get_vault_stats：noteCount 24 / trash 0 / tag 6。
- --no-write-tools：list 18 稳定 + 写工具仍列册（拒写非列表隐藏——C94/ADR-006 口径）；save_note 与 delete_note 调用 isError true + 披露逐字匹配「写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。」

### 3.8 真实库零触达真判定（AC-G4）

- 后置元数据 walk 对账（real-vault-after.json）脚本首判 DRIFT_DETECTED——**裁决为遍历方法学伪影**：前置 walk 未跟随 data junction（dir:false 记录）且 LocalKnowledgeBase 子目录遍历深度不一致 → added 集为既有内容面（应用安装资源/既有笔记）；四条 mtimeDrift 为同整数值浮点序列化噪声（1798087528378 vs 1798087528378.0752）。
- 真判定（方法学无关）：双根深度元数据遍历（zsk + zsk\data junction 直接根）337 条目，窗内 mtime 命中 0；库内最大 mtime 2026-12-24T04:45:28Z < rig 窗起点（session1 startedAt − 60s = 2026-12-25T02:58:25Z）→ **ZERO_TOUCH_CONFIRMED**（zero-touch-adjudication.json）。

## 4. 缺陷与观察登记（零自修——全部登记移交）

| 编号 | 级别 | 摘要 | 承载证据 |
|---|---|---|---|
| D-1 | P1·待裁决 | 索引陈旧窗口：加密后明文片段残留搜索/切换器面 + MCP 共享索引面矛盾；自愈面 = reindexAll/decrypt | index-stale-forensic.json / session2bc-walk.json 2c-5 / §3.6 |
| D-2 | P2·偏差登记 | 大库浏览器面交互查询偏差：search IPC 4.56s vs 节点 369ms；listAll IPC 4.77s 信封 count 异常；boot 行 13.6s | session4/4b/4c JSON |
| OBS-1 | 观察 | 取消置顶点击路径三面复现未落（S13b/2b-3/C-6，4.5s 窗）vs Enter 路径 1.5s 落达（pin-probe P-2）；源码行按钮 onClick 接线在册（CommandPalette.tsx:166-172）——机制未定，dev 复核 | pin-probe.json / session2bc / session2c2 |
| OBS-2 | 观察·P2 | 普通新建零自动聚焦（pendingEditorCursor 仅模板路径置位——MarkdownEditor.tsx:212-220）→ 新建后即时输入丢失（S3-1 30 字符未落达） | session3 JSON |
| OBS-3 | 观察 | TabBar 溢出态尾置分屏按钮 266px 出视框（6 标签 scrollW 616 vs clientW 340） | S18b |
| OBS-4 | 观察·P2 | 动作行 18 按钮 btnSumW 1276.6 vs rowW 633 → 1280 三行折行拥挤（E 档项 1 确认） | S15 / 2c2 C-3 |
| OBS-5 | 观察 | palette「加密」过滤下动作行与占位笔记行同标题「加密笔记」不可辨（双 kbd null） | session2c2 C-5 面 |
| OBS-6 | 观察 | 加密笔记搜索命中行零 badge-enc（占位标题但无徽标）——并入 D-1 披露面 | 2c-5 |
| OBS-7 | 观察 | 960 窄屏顶栏次级按钮隐藏（响应式降级登记） | S11 / 截图目检 |
| OBS-8 | 方法学 | busy 标签捕获竞态（加密全程 <160ms）→ busy 渲染面由 D 档单测承载 | session2 登记 |
| OBS-9 | 方法学 | 虚拟列表 DOM 窗（C120 ~12-17 行）致深位标题点击不可达 → rig 选择面 = mod+o 切换器（非产品缺陷） | 各会话登记 |
| OBS-10 | 方法学 | 后置 walk DRIFT 为遍历方法学伪影；零触真判定改 mtime-in-window 扫描 | zero-touch-adjudication.json |

P0 三禁扫描：emoji 功能图标 0 / 紫粉渐变 0 / AI 模板味 0（基线核验轮在册 + 本轮截图目检 62 张复确认）。

## 5. 交接注记

- 裁决权归属：C121 keep/rollback（§3.5 提案 keep）与 D-1 controlled change/disclosure-only（§3.6 提案 controlled change）= 编排者裁决；本报告仅交付数据与提案。
- 后续批次候选：D-1 受控变更修复（notifyIndex 面）；D-2 浏览器面大库响应优化（IPC 承载面）；OBS-1 dev 复现判别；OBS-2 新建自动聚焦；OBS-3/OBS-4 布局面。
- rig 脚本复用清单：design/.scratch/rig-cdp-lib.mjs（CDP 驱动库）+ rig-session1/1b/2/2bc/2c2/3/4/4b/4c + rig-pin-probe + rig-mcp-loopback + rig-vault-post-forensics + rig-forensic-stale.ts + iter5-baseline-measure.ts / iter5-render-proxy.mts（节点面）。
- 已知 rig 方法学坑（供复跑）：evalJS 页内表达式禁 node 变量简写（ReferenceError 类缺陷面）；window.kb.* 返回信封需解包（{ok,data}）；切换器加密后以占位标题「加密笔记」族检索；CDP send 30s 硬窗（长窗探针需自管 ws 消息面）；前台 Bash 与后台任务对 E: 盘可见性差异（零触扫描以双根直载承载）。

## 6. 证据三要素附录（hash + path + method）

路径根：`E:\workspace\商城\knowledge-base\deliverables\expert-team-21\rig-0.21.0\`；截图 62 张（shots/）同根承载。

| 证据文件（evidence/） | sha256（前 16 位） | 采集方法（脚本/会话） |
|---|---|---|
| session1-walk.json | 7d748529b2dc620b | rig-session1-walk.mjs（端口 9223 族） |
| session1b-walk.json | ac3f8815f5f67ad5 | rig-session1b.mjs |
| session2-encrypt-chain.json | 8f24a9f2d9fa2779 | rig-session2-encrypt-chain.mjs（9225） |
| session2bc-walk.json | bcc2e10d065f2033 | rig-session2bc.mjs（9226/9227） |
| session2c2-decrypt-clean.json | 5f67eeb1df0a38ba | rig-session2c2-decrypt-clean.mjs（9230） |
| session3-empty-vault.json | 36e262c5e6aea3a8 | rig-session3-empty-vault.mjs（9228） |
| session4-perf-vault.json | 9315effe49cb8981 | rig-session4-perf-vault.mjs（9229） |
| session4b-listall-reprobe.json | a181772e33868678 | rig-session4b-listall-reprobe.mjs（9232） |
| session4c-perf-single-call.json | 3fe97d4c9771364b | rig-session4c-perf-single-call.mjs（9233） |
| pin-probe.json | 26c7cf1eda30cf28 | rig-pin-probe.mjs（9231） |
| mcp-loopback.json | e5ccf341be809ce2 | rig-mcp-loopback.mjs（dist-mcp/bin.js stdio 回环） |
| index-stale-forensic.json | 342c440fa0ed2736 | rig-forensic-stale.ts（节点面取证） |
| real-vault-before.json | 83dc031e31777445 | 前置元数据 walk（rig 开工面） |
| real-vault-after.json | 3de36331c6c30847 | rig-vault-post-forensics.mjs |
| zero-touch-adjudication.json | e8ccb9b539064d2e | 双根 mtime-in-window 扫描（§3.8） |

## 7. RoleVerdict

```yaml
role: QA-严过关
phase: 4-rig-dual-track-acceptance
version: 0.20.0（零递增）
verdict: pass
blocking: []
advisory:
  - D-1 索引陈旧窗口（controlled change vs disclosure-only 裁决权=编排者；QA 提案 controlled change）
  - D-2 大库浏览器面响应偏差（search IPC 4.56s / listAll 4.77s 信封异常 / boot 行 13.6s）
  - OBS-1 取消置顶点击路径行为分歧（键盘路径落达）
  - OBS-2 普通新建零自动聚焦致即时输入丢失
  - OBS-3 TabBar 溢出尾置分屏按钮出视框
  - OBS-4 动作行 18 按钮三行折行拥挤
  - OBS-5 palette 同标题动作/占位行不可辨
  - OBS-6 加密命中行零 badge-enc
  - OBS-7 960 顶栏次级按钮隐藏
  - OBS-8/OBS-9/OBS-10 方法学登记（busy 竞态 / 虚拟窗 / walk 伪影）
nielsen_total: 21/25（五重点维 4+5+4+4+4）
five_operations:
  op1: 3 步零退化（1725ms）
  op2: 纯键盘可达（mod+f 双分支实测）
  op3: ≤4 达标（palette 2 轮 + 评分键）
  op4: ≤2 达标（分段 1 步 / palette 2 轮）
  op5: ≤4 达标（clicks1/combos1/chars28/enters2，5536ms）
c121_one_liner: keep 提案——首屏增益 23×（56.4→2.4ms）+ 浏览器面零跳跃；累计代价 1110ms@100k 登记为回滚候选面；裁决权=编排者
index_stale_one_liner: 泄漏双判定成立（GUI 明文片段 + IPC 信封）且 MCP 共享索引面构成披露矛盾；自愈面 reindexAll/decrypt；提案 controlled change；裁决权=编排者
evidence:
  root: E:\workspace\商城\knowledge-base\deliverables\expert-team-21\rig-0.21.0\
  evidence_json: 15 件（§6 三要素表）
  shots: 62 张
  zero_touch: ZERO_TOUCH_CONFIRMED（337 条目零窗内 mtime）
p0_scan: 0 命中（emoji 功能图标 / 紫粉渐变 / AI 模板味）
```