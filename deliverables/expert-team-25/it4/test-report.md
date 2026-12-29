# it4 QA 测试报告 — 沉浸阅读面（v0.34.0）

**判定：IS_PASS** ｜ 日期：2026-12-29 ｜ 口径：六路门禁不信自报（全量实跑机械复证）

## 1. 机械核验证据

| 路 | 证据 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` exit 0 | 零错 ✓ |
| 测试基线 | `npm test` 全量 **146 文件 / 2405 例全绿**（10.02s）——基线 145/2398 → +1 文件/+7 例（typewriter 6 + config-store lineWidth 1），只增不减 ✓ | 绿 |
| DEF-1 注释平衡 | global.css `/*` 433 = `*/` 433（node 实测；it3 后 429 → 本轮 +4 对：行宽端点×2 行内 + 覆盖块头注 + EOF 分区头注） | 守恒 ✓ |
| 依赖冻结 | runtime 9 / dev 12（零新增；version 0.34.0） | 冻结 ✓ |
| 触碰面 | store.ts 零触（git status 全轮实证）；palette 47/overlayOpen 23/shortcuts 131/icon 30/tokens 必备名单/PREFS_VERSION 4 零触 | ✓ |
| 打包产物 | setup **85,317,715 B** / portable **85,094,388 B** / asar 26,415,124 B；asar 提取实证：main `lineWidth`×11、renderer `data-line-width|reading-line-width`×6 / `tw-active`×1 / `阅读行宽`×2、css `tw-dim-opacity|data-line-width`×5、版本双证 0.34.0 | ✓ |

## 2. 守护碰撞受控更新登记（两轮跑测显形，全部登记链追加式）

**首跑三红**：
1. batch7-contract-guards :222 token 计数钉 :root 段 **124→127**（it4 +3 token：--layout-reader-width-compact/-wide + --tw-dim-opacity；C18/C19 分区内新增合法先例；batch7 零插入语义系该批承诺不延及后续迭代——title/注释/断言三处登记）。
2. config-store.test :617 theme 测试 reading 严格形补 `lineWidth: 'medium'`。
3. settings-search.test :69 行数钉 **32→33**（reading-line-width 行随批同步）。

**初跑已登记**（design §3 在册）：settings-dialog 行钉 27→28；config-store DEFAULTS 夹具 + 五处严格断言（normalize 补形/patch 沿用/落盘/toPublic/theme）；外部夹具三处（backup-schedule-config/siyuan-sync-manager/backup-scheduler）。

**调研漏查教训登记**：settings-search 行数钉与 batch7 token 计数钉为绝对值钉（非相对钉），design §3 预判「相对钉自适应」有误——已勘正 design 并全登记。

## 3. AC 对照（prd.md §3）

- AC-1/2（打字机淡出面）：纯核 6 例绿（命中/间隙/空表/单块/越界/平距）；CSS 作用域 .app.focus-mode 仅惰性覆盖；rAF 节流 + 卸载清理实现在位（ViewerEditor）。**视觉核验归末版联验 rig 轮**（焦点模式滚动淡出效果——it1 canvas/it2 RecallDialog/it3 智能文件夹同款登记）。
- AC-3（行宽三档）：config normalize 用例绿（合法保留/非法回落/缺键补默认/patch 字段合并）；属性接线 + CSS 覆盖块 asar 实证。**档位切换视觉核验归 rig 轮**。
- AC-4：守护受控登记全链在册（§2）。
- AC-5：基线 2405 ≥2398 ✓ / typecheck ✓ / 零新增依赖 ✓。

## 4. 残余风险登记

- 打字机标记在 C121 分片增量渲染增长期为近似（滚动兜底重选——design §6 登记不修）。
- 淡出 0.35 观感与行宽三档实际排版归 rig 轮人工核验（用户口味面，可调 token 单点）。