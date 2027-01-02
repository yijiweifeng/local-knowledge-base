# expert-team-29 iter-1 — 测试报告（v0.42.0 壳层收敛 + 加载态）

## 1. 范围（DECISION-LOG Phase 1 裁定 1/2/3/7/8）

- **裁定 1 壳层收敛**：CommandPalette / QuickSwitcher 列表框收敛至共享 `components/PaletteListBox.tsx`（DESIGN B 共享组件面，非仅 hook）——壳（DialogShell）+ 输入框（`data-autofocus` / `palette-input`）+ 方向键循环导航（ArrowDown/Up 取模、Enter 执行、全 preventDefault、`entryCount>0` 守卫）+ `palette-results` 容器 + 空态插槽；数据构建/行渲染归调用方（分组 vs 扁平产品差异不合并）；`PALETTE_RESULT_LIMIT=50` 单点导出；组件零 window 监听、零 Esc 处理（Esc 仍走 App `closeTopLayer`）。
- **裁定 2 加载态（CR-25）**：`components/LoadingState.tsx` 三 variant（list/block/spinner），`role="status"` + `aria-busy="true"` + `aria-live="polite"`，装饰层全 `aria-hidden`，零图片资源纯 CSS 骨架/spinner。五站点接入：ItemList（list×4 行）/ ViewerEditor（block）/ QueryBlock（spinner）/ ReviewView（list×3 行）/ AiPanel（轻文本保留 + `aria-busy="true"`）。loading ≠ empty 纪律保持，文案逐字保留。
- **裁定 3 SettingsDialog K1**：30 枚 `useCallback` 整块上移至 `if (!open || !config)` 早退之前（config 异步到达前后 hook 数恒定，React #310 结构消除）；`commitPort` 改 `config?.mcp.port` 空安全（deps `[portText, config?.mcp.port, changeMcp]`）。
- **裁定 7 QuickSwitcher 空态（CR-24）**：两分支——`query.trim()==='' && notes.length===0` → EmptyState「暂无笔记」+「新建笔记」CTA（先 close 再 createBlankNote）；否则「无匹配的笔记」零 CTA。裸 div + `palette-empty-hint` 退役。
- **裁定 8 测试环境**：仓库无 jsdom/@testing-library——源码级守卫 + 纯函数 + rig CDP 走查（9227 拖拽留 iter-2）。

## 2. 门禁结果（2027-01-01，磁盘复验）

| 门禁 | 结果 |
|---|---|
| `npm test` | 162 文件 / **2546 用例全绿**（基线 2533，+13） |
| `npm run typecheck` | 零错误 |
| CSS 注释平衡（DEF-1） | 445 open / 445 close |
| `npm run pack` | 构建成功 exit 0（仅打包，不装机） |
| 零新增 npm 依赖 | ✓ package.json dependencies 不变 |
| 版本钉 | package.json / brand-legal-guards 同轮同步 0.41.0→0.42.0 |

新增用例 +13 构成：palette-loading-guards 8 + settings-hook-order-guard 3（新文件 2）+ dialog-shell PALETTE_LISTBOX 调解测试 1 + comment-balance et-29 分区测试 1。

## 3. 实现期修复记录（诚实披露）

- 实现后 8 处既有守卫红，全部受控修复：① batch7 token 计数钉 :root 129→131 / dark 68→70（+2 骨架 token 受控同步）；② dialog-shell MIGRATED/INPUT 名单含 CommandPalette/QuickSwitcher（已不再直接 import DialogShell）→ 移入新 `PALETTE_LISTBOX_FILES` 名单 + 调解测试（零直接 DialogShell import + PaletteListBox 独占 DialogShell/data-autofocus）；③ palette-loading-guards `not.toContain` 被组件注释内字面量（`aria-busy="false"` / `palette-empty-hint`）误触 → 注释改写；④ comment-balance v0.41.0 段贪进 et-29 分区 → 以 et-29 开括号为界截段；⑤ settings-hook-order-guard commitPort 段检查范围错误（早退后 render-section 合法含 config.mcp.port）→ 收窄至 commitPort useCallback 块；⑥ breakpoints mediaBlock 贪捕获末段 960 块外内容 → 改花括号配对提取。
- TS6133：PaletteListBox `activeIndex` prop 未使用 → 从接口/解构/两调用方移除（导航态归调用方，与 DESIGN 一致）。

## 4. 未覆盖（已知限制）

- 运行时焦点时序与方向键循环导航的真实键盘行为：无 jsdom 基建豁免，源码级守卫覆盖结构面；真实键盘走查留 rig CDP（9225 焦点探针已沿 et28 it1 体例，本迭代结构零改不重跑；iter-2 9227 拖拽走查覆盖分屏面）。
- LoadingState 动画视觉（shimmer 1.2s / spinner 旋转）为纯 CSS 结构断言，像素级视觉留装机用户实测。

## 5. 打包产物（`npm run pack`，仅打包不装机）

| 产物 | 字节数 |
|---|---|
| `release/LocalKnowledgeBase-setup-0.42.0.exe` | 85,316,731 |
| `release/LocalKnowledgeBase-portable-0.42.0.exe` | 85,115,546 |
| `release/LocalKnowledgeBase-setup-0.42.0.exe.blockmap` | 89,052 |
| `release/win-unpacked/LocalKnowledgeBase.exe` | （构建产物，未装机） |