# it1 测试报告 — 图谱视图（v0.31.0）｜ IS_PASS

> 日期：2026-12-29 ｜ 口径：全量实跑 + 机械核验（kb-verification-calibers 硬清单过一遍：cd 绝对路径 ✓ / head-vs-head 未涉 / wc 尾换行语义 ✓ / 双根豁免未涉 / tasklist 未涉 / JSON 反斜杠未涉）

## 1. 全量测试

- `npm test`（vitest run）：**140 文件 / 2367 例全绿**（起点 139/2354 → +1 文件 +13 例：graph-layout.test 12 例 + prefs-view-state graph 往返 1 例）。
- `npm run typecheck`：exit 0（唯一 TS6133 未用参数已修复后复证）。

## 2. 守护钉与恒定面

- palette 动作 **45→46 受控更新三点套**：commands.ts view.graph + bulk-pdf-plan.test :57 钉 + kbd-hints.test 例7 顶格钉同轮登记（注释链继承 C116 先例）——两钉全绿。
- kbd-hints 诚实登记：view.graph 零键位绑定 `actionBindingFor → null`（view.weekly/review 同族）；交集面 {help.open} 唯一枚零漂移。
- 恒定零触（全量绿即证）：overlayOpen 22 / shortcuts 131 / icon-paths 30（network 既有）/ tokens 13 / 依赖 runtime 9 + dev 12 冻结。

## 3. 机械核验

- global.css 注释平衡：`/*` 427 = `*/` 427（node 口径；DEF-1 batch6 it10 守护钉同轮全绿）。
- global.css 5875→5911 行：EOF append-only 新分区（图谱视图分区），既有分区零触。
- ItemList 增量：分支 ~17 行 + import 1 行 ≤50 行纪律 ✓；viewSignature 已含 viewMode 零增点；computeVisibleIds 泛化分支自动覆盖（store.ts 零触碰 ✓）。
- prefs 值域五→六：normalizeViewMode 单行扩展 + PREFS_VERSION 零 bump（读侧松弛先例同族）。

## 4. 验收对照（PRD §7）

1. 六段切换含「图谱」+ prefs 持久（prefs-view-state graph 往返例绿）✓（UI 面 rig 视觉核验归末版联验轮）
2. 命令面板 view.graph（计数钉 46 绿）✓
3. 图谱渲染/交互逻辑面 = graph-layout 纯函数 12 例（确定性/收敛/斥力/命中/邻接/半径/退化）✓；canvas 组件面归 rig
4. 空态 EmptyState(network) 在位（组件面代码审查）；暗色适配 = MutationObserver + badge 暗色 token 运行时读取 ✓（rig 复核归末版）
5. 全量 ≥2354+新增 ✓ / typecheck 零错 ✓
6. 零依赖 ✓ / ItemList ≤50 行 ✓ / CSS EOF 追加 ✓

## 5. 遗留与登记

- canvas 组件面视觉核验（渲染/悬停高亮/缩放平移）归 **末版 v0.35.0 联验 rig 轮**（计划内：it3/it4/it5 rig + 末版装机前视觉 smoke）。
- 拖拽不重模拟（v1 简化）/键盘图谱遍历 Backlog——design §7/§4 在册。