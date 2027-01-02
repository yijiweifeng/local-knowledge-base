# Changelog

本文件记录项目的所有重要变更。版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.43.0] - 2027-01-01

### Added
- 分屏把手拖拽（expert-team-29 iter-2 P1，CR-30，DECISION-LOG Phase 1 裁定 4/5/6）：① 纯函数核 `lib/split-drag.ts`——`ratioFromPointerX` 指针 x → ratio 线性换算（零 clamp，clamp 归 `setSplit` 纯核；rect 无效回落 0.5）+ `stepRatio` 步进叠加 + 键盘步长常量（Arrow ±0.02 / Shift ±0.10 / Home 0.2 / End 0.8）。② `components/SplitDivider.tsx` 把手——`role="separator"` + `aria-orientation="vertical"` + valuemin/max/now（百分比整数）+ `tabIndex=0` + `aria-label`；指针捕获拖拽（pointermove 只写 `setSplitInSession` 会话镜像零 prefs 写，pointerup 一次性 `setSplitEnabled` 落盘；pointercancel 回滚拖拽前 ratio 并落盘回滚值）；键盘微调每键单写；窄档守卫 `useNarrowTier`（list-narrow/drawer 档不可见不可交互，CSS 隐藏双保险）；hook 序纪律（全部 hook 先于条件 return，K1 同族）。③ App 右区容器写 `--split-ratio` CSS 变量 + `data-split-ratio` 披露保留；裸 div 把手退役。④ global.css append-only EOF iter-2 分区——paneA `flex: 0 0 calc(var(--split-ratio, 0.5) * 100%)` + 把手 hit area 12px（coarse 24px）+ `::before` 1px 视觉线 + hover/focus accent + is-dragging 拖拽态（user-select none / pane overflow hidden / touch-action none）。零新 token（accent/border-strong 既有）、零新 IPC 频道、零新增 npm 依赖。

### Internal
- 测试基线 2546 → 2571（+25：split-drag 纯函数 6 + split-divider-guards 17 + breakpoints E44 coarse 扫描 1 + comment-balance iter-2 分区 1；测试文件 162 → 164）；batch5 it11 App 挂载 canary 受控同步（viewer-panes 变量接线 + SplitDivider 替换裸 div）；版本钉 0.42.0→0.43.0 同轮同步；CSS 注释平衡 445 → 446（iter-2 分区恰一对标记）。
- rig QA 修复面（9227 走查 D6 实测驱动）：① 窄档把手守卫改「元素保留 DOM + 处理器摘除 + tabIndex -1 + aria-hidden」（原 return null 会致 et28 窄窗 :nth-child(3) 退化规则失效 + 旧探针 dividerDisplay null 回归——双保险语义不变）；② ≤1100 paneA `flex: 1` 全宽承接（flex-basis 零 grow 致单 pane 530/680 空白带——iter-2 分区内补规则，既有 et28 1100 块零触）。

## [0.42.0] - 2027-01-01

### Added
- 壳层收敛 + 加载态（expert-team-29 iter-1 P1，DECISION-LOG Phase 1 裁定）：① CommandPalette / QuickSwitcher 列表框收敛至共享 `components/PaletteListBox.tsx`（壳 + 输入框 + 方向键循环导航 + 列表容器 + 空态插槽；数据构建与行渲染归调用方，分组 vs 扁平产品差异不合并；`PALETTE_RESULT_LIMIT` 单点；DialogShell 焦点时序零改）。② CR-25 统一加载态 `components/LoadingState.tsx`（list/block/spinner 三 variant，`role="status"` + `aria-busy` + 装饰层 `aria-hidden`，零图片资源纯 CSS 骨架/spinner；五站点接入——ItemList 4 行骨架 / ViewerEditor 块骨架 / QueryBlock spinner / ReviewView 3 行骨架 / AiPanel 轻文本 + `aria-busy`；loading ≠ empty 纪律保持，文案逐字保留）。③ CR-24 QuickSwitcher 空态接入 `EmptyState` 两分支（无匹配零 CTA / 空库「新建笔记」CTA 先关再建），裸 div 退役。

### Fixed
- SettingsDialog hook 序隐患（K1，React #310 同类结构）：30 枚 `useCallback` 整块上移至 `if (!open || !config)` 早退之前（config 异步到达前后 hook 数恒定），`commitPort` 的 `config.mcp.port` 改 `config?.mcp.port` 空安全；新增 `settings-hook-order-guard.test.ts` 守卫钉死「早退后零 hook」。

### Internal
- global.css append-only EOF 新增 iter-1 分区（骨架/spinner 样式，DEF-1 注释平衡 442 → 445）；token 分区只增 `--skeleton-bg` / `--skeleton-shimmer`（light/dark 双段）；测试基线 2533 → 2546（+13，新增 palette-loading-guards / settings-hook-order-guard 与计数钉受控同步）；零新增 npm 依赖。

## [0.41.0] - 2027-01-01

### Added
- 窄窗响应式三档（expert-team-28 iter-2 CR-17，DECISION-LOG Phase 1 裁定：1280/1100/960 三档，820 否决、主窗 minWidth 960×600 保持）：断点唯一源 `lib/breakpoints.ts`（`BREAKPOINTS` 1280/1100/960 + `tierForWidth` 四 tier 含界纯函数）与 `hooks/useNarrowTier.ts`（resize 监听）；`@media (max-width: 1280px)` 阅读列 compact 680px、`1100px` 列表列 280px（新增 `--layout-list-width-compact` token）+ BulkActionBar fixed 居中流式 + 状态栏路径位隐藏 + 分屏退化单 pane（`split.enabled` 状态保留、宽档恢复）、`960px` 侧栏抽屉（`data-sidebar-open` + scrim + 顶栏抽屉钮，开合态纯会话零持久化）。App 顶栏 4 钮收起改由 `useNarrowTier` 的 drawer 档驱动，零 `TOPBAR_NARROW_WIDTH` 常量；窄态一次性 hint 保留。global.css append-only EOF 三档分区（DEF-1 注释平衡 442/442）。新增测试：`lib/__tests__/breakpoints.test.ts`（阈值边界 + CSS/TS 同源 + 三档规则）、`hooks/__tests__/narrow-tier.test.ts`（App 接入源码守卫）、`styles/__tests__/comment-balance.test.ts`（DEF-1 分区守卫）。

## [0.40.0] - 2027-01-01

### Added
- 可达性地基 iter-1（expert-team-28，DECISION-LOG Phase 1 裁定）：① CR-11 统一 DialogShell——22 个 modal-mask 文件分四批迁移至 `components/DialogShell.tsx`（T0 记录触发元素、rAF 初始焦点、Tab 陷阱实时重算边界、focusin 兜底、关闭回焦；props 零 `open`/`running`）；全部对话框补 `role="dialog"` + `aria-modal`，危险确认默认聚焦取消钮、输入型聚焦主输入（`data-autofocus` 取代 `autoFocus` 残留）；任务锁遮罩/Esc no-op 守卫逐文件保留，Esc 仍只走 App window keydown → `closeTopLayer` 零改层序；ErrorBoundary 豁免（保留 `role="alert"`，挂载后聚焦「重新加载界面」）。② CR-10 统一错误面——L1 StatusBar 单槽不变 + L2 `ErrorNotice`（`role="alert"`、映射表标题、原始消息仅进详情折叠区、重试仅安全重入、手动关闭无自动消失）+ L3 ErrorBoundary；`lib/error-map.ts` 映射 KbError code → 中文标题（未知错误「操作失败」）；保存/备份/同步/导入/导出/批量触发点接线，MarkdownEditor / SettingsDialog 局部错误接映射表；ErrorNotice 挂 App 渲染区末尾（挂载计数 25→26，`z-index: 90` 结构值豁免登记，不入 overlayOpen）。

### Fixed
- CR-28 对比度修复（WCAG 2.1 实测）：浅色 `--badge-video-fg` 加深 `#b45309` → `#964e08`（4.45 → 5.49）；新增 `--badge-lock-fg` token（浅色 `#54657c` / 暗色 `#a3adb8`）替代 `--text-dim` 用于 badge-lock 消费（浅色 4.15 → 4.97；`--text-dim` 全局值零改）；暗色五对零触。修复后五对（note/link/video/music/lock）浅色与暗色全 ≥ 4.5:1，`styles/__tests__/contrast.test.ts` 钉死。

## [0.39.1] - 2026-12-29

### Fixed
- ViewerEditor 渲染崩溃 React #310（v0.39.0 装机版用户实测报告：点击「新建笔记」→ ErrorBoundary 兜底）——根因 = `!ready`/`!selected` 早退之后仍挂 6 枚打字机族 hook（viewerMainRef/twRaf/updateTypewriter/scheduleTypewriter + 2 effects，expert-team-25 it4 遗留，早退后追加 hook 违规）：未选中笔记时早退路径跳过这 6 枚 hook，新建笔记后 selected 非空全量执行 → hook 数随早退路径变化 = "Rendered more hooks than during the previous render"。修复 = 6 hook 整块上移至早退之前（hook 体仅引用 bodyRef/focusMode/body，零 selected 派生依赖，打字机语义零变化）；dev rig CDP 探针复验（新建笔记全链路通零异常）+ 源码级 hook 序守卫测试钉死回归面（viewer-hook-order-guard，早退后零 hook）。

## [0.39.0] - 2026-12-29

### Added
- 基建（expert-team-27 it3，DECISION-LOG CR-05/CR-03/CR-06/D4）：① 可观测——主进程自建日志模块（userData/logs/ 大小轮转 1MB×4 代，零依赖 node:fs）+ 崩溃/异常钩子（render-process-gone / child-process-gone / uncaughtException / unhandledRejection 日志落盘）+ 渲染层报错通道 kb:reportError（window.onerror / unhandledrejection / ErrorBoundary 三捕获面，fire-and-forget 零抛错）；IPC 频道总数 95→97 受控登记（kb:reportError / update:check 两枚，batch3/batch4 双钉同轮同步）。② 轻量更新检查——GitHub Releases latest API 版本比对（仓库 URL git remote 实读定位；semver 纯函数 + fetch 注入式单测零网络）+ 三态结果（有新版引导下载页 / 已最新 / 检查失败优雅降级仍给下载页入口）+ 关于面「检查更新」手动触发（零后台轮询零自动升级；下载页引导复用既有外链链零新频道）；隐私政策同步披露出网面（api.github.com 仅手动触发）。③ CI——.github/workflows/ci.yml 测试门禁三步（npm ci + typecheck + vitest；pack 不上 CI 决策登记——重且签名基建缺位）。④ 官网静态页 site/index.html——下载区（GitHub Releases 同源）+ FAQ + 隐私政策全文 + 系统要求 + 剪藏合规声明六要素预置（零构建零依赖；favicon 派生自 build/icon.ico 零新设计面）。

## [0.38.0] - 2026-12-29

### Added
- 品牌与法务（expert-team-27 it2，DECISION-LOG CR-01/CR-04）：① 品牌资产——build/icon.ico 多尺寸应用图标（16/32/48/256 PNG 压缩条目；scripts/generate-app-icon.mjs 仓内零依赖可再生脚本；teal 几何「打开书本」双 token #0d9488/#0f766e）+ electron-builder win.icon 接线（构建「default Electron icon」警告消除）+ signAndEditExecutable 实测启用（rcedit 图标嵌入 exe 本体）；托盘双档常量经脚本再生逐字节核对一致（图形语义保留登记）。② 法务三件套——LICENSE（MIT © 2026 yijiweifeng）/ THIRD-PARTY-NOTICES.md（直接依赖 + Electron + 运行时引擎 yt-dlp/ffmpeg 许可与下载源清单）/ 隐私政策（本地优先叙事 + 出网面诚实披露）。③ 关于面——设置「关于」分区入口 + AboutDialog 模态（版本号 vite define __APP_VERSION__ 注入零新 IPC 频道 + 隐私政策全文 + 第三方声明；overlayOpen 名单 24→25 受控登记；closeTopLayer settingsOpen 之前插位——关于面浮于设置面之上）。

## [0.37.0] - 2026-12-29

### Fixed
- 体验硬伤三连（expert-team-26 商用发版质量审计 P0，expert-team-27 it1）：① 渲染层无错误边界——渲染异常击穿整窗白屏零恢复路径 → 新增 ErrorBoundary 包裹（main.tsx），兜底 UI 含数据安全感文案 + 重新加载入口；② 生产面 window.confirm 家族（10 处调用点/6 文件）与自建模态体系割裂——数据丢失路径观感失守 → 新增 confirm-dialog 信号源 + ConfirmDialog 组件（modal-mask 家族形态，文案零改动迁移，node 测试环境 window.confirm 回退契约既有桩零改动沿用），危险动作（清空回收站×2）danger 态确认钮；③ 笔记列表主导航面键盘完全不可达 → listbox/option 语义 + 方向键遍历/Enter/Space 打开/Home/End 首末（回收站/待办/搜索/普通四分支），键盘导航 scrollIntoView 门控接线（外部选择变化零回归）。overlayOpen 名单 23→24 受控登记；closeTopLayer 浮层组首插位（通用确认面层序最顶）。

## [0.36.0] - 2026-12-29

### Fixed
- 分屏双窗格不生效 + 视图分段控件窄窗挤压（v0.35.0 装机后用户实测报告）：分屏根因 = paneBNoteId 零生产写入面（setPaneBInSession 仅存于测试导出名清单），App 守卫恒假致单 pane 与单栏像素级等宽——新增 PaneBPicker 右窗格独立选择器（搜索框 + 笔记列表 +「用另一个标签页」快捷项，setPaneBInSession 既有壳 action 复用）接通双窗格内容面，divider 常驻；分段挤压根因 = .list-view-switch-seg 缺 nowrap/flex-shrink 且 340px 中栏过约束——容器横滚承载 + 段 nowrap（用户裁定 = 横向滚动）。

## [0.35.0] - 2026-12-29

### Added
- 笔记彩色标签 + 空态行动引导（expert-team-25 调研驱动末迭代 it5，对标 Trilium 笔记色/Craft 空态引导；悬停链接预览 Cand-7 经去重核验 = 伪候选排除——HoverPreviewCard C31 + 文内链悬停预览 C01 已在册，登记 PRD §1）：溢出菜单「笔记颜色」组（8 色 + 清除，零新图标——icon 可选属性承载）；列表行题前色点（tag-color-dot 族类复用零新 CSS，行高恒定纪律 v0.30.7 口径）；阅读区空态补「新建笔记」CTA（createBlankNote 既有触发面同源）。持久化 prefs.noteColors 字段（字段只增不 bump C46 tagColors 先例族，老文件缺键回落 {}）+ 受控新频道 prefs:setNoteColor（PrefsSetTagColor 先例族镜像，频道总数钉 94→95 受控登记）。

## [0.34.0] - 2026-12-29

### Added
- 沉浸阅读面（expert-team-25 调研驱动迭代 it4，对标 Bear focus/MarkText typewriter/Readwise）：焦点模式增强——打字机淡出面（滚动驱动 rAF 重选活跃段，阅读线 = 视口中心判据；非活跃段 --tw-dim-opacity 0.35 淡出，仅 .app.focus-mode 作用域零回归）；阅读行宽三档（窄 680px/标准 840px=默认零回归/宽 980px——设置「阅读行宽」新行 + config.reading.lineWidth 字段只增不 bump + data-line-width 属性接线 C19 同款）。阅读字号三档（C19）与焦点 chrome 隐藏（C20）经调研去重已在册——排除/收敛登记 PRD §1。

## [0.33.0] - 2026-12-29

### Added
- 智能文件夹（expert-team-25 调研驱动迭代 it3，对标 Apple Notes 智能文件夹/Bear 智能分组；原主题视频转录笔记经 yt-dlp 真链路探针门控降级——YouTube 网络阻断/B站字幕需登录态，裁定落 OPEN-DECISIONS OQ-25-01）：侧栏「智能文件夹」分区——当前类型/标签/搜索过滤命名保存（内联命名行，无活跃过滤禁用），一键应用（过滤三元组写入 + 退出回收站/待办），行尾即删；当前过滤全等行高亮。持久化 prefs.smartFolders 字段（字段只增不 bump，老文件缺键回落 []）+ 受控新频道 prefs:setSmartFolders（PrefsSetViewState 先例族，频道总数钉 93→94 受控登记）。

## [0.32.0] - 2026-12-29

### Added
- 回顾面板（expert-team-25 调研驱动迭代 it2，对标 flomo 随机回顾/Readwise Daily Review）：侧栏「回顾」分区 + 命令面板 recall.open 动作双入口（46→47 受控更新）——「当天在历史上」（往年同月同日笔记，最近年份优先）+ 随机回顾 6 篇（换一批重抽，排除当天段防双显）；行点击跳转阅读区；Esc 即关（工具对话框族段末插位，overlayOpen 22→23 受控同步）。
- 状态栏字数位（对标 Zettlr 字数统计）：选中笔记显示「X 字 · 约 Y 分钟阅读」（非空白字符计数，400 字/分钟估算；零字/无选中不渲染）。

## [0.31.0] - 2026-12-29

### Added
- 图谱视图（expert-team-25 调研驱动迭代 it1，对标 Obsidian/Logseq/siyuan）：视图分段控件新增「图谱」段 + 命令面板 view.graph 动作（45→46 受控更新）；canvas 手写力导引布局（网格斥力+弹簧+向心+阻尼，确定性零随机）——节点色=类型徽标 token（暗色自动适配）、半径=度数映射、边=去重内部链接（自环排除、重名歧义标题自动不建链）；交互=滚轮缩放（光标锚点）/空白平移/节点拖拽/悬停邻接高亮余者淡出/单击跳转阅读区（图谱驻留）；过滤语义继承列表（类型/标签/搜索）；空态 EmptyState（network 图标）；prefs viewMode 值域五→六持久化。

## [0.30.7] - 2026-12-26

### Fixed
- 笔记列表超长标题致滚动条持续回弹：列表行标题此前为裸文本节点，`.list-item-title > span` 的单行省略规则从未命中，超长标题在 flex 容器内换行撑成几十行高、破坏虚拟列表固定行高假设。标题包进 `.list-item-title-text`（flex:1 + min-width:0 + nowrap + ellipsis），行高恒定、长标题单行省略（主列表与回收站两处）。

## [0.30.6] - 2026-12-26

### Fixed
- 抖音验证后 `bytedance://` 外部协议弹窗仍在（主框架 will-navigate 未覆盖）：补子框架导航拦截（will-frame-navigate）+ 会话级 webRequest 取消 bytedance/snssdk/douyin/aweme 自定义协议请求，多路兜底。

## [0.30.5] - 2026-12-26

### Fixed
- 抖音 modal 链归一放宽：任意 douyin.com 路径带 `?modal_id=<id>`（/user/self、/discover、/jingxuan 等）均归一为 `/video/<id>`，此前仅 /jingxuan 放行，其余形态报 Unsupported URL。
- 抖音验证通过后页面尝试唤起抖音客户端（`bytedance://` 自定义协议），Windows 弹「获取打开此链接的应用」系统框：解析窗口拦截非 http(s) 导航（will-navigate preventDefault）并拒绝 window.open。

## [0.30.4] - 2026-12-26

### Fixed
- 抖音风控「验证码中间页」（需人工过滑块，不自动跳转）：检测到即显示隐窗交用户完成验证并延长等待（会话 cookie 持久化，后续少触发），验证后 detail 照常捕获；期间推送「请在弹出窗口完成验证」提示。
- 抖音解析结果缓存 10 分钟：parse/download 复用同一次加载，请求次数减半，降低风控触发。

## [0.30.3] - 2026-12-26

### Added
- 抖音自写解析（`video-douyin.ts`）：隐窗加载真实视频页 + preload hook 捕获页面自身收到的 detail 响应，取 play_addr 无水印直链，绕过 x-secsdk-web-signature 签名与 TLS 指纹校验；下载走 yt-dlp generic + Referer，复用既有进度/取消/临时目录。失败回退 yt-dlp + cookie 引导。解析器经构造注入，`video-fetcher.ts` 保持零 Electron 依赖。

### Fixed
- cookie 引导仅抖音回退路径启用：非抖音链接（B 站/YouTube 等）不再无谓开隐窗等待。

## [0.30.2] - 2026-12-26

### Fixed
- 抖音 cookie 隐窗引导：did-finish-load 后轮询等待 Argus 关键 cookie（s_v_web_id/ttwid）落地再导出，防导出太早拿不到 JS cookie 致 Fresh cookies。

## [0.30.1] - 2026-12-26

### Fixed
- 抖音精选页 modal 链 `www.douyin.com/jingxuan?modal_id=<id>` 归一为 `www.douyin.com/video/<id>`（DouyinIE 仅匹配后者，此前直递报 Unsupported URL）；新增纯函数 normalizeDouyinUrl + 3 单测，接 parseVideo/downloadMedia 两入口。

## [0.30.0] - 2026-12-26

### Added

- **抖音/小红书多平台链接下载（expert-team-24 F1-F3）**：在既有 yt-dlp 链接下载链路上扩展多平台——抖音短链（v.douyin.com）/长链（www.douyin.com/video/）经 DouyinIE 提取器解析入库（标题/作者/时长/简介，标题预填条目名）；小红书经引擎内置 XiaoHongShu 提取器（带 xsec_token 分享链；匿名链 300031、画质上限 1080p 如实披露）；平台识别与中文失败提示语义化（不支持平台/抖音风控/非法链接三分支，AC-4/AC-5/AC-6/AC-7）。
- **抖音无水印下载入库（AC-3）**：成品取自 play_addr 无水印源——入库即无水印版，抽帧对比抖音 App 下载水印版判定通过。
- **抖音 cookie 隐窗引导（P1 方案 B）**：src/main/video-cookies.ts 新建——隐藏 BrowserWindow（show:false，不弹用户窗）加载 douyin.com 待就绪（did-finish-load / did-fail-load / loadURL 拒绝三者先到为准 + 20s 超时定时器兜底），session.cookies 导出 Netscape cookies.txt 至临时路径供 yt-dlp --cookies 透传；ipc-handlers.ts:727 装配点以第 4 参注入（cookieProvider 内部依赖注入，零新增 IPC 通道对外暴露，renderer 无感知）；失败/超时/无 cookie 一律返回 null 交降级——不阻断主路线。Argus 校验需真实浏览器 JS cookie（ttwid/UIFID 等），纯 HTTP 引导不过（spec §11 在册坑）；Edge cookie 库锁（#7271）仅作降级兜底非主路线。本模块依赖 Electron 故独立成文件，video-fetcher.ts 保持零 Electron 依赖可直单测。
- **FORMAT_SPEC avc1 优先护栏（P1）**：格式串单文件档前插 b[vcodec^=avc1][ext=mp4] 档——抖音 play_addr 为单文件流且 vcodec 可能 h265/bytevc1，Electron <video> 无 h265 解码（下载成功但预览黑屏），单文件档亦优先 avc1（AC-2 预览可播）。
- **中文错误映射单点 mapVideoError**：yt-dlp 英文原始报错单点映射为中文可行动文案——fresh cookies 族→「抖音暂时需要登录校验，请稍后重试，或更换一条视频链接」/ signature expired 族→「视频链接签名已过期，请重新复制抖音分享链接再试」/ 短链跳转失败→「抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接」/ 不支持平台（快手/微信视频号）→「暂不支持…链接，抖音 / 小红书 / B 站 链接可正常下载」；分支顺序即优先级（小红书 300031 报错含「302」，先于抖音短链 redirect 分支判定防误归）；下载期失败同走映射单点（uiux §2.2 风控/签名过期下载期复现分支）；未命中返回 null 保留原文不吞错。
- **placeholder 文案更新（AC-11 唯一 UI 改动）**：VideoSaver 保存资源弹窗·链接一键下载分支视频/音乐两分支 placeholder 改「粘贴 B 站 / 抖音 / 小红书 等视频链接」/「粘贴 B 站 / 抖音 / 小红书 等音乐、MV 链接」——零新增 UI 面、零新图标、零新对话框、零新快捷键。
- **测试面三文件新建**：video-cookies.test.ts（隐窗引导/超时降级/Netscape 格式）/ video-fetcher-error-map.test.ts（中文映射分支序与词族）/ video-saver-v030.test.ts（placeholder 词族钉）。测试基线 136 文件/2324 例 → 139 文件/2345 例（+3 文件/+21 例 = 三新测试文件承载），零弱化。

### 批末收官对账与评级披露

- **批末收官对账**：vitest **139 文件 / 2345 收集 / 2345 通过 / 0 失败 / 0 pending**（本轮 ops 轮独立复跑实证 10.24s）+ typecheck 净 + build 通过；受保护面改动清单（本轮全量）：IPC 通道零新增（video:parse/video:download 契约不变，cookie 为 main 内部注入）/ palette 动作 45 恒定 / overlayOpen 22 恒定 / shortcuts 131 恒定 / icon-paths 30 零新增 / tokens 13 零新增 / electron-builder.yml 零触（AC-12）/ package-lock 零触；零新增依赖（runtime 9 / devDeps 12 实测完形）；version 0.29.0→0.30.0 bump（ops 轮承载——单行 diff 自证）。
- **生产就绪评级披露（沿用 v0.21.0 承载面）**：评分卡七维总档 **Bronze**（最低档纪律）——短板二维在册：可观测（埋点面默认不建 = spec 范围纪律产物）与发布安全（零 git 提交纪律——回滚锚点 = release/ 历史产物全量在册）。本轮仅打包不装机（装机需用户另行确认）。

## [0.29.0] - 2026-12-25

### Added

- **动效规则表定稿与入场统一落地（U04——动效规则表定稿与入场统一）**：动效规则矩阵四类五行（入场·浮层 / 入场·内联 / 退场 / hover / 按压）× 五列（触发面 / 时长 token / 位移 token / 缓动 / 语义）逐项登记——五列全引既有七枚动效 token 零新增；选型决策树五条与不做清单六项（spring / FLIP / scroll-linked / 退场状态机 / stagger / 装饰性循环）同步登记零引入；落地形态为 global.css 末尾分区纯注释登记（零规则、零几何、零视觉漂移）。
- **mask 审计台账与 reduced-motion 复核登记**：模态 mask 面 18 组件 × 四栏 72 格逐格对账覆盖率 100%（豁免格零）与入场统一现状达标审计登记——mask 面全局统一、对话框族入场节奏收敛；reduced-motion 全局归零复核——唯一媒体查询自动覆盖（零逐组件处理）与 JS 面 matchMedia 双通道复核登记。
- **契约守卫 it6/it7 落码（测试面）**：源码级结构断言两条——动效规则表五行词族与决策树/不做清单锚 19 断言 / mask 台账与 reduced-motion 锚 10 断言。测试基线 136 文件/2322 例 → 136 文件/2324 例（+2 = it6/it7），零弱化。

## [0.28.0] - 2026-12-25

### Added

- **阅读区排版层级精修落地（U03——阅读区字阶与字重体系）**：阅读区字阶与字重体系逐项登记——排版台账 17 行 × 8 列（标题族 h1-h6 / 代码块族 / 表格族 / 引用族 / 列表族 / 补面族等骨架族 + 块级节奏梯度 + 双字阶体系映射）；落地形态为 global.css 末尾追加分区（纯登记注释 83 行，零规则、零几何、零视觉漂移）；精修候选零改动面台账在册（登记不做，翻案须显式授权）。
- **契约守卫 it4/it5 落码（测试面）**：源码级结构断言两条——排版台账分区落位 16 断言（头注锚 + 骨架族词族锚 + 补面族宽松锚 + 台账文档段落锚）/ 零触自证 8 断言（四列表行几何常量字面量 + 阅读区三档补充面）。测试基线 136 文件/2320 例 → 136 文件/2322 例（+2 = it4/it5），零弱化。

### Changed

- **正文主标题层级倒挂收敛**：正文 h1 字号 1.65em → 1.45em（单几何行），三档实测 20.3/21.75/23.2px——默认档文档标题（22px 恒定）不再大于正文主标题，倒挂收敛达成；大档残余 +1.2px 台账在册；邻接标题层级/margin/行高零触；列表行几何四常量零联动（阅读区排印族与列表行族零交叠）。

## [0.27.0] - 2026-12-25

### Added

- **键盘可达交互面（U01——expert-team-23 iter-1「交互面工艺收敛」）**：四个原仅鼠标可达的点击面现可键盘触达并激活——大纲面板条目（Tab 聚焦，Enter/Space 跳转至对应标题）、版本历史面板条目（Tab 聚焦，Enter/Space 打开对应快照）、状态栏「快捷键」入口与视频任务指示文本（Tab 聚焦，Enter/Space 分别打开快捷键帮助对话框与视频下载任务视图）。激活语义与鼠标点击完全等价（同一 jumpTo/selectEntry/store.set 信号）；焦点环由全局 :focus-visible 规则自动承载（2px teal 族外环 + 2px 偏移，--accent 浅色 #0d9488 / 暗色 #2dd4bf，明暗双底可见性单规则保证）；零新快捷键（131 恒定）、零新命令面板动作（45 恒定）、既有鼠标行为零回归。
- **字形纪律收敛（U02——与 iter-1 组合）**：三处「清除/移除」按钮由 × 文本字符（U+00D7）迁移为统一 Icon x SVG 图标（16px sm 档，与最近条目移除钮同谱）——搜索框清除钮、搜索条件 chip 移除钮、标签批量对话框 chip 移除钮。三站点容器以 flex 三件套居中（命中区与行高零漂移）；零新增图标名（既有 30 名锁定内），title/aria-label 词族逐字零改动；MediaPlayer「1×」倍速记法不属治理范围零触碰。
- **batch7 契约守护 it1-it3 落码（测试面）**：源码级结构断言三条——四承载面键盘语义三件套与行为字面量零变化（jumpTo/selectEntry/store.set 逐字钉）/ 字形三站点 Icon x 落位与站点内 × 字符零残留 / iter-1 追加分区头注落位与 token 分区零插入（行首口径计数钉 124/67）。测试基线 135 文件/2317 例 → 136 文件/2320 例（+3 = it1-it3），零弱化。

## [0.26.1] - 2026-12-25

### Fixed

- **DEF-1 --icon-size-sm 运行时坍缩（11 组件 16 处 sm 图标 0×0——QA 轮诊断式打回修复轮）**：现象 = 全部 Icon size sm 站点运行时 svg 几何 0×0（规格 16px 字形实跑 0px；md 20px/lg 24px 存活——视觉实证 = tab 关闭叉不可见，影响面 TabBar 关闭叉/SearchBar 清除叉+chevron/ViewerFindBar 3 钮/ItemList pin+todo-check/MediaPlayer rewind+fast-forward/CalendarView 2 chevron/HitPreviewPanel 2/OutlinePanel caret/SelectionAi 叉/Clip+ImportDialog alert-triangle）；根因 = global.css 243 行注释内 --motion-*/ 紧凑写法含提前闭合序列，注释提前闭合后解析器错误恢复跳至首个 ASCII 分号，--icon-size-sm: 16px; 整条声明被吞；潜伏定性 = 迭代前快照同注释在册（v0.21.0 前源即在册，C110 时代引入痕迹），五轮源文本正则口径门禁全漏网，QA 轮真浏览器 CSSOM 探针首曝；修复 = 注释改写避开提前闭合序列（--motion-* / --layout-* 空格分隔，一行级改动 +2 字符）+ batch6 it10 注释平衡守护钉条件采纳（类级守护：提前闭合 = 闭计数超额 / 缺失闭合 = 开计数超额；预检实测字符串/URL 内嵌序列零——台账 10 节草案先行）；测试基线 2316→2317（+it10）；版本单调纪律（0.26.0 已装机+哈希在册，禁同版本号事后换二进制）

## [0.26.0] - 2026-12-25

### Added

- **global.css iter-5 追加分区（五族四态收敛登记面——U05 组件状态精细化统一收官轮 DESIGN 5.1 矩阵全量承载）**：EOF 追加分区 +41 行纯注释零规则零新 token 零几何触（读多改少——交付形态 = 覆盖率 100% 或逐格豁免台账）；btn 族四格全覆盖母版承继登记（三档选择器纪律 :hover:not(:disabled) / :active:not(:disabled) / :disabled 现面 626-639 + 全局 :focus-visible 440-443 零逐组件 ring + active scale 0.98 transform 通道 + disabled 配方 opacity 0.45 去影）；btn-icon/btn-sm 基族状态继承登记（btn 组合 14 处 + 自定义族 6 处双模式台账）；input 代表六面逐格登记（焦点语言双轨三件套 vs outline 特定块 + active/disabled 豁免格 + 五面 hover 缺口收敛候选）；badge 静态族四态全格豁免登记 + 13 类三语义台账（类型族动态组装 13 处 / 角色态静态 13 处 / 场景族动态 1 处 × 4 值——batch5 it4 计数钉互证）；临界两枚路径 2 豁免登记（badge-video 4.45 / badge-lock 4.15——WCAG 复算与 DESIGN D-11 实测稿三方全吻合；等值红线零触）；kbd 案 B 五要素零弱化复查 + EmptyState 四面同构复查 + 行几何条件义务零触发面 + ItemList.tsx 零触承载（spec 3 冷却）；rig 视觉锚五项 deferred Phase 4 登记（零单测冒充实测）
- **audit-iter5.md 审计台账新建（五节 + 尾注——裁定 5 体例）**：一节五族 × 四态 20 格逐格台账（覆盖率 100%——规则在位 5 + 基族继承 8 + 豁免 6 + 候选登记 1）；二节 O-16 徽标 13 类三语义归属（uiux 4.4 机械实读权威 + 对比度确定性复算 + 路径 2 豁免登记面）；三节 O-12 卡片配方四枚机械实读台账（发丝边族 4/4 在位 + elevation 语义分层分歧登记零配方改动）+ 弹窗骨架 12/12 对齐审计（机械 18 消费者计数分歧登记——表外 4 全骨架 + 2 mask-only 复用）；四节 53 组件（spec 50 约数分歧机械实读权威）逐族逐组件结论表 + input 非代表九面 + btn-icon 双模式 20 处 + 五族零引用 5 件；五节 kbd 三面消费一致性 + EmptyState 六槽 15 处全在场 + 行几何零触发 + rig deferred；尾注复现路径（audit-data.mjs A-H 八节 + 机械命令口径）
- **batch6 it9 落码（iter-5 契约守护——test-ledger 6.3 草案断言逐字）**：五族四态收敛 canary 五断言（iter-5 分区头注锚 + 段切片正则落位 + kbd line-height 16px 零退化 + EmptyState title/actions 六槽锚 + badge 面零重复钉声明 batch5 it4 承载）；it 标题 = 头注 26-27 预登记措辞权威（台账草案微漂移「batch5 it4 承载」插入登记——裁定 3 口径）；describe 标题施工侧裁定（沿 it1-4 模式）；字节级对账 27 项 PASS（断言体 15/15 行逐字 + 正则字面量零反斜杠 + 分区纪律四项 + 尾字节形态两项）；严格 it( = 9（it1-it8 零触——头注预登记 append-only 兑现；零 skip 零 todo 零 .only）
- **Phase 3 收官（五迭代全链闭合定性句）**：v0.22.0 → v0.26.0 五迭代（U01 焦点与输入流精细化 / U02 视觉 token 层精细化 / U03 动作行与顶栏信息架构治理 / U04 TabBar 溢出承载精细化 / U05 组件状态精细化统一）全串行施工轮闭合——测试基线 2307 例（v0.21.0）至 2316 例（v0.26.0）五迭代增量零回归闭合；global.css 5355 至 5611 行 append-only 分区纪律五轮零违例；五族四态矩阵 20 格覆盖率 100% 台账落盘；装机需用户确认（全程仅打包不装机——spec 3 纪律）

## [0.25.0] - 2026-12-25

### Added

- **global.css iter-4 追加分区（.tab-bar-split sticky 承载——U04 TabBar 溢出承载精细化 DESIGN 4.1 终稿六件）**：六件规则 append 于 EOF 追加分区（position sticky / right var(--space-lg) / z-index 2 / background var(--surface) 垫层 / border-left 1px solid var(--border) 候选 A 发丝线 / padding-left var(--space-md)）+ margin-left auto 既有块同值复述（零触既有块——CSS 级联后写优先承载，TabBar.tsx 零 DOM 改动纯 CSS 案 ①；title 三面 verbatim 零触碰）；缝隙补偿语义 DESIGN 4.2 登记（8px = flex gap 3px + 发丝 1px + 呼吸 4px——垫层+左延构成完整遮断面；normal 态 margin-left auto 自由空间吸收零布局漂移）；常态漂移诚实披露 DESIGN 4.3（区域界恒显 = 设计语义非状态指示；B 候选渐变遮罩零施工登记 / C 候选投影否决 Hairline First）；零新 token 零新宽度断点（DESIGN 4.4——960/1280 双宽零分支；list-column 340 恒定；4 标签估算 412 大于 320 = 溢出起点判读面 rig 复核义务在册）；stuck 位 inset 值 = 施工参数登记；rig 视觉锚 6 项 deferred Phase 4 rig 轮承载登记
- **batch6 it8 落码（iter-4 契约守护——test-ledger 6.3 草案逐字零偏差）**：.tab-bar-split sticky 落位（iter-4 追加分区段切片锚——防既有 sticky 面全文件锚污染假绿）+ 垫层实色 --surface 引用 + TabBar.tsx 零 DOM 改动声明（a11y 结构锁 / aria-pressed 字面量零触自证——batch5 it11 同族受保护面）；字节级对账 IDENTICAL（转义敏感字面量 od -c 口径自证——单反斜杠正则 8 反斜杠计数全等）；严格 it( = 8（it1-it7 零触——头注预登记 append-only 兑现；零 skip 零 todo 零 .only）

## [0.24.0] - 2026-12-25

### Added

- **溢出菜单 OverflowMenu 全链（U03——DESIGN 3.4/3.5 终稿承载）**：lib/overflow-menu.ts 模块级信号源新建（开合态/分组描述符/锚定三键状态直持——C-19 纪律 note-key-dialog 同族模板；useSyncExternalStore 消费面 + 单槽位注册即开态 related-panel 同形；tryCloseOverflowMenu 序层消费签名逐字 true=曾打开已请求关闭/false=序表续下；纯模块零 DOM 零 IPC 零落盘——store.ts 零触碰 AppState 字段零新增）+ OverflowMenu.tsx 纯展示组件新建（~100 行级预算面——SlashMenu 同族纪律组件面零开合态自建零键盘监听；click-outside = document 级 mousedown 锚钮豁免菜单内部豁免；fixed + 锚视口坐标内联定位——App 挂载区尾 DOM 尾物理后果施工侧裁定偏差登记；title/aria-label 双全 CalendarView 同形先例；零 roving 零死 CSS）+ App 挂载区尾条件挂载（z45 族最上 paint 层 contract-design 2.2 ③；零 props 挂载 = 信号源内部读取面）
- **ViewerEditor 动作行三段分组重排（U03——主操作组 3 + 面板组激活项 + 「更多」钮恒常驻面）**：溢出面 = 面板组非激活项（七面板门控矩阵零触碰——五条件渲染矩阵 verbatim）+ 动作组全量 10（快照/导出/导出 PDF/复制正文/在文件夹中显示/复制路径/创建副本/锁定切换/加密切换/删除）；「更多」钮 = 纯文本钮（TabBar 同谱先例——图标 30 名零新增）；溢出项描述符 id/label/title/icon/run 五键契约——title 词族 verbatim 零改动（零 title 项 = label 复现裁定登记）；动作闭包注入零动作逻辑迁移；moreBtnRef 焦点回还单槽位注册即开态（aiPanel/relatedPanel 同族）；split 双 pane 组合面 advisory 登记（菜单态模块级单槽——双 pane「更多」钮浅染同源显示 + 焦点回还后注册者胜）；exportPdfRunning 订阅零消费收编（菜单项零 disabled 字段契约 verbatim——busy 语义 = store exportCurrentPdf 任务锁既有守卫 + 主进程 busy 双保险）
- **topbar d1 披露面（U03——DESIGN 3.6 d1 定稿案 c 披露登记）**：JS resize 阈值 <=960 承载零新 CSS 断点（tokens.test 断点族零增量）；次级 4 钮（收藏链接/保存资源/推送到思源/从思源拉取）条件收起——新建笔记/sync-status/设置恒常驻 = 主操作组；首次窄态落 statusMessage info 一次性轻提示「窄窗口下部分按钮已收起，可用命令面板调用全部操作」（定稿 verbatim——StatusBar 5s 自清既有机制备份轻提示 C58 同族；IS_CAPTURE_MODE 门控收集窗零主窗面）
- **global.css iter-3 追加分区（.overflow-menu 族四规则）**：容器 elevation 档 3 菜单类轻量浮层（--shadow-md + 1px --border 首消费者——audit-iter2 elevation 规则表 O-1 承载面）；组头 = palette-group-title 词族现值（micro/600/--text-dim D7 现值/uppercase/0.08em——「面板」/「操作」组头文案 DESIGN 3.4 终稿）；行 = search-recent-item 词族（radius-sm 行角/space-sm space-xl 行 padding/hover bg-hover+text 同谱）；kb-rise-sm-in duration-base 入场（slash-menu 族同格式）；z45 = tagColorPicker 同阶族先例；动作行三段分组零新规则（viewer-actions 既有 flex-wrap gap 族承载）
- **batch6 it6/it7 落码（iter-3 契约守护——test-ledger 6.3 草案逐字零偏差）**：it6 OverflowMenu 全链 canary（组件/信号源/App import/挂载行/overlayOpen 第 22 项/closeTopLayer 插位/shortcuts 1145 受控更新 22 自证——字节级对账 IDENTICAL 转义敏感字面量自证）；it7 ViewerEditor 三段分组锚 + topbar 披露面锚（viewer-actions 容器/title 词族/moreBtnRef/topbar 结构/960 披露面五断言）；严格 it( = 7（it1-it5 零触——头注预登记 append-only 兑现；零 skip 零 todo 零 .only）

### Changed

- **overlayOpen 名单 21→22 受控同步（U03——Path A 模态受控终裁 DESIGN 3.5；C106 同类第四实例）**：四处同步义务同轮原子——①信号源 lib/overflow-menu 新建注册即开态 ②App.tsx overlayOpen 名单增项 isOverflowMenuOpen()（keydown 时刻 plain 读取零订阅——C96/C109/C106 同族消费面；键盘抑制真增益）③shortcut-table.ts closeTopLayer 浮层组末插位（selectionAi 后/焦点模式前——菜单类瞬态面同族段语义链；头注 U03 条目 + 序表 + docstring 史线登记）④shortcuts.test 1145 计数钉 toBe(22) + 1128 标题链第五段续写（期望值溯源 spec 5 契约面「21→22 受控（唯一增量=U03 溢出容器）」反作弊禁④纪律）；131 例计数零变化；1147-1149 三非模态负断言零触；判别力零弱化（精确计数 22 保持）；零任务锁（OverflowMenu 零写面——hitsPreview/slashMenu 同口径 Esc 即关）

## [0.23.0] - 2026-12-25

### Added

- **elevation 使用规则表（U02④ O-1，注释族承载零新 token）**：global.css token 分区 elevation 注释族——DESIGN 2.1 五档规则表终稿落盘（档1 常驻控制面 --shadow-sm / 档2 卡片发丝优先零默认影 / 档3 菜单类轻量浮层 --shadow-md+1px border / 档4 对话框遮罩族 --shadow-lg+modal-mask / 档5 列表选中态 inset 内环零影）+ 辨析登记（--ring = 焦点态环非高度档 / --shadow-xs = 媒体框轻影唯一消费）；spec 8「五枚既有阴影 token 零新增」锁定面；四面复核清单审计 + 消费盘点机械计数（sm 5/md 2/lg 18/ring 7/xs 1）落 audit-iter2.md elevation 规则表节
- **--font-body 字体族 token（U02 O-4，本轮唯一新 token 登记制程序）**：token 分区字体族登记面——值 = body 规则既有栈逐字（零视觉变化）；C18 增补注释先例同谱（只增不改；不列入 tokens.test 必备名单——最小集天然合法）；消费面迁移登记：body font-family 迁移 var 引用（死 token 防纪律——零消费面即死 token）；暗色覆盖豁免登记（主题无关结构族 --font-mono 先例同谱）；--font-display 不增设（单一字体族纪律——design-commands Product 登记 [I-2]）
- **对比度修正登记注释族（D6/D7 受控批次登记面）**：token 分区——D6 btn-primary 三态级联改引 + D7 text-faint A 层治理 b2 终稿批次登记（实测口径 WCAG 2.x [D-11]）；audit-iter2.md 对比度实测表：31 对基线复测 31/31 一致 + token 值漂移核查 38/38 命中（D6 零值移动 token 值层面实证）+ D6 三态组合复测（base light 5.47/hover light 7.61/dark 6.18——终裁值全吻合）+ 高风险面清单（A 层 66 处/B 层豁免 8 处/归册待裁 17 处 = 91 全量盘点闭合）
- **audit-iter2.md 审计台账新建（单文件三节——文档面审计）**：焦点审计表覆盖 100%（焦点面 11 规则 + ring 7 消费盘点——DESIGN 2.2 零新增确认）/ 对比度实测表（31 对复测 + D6/D7 高风险面清单 + 残余风险登记）/ elevation 规则表（五档 + 四面复核 + 暗色豁免复核）——机械脚本复测（Temp 仓外零写入）+ 基线 txt 对照（design scratch 只读）；rig 视觉锚 deferred Phase 4 rig 轮承载（偏差登记——零单测冒充实测）
- **batch6 it4/it5 落码（iter-2 契约守护——test-ledger 6.3 草案逐字）**：it4 token 分区 append 对账（边界标记冻结 + 五枚阴影 token 零新增 + elevation 注释族落位 + iter-2 头注登记）/ it5 tokens.test 13 例零弱化自证链（等值红线值零移动双反斜杠正则锚 + COLOR_TOKENS 名单在位）；严格 it( = 5（it1-it3 零触——头注预登记 append-only 兑现；零 skip 零 todo）

### Changed

- **btn-primary 三态级联改引（D6 受控面——DESIGN 2.3 终裁 + 编排者新项 A 裁定）**：base background/border-color 改引 --accent-strong（白字主色面 light 5.47 AA-normal 4.5 线达标——基线 accent light 3.74 AA-large only = 修正动机）；hover 改引 --accent-deep（light 7.61/dark 6.18——base 改引后 hover 现值同色相撞，阶梯复裁升一档；按压差异化 = .btn:active scale transform 通道承载）；active/color 零改动（accent-deep 已在位；--on-accent 零触碰）；零值移动（token 分区值字面钉既有——等值红线 tokens.test 166-175 零触，仅改引用不动值）；同色聚集披露（.btn-restore 文字色角色共享 accent-strong 面——角色不同零碰撞）；tsx 面零改动（className 消费面恒定）
- **text-faint 元信息档治理 A 层切换（D7 b2 终稿——66 处受控批次）**：A 层消费面 var(--text-faint) → var(--text-dim) 四族切换（组头/节头微标签 25/时间戳计数元信息 13/提示披露 16/空态描述 12——light 4.97/4.60 双底 AA-normal PASS，dark 7.54/8.14 富余；行号双机械核验 66/66）；B 层豁免 8 处零触（placeholder 瞬态 4/键帽词族 2/状态点背景双通道 2——JSX 文本标签伴生非唯一载体核验）；归册待裁 17 处豁免倾向默认零触（弱化/非活动族 8/操作钮面 9——登记备复核，升档 = 受控增量 + it5 名单条件例外联动）；层级语义补偿 = 字号通道 + 字重通道承载（micro/caption vs body 既有阶梯零触——contract-design 6.3 同色代价披露）

## [0.22.0] - 2026-12-25

### Added

- **U01 焦点与输入流精细化（iter-1，expert-team-22）**：普通「新建笔记」自动聚焦——store.ts createBlankNote 普通分支置位 pendingEditorCursor: 0（函数体一行级增量——OD-22-P1 小改裁定核准例外；AppState 字段零新增，pendingEditorCursor 既有字段；模板 {{cursor}} 路径三元语义零改动；四入口同源同效——顶栏新建/DatabaseView/ItemList/WeeklyView；MarkdownEditor 消费门控既有零改动：focus + setSelectionRange(0,0) + 一次性消费清字段；rig 视觉锚基线 0/30 → 目标 30/30——Phase 4 rig 轮实测承载）
- **palette 组间发丝界（U01② 主案，纯 CSS 单规则）**：global.css iter-1 追加分区——.palette-group 组容器相邻兄弟选择器 1px --border 发丝界（零结构触——CommandPalette.tsx 零改动；var(--border) 发丝族与 weekly-card/db-board-card 同谱语言；QuickSwitcher 零命中——无包裹结构相邻兄弟选择器零误伤；组头 padding 节奏零调整零布局漂移；.kbd 案 B 五要素正交零触；palette 计数 45 恒定）
- **batch6 契约守护新建**：batch6-contract-guards.test.ts it1/it2/it3 三例（createBlankNote 普通新建路径置位锚 / palette 发丝界 CSS 落位锚 / overlayOpen 21 恒定自证——源码级 readFile 结构断言族，batch1/3/4/5 同谱；it4-it9 头注预登记 append-only——零 skip 零 todo）

### Changed

- **shortcuts.test C80 块受控更新（碰撞面同步，iter-1）**：「无默认」三形态 pendingEditorCursor 断言 toBeNull → toBe(0)——U01 普通新建置位语义迁移（期望值溯源契约文档 DESIGN.md 1.1 终稿 + spec iter-1 范围行，非实现返回值）；it 标题「零光标置位」→「光标置位 0」同步；131 例计数零变化、其余例面零触、判别力零弱化（精确值钉保持——null/非零偏移均红）

## [0.21.0] - 2026-12-25

### Added

- **笔记加密全链接线（R1 死入口修复，iter-1）**：NoteKeyDialog 三态表单组件（encrypt/unlock/decrypt + busy 任务锁 + 错误三分类披露）+ App 挂载（overlayOpen 21 既有槽位）+ ViewerEditor 动作行双入口（17→18）+ selectNote 加密路由（词族命中→unlock 对话框）+ badge-enc「已加密」徽标（ItemList 三分支独立类名——lock-badge 点数=3 钉零触碰）+ kb.ts noteEncrypt/noteDecrypt 双包装（IPC 93 零新增）
- **C122 键位提示体系（iter-1）**：.kbd 键帽族（案 B）+ CommandPalette 条目 kbd 徽章（actionBindingFor 映射四枚——有绑定显/无绑定隐）+ ShortcutHelpDialog tag-chip→kbd 单点迁移 + StatusBar「快捷键」第二暴露面（help.open 同信号源）+ 高频动作键位覆盖审计（零新键位——九枚注册面零触）
- **WeeklyView 周度回顾（iter-2，view.weekly 死端消除）**：四计数卡 2×2（weekly-summary.ts 纯函数——weekly-stats 零改动单源消费）+ 随机回顾队列区 + 空态词族「本周还没有动静」+ ItemList weekly 分支 + ViewModeSwitch 第四段；**F-2 伴生修复**：normalizeViewMode 值域三→五值（weekly/review 持久化读回断链修复——PREFS_VERSION=4 零 bump）
- **ReviewView 闪卡复习 + C126 到期披露（iter-3，view.review 死端消除）**：review-session.ts 五态信号源（idle/cardFront/cardBack/graded/sessionDone）+ 卡片三步范式（记忆→揭示→1/2/3 评分）+ 评分后下次复习时间披露 + Esc 中止零确认 + 加密卡边界卡面 + StatusBar「今日 N 卡待复习」到期位（srs-due-hint 纯函数）+ kb.ts srsDue/srsGrade 双包装；**F-1 修复**：SRS 注册链死端闭合（registerCardsFromMark「标记即注册」+ srs:due/list_due_cards 双端同源装配——AC-05 可交付性前提）
- **TabBar 多标签（iter-4，C115）**：标签条组件（激活态可辨/关闭钮三态/单行水平滚动溢出承载/零单标签退化）+ tab-state 信号源壳九导出（纯核六函数零触）+ selectNote 伴生接线（R11 案 B 函数体最小增量）+ batch5 it11 守护
- **分屏双 pane（iter-4，C116 + D6 view.split）**：App 右区双 pane 容器（ratio 只读等分 0.5 + data-split-ratio 披露）+ ViewerEditor noteId 参数化（R10 缺省分支零行为变化）+ view-state split 切片（R13 断链修复）+ paneBNoteId 窗格级双开 + **palette 动作 44→45 受控唯一增量**（view.split「分屏」——D6 独立裁定三点套：commands.ts + bulk-pdf-plan :57 计数钉 + kbd-hints 例7 顶格钉）
- **C120 虚拟滚动接线（iter-5）**：ItemList 行窗口化（computeWindow + layoutRowWindow 统一索引空间 + spacer padTop/padBottom 内联 + rAF 复合 onScroll 节流 + 密度三档行高映射）+ 搜索分支窗口化（item-list-search :27 锚点 literal-stable 零改动 + 行为例 +2）+ C100 视觉零差契约 verbatim（spacer 总高容器零 absolute）
- **C121 长文分片接线（iter-5）**：ViewerEditor 首屏优先分片（planChunks 30/25 双常量 + groupRenderUnits + requestIdleCallback(500)/setTimeout(16) 双通道 + per-instance 内聚双 pane 独立分片）+ 围栏跨分片原子（FENCE_RE 契约）+ 短笔记零劣化；**实测基线三点数据表**（1000/5000/10000 条：listAll 111.9/555.3/1105.8ms、buildAll 160.1/876.3/2146.0ms、persist 115.3/349.0/624.3ms、search 33.21/187.52/375.48ms——万条 <1s 零退化）；**rig 裁决披露**：O(ticks×content) 累计代价 KEEP 闭合（100k 档累计 1110ms vs 首屏增益 23×——rig §3.5 实测数据 + 编排者裁决；6 文件整体 revert 回滚路径在册）+ 行高四常量 rig 实测标定 ±20% 带零修正义务（64/108/116/26 实测 57.2/104.4/112.4/25.6）+ resize 陈旧量测登记（S4 候选）

### Fixed

- 笔记加密后搜索索引陈旧明文条目——加密写路径定向索引刷新（reindexDoc 加密面占位收敛：会话密钥在/锁定态双分支）+ refreshChanged 密文面哨兵先判占位替换，闭合「加密承诺披露窗口」P1 矛盾（披露词族「密文对外部工具与 MCP 不可读。」修复后为真）；解密面自愈充分零改动。依据 OPEN-DECISIONS D-1 裁决「受控变更修复」（iter-5b）；取证 leakConfirmed true→false；不变量「加密后搜索索引无陈旧明文条目」六例守护 + batch5 it14 接线钉。

### 批末收官对账与评级披露

- **批末收官对账**：vitest **134 文件 / 2307 收集 / 2307 通过 / 0 失败 / 0 pending**（五迭代全链 2200→2224→2235→2273→2286→2300→2307 零绿转红；QA 轮独立复证 2300 精确一致 + iter-5b 外科轮 +7 = 批末终态）+ typecheck 0 错误；门禁链全闭合 = QA 质量轮 PASS + rig 双轨验收 PASS（Nielsen 21/25、五操作全达标、C121=KEEP 裁决、真实库 ZERO_TOUCH_CONFIRMED）+ 外科轮 iter-5b 门禁 PASS（D-1 闭合，取证 leakConfirmed→false）；受控面摘要（palette 动作 44→45 唯一增量 / IPC 93 零新增 / overlayOpen 21 零增 / SRS_VERSION=1 / PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / icon-paths 30 零新增 / tokens 13 零新增 / front-matter 零新键）；零新增依赖（9 个 runtime 依赖零改动）；version 0.20.0→0.21.0 bump（ops 轮承载——QA/外科轮零触）
- **生产就绪评级披露（Bronze 差距承载面）**：评分卡七维总档 **Bronze**（最低档纪律）——二维短板：可观测（埋点面默认不建 = spec §6 范围纪律产物非施工欠账；结构化日志/SLI 为零——v0.22 输入，PRD §12 方案在册）与发布安全（零 git 环境声明——自动回滚触发/特性开关为零；快照 = 回滚锚点五份镜像在册）。编排者裁定「单人自用装机口径 Bronze+差距披露放行」——本条为其承载面；商业生产交付口径下此二维为放行阻断项（评分卡 §4 纪律）。本发布仅打包不装机（装机需用户另行确认）。

## [0.20.0] - 2026-12-24

### Added

- **大库性能（C100）**：虚拟滚动+长文分片纯函数层——virtual-list.ts computeWindow 窗口计算（firstVisible/visibleCount/overscan 钳制 + padTop/padBottom spacer 撑开高度守恒）；viewer-chunk.ts chunkBodyByBlocks 块级分片（空行界分块 / FENCE_RE 围栏原子性 C86 先例族同口径 / 表连续行天然一块 / CRLF 切分块内行尾保留）；constants VIRTUAL_OVERSCAN=5 追加段体例；ItemList 窗口化与 ViewerEditor 分片调度集成面 = 施工轮承载登记（item-list-search 全量 .map 结构断言碰撞预检实证——受控更新只增不改义务）
- **多标签分屏（C99）**：tab-state.ts 纯核 reducer 六函数（openTab 幂等唯一集——同 noteId 再开 = 重新激活 / closeTab 右侧优先回落无左侧 / activateTab / setSplit clamp[0.2,0.8] 非法回落 0.5 部分合并 / findDualPaneNote 窗格级双开判定 / shouldLoadContent 三层降载）；prefs 分屏键全链（PREFS_VERSION 3→4 bump + v3→v4 迁移分支 quarantine 红线先于版本等值 + split 键零主动补写 + normalizeSplit 盘读/写合并双表面 C46 宽容 + setViewState split 子载荷扩展零新频道）；TabBar 标签条与分屏双 pane UI 载体 = 施工轮承载登记（首版等分不可拖——ratio 拖拽批 4+ 扩展面）
- **周度回顾（C101）**：weekly-stats.ts 只读聚合纯函数（computeWeekRange 周一锚定 ISO 8601 周起 / 本地时区 / 半开区间 + countWeeklyActivity 周窗精确计数 / 重叠双计 / NaN 防御 / 只读遍历零原地改动）；view.weekly palette 动作（41→42 受控——label 周度回顾 / keywords 五枚定稿 / OQ9 双入口同信号源）；ListViewMode += 'weekly' 值域扩展零 bump（C85/C84 先例同构）；周态跨重启不持久诚实披露（normalize 既有语义零触）+ WeeklyView 组件 = 施工轮承载登记
- **闪卡与间隔重复（C105）**：shared/srs.ts SM-2 简化调度纯函数（EF 自适应三档——again=q1 lapse interval=1 / hard=q3 EF-0.14 floor 1.3 / good=q5 EF+0.1 cap 3.0；间隔序列 rep1=1 / rep2=6 / 其后 round(prev×EF) EF 先行序）；`srs` 围栏两段式载体（--- 分隔 / 单段降级 answer null / 未闭合至文档尾宽容 / ordinal 不占位）；core/srs-service.ts .kbmeta/srs.json 侧车（SRS_VERSION=1 原子写 tmp+rename / 损坏隔离 *.corrupt / main 独占写三重隔离）；srs:due / srs:grade 双 invoke 频道；MCP list_due_cards 只读第 18 工具（17→18 三钉受控——mcp-tools / mcp-batch3-tools / mcp-custom-attrs）；view.review palette 动作（42→43——keywords 六枚定稿）；ReviewView 组件与键盘 1/2/3 键位 = 施工轮承载登记
- **笔记加密（C106）**：core/note-crypto.ts 整文件 AES-256-GCM（node:crypto 内置零依赖——哨兵行 %%kb-enc:v1%% + base64 载荷 salt/iv/tag/密文字节序 + scrypt 派生 + NoteCryptoError 三分类 wrong-passphrase/corrupt/unsupported-version）；NoteService 三读写面钩子（read 透明解密 / update 再加密 / listAll 占位——30 例零弱化）；思源同步排除三件套（engine encryptedIds 供给面过滤 + planner S4 三闸护栏 + store 零触碰）；note:encrypt / note:decrypt 双 invoke 频道（IPC 总数 89→93 终态）；note-key-store 会话内存密钥 Map（零磁盘面 ADR-007——进程退出即失效，safeStorage 升级路径登记批 4+）；overlayOpen 20→21（noteKeyDialog 插位 clipDialog 后 lightbox 前——Esc 序表四处同步）；note.encrypt palette 动作（43→44 顶格——when 选中守卫 + openNoteKeyDialog 同信号源）；NoteKeyDialog 组件 / 阅读区锁定态 / 「已加密」徽标 = 施工轮承载登记
- **治理修复与收敛（iter-1g/iter-5g）**：P1-1 C96 自定义指令输入变换态自关修复（selection-ai.ts customInstructionInputHoldsFocus 焦点保持守卫——焦点接管塌缩非用户清除选区之语义修正；menu 态既有自关语义零触碰）+ C102 收集窗 affordance 微行（「收集内容将追加到收件箱笔记 · Enter 收集」——buttonCount=0 结构下文本通道承载提交语义）；P2 收敛轮三项（P2-1 sectionMatchKey 分区头归一化——全角括号后缀剥离、MCP 长显示名分区头修复 7→8 全渲染 / P2-3 LinkCollector「剪藏为笔记」旁路钮 title 设计定稿文案逐字 / P2-4 stripSnippetMarks heading 族扩展——HEADING_RE 文件级共享常量 + 插位执行序 图片→链接→行内代码→标题→强调）
- **批 4 收官对账**：vitest 124 文件 / 2200 收集 / 2200 通过 / 0 失败 / 0 pending 完美全绿（施工序七迭代 iter-1g→1→2→3→4→5→5g；收敛轮门禁在册 + 打包代理独立复跑互证）；typecheck 0 错误；受控面十二枚摘要（IPC 频道 89→93 / MCP 工具 17→18 / palette 动作 41→44 / overlayOpen 20→21 / PREFS_VERSION 3→4 / icon 注册名 30 零新增 / tokens 13 零新增 / SETTINGS_ROWS 32 维持 / 零 front-matter 新键 / INDEX_FILE_VERSION=1 零触 / noteFingerprint 七字段零变化 / 推送频道 8 零新增）；零新增依赖（9 个 runtime 依赖零改动——C100 手写窗口计算 / C105 SM-2 纯函数 / C106 node:crypto 内置）

## [0.19.0] - 2026-12-24

### Added

- **MCP 工具面补强（C94）**：MCP 工具 14→17——三只读工具新增（get_related 相关笔记 / get_summaries 摘要获取 / get_vault_stats 库统计）；related-notes 同源层（buildRelatedIndex/scoreRelated 纯函数直调——与阅读面板同源零重实现）；写权限开关双入口（CLI --no-write-tools 启动旗标 + 设置行 mcp-write-permission——SETTINGS_ROWS 27→28）
- **AI 问答面板（C95）**：ai:ask / ai:cancel / ai:stream 三 IPC 频道——SSE 流式自研零依赖实现；密钥 safeStorage 加密专档 userData/ai-secret.enc（绝不落 config.json 明文盘）；面板五态渲染；互斥组 240px 同槽位纪律；message-square 图标登记（icon 注册名 29→30）；设置「AI 问答」分区四行（设置行 28→32 / 分区九→十）
- **AI 选区处理（C96）**：编辑区选区三态处理（摘要/扩写/续写类）；落地三态默认仅预览零写面；替换选区显式确认硬闸（AiReplaceConfirmDialog——overlayOpen 18→19）；Esc 序表 slashMenu 后插位
- **网页剪藏快照（C109）**：clip:fetch / clip:save 双 invoke 频道（IPC 频道 84→89 批 3 收官）；两层分离提取（DOMParser 遍历块化 + Block→Markdown 序列化 + FENCE_RE 闭合防御）；媒体本地化（<noteId>-<n>.<ext> 既有命名）；降级不丢内容（C02 元数据行为兼容）；ClipDialog 五区；命令面板 clip.open（动作 39→41 批 3 收官）；LinkCollector「剪藏为笔记」旁路；meta.url 既有键零新 front-matter 键
- **全局收集窗（C102）**：Tray 常驻（vendored PNG base64 双档 16/32 + teal #0d9488 token 同源）；次级窗 420×320 同进程（?mode=capture 分支——零构建链改动）；globalShortcut Ctrl+Alt+J 全局唤起（C-18 锁定）；store.captureFragment C44 收件箱幂等追加复用；会话态零持久化（PREFS_VERSION=3 零 bump）；降级双兜底
- **治理两枚（iter-3g）**：搜索 snippet 去记号（stripSnippetMarks——ItemList 搜索行渲染层，记号符号不再入屏）；BUILTIN_DESCRIPTIONS/customSummary 单源化（lib/templates.ts——双副本漂移消解）
- **批 3 收官对账**：vitest 116 文件 / 2116 通过 / 0 失败（编排者门禁实测）；typecheck 0 错误；overlayOpen 18→20 全面（aiReplaceConfirm + clipDialog 双增）；受控点十二枚摘要（MCP 工具 14→17 / SETTINGS_ROWS 27→28 / IPC 频道 84→89 / 面板动作 39→41 / icon 注册名 29→30 / 设置行 28→32 分区九→十 / overlayOpen 18→20 / Esc 序表插位登记 / globalShortcut Ctrl+Alt+J / Tray 常驻 / PREFS_VERSION 零 bump / meta.url 零新 front-matter 键）；零新增依赖（9 个 runtime 依赖零改动）

## [0.18.0] - 2026-12-24

### Added

- **日历视图**：视图切换面新增「日历」段（列表/日历/数据库三分段控件）——月格投影（周一首列/跨年闰月与时区判别/今天标记/笔记圆点）、前后月导航、两段式点日期（月格选定日 → 日面板呈当日笔记，空态引导建每日笔记）、每日笔记联动（openDailyNote 参数化——跳转或创建指定日期每日笔记，非今日日期状态栏明示）；viewState 持久化（prefs v2→v3 读齐迁移 + prefs:setViewState 频道——视图模式跨会话记忆，批 2 唯一新增 IPC 频道）
- **数据库轻量视图**：视图切换面「数据库」段——只读投影表格（固定五列 + 自定义属性键并集 ASCII 序稀疏表/类型四列保序/粘滞标题列/密度三档）+ 看板（类型四列/卡片语义/空列弱文本）+ 属性行内编辑（read-modify-write + mtime 乐观锁 + 冲突近场族 + 值未变零提交 + 四门序编辑闸——与属性编辑器 validateAttrValue 同源）；媒体引用计数（三形态枚举——外链排除/media/ 前缀或裸音视频扩展名本地判定/图片兜底）；数据库分支隐藏排序与批量控件
- **文内查询块**：`query` 围栏语法载体——extractQueryBlocks（围栏状态机/内容原样/行号与序数）+ runQueryBlock（与检索纯函数同源零重实现 + LIMIT=10 上限内化）；两路编排渲染（词元路走异步检索含加载态/纯操作符路同步直出）；五态渲染（块头命中计数/空态弱文本/错误分类/上限尾行/每块一行脚注披露）；结果行只读跳转笔记（button 语义）；阅读区 pre 拦截（query 词法族替换渲染/非 query 回落既有 pre 零回归/零新 remark 插件零新 IPC）
- **块级引用与嵌入**：`[[note#anchor]]` 自定语法——parseBlockAnchor 单源（别名/空段退化字面量），引用扫描与改名改写面块锚兼容（旧#锚计入引用/改写锚段就地保留）；三态分流渲染（锚存在→打开笔记并定位/锚缺失→双段弱化跳笔记零定位/解析异常→字面降级）；BlockEmbed 嵌入容器（独立行块级拆分——单块解析失败不阻断其余正文/容器头「引自：{标题}」/片段同管线渲染/深度 1 对称回落）；正文块锚经思源同步在该侧退化纯文本呈现（OQ3 代理裁定口径）
- **模板斜杠**：编辑区行首「/」触发 + 斜杠菜单模板插入——行首判定防路径误触（行内首个非空白字符位/码点偏移防代理对/后扫限当前行内）；斜杠菜单浮层（内置 + 我的模板两组/模糊过滤同口径/键盘上下选择 + Enter 插入 + Esc 先关菜单再触发编辑态脏检查）；命令面板「从模板插入」双入口（有选中时/确保编辑态）；插入合成（条件「/」移除转义双读防御——插入时复检触发位仍为「/」才移除，非「/」原样保全/占位符渲染/前后字节零覆盖/光标落模板内偏移码点合成）；IME 组合守护（keydown 面只承载拦截判定/触发态 onChange 幂等重算）
- **图标治理（C110 批 2 搭载）**：12 枚图标名落地（迁移 9：check-square/square/x/chevron-down/chevron-up/caret-right/rewind/fast-forward/alert-triangle + 新增 3：chevron-left/chevron-right 16px 月导航/calendar-days 24px 空态——Tabler MIT + Lucide ISC 代码级 vendoring/每枚三行来源注释/path 实抓官方源）；icon-paths 按功能域拆分三子文件（core 19 名/objects 8 名/media 2 名 + 聚合入口恒短——消费者零涟漪）；调用点迁移八文件十二表达式（字形字符图标清零——待办框/文内搜索三件套/媒体播放器/导入对话框等）；注释面 U+ 记法转写清零；8 条批 2 过渡码位豁免同批退役（登记册收敛至 shortcuts.ts D4 键位记号永久豁免 1 条终态——注册名 17→29）
- **批 2 收官对账**：vitest 108 文件 / 2022 例 / 2022 通过 / 0 失败 / 0 收集失败全绿；typecheck 0 错误；命令面板动作 36→39（批 2 至多三动作纪律顶格——view.calendar/view.database/template.insert）；零新增依赖（9 个 runtime 依赖零改动——图标几何数据代码级 vendoring，package.json/锁文件零改动）

## [0.17.0] - 2026-12-23

### Added

- **图标体系统一**：Icon 组件唯一出口——内联 SVG 描边图标（path 常量 vendoring 零 npm 依赖、stroke 1.5、currentColor 暗色自适应），17 枚 path 常量 + 尺寸三档 token（16/20/24）；全 UI 约 20 站点符号字符调用批量迁移（emoji 级与 dingbats 级字符图标清零），键盘键位记号设豁免类单一来源
- **定时备份**：config backup 段（enabled/frequency/retention/dir 四键全可选）+ BackupScheduler 调度器——daily=本地日历日界 / weekly=本地周一 00:00 周界截止时刻制，30s tick + 注册即首查补齐；三道门避让（备份任务 busy / 写任务 busy / 编辑活跃快照 60s 内）；失败六类分类中文披露；保留 N 代滚动淘汰（命名式匹配 + manifest 身份门禁 + 字典序保留最近 N）；设置面板「备份」分区五行（开关/频率/保留代/目录/最近备份）；保存期校验闸 + 执行期复核双闸共用单一来源
- **属性编辑器**：frontmatter 自定义属性 codec 宽读严写——kebab 键名/标量三型（string/number/boolean）/键数上限 20/值上限 500 码点/保留前缀 custom-kb- 规则常量单一来源，非法键值剔除不断篇；键序分区序列化（固定段零改动 + 自定义段字母序置后，往返幂等字节级）；阅读区属性分区折叠面双入口（动作行按钮 + 命令面板）行级预检与主进程终校双层；MCP 只读输出 get_note/list_notes/list_trash 非空携带 customAttributes（工具数 14 零变化）
- **智能相关**：related-notes 零模型共现纯函数（shared/ 双端同源，强度三档）+ note:related IPC 频道 + 阅读区「相关笔记」面板——终态卡互斥组第五成员；Esc 序表插位 hitsPreview 之后 captureOverlay 之前（四处同步）
- **摘录摘要**：summary 五步管线零模型本地启发式（标题词加权/首句加成/位置衰减）+ .kbmeta/summaries 侧车缓存（版本门禁 + mtime 兜底）+ 列表卡摘要展示（手动 trim 非空 → 自动 + 微标 → 回落既有正文切片）与详情 .viewer-summary 行；进度披露复用既有 kb:changed 标记路径，零新增 IPC 频道
- **批 1 收官对账**：vitest 102 文件 / 1946 例 / 1946 通过 / 0 失败 / 0 收集失败全绿；typecheck 0 错误；零新增依赖（9 个 runtime 依赖零改动）

## [0.16.4] - 2026-12-20

### Added

- **视频下载后台化**：视频/音乐/MV 链接下载自发起起后台执行——资源保存对话框发起后自动收起（状态栏接管可见性），状态栏常驻任务指示位（阶段文案 + 百分比 + 速度 + 内联取消按钮，点击指示重开对话框查看完整进度），任务跨笔记切换/编辑存活不中断；取消双入口（状态栏指示位 / 对话框任务态视图）共用且并发锁拦截运行中二次发起（「已有下载任务进行中，请等待完成或先取消。」）；终态三分支状态栏披露（视频已保存 / 音乐已保存 / MV 已保存 / 已取消 / 失败含中文原因）；取消时新建空条目软删除进回收站可找回、失败终态保留空条目供手动处理；执行层（video-fetcher / process-tree）零行为变更，零新增 IPC 频道 / token / 浮层 / 依赖

## [0.16.3] - 2026-12-20

### Added

- **媒体播放增强**：视频与音乐新增「从 {mm:ss} 继续」续播提示（距开头与结尾均超过 5 秒才显示，点击续播或忽略从头播放）、0.5×–2× 播放倍速、快退/快进 10 秒控制与音量跨会话记忆；原生控制条保留，播放位置与音量随知识库本地记忆（.kbmeta/prefs.json）

## [0.16.2] - 2026-12-20

### Changed

- **移除默认应用菜单栏**：窗口标题栏下方的 File/Edit/View/Window/Help 默认菜单行不再显示——应用为全自定义 UI（自有工具栏/命令面板/快捷键），默认菜单冗余；渲染层快捷键、输入框复制/粘贴/撤销、窗口最小化/最大化/关闭均不受影响

## [0.16.1] - 2026-12-20

### Fixed

- **批量管理头部窄窗竖排**：窗口较窄时批量管理头部「共 N 条 / 排序 / 已选 / 全选 / 清空 / 退出」被挤压成逐字竖排（计数与按钮文字各成一列）——头部行响应式换行（拥挤时计数/排序/控件组折到下一行）+ 计数与排序标签保持完整不逐字断行 + 按钮以整块折行；宽屏单行布局不变

## [0.16.0] - 2026-12-20

### Added

- **笔记合并**：批量管理「合并」按钮（所选 ≥2 篇）——确认框披露目标（首选中）/源笔记清单/引用影响 k 篇/源入回收站可还原；同名笔记拦截零写；串行编排（引用改写 → 目标追加分隔段「## 来源：{源题}」→ 源软删除，失败中断保留已完成）；终态文案「合并完成：{n} 篇源笔记合并入《{目标}》并移入回收站（可还原）…{k} 篇引用已改写」
- **历史快照差异对照**：版本历史面板「与当前对比」/「收起对比」——LCS 行级差异视图（+ 当前新增 / − 快照有而当前无 着色 + 计数行「与当前版本对比：新增 {n} 行 · 删除 {m} 行」+ 图例行）；还原到此版本零干扰
- **退出路径草稿保护**：关闭窗口（X/Alt+F4/任务栏）存在未保存草稿时确认框三选 [取消] [放弃并退出] [保存并退出]——保存并退出落盘后退出、放弃清镜像退出、取消留应用继续编辑；净态直退零弹窗；握手首段 3s 超时放行、对话框阶段用户驱动无超时
- **搜索截断披露**：宽查询命中 ≥50 条时列表头部提示「已显示前 50 条结果，细化搜索词可更精确。」；纯操作符查询/空态/命中不足 50 零提示
- **选区 URL 粘贴链接化**：编辑区选中纯 URL 文本后粘贴 → 自动转 `[选区文字](url)` markdown 链接（光标落链接后）；非 URL/含空格括号/多行/已有链接形态零干预
- **窗口尺寸记忆**：窗口位置/尺寸跨重启记忆（config window 段 + 关闭末次写 + 拖动防抖 + workArea 钳制）；无记录首启 1280×840 居中零回归；旧版回滚兼容（window 键忽略不报错）
- **新建笔记默认模板**：设置「默认模板」行——新建笔记自动以所选模板内容起始（占位符 {{title}}/{{date}}/{{time}} 渲染、光标落骨架）；「无」=空白骨架；每日笔记与快速收集不受影响
- **设置搜索**：设置对话框顶部搜索框——关键词/分区名过滤设置行（分区名命中整分区保留）；空态「没有匹配的设置项」；清空恢复全量；即输即滤无防抖
- **笔记副本**：阅读区「创建副本」按钮与命令面板双入口——复制为新笔记（标题自动加「（复制）」、冲突递增「（复制 2）」…）并进编辑态即刻可改名；body/tags/type 完整复制

### Changed

- **终态卡单面纪律**：批量任务结果卡互斥单面（回收站/标签/还原/导出/合并/PDF 任一终态卡呈现时其余终态卡清零）——消除多卡叠加遮蔽面，单面纪律收敛
- **Esc 层序 +1**：合并确认框插入重命名确认之后/标签色板之前（浮层名单 17→18，四处同步）

### Fixed

- **连续保存自冲突（潜伏缺陷）**：同一笔记连续两次保存时第二次自触发乐观锁冲突弹「放弃/覆盖」确认（保存成功后未刷新 mtime 基准，自写被误判为外部变更）——保存成功后重读 mtime 刷新基准（best-effort 回落不阻断保存语义），连续保存零假报警；外部变更冲突检测零回归
- **取消退出确认框后应用无法关闭**：取消「有未保存的更改」框后再点窗口关闭按钮无任何反应、应用关不掉（退出握手首段标志在取消应答后未复位，后续关闭请求被静默吞掉）——握手会话结束即复位，取消后可再次正常拦截关闭；并修复确认框打开期间再次触发关闭被 3 秒超时强制关闭的边缘情形（对话框阶段保持用户驱动无超时）
- **窄窗笔记标题竖排**：窗口较窄时笔记详情标题被右侧操作按钮行挤压成竖排单字（操作按钮随版本累加至十余个、单行超宽挤占标题，中文逐字换行）——按钮行在拥挤时优雅折行到标题下方/多行排布，标题始终保持可读；宽屏下维持原标题左按钮右的单行布局

## [0.15.0] - 2026-12-20

### Added

- **批量 PDF 导出**：批量管理栏「导出 PDF」按钮——所选笔记逐篇导出 PDF 到原生对话框选定目录（会话记忆上次目录）；串行进度「正在导出 PDF {i}/{N}…」+ 篇间取消（已完成部分保留）；终态卡「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」+ 失败原因逐条 + 打开目录；同名文件自动序号；单篇导出管线零回归
- **搜索排除语法**：词前加 `-` 排除含该词的结果、`-tag:标签名` 排除含该标签的笔记——同型排除合取否定、与正向操作符跨型 AND 叠加；空值诚实零结果；帮助面板新增语法说明行
- **搜索任务操作符**：`task:关键词` 找含该任务的笔记、`task-todo:` 仅未完成、`task-done:` 仅已完成——三前缀同族 OR、跨型 AND；复用待办提取资产（代码围栏内任务行天然排除）；帮助面板新增语法说明行
- **MCP 工具扩展（第三批）**：`search_knowledge` 支持操作符语法（与桌面解析同一纯函数，双端同源零漂移）；新增 `get_forwardlinks` 出链查询（去重聚合 + 每目标引用次数 + 自引用忠实含入，与链接面板同口径）——工具 13→14 全只读
- **还原同名一致性复检**：回收站还原后库中已存在同名笔记时，状态栏披露「已还原。库中已存在同名笔记「{title}」，[[{title}]] 相关链接将无法自动解析。」；批量还原终态结果卡聚合披露同名篇数——零新增确认框零交互步增
- **批量删除引用披露**：批量移入回收站时披露引用损害——超过 20 篇的确认文案追加「另有 {N} 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」（事前）、20 篇以内终态结果卡追加同族披露行（事后）；每路径恰一次不重复；零引用批次现状文案逐字保留
- **列表行锁定标记**：普通列表与回收站列表行类型徽标同位显示「已锁定」徽标——锁定状态列表可见，锁定/解锁实时刷新；未锁定行与既有徽标零变化
- **存储体检媒体细分**：设置体检面板新增「媒体细分：图片 {x} · 视频 {y} · 音频 {z}」行——与磁盘实际字节一致，全零恒渲染诚实展示；既有汇总行零变化

### Changed

- **搜索短语语义收口**：引号短语可含空格（`"精确短语"` 支持多词词组，Obsidian 口径）；引号作 token 边界（`a"b c"d` → 词 a + 短语 b c + 词 d）；引号内一律字面（tag:/type:/- 前缀不作操作符）；未闭合引号容错与无引号无操作符普通查询同前行为字节级一致；帮助面板搜索说明行同步更新
- **内部质量**：思源同步测试并行抖动治理——测试层确定化（引擎源码零改动，产品行为零变化），全量测试多轮连跑零触发

## [0.14.0] - 2026-12-20

### Added

- **搜索语法操作符**：全文检索支持 `tag:标签`、`type:类型` 与「精确短语」引号语法——同型操作符 OR、跨型 AND 叠加，与侧栏过滤/高级过滤独立正交；索引层零触碰（内存后置过滤），裸操作符/未知操作符容错降级；帮助面板同步语法说明行
- **文内搜索大小写与正则切换**：文内查找栏新增「Aa」「.*」两枚切换（区分大小写/正则表达式）——缺省双关与既往行为字节级一致；激活态 aria-pressed + data-active 机器可区分；无效正则计数区中文提示不崩溃；切换笔记会话态自动复位
- **笔记锁定（防误改）**：阅读区「锁定」按钮 + 已锁定徽标——锁定笔记进入编辑被拦截并状态栏告知（六处编辑入口收敛单一守卫）；锁定态仅存本地 prefs 零笔记写入；快速收集追加、引用改写、导入、MCP、思源拉取等系统路径豁免（编辑态误改防护而非一切写入禁行）；阅读不受锁定影响
- **删除引用披露**：删除被引用笔记时确认文案披露「另有 N 篇笔记引用了 [[标题]]，删除后这些链接将成为未解析链接。」（复用引用扫描资产，排除自身与回收站；扫描异常降级不阻断删除）
- **MCP 工具扩展（第二批）**：新增 `get_backlinks`（入链查询，与链接面板口径一致）与 `random_note`（随机笔记，均匀抽取可排除）；`list_todos` 增 `includeCompleted` 参数——工具 11→13 全只读；wiki-links/preview-text/random-review 三模块迁 shared/ 双端同源（零行为变更）
- **备份状态与存储体检增强**：设置页「最近备份」行（有记录展示时间戳/无记录「尚未备份」）；备份成功终态记录 lastBackupAt（best-effort 零新增 IPC）；超 30 天未备份启动时状态栏轻提示（非模态克制）
- **拖拽增强（视频/音频）**：媒体拖入编辑区支持视频/音频文件（白名单扩展 + bytes 化通道 + 200MB 护栏 + 三态状态栏文案）；与图片拖入/粘贴板同构
- **单篇 PDF 导出**：阅读区「导出 PDF」按钮与命令面板双入口——复用 HTML 导出产物管线，主进程隐藏窗口 printToPDF + 保存对话框（命名职责留主进程、任务锁与清理必达）
- **搜索历史体验增强**：历史项悬停 ✕ 与 Delete 键单条删除（无确认框克制口径）+「清除记录」既有；记录去重置顶/上限 10 沿用
- **标签颜色体验增强**：标签管理对话框行前色点与「颜色」按钮（色板浮卡对话框内复用提层）；命令面板标签过滤行内色点——设色触达从侧栏扩展到治理面

### Fixed

- 标签管理对话框内点击色板任意位置导致对话框随之消失（色板挂载点点击冒泡至遮罩层）——挂载点点击阻断，对话框留存继续治理
- 标签管理对话框与色板同开时 Esc 层序倒置（先关对话框致色板孤儿化）——同开态前置专检恢复「先关色板留对话框」正确语义
- 搜索历史项点击重搜后输入框不回填（批次 2 遗留观察项转化）——research 路径回填输入框

## [0.13.0] - 2026-12-20

### Added

- **笔记重命名与引用同步**：编辑态改标题保存时检测引用——「另有 N 篇笔记引用了 [[旧标题]]」确认框三选（同步更新引用/仅改标题/取消），同步改写全库 `[[旧标题]]` 直链（围栏与行内代码排除、别名链接按口径收敛），串行 + 乐观锁 + 结果面板「更新完成：成功 N 篇 · 失败 M 篇」；零引用改名零弹窗零回归
- **快速收集（碎片收件箱）**：Ctrl/Cmd+J 唤起输入浮层，Enter 连续捕获幂等追加「收件箱」笔记（HH:mm 行格式，无收件箱自动创建，既有同名笔记天然兼容）；失败保输入
- **未解析双链点击创建**：`[[不存在标题]]` 渲染弱化虚线样式，点击直接创建同名笔记并进编辑态（复检防重名竞态，同名时状态栏「同名笔记已存在」降级）；重名歧义/围栏/别名形态按六态口径保留字面
- **标签颜色**：侧栏标签色点入口 → 八色 token 色板浮卡（含「无颜色」清除），设色即存 prefs（v2 迁移：旧配置读取即升级零丢失）；暗色自动适配
- **搜索历史**：搜索执行即记录（上限 10、去重置顶、重启记忆）；搜索框空查询聚焦展示「最近搜索」下拉，点击重搜；「清除记录」无确认框 + 状态栏「已清除搜索记录」
- **搜索命中段落预览**：搜索命中行点击打开笔记后，右侧悬浮「命中预览（N 段）」面板——各命中段落摘录（首命中高亮）+ 命中数徽标，点击段落跳转正文定位（复用文内搜索机制）；围栏内命中排除
- **MCP 工具扩展（第一批）**：新增 `list_todos`（全库待办汇总只读）与 `rename_tag`（标签治理写入）——工具 9→11，Token 校验纪律同构；todo-extract 迁 shared/ 双端同源
- **列表密度切换**：设置「外观」分区三档（紧凑/标准/宽松）即存即效免重启，紧凑档收紧行距并隐藏摘要行
- **待办显示已完成**：待办视图「显示已完成」开关——完成组后置渲染（勾选标记 + 弱化色），徽标维持未完成口径；视图切换自动复位
- **在文件夹中显示与复制路径**：阅读区「在文件夹中显示/复制路径」按钮与命令面板双入口（系统文件管理器定位 / 绝对路径入剪贴板）

### Changed

- Esc 分层关闭序列：标签色板 → 命中预览 → 快速收集 → 重命名确认 四层插入（序表/浮层门禁/键位表/层序测试四处同步，浮层名单 17 项）

### Fixed

- **自定义协议链接失效（潜伏缺陷）**：react-markdown 默认消毒剥离 `kbnote://`/`kbunresolved://` 协议 href，致 C01 wiki 内链点击导航自 v0.10.0 首发即不可用（曾被同类渲染形态掩盖）、C45 点击创建失效——新增 kbSafeUrlTransform 白名单扩展（危险协议 javascript:/data: 等仍阻断，其余行为与默认逐字节一致），内链/点击创建全链修复并回归验证

## [0.12.0] - 2026-12-20

### Added

- **列表排序方式**：列表头部三态排序（更新时间/创建时间/标题），变更即存即效重启记忆；置顶组内跟随所选字段；回收站/待办视图隐藏控件；默认档与既往观感一致零回归
- **图片放大查看**：阅读区正文图片点击全屏放大（等比适配）；遮罩点击/Esc/「关闭」按钮三路径退出；加载失败占位「图片加载失败」；零文件写入零进程间通信
- **字数与阅读时长**：阅读区 meta 行「约 N 字 · 阅读约 M 分钟」（中英混排口径：CJK 逐字计、词段计 1、围栏内容计入、图片剥离、标点不计；空正文隐藏）
- **随机回顾**：命令面板动作随机重访旧笔记（均匀抽取、排除当前笔记）；空池状态栏轻提示「暂无可回顾的笔记」
- **文内搜索**：阅读态 Ctrl/Cmd+F 两态分派——有选中笔记即文内查找（下挂查找栏：计数 N/M、上一个/下一个环绕步进、大小写不敏感高亮、Esc 关栏即清除高亮），未选中笔记维持全局搜索聚焦；切换笔记自动重置
- **搜索段落定位与正文高亮**：全局搜索命中行点击 → 打开源笔记并自动滚动定位首个命中段落高亮（零命中降级正常打开）；高亮持续至发起新搜索或切换笔记
- **未保存更改保护**：编辑态脏草稿切换笔记时弹「保存并继续/放弃更改/取消」三选确认框（逐字段 trim 判脏、同篇重选不拦截、保存失败不切换留编辑态）；应用切换/回收站/删除等全路径经单一入口守卫覆盖
- **标签重命名与合并**：命令面板「标签管理」——选源标签后「重命名…」/「合并到…」，实时预览「将为 N 篇笔记更新标签。」，结果面板「更新完成：成功 N 篇 · 失败 M 篇」；串行执行 + mtime 乐观锁 + 正文不变零快照噪音；本批唯一批量写库特性
- **每日笔记**：命令面板动作与 Ctrl/Cmd+D——标题 = 本地日期（YYYY-MM-DD）的幂等固定入口：不存在则创建并进编辑态，存在则直接选中；零新增写路径（复用新建笔记通道）
- **待办聚合视图**：侧栏「待办」入口 + 未完成计数徽标；汇总全部笔记未完成清单项（顶层/嵌套缩进，代码围栏内与行内代码排除）；点击跳回源笔记并定位该项；空态「暂无待办」

### Changed

- Esc 分层关闭序列：lightbox → 文内搜索 → 未保存更改确认 → 标签管理 四层插入焦点层之前（序表/浮层门禁/键位表/层序测试四处同步）
- 编辑态 Esc 草稿语义：由「静默丢弃草稿」改为弹三选确认框（数据保护优先；OQ2 经主理人代理裁定批准，待用户复核）

## [0.11.0] - 2026-12-20

### Added

- **一键全库备份与还原**：全库备份至用户选定目录（时间戳子目录、白名单过滤流式复制、backup-manifest.json 清单校验锚）；还原带四重兜底（清单门禁、还原前自动安全快照可回退、mtime 乐观锁冲突不强覆、备份外笔记永不删除）；备份/还原进度可取消（AbortSignal 全链消费）；同名媒体跳过不覆盖
- **Markdown 导入生态**：「选择文件夹」与「选择 .md 文件」双入口（命令面板动作 + 空库态行动按钮接线）；递归扫描与宽限解析、标题四级回退、图片媒体自动本地化（外部 URL 原样保留）、重复导入生成新副本不覆盖既有笔记（纯新增语义）；导入进度与取消；导入笔记按「新增」语义推送思源
- **单篇 HTML 导出**：阅读区「⇗ 导出」按钮与命令面板动作；产出自包含单文件（内嵌浅色样式表、图片 data URI 内嵌、音视频本地 file:// 链接、零外链依赖、打印友好）；8MB 图片护栏超限占位明示；同名文件自动序号；导出目录会话记忆
- **空状态体系**：EmptyState 统一组件接入 7 处 P0（新库列表、搜索无结果、过滤无结果、回收站空、历史空、自定义模板空、阅读区未选择），文案定稿逐字；行动按钮（新建笔记/导入 Markdown/清除搜索/清除全部过滤）可直达恢复路径；P1 三处统一形态（侧栏标签、命令面板、过滤面板）；空态渲染零 IPC 零落盘
- **动效微交互**：4 枚动效 token 增补（只增不改，既有动效 token 零变动）；六项 CSS-only 落点——模态/浮层与右侧三面板入场、列表行按压缩放、悬停预览卡与过滤下挂卡入场、过滤 chip 淡入、按钮 :active；只动 transform/opacity（合成层动画，零布局属性动画）；系统「减少动态效果」偏好下全部新增动效自动归零

### Changed

- Esc 分层关闭序列：备份对话框层与导入对话框层插入焦点层之前（shortcut-table 层序 / App 浮层门禁 / 帮助面板键位表三处同步）

### Fixed

- 导入与备份任务取消不生效：cancel() 信号源在任务执行中未被消费——双服务统一为 AbortSignal 全链消费，专项测试钉死（单文件失败仍写清单、取消保留已产出等边界）

## [0.10.0] - 2026-12-20

### Added

- **双向链接与反链面板**：正文中的 wiki 链接 `[[标题]]` 与站内 Markdown 链接解析为可点击内链（点击跳转、悬停纯文本摘要预览）；阅读区悬浮面板展示入链/出链（引用忠实口径，同一目标多次引用逐条列出）；歧义标题、代码围栏/行内代码、外链不建链；零文件写入、零进程间通信
- **本地版本历史**：正文覆盖前自动快照（与最新快照同文去重）、手动快照按钮、还原到任意历史版本（还原前自动安全快照）；历史面板支持列表/只读预览/还原确认；快照存于 `.kbmeta/history/<笔记>/`（每篇上限 20 份自动淘汰最旧）；思源拉取覆盖不接入（保持既有回收站快照语义）
- **笔记模板**：内置三套模板（会议纪要/周报/读书笔记）+ 用户自定义模板目录 `.kbmeta/templates/`；命令面板动作「从模板新建」；占位符 `{{date}}`/`{{time}}`/`{{title}}` 替换与 `{{cursor}}` 光标落位；模板同名保存需确认
- **批量操作撤销**：最近一次已完成批量打标/移入回收站任务的结果栏出现撤销按钮（一次性语义）；打标撤销经快照还原标签、移回收站撤销走既有还原路径移回活跃区；确认框明示影响范围
- **高级组合过滤**：搜索栏「过滤」入口，四维度组合（类型/标签/时间范围/含媒体）与全文检索、侧栏过滤 AND 叠加不替代；激活条件 chip 行可单独移除与清除全部；过滤面板参与 Esc 分层关闭序列

## [0.9.0] - 2026-12-20

### Added

- **大纲目录与章节折叠**：阅读区悬浮大纲面板（☰ 入口，无标题笔记不显示）；多级标题缩进分层、点击定位到章节；章节折叠（隐藏范围至下一同级或更高级标题，点击折叠章节的大纲项先自动展开再定位）；支持 ATX 与 Setext 标题、代码围栏与行内代码中的 `#` 排除、同名标题按出现次序不合并；正文经文件监听变化时大纲实时跟随；折叠状态为会话态、切换笔记自动重置
- **阅读排版优化**：阅读字号三档（小 14px / 标准 15px / 大 16px，设置「阅读」分区切换、默认标准档与既往观感一致）；正文行高与段距可读性微调；仅作用于阅读区，编辑区与列表字号不受影响
- **焦点/沉浸模式**：Ctrl/Cmd+E 或阅读区按钮进入，隐藏侧栏与列表、阅读列居中加宽（顶栏与状态栏保留）；Esc、按钮、Ctrl/Cmd+E 三种退出路径；与编辑态互斥；全局快捷键开关关闭后静默失效；会话态不持久化
- **列表行悬浮预览**：行悬停约 0.4 秒浮出预览卡（标题、类型徽标、更新时间、纯文本摘要截断约 200 字；链接类型显示原始 URL）；移出/点击/滚动即隐藏；批量管理模式与回收站视图不触发；不阻断行点击；零进程间通信、零文件写入
- **深色模式**：设置「主题」三态（浅色/深色/跟随系统），默认浅色与既往一致；深色为独立调校的同族配色（正文对比度不低于 4.5:1）；跟随系统时实时响应媒体变化；切换即时生效无需重启

### Changed

- Esc 分层关闭序列插入焦点层：浮层 → 焦点模式 → 编辑态 → 搜索态（帮助面板键位表同步更新）

## [0.8.0] - 2026-12-19

### Added

- **全局快捷键体系**：统一快捷键注册表与帮助面板（按 `?` 查看全部键位：Ctrl F 聚焦搜索、Ctrl S 保存、Ctrl K 命令面板、Ctrl O 快速切换器、Esc 分层关闭）；设置中可全局开关，关闭后所有全局快捷键静默失效、鼠标操作不受影响；升级后既有设置逐项不变
- **命令面板（Ctrl/Cmd+K）**：模糊搜索笔记与命令，分组按「动作 → 视图 → 笔记」显示、跨组合计上限 50 条；空查询展示置顶笔记、最近笔记与常用动作；↑↓/Enter/Esc 全键盘流转；覆盖新建笔记、收藏链接、保存资源、视图切换、类型与标签过滤、编辑/删除当前笔记、置顶切换、打开设置、快捷键帮助、思源推送/拉取等动作（未配置思源时给出与顶栏一致的提示并打开设置）
- **快速切换器（Ctrl/Cmd+O）**：按标题模糊直达笔记（上限 50 条，行内类型徽标与更新时间可区分同名笔记）；与命令面板互斥、不叠加浮层
- **置顶与最近访问**：阅读区 ★ 一键置顶/取消置顶，置顶笔记在列表顶部成组显示（组内按更新时间倒序）；侧栏「最近」分区展示最近打开的前 10 条；笔记暂入回收站不丢置顶状态、还原即恢复；数据存于独立 `.kbmeta/prefs.json`，文件损坏时静默降级为空态并隔离坏文件，不影响既有设置与同步记录
- **搜索聚焦快捷键迁移**：由 Ctrl/Cmd+K 调整为 Ctrl/Cmd+F（Ctrl/Cmd+K 让位命令面板），搜索框旁常驻快捷键提示

### Changed

- **设计 token 系统（内部地基，界面无感知变化）**：颜色/圆角/阴影/字号/间距/布局令牌集中管理并全量等值替换，既有视图经三实例像素级对照验证零差异（仅批量操作栏与回收站视图列宽收敛为单一来源）

## [0.7.0] - 2026-12-15

### Added

- **批量操作**：列表新增「批量管理」模式（普通/搜索/回收站三形态统一），复选框多选、全选范围 = 当前视图全部条目；底部浮出批量操作栏，实时显示已选条数
- **批量移入回收站**：多选后一键移入回收站（可逐条还原，与单条删除同一安全路径，不影响思源同步记录）；超过 20 条需二次确认并显示确切条数；单条失败不中断整体，结果逐条列出原因
- **批量打标签**：多选后统一添加或移除标签（现有标签可多选、支持新建）；执行前显示影响预览（将为 N 篇更改、M 篇零变化跳过），预览与执行结果同口径
- **批量导出**：多选笔记导出为 Markdown 文件到自选目录；默认复制关联媒体并把引用改写为相对路径（面板可开关）；文件名自动处理非法字符、同名自动加序号、空标题回退笔记 ID；会话内记住上次导出目录，完成后可一键打开目录
- **回收站批量操作**：回收站视图支持批量还原（活跃区已存在同 ID 笔记时跳过并报告，不覆盖）；新增「清空回收站」入口（与设置内入口语义一致，确认框显示笔记与媒体数量、明示不可恢复）
- **批量操作进度与取消**：执行期间显示 n/N 进度、可随时取消，已完成部分保留；同一时刻仅允许一个批量任务

### Fixed

- **回收站视图首开显示陈旧条数**（既有问题，自 0.5.0 回收站功能起）：应用启动后首次点开回收站，即使其中有内容也显示「0 条」，需发生任意文件变动后才正确显示；现在进入回收站视图立即刷新列表

## [0.6.0] - 2026-12-13

### Added

- **思源笔记同步（推送/拉取）**：设置中配置思源地址与 API Token 后，可将知识库笔记推送到思源、或从思源拉取到知识库（双向同步，媒体文件完整传输；手动导入会丢失图片与视频，请改用本功能）
- **自动推送（30 秒防抖）**：开启后本地改动合并为一次推送；命中保护条件（如内部块被引用、批量删除阈值）时自动推送零写入，并常驻提示等待手动确认
- **删除保护与确认流**：删除只发生在两侧身份确认且同步记录完整时；命中批量删除阈值或内部块被引用时需显式确认（「仍然删除」「继续覆盖」）；本地删除进回收站可还原，思源侧删除保留在数据历史可回滚
- **MCP 关联信息**：`get_note` 对已同步笔记返回思源关联信息（笔记本、来源路径、上次同步时间等），未同步为空；同步记录不含 Token，MCP 进程只读、不接触应用配置
- **阅读区来源路径与状态徽标**：已同步笔记显示来源路径（如「工作笔记 / 项目 / 某文档」）与「含不完整内容」「媒体不完整」徽标
- **拉取降级检测**：数据库/画板/闪卡/块引用/嵌入块等无法完整转换的内容在拉取时显式标记并保护：笔记标「含不完整内容」、正文顶部加说明列出类型与数量、结果列出篇数；此类笔记推送默认跳过，确认「仍然覆盖」后才回推
- **阅读区新增「复制正文」按钮**：一键复制当前笔记 Markdown 正文，便于粘贴给其他工具或 Agent

## [0.5.2] - 2026-12-12

### Fixed

- **远程视频下载无法取消**：此前点「取消」只结束了 yt-dlp 的启动外壳，真正执行下载的工作进程（及其 ffmpeg 子进程）仍在后台继续下载，并且占着输出管道，导致界面永远停在「下载中」、进度不再变化。现在取消会按进程 PID 终止整棵进程树（工作进程与孙进程一并结束），任务必定及时结束，不再残留后台下载
- **「保存到知识库」阶段无法取消**：保存入库（复制媒体文件）此前不支持取消，大文件复制时只能干等。现在该阶段同样可取消，取消后删除半截临时文件、不产生残缺媒体
- 取消保存到已有笔记或新建笔记时，若笔记已被自动创建但保存被取消，空笔记自动作废（移入回收站，可还原），列表不再出现空条目

### Added

- 取消状态以普通提示展示（「已取消」），不再显示为红色错误；下载中、保存中任意阶段点取消都即时生效
- 单元测试新增 20 例：进程树终止与取消令牌语义 12 例、下载取消编排 4 例、媒体复制取消 4 例

## [0.5.1] - 2026-12-12

### Fixed

- **设置被改回默认值（根因修复，影响 0.1.0–0.5.0）**：主进程此前用「应用启动时读到的配置」作为保存基底——修改知识库目录后再改其他设置（例如开启 MCP 自动运行），目录就被写回默认位置，重启或升级后表现为「知识库根目录又变回 C 盘」。现在每次保存都以最新已保存的值为基底，各设置项互不覆盖
- **升级或强制结束过程中配置文件可能写坏**：配置改为先写临时文件再原子替换，不再留下半截 JSON；每次覆盖前保留上一版（`config.json.bak`），主文件损坏时自动回退备份并把损坏的文件隔离保留（不丢弃）
- **更换知识库目录后 MCP 仍读写旧目录**：目录或媒体布局变更后，运行中的 MCP 服务自动重启并跟随新目录（此前需重启应用才生效）
- **更换目录失败不再留下错误配置**：新目录不可用（无法创建或无权限）时保存整体失败，已保存的配置和运行中的应用保持原样；此前会先把新路径写入配置，之后启动时应用会因目录不可用而直接退出
- **MCP 传输方式或端口修改后首次启动不生效**：启动参数此前取的是「上一次启动的配置」，首次以 HTTP 方式启动时实际拉起的是 stdio，随后等待端口超时

### Added

- 配置读写模块单元测试（29 例）：连续修改不同设置项不互相覆盖、新版本读取旧版本保存的配置、落盘失败不改动旧值、损坏回退、未知字段保留，以及「应用数据目录名固定不变」的契约检查（改名会让旧设置看起来被清空）

## [0.5.0] - 2026-12-12

### Added

- **回收站（删除可恢复）**：删除笔记不再永久移除，改为移入知识库根目录 `.trash/`（不依赖应用安装目录，卸载后仍在）；侧栏新增「回收站」入口，回收站视图可查看已删除笔记并一键「还原」，还原后立即可读、可检索
- **存储体检**：设置页新增「存储体检」面板，展示 notes / media / 回收站三目录占用与合计、笔记与回收站条数
- **孤儿媒体清理**：体检列出未被任何笔记引用的媒体文件（覆盖 images / videos / audio 三个目录，含合计体积），确认后一键移入 `.trash/media/`（可移回恢复，不直接删除）；回收站内的笔记引用的媒体同样视为在用，还原后不丢图
- **清空回收站**：设置 →「存储体检」新增「清空回收站」，确认后永久删除 `.trash/` 内的笔记与已清理媒体（保留目录结构，不影响未删除的笔记和媒体）
- **front-matter 时间戳容错**：外部工具或手动编辑写入的未加引号 ISO 时间戳（解析时会被识别为日期类型）不再报「front-matter createdAt 非法」，自动归一化为标准 ISO 字符串，下次保存后写回规范格式
- **MCP 新增工具**：`restore_note`（还原回收站笔记）、`list_trash`（列出回收站笔记摘要，可按类型/标签过滤）；现有 7 个工具不受影响，共 9 个

### Changed

- **MCP `delete_note` 改为软删除**：移入 `.trash/` 而非永久删除，与桌面应用行为一致；误删可经 `restore_note` 还原
- 侧栏选择类型/标签、发起搜索时自动退出回收站视图；回收站入口在视图内显示为「返回笔记列表」
- MCP `get_note` 返回值补充 `favicon` 字段（与其「返回 front-matter 元数据」的描述一致）
- 存储体检面板：更换知识库目录或媒体布局后体检数据同步刷新；孤儿清单最多展示 50 条并提示总数

### Fixed

- MCP `save_note` 的 `favicon` 参数此前被忽略未落盘，现正确写入 front-matter
- 孤儿媒体判定容错：引用路径后紧跟中文标点或正文（如「如图所示」）、中文等非 ASCII 文件名的媒体不再被误判为孤儿
- 孤儿媒体清理时回收站内已有同名文件不再被覆盖（自动改名），旧版本知识库缺少 `.trash/media/` 目录时自动补建

## [0.4.0] - 2026-12-11

### Added

- **音乐资源链接解析下载**：「保存资源」弹窗（原「保存视频」）新增资源格式选择——视频（存为视频条目，转 MP4）或音乐（存为音乐条目）；音乐模式再分「仅音频」（提取 MP3，体积小）与「MV」（下载视频 MP4，可看画面），复用同一套引擎、进度条与取消能力
- **音乐分组**：侧栏类型过滤新增「音乐」分组，条目带玫红色「音乐」徽标；MCP `save_note` / `list_notes` 同步支持 `music` 类型，外部 Agent 也能写入/筛选音乐条目
- **音频内嵌播放**：音乐条目正文中的 `![](media/audio/*.mp3)` 在右栏直接渲染为 `<audio>` 播放器（经 kbmedia:// 协议流式加载，支持拖动进度条）；音频文件入 `media/audio/` 目录
- **音乐条目正文结构**：自动生成「音乐信息（来源链接/上传者/时长/发布日期/抓取日期）+ 内容简介 + 内嵌播放」；MV 模式标题为「音乐视频」

### Changed

- 顶栏按钮「保存视频」更名为「保存资源」（能力覆盖视频与音乐）

## [0.3.5] - 2026-12-11

### Fixed

- **「一直解析中」假象**：解析成功后进度区残留「正在解析视频信息…」消息与动画条，标题/简介预览已出来但看起来永远在解析；现在解析结束（成功或失败）立即清除进度区
- **下载阶段进度条冻结**：yt-dlp 在非终端环境（应用内启动）默认不输出任何进度行，整个下载过程进度条停在「开始下载视频…」像卡死；现显式开启 `--progress`，下载全程实时显示百分比 / 速度 / 剩余时间
- **下载停滞无限挂起**：下载参数补充 `--socket-timeout 30`，网络停滞时 yt-dlp 自行超时重试并报错，不再无声挂起；保存失败时同步清除进度残留，避免旧进度条误导

## [0.3.4] - 2026-12-11

### Fixed

- **笔记内嵌视频无法播放**：`kbmedia://` 自定义协议缺少流式（stream）特权，Chromium 将响应视为不可流式资源，`<video>` 直接报「格式错误」打不开；已补上 stream 特权
- **视频进度条无法拖动 / 大 MP4 解析失败**：协议处理器原先不透传 HTTP Range 请求；B 站等来源合并出的 MP4 元数据（moov）位于文件尾部，浏览器必须随机读取才能解析。现支持 Range 请求（206 Partial Content），进度条可任意拖动、大视频起播更快；媒体响应同时带上正确的 MIME 类型与 Content-Length

## [0.3.3] - 2026-12-11

### Fixed

- **视频解析错误可见性**：解析失败（视频已删除 / 链接有误 / 受地区或登录限制）时，错误现在直接醒目显示在保存视频弹窗内（此前只落在底部状态栏小字，容易被忽略而误以为一直在解析）；修改链接或重新打开弹窗时自动清除错误
- **解析报错中文化**：yt-dlp 的英文报错（如 "may be deleted or geo-restricted"）转换为中文提示

## [0.3.2] - 2026-12-11

### Fixed

- **引擎下载卡死（国内网络）**：yt-dlp 官方源在 GitHub，国内网络常直连不可达导致首次使用一直停在「正在下载视频引擎 yt-dlp…」；现改为多源自动回退——官方源失败或停滞 20 秒无响应时自动切换公共加速镜像，全部失败时给出明确错误提示
- **引擎下载进度更直观**：进度消息显示已下载/总量（MB）与百分比，切换下载源时实时提示

## [0.3.1] - 2026-12-11

### Changed

- **升级安装体验**：运行新安装包时若旧版应用仍在运行，先弹出中文提醒（替换内置英文提示）——点「确定」自动关闭旧进程后继续升级，点「取消」中止安装；先温和结束进程、超时后强制结束并复查，仍无法关闭时给出明确指引，避免文件占用导致升级失败

## [0.3.0] - 2026-12-11

### Added

- **链接一键下载视频**：保存视频弹窗新增「链接一键下载」来源——粘贴视频链接（B 站 / YouTube 等 yt-dlp 支持的站点）即可解析并下载，自动转为 MP4 保存到知识库 `media/videos/`，可挂到新视频条目或已有笔记
- **视频元数据自动解析**：解析标题 / 上传者 / 时长 / 发布日期 / 内容简介，下载前弹窗内预览确认；保存时自动生成 video 条目（简介截断 200 字写入 front-matter 摘要、源链接写入 `url`），笔记正文包含「视频信息 + 内容简介 + 内嵌播放」完整结构
- **下载引擎按需自动获取**：首次使用自动从官方渠道下载开源引擎 yt-dlp + ffmpeg（gyan.dev 静态构建，约 100MB）到应用数据目录 `userData/engines/`，一次性下载后离线可用；安装包体积不变
- **实时进度与取消**：弹窗内进度条展示各阶段（引擎下载 / 解析 / 下载 / 合并转 MP4 / 入库）的百分比、速度、剩余时间，支持一键取消任务；进度未知阶段显示扫动动画

### Fixed

- 视频保存弹窗：hooks 调用移到条件返回之前（修复来源切换时的 hooks 顺序隐患）

## [0.2.0] - 2026-12-11

### Added

- **界面全面改版（清新浅色设计系统）**：以纸白画布 + 纯白卡片面 + 单一青 teal 主色重建视觉语言，发丝线边框与柔和分层阴影替代重分割线；设计令牌（配色/字阶/圆角/阴影/焦点环）统一收敛到 `:root`
- **阅读舒适度**：阅读区居中约 840px 最佳阅读列宽，Markdown 排版精修——二级标题发丝分隔线、表格表头浅底、代码块独立描边浅灰底、引用块主色浅染、`<mark>` 高亮、链接主色下划线悬停
- **搜索易用性**：全局 `Ctrl/Cmd + K` 一键聚焦搜索框（输入框空态显示快捷键徽标提示），`Esc` 清空搜索
- **侧栏信息量**：类型过滤项显示条目计数徽标，筛选前即可预判结果规模
- **可访问性**：键盘 `:focus-visible` 主色焦点环、`prefers-reduced-motion` 降级、细滚动条样式、单选/复选框主色着色、时间戳等宽数字对齐

### Changed

- 列表项改为卡片式布局：激活项主色浅染 + 内描边高亮，摘要两行截断，类型徽标按图文/链接/视频分色（青/蓝/琥珀）
- 顶栏、设置弹窗、状态栏同步套用新设计令牌；弹窗遮罩加背景模糊提升聚焦感

## [0.1.3] - 2026-12-10

### Fixed

- **阅读区「纯白」渲染块**：CSDN 等网页转换笔记保留的「单单元格伪代码巨表」（`<table><td>` 包裹数十行 `<p>` 代码 + 内联样式，单篇可展开 2 万余像素）在 Chromium 光栅化时会留下空白块；新增 rehype 插件 `rehype-code-tables` 在渲染期将此类表格归一化为语义正确的 `<pre><code>` 代码块（多列真实表格不受影响），布局大幅简化后渲染稳定（实测文档高度 -30%）
- **图片加载失败不再无声留白**：阅读区图片加载失败时先带缓存破坏参数重试一次，仍失败显示可见的虚线占位块（含路径提示）

### Changed

- 主进程追加 `disable-gpu-rasterization` 开关：瓦片光栅化改走软件实现，规避部分 GPU 驱动对超长文档光栅化失败导致的空白渲染（GPU 合成不受影响）

## [0.1.2] - 2026-12-10

### Added

- **阅读区支持渲染内嵌 HTML**：Markdown 正文中的原始 HTML 标签（如 `<font>`、`<table>`、`<p>` 等，常见于网页文章转换而来的笔记）现在会被解析并格式化展示，不再显示为源码文本（渲染层引入 rehype-raw）

## [0.1.1] - 2026-12-10

### Added

- **免重启实时刷新**：主进程监听知识库 `notes/` 目录外部变更（300ms 防抖，忽略原子写 `.tmp` 中间态），经 `kb:changed` 事件推送到渲染层自动刷新列表与标签——Agent 通过 MCP 保存/修改笔记后，应用界面即时可见，无需重启
- 设置中切换知识库根目录后监听自动迁移到新目录；应用退出时释放监听资源

### Changed

- preload 白名单新增 `onKbChanged` 事件订阅（仅暴露订阅/取消订阅函数，不透出 ipcRenderer）
- IPC 契约测试区分请求频道与推送频道

## [0.1.0] - 2026-12-10

首个版本：本地知识库桌面系统。

### Added

- **知识库存储**：Markdown + 媒体目录（`notes/`、`media/images`、`media/videos`），front-matter 管理标题/标签/时间戳；目录为纯 Markdown，可直接用思源笔记「导入 Markdown」零转换导入
- **图文笔记**：Markdown 源码编辑 + 实时预览，图片粘贴/选择后自动本地化到媒体目录并插入相对引用
- **链接收藏**：保存网页链接时自动抓取标题与摘要（Node 内置 fetch + 正则提取），抓取失败自动降级为手动填写
- **视频保存**：支持「复制到媒体目录」（自包含）与「仅保存路径引用」（省空间）双模式，保存时勾选
- **标签管理**：侧栏标签树，按标签筛选条目
- **全文检索**：自研内存倒排索引（拉丁词 + 中文 2-gram 分词），索引存应用数据目录、按知识库路径分库，写后增量刷新；1 万条笔记检索 < 1 秒
- **独立 MCP 进程**：`dist-mcp/bin.js`，不依赖 Electron 运行，应用关闭后外部 Agent 仍可访问；支持 stdio（默认）与 Streamable HTTP（`--transport http`，仅绑定 127.0.0.1）
- **MCP 工具（读 + 写，共 7 个）**：`search_knowledge`、`get_note`、`list_notes`、`list_tags`、`save_note`、`update_note`、`delete_note`；写入遵循同一 Markdown 规范，不产生私有格式
- **内容安全**：原子写（tmp + rename）、基于 mtime 的乐观锁冲突检测（CONFLICT）、路径穿越防护（INVALID_PATH / NOT_FOUND）
- **三栏 UI**：侧栏（分类/标签树）+ 条目列表（筛选/卡片）+ 阅读/编辑区（视频内嵌播放）；底部状态栏显示知识库路径与 MCP server 状态；设置页管理根目录与 MCP
- **应用内 MCP 管理**：一键启动/停止 MCP 子进程，与应用共享同一索引目录

### Known Issues

- front-matter 严格校验会拒绝用户手写的外部 Markdown 文件中未加引号的 ISO 时间戳（gray-matter 解析为 Date 对象）；应用自身写盘不受影响，列为后续容错增强项

[0.1.0]: https://example.local/compare/v0.1.0