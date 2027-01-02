# expert-team-29 iter-2 — 测试报告（v0.43.0 分屏把手拖拽）

## 1. 范围（DECISION-LOG Phase 1 裁定 4/5/6 + Phase 2 轮中登记）

- **裁定 4 拖拽落盘**：`lib/split-drag.ts` 纯函数核（`ratioFromPointerX` 线性换算零 clamp + `stepRatio` 步进 + 步长常量）+ `components/SplitDivider.tsx` 把手——pointermove 只写 `setSplitInSession` 会话镜像（零 prefs 写），pointerup 一次性 `setSplitEnabled` 落盘；pointercancel 回滚拖拽前 ratio 并落盘回滚值（E40）。
- **裁定 5 键盘步进**：Arrow ±0.02 / Shift ±0.10 / Home→0.2 / End→0.8，每键单写；clamp 一律归 `setSplit` 纯核（把手层零自写界值常量——E33 源码守卫：零 `SPLIT_RATIO_*` import、零 `Math.min/max`）。
- **裁定 6 窄窗守卫**：`useNarrowTier` 消费，list-narrow/drawer 档处理器摘除 + tabIndex -1 + aria-hidden（JS 守卫）+ 既有 1100 档 CSS display:none（双保险）。
- **E37 变量驱动**：App 写 `style={{ '--split-ratio': split.ratio }}` + `data-split-ratio` 披露保留；CSS iter-2 分区 paneA `flex: 0 0 calc(var(--split-ratio, 0.5) * 100%)`；把手 hit area 12px（coarse 24px）+ `::before` 1px 视觉线 + hover/focus accent + is-dragging 拖拽态。
- **K1 hook 序纪律**：零条件早退（hook 数恒定），narrow 派生居全部 hook 之后——轮中自纠（初版 useCallback 在条件 return 后 = React #310 同类结构，实现期即重构）。

## 2. 轮中两项设计决定（rig 兼容性驱动，DECISION-LOG Phase 2 登记）

1. **窄档守卫形态**：原方案「list-narrow/drawer 档 return null」破坏 et28 窄窗既有面——`:nth-child(3)` 退化规则依赖 divider 占位（return null 后 paneB 漏隐藏）+ et28 rig 旧探针要求窄档 `dividerDisplay === 'none'`（元素缺席则 null 回归）。改「元素保留 DOM + 处理器摘除 + tabIndex -1 + aria-hidden」，双保险语义不变。
2. **≤1100 paneA 全宽**：rig D6 实测捕获 flex-basis 零 grow 致单 pane 530/680 空白带；iter-2 分区内补 `@media (max-width: 1100px) { .viewer-panes > .viewer:first-child { flex: 1 } }`（既有 et28 1100 块零触——append-only），复跑 D6 paneA=680/680 验证。

## 3. 门禁结果（2027-01-01，磁盘实测）

| 门禁 | 结果 |
|---|---|
| `npm test` | 164 文件 / **2571 用例全绿**（基线 2546，+25） |
| `npm run typecheck` | 零错误 |
| CSS 注释平衡（DEF-1） | 446 open / 446 close（iter-2 分区恰一对标记） |
| 零新增 npm 依赖 | ✓ dependencies 不变 |
| 计数钉 | overlayOpen/shortcut-table/prefs 零变更（test-plan §3 表）；版本钉 0.42.0→0.43.0 同轮；batch5 it11 canary 受控同步 |
| `npm run pack` | 构建成功（仅打包，不装机） |

新增用例 +25 构成：split-drag 纯函数 6 + split-divider-guards 17（含 E38 全宽修复钉）+ breakpoints E44 coarse 扫描 1 + comment-balance iter-2 分区 1。

实现期既有守卫红 5 处受控修复：batch5 it11（viewer-panes 变量接线 + SplitDivider 替换裸 div）；注释字面量误触 ×3（split-drag/SplitDivider 头注 SPLIT_RATIO 字样改写）；守卫测试自身 ×2（K1 断言自比较笔误 + E35 条件形态未同步）。

## 4. rig 9227 拖拽走查（E45 ①–⑦，真实指针/键盘注入）

探针 `deliverables/expert-team-29/it2/rig-split-drag-probe.mjs`（自启 Electron + 隔离 user-data-dir + taskkill 清理残留 0；结果 JSON 同目录）。**7/7 断言全过，exit=0。**

| 断言 | 场景 | 结果 | 证据摘要 |
|---|---|---|---|
| D1 ① | 1400 档拖拽 | pass | base=0.5 mid=0.65（isDragging=true）after=0.65 paneA=559/860（=0.65×860 精确跟踪） |
| D2 ② | 越界拖拽 | pass | 左越界=0.2 右越界=0.8（clamp 纯核承接） |
| D3 ③ | 落盘持久化 | pass | 0.78 → reload → 0.78 恢复（cssVar 同步） |
| D4 ④ | 键盘微调 | pass | focus=true；End=0.8 / ArrowLeft=0.78 / Shift+ArrowLeft=0.68 / Home=0.2 / End2=0.8 |
| D5 ⑤ | pointercancel 回滚 | pass | cancel 前=0.78 mid=0.5 回滚后=0.78 isDragging=false |
| D6 ⑥ | 960 档隐藏 | pass | dividerDisplay=none / aria-hidden=true / tabIndex=-1 / 第三子隐藏 / paneA=680/680 全宽 |
| D7 ⑦ | 1400 恢复 | pass | dividerDisplay=block / tabIndex=0 / aria-hidden 缺席 / 双 pane 恢复 |

诚实披露：① pointercancel 无 CDP 注入面——合成 PointerEvent 派发（pointerId 经注入监听器捕获真实值），回滚链路真实走 endDrag(cancel=true) 分支；② Browser 域 -32601（历史坑）退 Emulation.setDeviceMetricsOverride（仅改渲染视口，innerWidth 随之变化）；③ 不做截图（CDP 物理限制），只报告 DOM/计算样式/属性实测。

## 5. rig 9226 窄窗回归（et28 既有 24 条断言）

**24/24 pass，零回归**（et28 原结果已备份 `rig-narrow-probe-results-et28-original.json`）。关键面：L3 1100 单 pane 退化（dividerDisplay=none / thirdDisplay=none / childCount=3）✓；D4 960 抽屉档单 pane ✓；R2 1400 回归双 pane 恢复（dividerWidth=12 新 hit area）✓——option B 形态（元素保留 DOM）实证兼容。

## 6. 未覆盖（已知限制）

- 触屏真实触摸序列（coarse 指针 24px hit area 为 CSS 结构断言 + E44 扫描，真实 coarse 设备走查留装机用户实测）。
- 拖拽中 pane 内容滚动锁定（is-dragging overflow hidden）为 CSS 结构断言；rig 未注入滚动冲突序列。