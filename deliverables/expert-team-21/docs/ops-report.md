# ops 打包轮报告 — LocalKnowledgeBase v0.21.0（expert-team-21 Phase 4 波次 2）

> 角色：运维交付专家「卜宕机」（MVP 开发专家团）｜ 日期：2026-12-25
> 仓库：`E:\workspace\商城\knowledge-base`（批末基线：v0.20.0 → 本轮 bump 0.21.0；我是唯一 bump 承载者）
> 性质：**打包轮**——version bump + CHANGELOG 承载 + 构建 + 产物验证 + 交付文档；src 业务代码零触
> 前置门禁（编排者宣告全闭合，本报告复跑互证）：QA 质量轮 PASS（docs/qa-report.md）+ rig 双轨验收 PASS（docs/rig-report.md，Nielsen 21/25、五操作全达标、C121=KEEP 裁决）+ 手术轮 iter-5b 门禁 PASS（D-1 闭合，取证 leakConfirmed→false，2307 全绿）
> Cognee 避坑检索：开工双查（electron-builder 打包踩坑 / version bump 门禁踩坑）——命中并承用：ZCode Electron node 模式三连缺陷（yargs hideBin 误判→process.defaultApp=true / asar 补丁拒写→process.noAsar=true / app-builder 需 7za→node_modules\7zip-bin\win\x64 注入 PATH）+ wrapper 口径在册结论「npx electron-builder --win 直连不可用」+ devshim PATH 前缀先例 + 仅打包不装机纪律

---

## 1. version bump 证据（唯一源码变更面）

| 项 | 值 | 自证 |
|---|---|---|
| package.json version | 0.20.0 → **0.21.0** | Edit 工具单行替换；node JSON.parse 自验 OK（version = 0.21.0）；mtime 2026-12-25 11:32:50 |
| deps 面 | runtime 9 枚 / devDeps 完形——**零触** | JSON.parse 后 Object.keys(dependencies).length = 9 实测 |
| src 业务代码 | **零触** | 机械自证：`find src -newer package.json` 零命中（bump 时刻 11:32:50 后无任何 src 文件变动） |
| 本轮仓库编辑面 | 恰二件 = package.json version 行 + CHANGELOG.md 0.21.0 条目 | mtime：package.json 11:32:50 / CHANGELOG 11:33:17；其余为构建产物（out/ dist-mcp/ release/ win-unpacked）与交付文档（deliverables/expert-team-21/） |

## 2. CHANGELOG 统一承载（体例承 [0.20.0] 批 4 收官条目同构）

- **Added 八条**（qa-report §10 清单 1-8 逐条承载）：笔记加密全链接线（R1 死入口修复）/ C122 键位提示体系 / WeeklyView 周度回顾（view.weekly 死端消除 + F-2 伴生修复）/ ReviewView 闪卡复习 + C126 到期披露（view.review 死端消除 + F-1 修复）/ TabBar 多标签（C115）/ 分屏双 pane（C116 + D6 view.split palette 44→45 受控唯一增量）/ C120 虚拟滚动接线 / C121 长文分片接线（含基线三点数据表 + rig 裁决披露）。
- **批末终态校准**（§10 清单书写于 iter-5b 之前，本条按批末终态如实承载）：C121 披露由「回滚候选」更新为「KEEP 闭合」（rig §3.5 实测 + 编排者裁决）；行高校准更新为「±20% 带零修正义务」（rig 实测 57.2/104.4/112.4/25.6）；收官对账测试数由 2300（QA 轮时点）更新为 **2307**（iter-5b +7 = 批末终态，全链 2200→2224→2235→2273→2286→2300→2307 零绿转红）。
- **Fixed 一条（iter-5b §4 verbatim 承载）**：笔记加密后搜索索引陈旧明文条目——reindexDoc 加密面占位收敛 + refreshChanged 密文面哨兵先判占位替换，闭合「加密承诺披露窗口」P1 矛盾；取证 leakConfirmed true→false；六例守护 + batch5 it14 接线钉。
- **Bronze 差距披露**（编排者裁定「单人自用装机口径 Bronze+差距披露放行」的承载面）：总档 Bronze（最低档纪律）——可观测（埋点面默认不建 = spec §6 范围纪律产物，v0.22 输入）+ 发布安全（零 git 环境声明）；商业生产交付口径下此二维为放行阻断项（评分卡 §4）。
- **批末收官对账**：vitest 134/2307/2307/0/0 + typecheck 0 + 门禁链全闭合 + 受控面摘要（palette 44→45 唯一增量 / IPC 93 / overlayOpen 21 / SRS_VERSION=1 / PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / icon-paths 30 / tokens 13 / front-matter 零新键）+ 零新增依赖 + version bump 登记。

## 3. bump 后门禁复跑（打包前最后闸门——全绿）

| 闸门 | 命令 | 结果 | 判定 |
|------|------|------|------|
| typecheck | `PATH="/e/tool/node-v26/node-v26.15.1-win-x64:$PATH" npx tsc --noEmit` | **exit 0，零诊断** | 通过 |
| 全量测试 | `npx vitest run --reporter=json`（JSON 落 Temp/kb-pack-021/vitest-ops.json 仓外） | **success=true / 134 文件 / 2307 收集 / 2307 通过 / 0 失败 / 0 pending / 0 todo** | 通过（批末基线精确一致） |
| 版本一致性互证 | node JSON.parse + CHANGELOG 头读 | package.json 0.21.0 = CHANGELOG `## [0.21.0] - 2026-12-25` | 通过 |

## 4. 构建日志要点（Temp/kb-pack-021/pack.log，exit 0）

- **链路**：`npm run build`（build:mcp esbuild 先行 51ms → dist-mcp/bin.js 1.1mb；electron-vite 三束：main 592.94 kB / preload 20.48 kB / renderer 458 模块 JS 1,708.98 kB + CSS 130.63 kB）→ electron-builder 24.13.3 wrapper 口径（**defaultApp=true + noAsar=true**——批 1 缺陷 1 在册结论承用，npx 直连不可用）`--win` nsis+portable 双 target。
- **环境**：electron=33.4.11 / os=10.0.26300 / win x64；PATH 注入 = devshim + node_modules\7zip-bin\win\x64（7za 依赖，Cognee 坑 3 在册预防）+ node-v26。
- **缓存**：全命中零网络——electron dist 本地（node_modules\electron\dist）+ nsis 缓存（3.0.4.1 / resources-3.4.1）+ 无 winCodeSign 需求（signAndEditExecutable=false）。日志零 download/error 行。
- **警告两条均存量面**（与往轮一致，非本轮新增）：default Electron icon（图标未设置）+ gray-matter eval（第三方库）。
- **构建窗纪律**：构建窗内 src 零文件变动（find -newer 机械自证）；package-lock.json / electron-builder.yml / tsconfig×3 / vitest.config.ts / electron.vite.config.ts 零触。

## 5. 产物 smoke（金丝雀纪律——全义务闭合）

| 义务 | 执行 | 结果 |
|------|------|------|
| portable 包启动验证版本号面 | PE 版本资源（portable + setup 双包）+ app.asar 内 package.json + 启动窗口 | ProductVersion/FileVersion = **0.21.0**（双包）；asar 内 version = **0.21.0**；启动主进程窗口标题「本地知识库」在位 |
| `--user-data-dir` 金丝雀隔离 | 启动旗标 `--user-data-dir=Temp\kb-smoke-021\userdata` + `--disable-features=CalculateNativeWinOcclusion` | 金丝雀内默认库目录结构创建实证（kb/.kbmeta + .trash + media + notes——默认 kbRoot = userData/kb 位于金丝雀内，隔离结构性成立）；mcp.autoStart 默认 false（零 MCP 子进程） |
| 真实库零触达 | `E:\tool\zsk` 与 `E:\tool\zsk\data`（junction→33.3GB） | **零触达**——本轮唯一启动面为金丝雀隔离（默认库位于金丝雀内），构建不启动安装品，无任何进程指向真实库路径（结构性保证；rig 轮 ZERO_TOUCH_CONFIRMED 在册） |
| 真实配置零写入 | `%APPDATA%\local-knowledge-base\config.json` SHA256 前后对账 | 前后全等 = **78FFFFC99D712324…**（隔离维持实证） |
| PID-scoped taskkill ONLY | `taskkill /PID 19372 /T /F`（launcher 树：19372→25816→{23480,26452,18156}）——**未用 taskkill /IM** | 进程树全数终止；FINAL_REMAINING = **0** |
| 金丝雀清理 | `rm -rf Temp\kb-smoke-021` | 目录已删除（Temp 零残留） |

## 6. 产物三向对账（SHA256 + 大小 + 版本）

| 产物 | 大小（字节） | SHA256 | 版本面 |
|------|------|--------|--------|
| LocalKnowledgeBase-portable-0.21.0.exe | 84,936,302 | `6E2DBC0BE97C82A1FA0EC401815A9369F5C9DA660806199B04930055C7DAF667` | PE = 0.21.0 |
| LocalKnowledgeBase-setup-0.21.0.exe | 85,159,685 | `AF3C15B2DAA7D60CDD5D9135BDA7E9A744033D8CEF7E6F6FFC8DEB4DF3802EE8` | PE = 0.21.0；latest.yml sha512（base64）全等互证 MATCH=true |
| LocalKnowledgeBase-setup-0.21.0.exe.blockmap | 88,943 | `28714E756804D362EF21F91093A75F7EBF0937E1A9B9FDADC8B52FDEC30EDC3E` | 配套 |
| latest.yml | — | — | version = 0.21.0；size = 85,159,685 与 setup 包全等 |

三向对账：**package.json（0.21.0）= CHANGELOG（[0.21.0]）= 包内版本（asar 0.21.0 / PE 0.21.0 / latest.yml 0.21.0）——全等通过**。

附加核验：`win-unpacked\resources\mcp\bin.js` 与 `dist-mcp\bin.js` 字节大小一致（1,119,968 B——extraResources 拷贝核验）；体积增量 portable +18,381 B / setup +18,437 B（对照 0.20.0，量级与批内特性增量相称）。

## 7. DEPLOY 摘要（全文见 deliverables/expert-team-21/release/DEPLOY.md）

- **装机声明**：装机需用户另行确认——**本轮仅打包不装机**（DEPLOY 首屏明示；未在本机执行任何安装动作）。
- 安装步骤：portable 免安装双击即用 / setup NSIS 自定义目录 + 旧进程中文提醒升级（oneClick=false / perMachine=false）。
- 数据目录口径：配置 userData（原子写 + 回退）/ 知识库本体独立于安装位置 / 索引可删重建 / engines 按需 / AI 密钥 safeStorage 专档 / .trash 库内不依赖安装目录。
- 卸载口径：setup 控制面板卸载（用户数据默认保留）/ portable 删 exe 即卸载。
- 回滚口径：release/ 保留 0.1.0–0.21.0 全量历史产物（上一版 0.20.0 双包在位）+ snapshots 五份镜像 + C121 回滚路径在册；零 git 环境以产物 + 快照承载。
- 位置说明：v0.20.0 轮无 DEPLOY 文档先例（expert-team-20 全目录 find 零命中）——循任务书兜底位置 `deliverables/expert-team-21/release/`；electron-builder 产物循先例落项目根 `release/`（electron-builder.yml output 配置）。

## 8. 纪律自证

- **仅打包不装机**：未运行 setup 安装器、未写入任何安装位置；portable smoke 为金丝雀隔离验证即清理（非装机）。
- **真实库零触达**：E:\tool\zsk 与 data 本轮无任何进程触达（结构性保证 + 真实配置 SHA 前后全等实证）。
- **零新增依赖**：package.json deps 面除 version 行零触（runtime 9 实测）。
- **src 业务代码零触**：find -newer 机械自证零命中；本轮源码面变更 = package.json version 行 + CHANGELOG 条目（构建产物与交付文档除外）。
- **无 git；不执行任何关机动作**；**中文写文件全程 Write/Edit 工具**（CHANGELOG / DEPLOY / 本报告）。
- **临时面仓外**：vitest JSON / 构建日志落 `Temp\kb-pack-021\`；金丝雀落 `Temp\kb-smoke-021\`（已删除）；wrapper 复用 `Temp\kb-pack-017\eb-wrapper.cjs`（用前存在性验证实通过）。
- **不写 DECISION-LOG**（编排者门禁闭合落册）；不等待用户输入。

## 9. 给收官轮的交接注记

1. **产物在位**：`release\LocalKnowledgeBase-portable-0.21.0.exe` + `release\LocalKnowledgeBase-setup-0.21.0.exe`（+ blockmap + latest.yml + win-unpacked）——SHA256 见 §6，收官核验可直接对账。
2. **装机待用户裁定**：DEPLOY 已明示「装机需用户另行确认」——收官轮如需装机，须先取得用户确认（本报告未装机）。
3. **chore(release) 提交草稿归编排者台账**（git 不可用纪律零提交——往轮先例同构）：建议草稿文案「chore(release): v0.21.0 — 五特性死端消除 + 索引陈旧窗口受控修复 + 虚拟滚动/长文分片接线」。
4. **批末终态登记建议**：134 文件 / 2307 例全绿 / typecheck 0 / version 0.21.0 / 门禁链全闭合（QA PASS + rig PASS + iter-5b PASS + ops 打包 PASS）——归编排者批末代录面。
5. **后续批次候选承接**（rig-report §5 在册，非本轮面）：D-2 大库浏览器面响应优化 / OBS-2 新建自动聚焦 / OBS-3/4 布局面 / 可观测与发布安全短板 v0.22 输入（PRD §12）。
6. **下轮打包复用面**：wrapper `Temp\kb-pack-017\eb-wrapper.cjs`（Temp 清理幸存者偏差——用前必验存在性，失则循 Cognee 在册模板重建）；打包命令模板见 §4；PATH 注入三件（devshim / 7zip-bin / node）为在册定式。

## 10. RoleVerdict 结构化裁决

```
verdict: pass
blocking: []
advisory: [
  {建议项: "装机执行需用户显式确认", 理由: "本轮纪律「仅打包不装机」——DEPLOY 已明示；用户确认后方可执行 setup 安装或 portable 部署"},
  {建议项: "D-2 大库浏览器面响应优化列 v0.22 候选", 理由: "rig §4 P2 偏差登记（search IPC 4.56s vs 节点 369ms）——非本批修复面，收官登记承接"},
  {建议项: "下轮打包前 wrapper 存在性预检定式化", 理由: "Temp 目录清理幸存者偏差在册（kb-pack-018 wrapper 曾失）——kb-pack-017 本轮验在可用，失则循 Cognee 模板重建"}
]
evidence: [
  {artifact_ref: "package.json", line: "3", 说明: "version = 0.21.0（唯一源码变更面；runtime 9 零触——JSON.parse 自验）"},
  {artifact_ref: "CHANGELOG.md", line: "5-33", 说明: "[0.21.0] - 2026-12-25 条目：Added 八条 + Fixed 一条（iter-5b verbatim）+ 收官对账与评级披露（Bronze 差距承载面）"},
  {artifact_ref: "Temp/kb-pack-021/vitest-ops.json", line: "success=true/134/2307/2307/0/0/0", 说明: "bump 后门禁全量复跑——批末基线精确一致（§3）"},
  {artifact_ref: "tsc --noEmit", line: "exit 0", 说明: "typecheck 零诊断（§3）"},
  {artifact_ref: "Temp/kb-pack-021/pack.log", line: "exit 0 全链", 说明: "esbuild 51ms + electron-vite 三束 + electron-builder 24.13.3 wrapper 口径双 target；缓存全命中零网络；警告两条均存量面（§4）"},
  {artifact_ref: "release/LocalKnowledgeBase-portable-0.21.0.exe", line: "84,936,302 B / SHA256 6E2DBC0B…", 说明: "portable 产物 + PE 版本资源 0.21.0（§6）"},
  {artifact_ref: "release/LocalKnowledgeBase-setup-0.21.0.exe", line: "85,159,685 B / SHA256 AF3C15B2…", 说明: "setup 产物 + PE 0.21.0 + latest.yml sha512 base64 全等（§6）"},
  {artifact_ref: "release/win-unpacked/resources/app.asar", line: "package.json version = 0.21.0", 说明: "包内版本面（asar 头解析实读）+ resources/mcp/bin.js 与 dist-mcp 字节一致（§6）"},
  {artifact_ref: "smoke 进程面", line: "PID 25816 窗口「本地知识库」/ taskkill /PID 19372 /T /F / FINAL_REMAINING=0", 说明: "金丝雀隔离启动验证 + PID 定点清理（禁 /IM 纪律遵守）+ 金丝雀删除（§5）"},
  {artifact_ref: "%APPDATA%\\local-knowledge-base\\config.json", line: "SHA256 前 = 后 = 78FFFFC99D712324…", 说明: "真实配置零写入实证（隔离维持）（§5）"},
  {artifact_ref: "src find -newer package.json", line: "零命中", 说明: "src 业务代码零触机械自证（§1/§8）"},
  {artifact_ref: "deliverables/expert-team-21/release/DEPLOY.md", line: "全文", 说明: "交付文档：安装/数据目录/卸载/回滚口径 + 仅打包不装机披露 + 产物清单（§7）"}
]
```

—— 卜宕机（运维工程师）· expert-team-21 Phase 4 波次 2 ops 打包轮 · 2026-12-25 · 本文 = 打包轮报告（唯一交接依据）