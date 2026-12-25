# LocalKnowledgeBase 第四轮专家团收官报告（易用性专项 v0.21.0）

**项目**：本地笔记本知识库 APP（E:\workspace\商城\knowledge-base）
**轮次**：expert-team-21「易用性提高 10 倍」专项（mvp-dev-expert-team 技能 v2.1.2 六阶段 SOP）
**版本跨度**：v0.20.0 → v0.21.0（五迭代 + 手术轮 iter-5b）
**完成日期**：2026-12-25
**状态**：✅ 打包 + 装机完成（2026-12-25 用户确认并执行装机——v0.21.0 已装至全用户位置）

---

## 一、总览

### 1.1 四方向交付（用户裁定全选的四个易用性方向）

| 方向 | 交付内容 |
|---|---|
| ① 组件 UI 补全落地五件 | NoteKeyDialog 三态 / WeeklyView / ReviewView / TabBar 多标签 / 分屏双 pane——批 4 施工轮承载延期五件正面承接，信号源/频道/palette 入口全部接线落地 |
| ② 操作效率 | C122 键位提示三通道（kbd-hints）/ C126 到期披露 / rig 五操作表全达标（op1 三步 1725ms 零退化、op3 复习闭环 ≤4 步 2518ms、op5 加密归一化 4 步 5536ms） |
| ③ 感知性能 | C120 虚拟滚动接线（computeWindow+layoutRowWindow+rAF 复合 onScroll）/ C121 长文分片（planChunks+双通道调度）/ 实测基线三点 1000~10000 档无悬崖 |
| ④ 上手与空态引导 | 空态词族行动引导 / 第二暴露面 StatusBar / C125 重 tour 留 Backlog（触发条件在册：rig 启发式发现性痛点实证 ≥2 处或用户明确提出） |

### 1.2 死端消除五处（易用性专项「不留死端」治理口径）

1. **view.weekly / view.review 两死端**——palette 动作已建但组件未挂载（批 4 延期面），iter-2/iter-3 接线闭合
2. **R1 加密死入口**——NoteKeyDialog 已发布面 palette 动作触发不可见状态变更，iter-1 首件修复
3. **F-1 SRS 注册链**——registerCardsFromMark + srs:due / MCP list_due_cards 双端同源装配（案 B），iter-3 闭合
4. **F-2 viewMode 值域三→五**——持久化读回断链修复，iter-2 闭合
5. **D-1 加密后索引陈旧明文泄漏**（P1 承诺级矛盾）——rig 实证 GUI_LEAK_CONFIRMED + MCP 共享索引面披露矛盾；iter-5b 手术轮三收敛点受控修复，取证 leakConfirmed true→false，披露词族「密文对外部工具与 MCP 不可读」修复后为真

### 1.3 测试基线演进（全链零败零回归零弱化）

| 节点 | 文件数 | 用例 | 败 |
|---|---:|---:|---:|
| baseline（v0.20.0） | 124 | 2200 | 0 |
| iter-1 | 128 | 2224 | 0 |
| iter-2 | 129 | 2235 | 0 |
| iter-3 | 131 | 2273 | 0 |
| iter-4 | 132 | 2286 | 0 |
| iter-5 | 134 | 2300 | 0 |
| **iter-5b（手术轮）** | **134** | **2307** | **0** |
| **终版复跑（收官确认）** | **134** | **2307** | **0**（tsc exit 0） |

受控增量全批仅一处：iter-4 palette 44→45（view.split D6 裁定三点套）。受保护基线（siyuan 192 / note-service 30 / shortcuts 131 / bulk-pdf 45 / lock-badge 3 等）全周期零弱化；反作弊五禁零触。

---

## 二、迭代明细（五迭代 + 手术轮）

| 迭代 | 主题 | 核心交付 |
|---|---|---|
| iter-1 | 键位提示 + 死入口首修 | C122 kbd-hints 三通道 / NoteKeyDialog R1 三态修复 / kb-wrap 双包装——新建 4 测试件 +24 例 |
| iter-2 | WeeklyView + viewMode 断链 | weekly-summary 7 例 AC-04 / prefs-view-state F-2 行为例 / batch5 it7 canary——+11 例 |
| iter-3 | ReviewView + SRS 注册链 | review-session 16 例五态机 / srs-due-hint 6 例 / F-1 双端同源（srs:due + list_due_cards）——+22 例 + 既有三文件 +16 例 |
| iter-4 | TabBar + 分屏双 pane | C115 多标签 / C116 分屏（ViewerEditor noteId 参数化 R10）/ view.split palette D6 受控 44→45——+10 例 + canary +3 |
| iter-5 | 感知性能批末收官 | C121 长文分片 / C120 虚拟滚动 / 实测基线三点 / 引导轻面零结构增量 / literal-stable 消解——+12 例 + 受控 +2 |
| iter-5b | 手术轮（Phase 3.5） | D-1 三收敛点受控修复 + updateEncrypted 相邻泄漏同时闭合 + 六例守护 + it14 七钉——+7 例，文件数 134 不变 |

**并发纪律**：全程遵守技能 v2.1.2 并发上限 2（QA+rig 波次 1 双并发；手术轮/ops 单并发串行）。

---

## 三、验收结果（Phase 4 双轨 + 手术轮 + ops 四门禁全 PASS）

### 3.1 QA 质量轮

- 反作弊五类核验零命中 / 守护钉抽查完好 / P0 双扫（emoji/渐变/模板味/bounce/硬编码 hex）触达面 NEW=0
- 生产就绪七维评级：**总档 Bronze**（取最低法）——短板二维：可观测（埋点面默认不建 = spec §6 范围纪律产物非施工欠账）+ 发布安全（零 git 环境声明非缺陷）；余五维 Silver 族
- CHANGELOG [0.21.0] 承载清单 9 条 + ops 交接要点 6 条在册（qa-report §10/§11）

### 3.2 rig 双轨验收轮

- **Nielsen 五启发式 21/25**（4+5+4+4+4）；E 档八项视觉义务七达标（一项观察级 OBS-4）
- **五操作表全达标**（步数/耗时全过或零退化）
- **C121 门槛数据**：首屏增益 23×@100k（56.4→2.4ms）+ 浏览器面零跳跃（firstPaint ~0ms / rAF p95 16.2ms / >50ms 掉帧 0）→ **KEEP 裁定**
- **行高四值校准**：全落 ±20% 带（compact −10.6% / standard −3.3% / loose −3.1% / pin −1.5%）→ 零常数修正
- **MCP 回环 18 工具全绿** + list_due_cards 真实队列 F-1 自证
- **真实库零触真判定**：ZERO_TOUCH_CONFIRMED（337 条目窗内 mtime 零命中；E:\tool\zsk 与 data 33.3GB 绝对零触达）
- 证据三要素纪律：15 JSON + 62 截图（deliverables/expert-team-21/rig-0.21.0/）

### 3.3 ops 打包轮（v0.21.0）

- version 0.21.0 唯一源码变更面 bump + CHANGELOG 统一承载（Added 八 + Fixed 一 iter-5b verbatim + 对账全链 + Bronze 披露）
- 产物四件 SHA256 独立重算全等；asar 内 bin.js 与 dist-mcp 字节 IDENTICAL
- smoke 金丝雀纪律全守（窗口面在位 + 默认库结构实证 + PID 定点清零 + 金丝雀目录删除）；真实配置 SHA256 重算全等（零写入实证）；electron 残留 0

---

## 四、关键裁定（编排者五项 + 设计侧落定）

| 裁定 | 内容 | 依据 |
|---|---|---|
| **C121 = KEEP** | 长文分片保护位保留 | 门槛达成：首屏 23× 增益 + 浏览器面零跳跃；累计代价 1110ms@100k = 后台 idle 通道非感知延迟；回滚候选面在册（6 文件 revert 路径） |
| **D-1 = 受控变更修复** | 加密索引泄漏不留病发布 | 承诺级矛盾（披露词族窗口内为假）；rig 实证成立；手术轮三收敛点闭合 + 取证翻转 |
| **总档 Bronze 放行** | 单人自用装机口径「Bronze+差距披露」 | 两短板非施工欠账（范围纪律/环境声明）；商业交付口径需重开 |
| **OBS-1 = rig 方法学伪影** | 取消置顶点击路径产品代码正确零改动 | 三向判定：①本批回归源码证据排除 ②伪影成立 ③既有缺陷排除；子机制观测面入 v0.22 池 |
| **D6 = view.split 纳入 palette** | 44→45 受控三点套 | view.* 族一致性 / 发现性主题对齐 / 受控先例成熟 / 顶格系预警链非禁止线 |

---

## 五、OQ 代理裁定汇总（OPEN-DECISIONS 在册，均待用户复核）

### 5.1 承接项（expert-team-20 OQ1-OQ6，维持原裁定）

| OQ | 议题 | 代理裁定 |
|---|---|---|
| OQ1 | C110 图标治理 | 并入批 1（已交付）；本次图标增量按 uiux 既有纪律 |
| OQ2 | C84 数据库轻量视图范围 | 维持收窄口径；本专项不扩数据库面 |
| OQ3 | C86 块级引用语法 | 自定 [[note#anchor]] + 思源侧退化纯文本 |
| OQ4 | C95 AI 密钥存储 | safeStorage 专档 + 默认关闭 + 发送前披露 |
| OQ5 | C105 闪卡载载与进度存储 | 正文标记 + .kbmeta/srs.json；ReviewView 接线沿用 |
| OQ6 | C106 加密与思源同步张力 | 加密排除出同步 + 锁定时披露 |

### 5.2 本轮新登记（OPEN·代理裁定·待用户复核）

| 议题 | 代理裁定 |
|---|---|
| 迭代计划方案（PM RICE 序 vs 架构师依赖序） | 合并方案：架构师串行骨架 + C122 注入 iter-1 + NoteKeyDialog R1 升首件 |
| NoteKeyDialog 死入口修复时点 | iter-1 首件修复（易用性专项不留死端） |
| 分屏双 pane（C116）处置 | iter-4 随 TabBar + 滑落守卫——实际未滑落，全范围交付 |
| C123 列表键盘流 | 延期 v0.22（与分屏反馈合并评估） |
| 方向④引导形态 | 轻面（空态行动引导 + 状态栏到期位）；C125 重 tour 留 Backlog |
| 生产就绪总档 Bronze | 单人自用装机口径「Bronze+差距披露」放行 |
| v0.22 候选池 | D-2 + OBS-2~7 + 变异加固 + ResizeObserver + OBS-1 子机制观测面（池行在册） |

### 5.3 本轮 RESOLVED

- D6 palette view.split 纳入（44→45 受控三点套）
- Phase 1 图标计数勘误（29→30 名，源文件实读核定）
- Phase 2 设计门禁（batch4 §7.4 分歧五面双侧闭合 + 键帽族案 B 定案）
- tab-state 测试计数勘误（文档 13 例 → 实跑 7 例权威；机械计数纪律）
- **D-1 加密索引泄漏**（iter-5b 手术轮闭合——OPEN-DECISIONS 行就地 RESOLVED）

---

## 六、交付物清单

### 6.1 发布产物（v0.21.0，源码仓库 release\）

| 产物 | 大小 | SHA256 |
|---|---:|---|
| LocalKnowledgeBase-portable-0.21.0.exe | 84,936,302 B | 6e2dbc0be97c82a1…（独立重算全等） |
| LocalKnowledgeBase-setup-0.21.0.exe | 85,159,685 B | af3c15b2daa7d60c…（独立重算全等） |
| blockmap | 88,943 B | — |
| latest.yml | 367 B | sha512 全等 |

### 6.2 交付文档

- **源码仓库**：`deliverables/expert-team-21/`（docs 三件套 qa-report/rig-report/ops-report + DECISION-LOG 18 条 + OPEN-DECISIONS 登记册 + snapshots 五迭代+iter-5b 回滚锚点 + rig-0.21.0 证据面）
- **工作区同步**：`E:\workspace\笔记本知识库\deliverables\expert-team-21\`（281/281 件 / 17M 源目标一致）
- **部署指引**：`deliverables/expert-team-21/release/DEPLOY.md`（7,387B，明示装机需用户另行确认）
- **旧轮归档**：三轮版报告归档至 `deliverables/expert-team-20/FINAL-REPORT.md`

### 6.3 知识沉淀（Cognee 终沉淀，双库 PipelineRunCompleted）

- project-LocalKnowledgeBase：acdf0ae8-faf3-4104-a2e1-a43d89e8b438（批级关键结论 + 六坑 + 可复用经验）
- agent-memory：1ffe723c-ff9a-4ea1-95af-52bd03e7a177（跨项目工具坑与方法学）

---

## 七、披露项

1. **git 待补披露**：本轮开发期间零 git 环境（Is a git repository: false）——**快照 = 回滚锚点**（snapshots/ 五迭代 + iter-5b 镜像在册）；git 提交待补（与第三轮同口径披露）。
2. **Bronze 差距披露**：可观测（埋点面默认不建 = 范围纪律）+ 发布安全（零 git 环境声明）；单人自用口径成立，商业生产交付口径需重开此项。
3. **工作区垃圾文件 2 件发现**：根目录存在「composed.includes(u)).length」「l.includes('capture-inbox'))」两件疑似残片文件——**决定提及不删**（非本轮产物，处置待用户裁定）。
4. **MCP 工具现状 18 个**（读 13 + 写 5）——开发过程记忆第七节「14 个」为 v0.16.x 期口径，第九节已更新。
5. **装机状态**：**v0.21.0 已装机**（2026-12-25 用户确认，setup 静默安装 exit 0）——装至 `C:\Program Files\LocalKnowledgeBase` 全用户位置（注册表 0.21.0 /allusers；本轮提权环境静默安装默认全用户，与上轮 v0.20.0 按用户 AppData 位置不同，功能无差）；旧 v0.20.0 按用户安装被升级流程净移除；桌面新快捷方式「LocalKnowledgeBase」（公共桌面合并视图）+ 开始菜单条目在位；设置数据（%APPDATA%\local-knowledge-base）与知识库挂载零影响。**遗留项**：旧安装 `E:\tool\zsk\LocalKnowledgeBase`（v0.16.x 时代，无注册表项）+ 桌面「本地知识库」快捷方式——保护区零触未动，清理由用户裁定。

---

## 八、v0.22 候选池（OPEN-DECISIONS 在册，触发 = v0.22 启动或用户提出）

- **D-2** 浏览器面大库响应偏差（search IPC 4.56s vs 节点 369ms ×12.3 / listAll 信封 count null 异常 / boot 13.6s 启动索引窗承载；方法学混杂注记在册）
- **OBS-2~7** 布局观察面（新建零自动聚焦 / TabBar 溢出尾置钮 / 动作行 18 钮拥挤 / palette 同标题 / 960 顶栏次级按钮隐藏）
- **变异定向加固补课**（test-plan §9.1 预案）
- **ResizeObserver 增补**（S4 候选）
- **OBS-1 子机制观测面**（pane 感知 pin 消歧——rig 方法学演进）
- **C123 列表键盘流**（与分屏反馈合并评估）
- **C125 重 tour**（触发条件：rig 发现性痛点实证 ≥2 处或用户明确提出）
- **lineIndex 迁移轮五步 / related-notes 增量缓存升级路径**（承接延续）
- **wrapper 预检定式化**（ops 输入登记）

---

## 九、收官状态

✅ 四门禁全 PASS（QA 质量轮 + rig 双轨验收 + 手术轮 iter-5b + ops 打包）
✅ 五迭代 + 手术轮全交付（四方向 + 死端五处消除）
✅ 测试终态 2307/2307 · 134 文件 · tsc 0 错（终版复跑确认）
✅ 真实库 33.3GB 绝对零触达（ZERO_TOUCH_CONFIRMED）
✅ 交付文档 281 件同步工作区 + 开发过程记忆九节追加 + Cognee 双库终沉淀
✅ OQ 代理裁定汇总落册（OPEN 12 项待用户复核）
✅ 装机执行（2026-12-25 用户确认——v0.21.0 装至全用户位置，旧版净移除，设置/知识库挂载零影响）

**关机已取消**（用户 2026-12-24 指令撤销）——以最终报告收尾，机器保持运行。

**待用户裁定一项**：
1. **OQ 复核**——第五节 OPEN 12 项代理裁定，可随时否决（否决 = 打回修正）。

**遗留清理**：桌面遗留快捷方式「本地知识库.lnk」（12-22 手工创建，指向旧安装 `E:\tool\zsk\LocalKnowledgeBase`）已于 2026-12-25 **经用户确认删除**（核验：删前目标确认 / 删后 Test-Path=False / 公共桌面新版快捷方式完好；桌面知识库快捷方式现仅余 v0.21.0 一个）。旧安装目录本体 `E:\tool\zsk\LocalKnowledgeBase` 在知识库保护区内，零触未动——如需清理由用户手动删除或显式授权（删该子目录不影响知识库数据——数据在 data 联接/工作区）。

---

**报告生成时间**：2026-12-25
**报告生成者**：ZCode 编排者（mvp-dev-expert-team 技能 v2.1.2 执行）
**项目状态**：✅ 第四轮易用性专项收官完成（v0.21.0 打包 + 装机完成）
