# it2 测试报告 — 回顾与统计面（v0.32.0）｜ IS_PASS

> 日期：2026-12-29 ｜ 口径：全量实跑 + 机械核验（kb-verification-calibers 硬清单：cd 绝对路径 ✓ / head-vs-head 未涉 / wc 尾换行 ✓ / tasklist 未涉 / JSON 反斜杠未涉）

## 1. 全量测试

- `npm test`（vitest run）：**143 文件 / 2386 例全绿**（起点 140/2367 → +3 文件 +19 例：recall.test 9 + reading-stats.test 4 + recall-dialog.test 6）。
- `npm run typecheck`：exit 0（一次通过零修复）。

## 2. 守护钉受控更新（三点套 + 四处同步）

- palette **46→47**：commands.ts recall.open + bulk-pdf-plan 钉（:53/:54/:57 三处）+ kbd-hints 例7 钉（:91/:92-96/:99 三处）同轮登记——两钉全绿。
- overlayOpen **22→23**：App.tsx 名单第 23 项（isOverflowMenuOpen() 后追加）+ shortcuts :1128 标题链/:1143 成员断言新增/:1145 计数钉 + batch6 canary :144 期望串同步（C106 同类第五实例登记）——全绿。
- closeTopLayer 插位：noteKeyDialog 之后 lightbox 之前（工具对话框族段末）——shortcut-table 头注链+终态序表+实现三点同轮。
- 恒定零触（全量绿即证）：shortcuts 注册表 9 / icon-paths 30（零新图标）/ tokens 13 / 依赖 runtime 9 + dev 12 冻结 / store.ts 零触碰。

## 3. 机械核验

- global.css 注释平衡：`/*` 428 = `*/` 428（node 口径；首跑 tokens 钉④红——间距裸值 4px/2px 两处，改 var(--space-xs)/删 gap 后复跑全绿）。
- global.css 5911→5978 行：EOF append-only 回顾面板分区，既有分区零触；零裸 hex（全 token）。
- Sidebar 增量 ~12 行（回顾分区，既有族复用零新 CSS）；StatusBar 增量 ~12 行（左组路径位后——右组顺序钉面零触）。
- 日期口径：createdAt ISO 串 slice（零 Date 解析零时区漂移）；「今天」本地历格式化注入——recall.test 以 new Date(2026,11,29) 构造验证。

## 4. 验收对照（PRD §3）

1. AC-1 回顾面板：双入口（Sidebar 按钮 + palette recall.open 同信号源）/ 当天段（命中-同年排除-降序 3 例）/ 随机段（截断-无重复-排除集-clamp 4 例）/ 双显防 / 空态轻提示（组件面代码审查；视觉核验归末版联验 rig）✓
2. AC-2 字数位：CJK 计数/空白排除/minutes 边界 4 例 + 条件渲染零噪声 ✓
3. AC-3 守护钉：46→47 与 22→23 受控链全绿 ✓
4. AC-4 基线 2367→2386 只增 / typecheck 零错 / 零依赖 ✓

## 5. 遗留与登记

- RecallDialog 视觉面（模态排版/暗色适配/长标题省略）归 **末版 v0.35.0 联验 rig 轮**。
- 键盘遍历/焦点管理 Backlog（家族对话框先例零 role 声明——design §7 登记）。
- 连续天数/打卡统计 Backlog（PRD §4 在册）。