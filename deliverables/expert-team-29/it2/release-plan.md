# expert-team-29 iter-2 — 发布计划（v0.43.0）

## 1. 版本

`package.json` 0.42.0 → **0.43.0**（minor：新增分屏把手拖拽 CR-30）。`CHANGELOG.md` 追加 `## [0.43.0] - 2027-01-01`（Added: split-drag 纯函数核 / SplitDivider 把手 / --split-ratio 变量驱动 / CSS iter-2 分区；Internal: 基线 2546→2571 + rig QA 修复面两项）。版本钉 `brand-legal-guards.test.ts` 同轮同步。

## 2. 产物（`npm run pack`，仅打包不装机）

| 产物 | 字节数 |
|---|---|
| `release/LocalKnowledgeBase-setup-0.43.0.exe` | 85,319,150 |
| `release/LocalKnowledgeBase-portable-0.43.0.exe` | 85,117,969 |
| `release/LocalKnowledgeBase-setup-0.43.0.exe.blockmap` | 89,161 |

构建 exit 0（最终代码三轮打包：10:34 初版 → 10:41 option B 前 → 10:43 最终版，产物为最终代码）；win-unpacked 已产出未装机。装机需用户明示（守线）。

## 3. 门禁（放行判据，2027-01-01 磁盘实测）

- `npm test` 164 文件 / 2571 用例全绿（基线 2546，只增不减）✓
- `npm run typecheck` 零错误 ✓
- CSS 注释平衡 446/446（iter-2 分区恰一对标记）✓
- 零新增 npm 依赖 ✓（dependencies 不变）
- 零新增 IPC 频道 / prefs 键 / PREFS_VERSION 零 bump ✓（split 子键既有）
- global.css append-only ✓（token 零新增；既有块零触——iter-2 分区 EOF 追加）
- rig 9227 拖拽走查 7/7 pass + rig 9226 窄窗回归 24/24 pass（零回归）✓
- 未提交 git（按守线：轮内不提交/推送，用户收官裁定）

## 4. 后续

- 收官：FINAL-REPORT + Obsidian 沉淀；装机 v0.43.0 / git 提交推送 / tag 留用户裁定（沿历轮体例：用户明示才执行）。
- P2 冻结面（高对比/forced-colors、tooltip、onboarding、CR-29 图谱键盘遍历、CR-34 列表拖拽排序、CR-31 大库性能台账）待收官后另议。