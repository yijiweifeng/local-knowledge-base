# expert-team-29 iter-1 — 发布计划（v0.42.0）

## 1. 版本

`package.json` 0.41.0 → **0.42.0**（minor：新增 PaletteListBox / LoadingState / CR-24 空态 + SettingsDialog K1 hook 序修复）。`CHANGELOG.md` 追加 `## [0.42.0] - 2027-01-01`（Added: 壳层收敛三件；Fixed: K1；Internal: CSS/tokens/基线 2533→2546）。版本钉 `brand-legal-guards.test.ts` 同轮同步（沿历轮 bump 同轮同步体例）。

## 2. 产物（`npm run pack`，仅打包不装机）

| 产物 | 字节数 |
|---|---|
| `release/LocalKnowledgeBase-setup-0.40.0.exe` → **`LocalKnowledgeBase-setup-0.42.0.exe`** | 85,316,731 |
| `release/LocalKnowledgeBase-portable-0.42.0.exe` | 85,115,546 |

构建 exit 0；win-unpacked 已产出未装机。装机需用户明示（守线）。

## 3. 门禁（放行判据，2027-01-01 磁盘复验）

- `npm test` 162 文件 / 2546 用例全绿（基线 2533，只增不减）✓（复跑 exit 0，10:34 复核）
- `npm run typecheck` 零错误 ✓
- CSS 注释平衡 445/445（DEF-1）✓
- 零新增 npm 依赖 ✓（dependencies 不变，UI 类零新增裁定）
- global.css append-only：token 双段只增 + EOF iter-1 分区 ✓
- 未提交 git（按守线：轮内不提交/推送，用户收官裁定）

## 4. 后续

- iter-2 v0.43.0 分屏把手拖拽（CR-30，DECISION-LOG 裁定 4/5/6）：`lib/split-drag.ts` 纯函数 + `SplitDivider.tsx`（role=separator + 指针捕获 + 键盘步进）+ App `--split-ratio` 变量接线 + CSS EOF iter-2 分区 + useNarrowTier 守卫（≤1100 禁拖）+ rig 9227 拖拽走查 / 9226 窄窗回归。
- P2 冻结（用户裁定「先 P0 两迭代验证后再扩」已兑现 P0；P1 两迭代=本轮；P2 待收官后另议）。