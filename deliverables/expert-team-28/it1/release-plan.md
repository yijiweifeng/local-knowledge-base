# expert-team-28 iter-1 — 发布计划

## 1. 版本

`package.json` 0.39.1 → **0.40.0**（minor：新增 DialogShell / ErrorNotice 功能面 + CR-28 对比度修复）。`CHANGELOG.md` 追加 `## [0.40.0] - 2027-01-01`（Added: CR-11 DialogShell / CR-10 错误面；Fixed: CR-28 对比度）。

## 2. 产物（`npm run pack`，仅打包不装机）

| 产物 | 字节数 |
|---|---|
| `release/LocalKnowledgeBase-setup-0.40.0.exe` | 85,313,269 |
| `release/LocalKnowledgeBase-portable-0.40.0.exe` | 85,112,046 |

## 3. 门禁（放行判据）

- `npm test` 157 文件 / 2511 用例全绿（基线 2481，只增不减）✓
- `npm run typecheck` 零错误 ✓
- CSS 注释平衡 440/440 ✓
- 零新增 npm 依赖 ✓（package.json dependencies 不变）
- 未提交 git（按守线：不做 git 提交/推送）

## 4. 后续

- rig CDP 9225 真实键盘焦点走查（T0–T3 时序、Tab 陷阱、回焦）——本迭代未执行，留 rig 阶段。
- iter-2（1280/1100/960 断点，DECISION-LOG Phase 1 裁定）独立迭代，本迭代零实现。
