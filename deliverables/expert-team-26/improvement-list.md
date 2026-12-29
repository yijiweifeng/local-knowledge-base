# 商用发版改进清单（CR-01 ~ CR-34）· 待审定

**配套**：FINAL-REPORT.md（总评）+ research-evidence.md（证据附录）
**用法**：每项前有勾选位「□」，审定后勾选/批注，实施轮按勾选施工；可整批或挑选。
**成本记号**：S=≤半天 / M=1~2 天 / L=≥3 天（单人施工口径）。
**新依赖列**：「否」=零新增依赖红线内；「是」=商业化基建新依赖（用户已裁定允许，逐项登记）。

## 总览表（按批次与感知价值/成本比排序）

| 勾选 | 编号 | 项 | 严重度 | 批次 | 成本 | 新依赖 |
|---|---|---|---|---|---|---|
| □ | CR-07 | ErrorBoundary 渲染兜底 | P0 | 一 | S | 否 |
| □ | CR-01 | 应用图标与品牌资产 | P0 | 一 | S-M | 否 |
| □ | CR-08 | window.confirm 家族模态化（20 处） | P0 | 一 | M | 否 |
| □ | CR-09 | 列表行键盘可达 | P0 | 一 | M | 否 |
| □ | CR-04 | 法务三件套（LICENSE/第三方声明/隐私政策） | P0 | 一 | S | 否 |
| □ | CR-05 | 可观测基建（崩溃捕获+日志落盘） | P0 | 一 | S-M | 是（electron-log 量级，可零依赖替代） |
| □ | CR-02 | 代码签名（SmartScreen 信任） | P0 | 一 | M+证书 | 外部（证书） |
| □ | CR-03 | 自动更新通道 | P0 | 一 | M | 是（electron-updater，可轻量替代） |
| □ | CR-06 | CI 门禁管线 | P0 | 一 | M | 否（Actions 免费额度） |
| □ | CR-10 | 错误披露系统（toast+重试+错误映射） | P1 | 二 | M | 否 |
| □ | CR-11 | 模态语义与焦点管理 | P1 | 二 | M | 否 |
| □ | CR-12 | 智能文件夹删除确认 | P1 | 二 | S | 否 |
| □ | CR-13 | 搜索加载指示 | P1 | 二 | S | 否 |
| □ | CR-14 | autosave 草稿保险 | P1 | 二 | M | 否 |
| □ | CR-15 | 功能发现引导+应用内版本号入口 | P1 | 二 | M | 否 |
| □ | CR-16 | ffmpeg 国内镜像源 | P1 | 二 | S | 否 |
| □ | CR-17 | 窄窗响应式断点 | P1 | 二 | M-L | 否 |
| □ | CR-18 | 同步文件夹风险警示+BYO 同步指南 | P1 | 二 | S | 否 |
| □ | CR-19 | 导出口径叙事 | P1 | 二 | S | 否 |
| □ | CR-20 | 剪藏合规文案 | P1 | 二 | S | 否 |
| □ | CR-21 | CSP 收紧 | P2 | 三 | S-M | 否 |
| □ | CR-22 | sandbox 显式+收集窗 handler | P2 | 三 | S | 否 |
| □ | CR-23 | 平台键位文案统一 | P2 | 三 | S | 否 |
| □ | CR-24 | QuickSwitcher 空态补接 | P2 | 三 | S | 否 |
| □ | CR-25 | 加载态骨架/spinner | P2 | 三 | S | 否 |
| □ | CR-26 | package.json 元数据补全 | P2 | 三 | S | 否 |
| □ | CR-27 | release/ 历史产物清理 | P2 | 三 | S | 否 |
| □ | CR-28 | 无障碍临界两枚豁免复验 | P2 | 三 | S | 否 |
| □ | CR-29 | 图谱键盘遍历 | P2 | 三 | M | 否 |
| □ | CR-30 | 分屏把手拖拽 | P2 | 三 | M | 否 |
| □ | CR-31 | 大库性能台账闭项 | P2 | 三 | M-L | 否 |
| □ | CR-32 | i18n 口径声明 | P2 | 三 | S | 否 |
| □ | CR-33 | portable 版说明面 | P2 | 三 | S | 否 |
| □ | CR-34 | 列表手动排序拖拽 | P2 | 三 | M | 否 |

---

## 批次一 · 发版阻塞面（P0 九项）

### □ CR-07 ErrorBoundary 渲染兜底
- **问题**：渲染层无 ErrorBoundary，任何组件渲染异常击穿整窗白屏，用户无恢复路径。
- **证据**：src/renderer/main.tsx:13-17 直接 createRoot().render；全 renderer grep ErrorBoundary 零命中（本轮实读复核）。
- **对标**：商用产品崩溃兜底事实标配（市场报告 §二.3）。
- **成本/依赖**：S / 零依赖（class component + 兜底 UI：错误摘要+重启指引+日志定位提示，与 CR-05 联动）。
- **前置**：无。
- **验收**：人为注入渲染异常→兜底 UI 出现、主进程不崩、日志留痕（CR-05 后）；2410 例守恒。

### □ CR-01 应用图标与品牌资产
- **问题**：exe/安装器/任务栏/托盘全为 Electron 默认图标——用户感知度最差的「业余感」来源。
- **证据**：electron-builder.yml:26-28 注释自证「无自定义图标；跳过 signAndEditExecutable」；build/ 仅 installer.nsh（本轮 ls 复核）；托盘 vendored base64 PNG（tray-icon.ts:1-10）。
- **对标**：竞品落地页/安装器品牌面标配（Obsidian/Notion/Bear 均有完整图标体系）。
- **成本/依赖**：S-M / 否（图标资产制作；exe 图标写入需 electron-builder 资源编辑工具链，国内网络或需镜像或 rcedit 手动后处理——实施轮先探测）。
- **前置**：无（与 CR-02 签名解耦：图标写入不需要证书）。
- **验收**：setup/portable exe 资源图标=新图标；安装器界面图标同步；托盘图标沿用现资产或升级；win icon 配置入 electron-builder.yml。

### □ CR-08 window.confirm 家族模态化
- **问题**：20 处生产面调用点（7 个生产文件；含测试 mock 共 25 处）走原生 confirm——阻断渲染、暗色模式刺眼、多行文案靠 \n 硬拼，与 23 浮层自建模态体系并存，数据丢失路径观感与一致性双失守。
- **证据**：store.ts:1296（删除）、:1611（批量回收站）、:2073（清空回收站）、:969（保存冲突）；BackupDialog.tsx:149、HistoryPanel.tsx:111、SettingsDialog.tsx:464/:477、commands.ts:546、BulkActionBar.tsx:64、lib/delete-confirm.ts:17（本轮 grep 复核，机械计数 20）。
- **对标**：竞品确认面全为自绘模态；本品批量操作「披露-确认-可撤销」闭环已最成熟，confirm 是唯一割裂点。
- **成本/依赖**：M / 否（复用浮层体系+Esc 分层 closeTopLayer 模板；文案 lib/* 单点纪律→零改动迁移；bulk-undo 披露逻辑保留）。
- **前置**：无（建议先于 CR-11 焦点管理，或同批）。
- **验收**：生产面 window.confirm 零命中（测试 mock 受控豁免登记）；20 流程逐一 rig 走查；暗色/亮色双相位视觉一致。

### □ CR-09 列表行键盘可达
- **问题**：.list-item 行纯 div onClick，无 role/tabIndex/Enter/Space——产品最核心浏览交互键盘完全不可达（侧栏/按钮族键盘可用，唯中栏断链）。
- **证据**：ItemList.tsx:397-404 实读复核；回收站行 :478、待办行 :532-541、搜索命中行 :616-632 同族。
- **对标**：键盘优先基线是笔记 App「存在性」功能（市场报告 §二.6；Raycast/VS Code 范式，et21 已挖 C115 先例）。
- **成本/依赖**：M / 否（roving tabindex + 方向键/Enter/Space/Home/End；虚拟滚动窗口化协调——virtual-list.ts spacer 技法不动；与 TabBar/ItemList 既有键盘流先例对齐）。
- **前置**：无。
- **验收**：纯键盘完成「打开列表→方向键遍历→Enter 打开→Esc 返回」全流；aria 角色语义正确；2410 例守恒+新增键盘流测试。

### □ CR-04 法务三件套
- **问题**：根目录无 LICENSE 文件（package.json:8 MIT 声明悬空+private:true 语义冲突）；ffmpeg(LGPL/GPL)/yt-dlp(Unlicense) 运行时下载无第三方声明；应用有出网面（引擎下载/link-fetch/AI 调用）却无隐私政策文本。
- **证据**：仓库根 ls 实测无 LICENSE；video-fetcher.ts:35-41（引擎下载源）；README.md 全文 5.3KB 无隐私章节（本轮复核）。
- **对标**：商用合规硬缺口（就绪度审计 §2.3）；微软商店/独立分发均要求隐私政策 URL。
- **成本/依赖**：S / 否。依赖决策点 **D5**（LICENSE 语义：推荐 MIT 与 GitHub 仓库状态一致）。
- **前置**：D5 裁定。
- **验收**：LICENSE 文件落根目录；THIRD-PARTY-NOTICES（Electron/yt-dlp/ffmpeg/主要 npm 依赖）；隐私政策文本（应用内「关于」+README 双落位，覆盖出网面清单）；private 与 license 字段语义一致。

### □ CR-05 可观测基建
- **问题**：崩溃捕获零建设（render-process-gone/child-process-gone/unresponsive/uncaughtException/unhandledRejection 全零命中）、无日志落盘（仅 console）、主进程启动失败仅 console.error+quit——商用装机后故障不可诊断。
- **证据**：全仓 grep 零命中（就绪度审计 §1.5）；et21 OPEN-DECISIONS:36「商用交付口径需重开」预警在册；index.ts:543-546 启动失败处理。
- **对标**：独立开发者无 QA 团队，崩溃上报+日志是事实标配（市场报告 §二.3 Sentry 范式）。
- **成本/依赖**：S-M / 是（electron-log 量级；**零依赖替代**=自建主进程日志轮转+process-tree.ts 挂钩崩溃事件）。可选匿名上报（需隐私政策声明，决策并入 CR-04）。
- **前置**：无（与 CR-04 隐私政策联动）。
- **验收**：渲染/主进程崩溃留痕可查；日志落盘 userData/logs 轮转；上报开关默认关（若引入）且隐私政策覆盖。

### □ CR-02 代码签名
- **问题**：无签名→Windows SmartScreen 信誉制拦截（「可能不安全」警告）、杀软误报面、企业部署不可信——商用分发第一信任门槛。
- **证据**：electron-builder.yml:25-27 signAndEditExecutable:false 注释自证（本轮复核）。
- **对标**：微软 SmartScreen 信誉机制官方文档（市场报告 §二.1）；竞品分发面全签名。
- **成本/依赖**：M + 外部证书成本 / 依赖决策点 **D1**（①微软托管签名 Artifact Signing 类 ②传统 OV/EV 年费数百美元量级 ③暂缓+信任面缓解）。
- **前置**：D1 裁定；与 CR-03 更新校验绑定，同批施工。
- **验收**：签名后安装无 SmartScreen 警告（信誉积累期除外，披露）；signAndEditExecutable 恢复 true+证书链配置入 builder。

### □ CR-03 自动更新通道
- **问题**：无自动更新——已装机用户（v0.36.0）无法收到升级只能人肉重装；release/latest.yml+blockmap 是 builder 自动生成的死产物无消费方。
- **证据**：全仓 grep electron-updater/autoUpdater/checkForUpdates 零命中；release/latest.yml 存在无 publish 配置消费（就绪度审计 §1.3）。
- **对标**：Electron 官方更新教程（autoUpdater/update-electron-app，免费托管需公开 GitHub Releases）；「无自动更新的桌面应用=半成品」共识。
- **成本/依赖**：M / 是（electron-updater）；**轻量替代**（零依赖零服务器）=应用内检查版本→比对远端 latest.yml→引导打开下载页。依赖决策点 **D2**（通道：GitHub Releases/Gitee/自建/轻量）。
- **前置**：D2 裁定；建议与 CR-02 同批（签名绑定更新校验）。
- **验收**：低版本→高版本升级链路跑通（rig 隔离验证）；失败兜底中文提示；静默/提示式按 D2 选择。

### □ CR-06 CI 门禁管线
- **问题**：打包-核验-发布全手工（npm run pack+人工三证），无自动化编排；无 lint、无 e2e 框架（rig 方法论在工作区 _scratch 不在仓库）。
- **证据**：package.json scripts 仅 dev/build/typecheck/pack/test（本轮复核）；全仓 CI 配置零命中（就绪度审计 §1.7）。
- **对标**：商用管线门禁化；竞品发布全自动化。
- **成本/依赖**：M / 否（GitHub Actions 免费额度；私有仓额度有限——与 D5/D4 发布渠道联动）。
- **前置**：无（可并行）。
- **验收**：push→typecheck+vitest+build 自动跑；可选 pack+产物哈希登记；失败阻断登记。

---

## 批次二 · 体验打磨与数据安全感（P1 十一项）

### □ CR-10 错误披露系统升级
- **问题**：所有异常落唯一 statusMessage 单槽，StatusBar 5 秒即焚，新消息覆盖旧消息，无堆叠无重试——备份失败/保存失败/同步失败一闪而过；原始 err.message 直通（Node fs/IPC 英文栈进状态栏）。
- **证据**：store.ts:521-527（run 单槽）、:511-515（messageOf 非 KbError 直接 String(err)）；StatusBar.tsx:33-36（5s 清除，本轮实读复核）；MarkdownEditor.tsx:192/SettingsDialog.tsx:448 原始错误面；mapVideoError 8 分支中文映射先例（video-fetcher.ts:620-622）。
- **对标**：商用产品错误=可行动信息（竞品 toast 体系）。
- **成本/依赖**：M / 否（toast 堆叠组件零依赖自建；错误映射表扩展 mapVideoError 先例；持久级错误带重试入口——ReviewView 重试先例复用）。
- **前置**：无。
- **验收**：错误不再单槽覆盖；关键错误可重试；用户面零原始英文栈（映射兜底「未知错误+详情可展开」）。

### □ CR-11 模态语义与焦点管理
- **问题**：23 个浮层零 role="dialog"/aria-modal，打开不捕获焦点、Tab 穿透到遮罩后、关闭不还原焦点——屏幕阅读器无从感知模态边界，键盘用户可逃逸。
- **证据**：全 renderer grep role="dialog"/aria-modal 零命中；焦点回还仅 OverflowMenu/SelectionAi 两先例（lib/overflow-menu.ts）。
- **对标**：W3C dialog 语义基线；et22 无障碍 Silver 面的延续。
- **成本/依赖**：M / 否（浮层基类化：dialog 语义+焦点陷阱+还原通道统一；与 CR-08 confirm 模态化同批收益最大）。
- **前置**：建议与 CR-08 协同。
- **验收**：全部浮层 role/aria-modal 命中；Tab 循环限模态内；关闭焦点还原触发元素。

### □ CR-12 智能文件夹删除确认
- **问题**：侧栏智能文件夹行尾 x 直删零确认零撤销，与「清空回收站都要 confirm」的谨慎度不一致。
- **证据**：Sidebar.tsx:236-238 实读复核（removeSmartFolder 直接 persist，lib/smart-folders.ts:143-145）。
- **对标**：破坏性操作披露一致性基线。
- **成本/依赖**：S / 否（并入 CR-08 模态体系；或轻量 undo toast）。
- **前置**：CR-08 体系就绪后最顺。
- **验收**：删除前有确认或 5s 内可撤销；误点零数据损失。

### □ CR-13 搜索加载指示
- **问题**：SearchBar 300ms 防抖后静默执行，大库检索期间界面零反馈（对比 ItemList 有「加载中…」、ViewerEditor 有「正在初始化…」）。
- **证据**：SearchBar.tsx:22,160-167（Agent A 盘点）。
- **对标**：搜索反馈基线。
- **成本/依赖**：S / 否（轻量 spinner/文本，沿用 loading≠empty 纪律）。
- **前置**：无。
- **验收**：检索期间有可见进行中态；完成后清除；零布局跳动。

### □ CR-14 autosave 草稿保险
- **问题**：编辑器只靠手动 Ctrl+S+草稿守卫；崩溃/断电窗口期草稿全失——商用笔记产品普遍期望 autosave。
- **证据**：MarkdownEditor.tsx:69-92、lib/draft-guard.ts（Agent A 盘点）；退出拦截链已有（index.ts:49-72）。
- **对标**：Notion/flomo/思源全 autosave； Bear/Typora 范式。
- **成本/依赖**：M / 否（防抖 commit 或周期草稿快照；与既有 mtime 乐观锁/冲突确认链协调——不破坏保存语义诚实）。
- **前置**：无。
- **验收**：编辑后 ≤N 秒自动落盘；崩溃重启草稿可恢复；与手动保存/冲突确认零冲突（测试覆盖）。

### □ CR-15 功能发现引导+应用内版本号入口
- **问题**：无首用功能导流（不会提示 mod+k 命令面板/? 快捷键/拖拽入库等高级能力）；且应用内无版本号显示面（台账在册：app.getVersion 仅备份元数据）。
- **证据**：grep onboard/欢迎/引导 零命中；空库 CTA 已有（ItemList.tsx:776-797 好实践）；版本辨识走系统面/asar SHA（开发过程记忆在册）。
- **对标**：竞品 onboarding/What's new 标配。
- **成本/依赖**：M / 否（onboarding lite：首启一次性轻提示族+设置/状态栏「关于」版本号；沿用窄窗披露纪律不静默）。
- **前置**：无。
- **验收**：首用可发现三大高级能力；关于面版本号=装机版一致；二次启动不重复打扰。

### □ CR-16 ffmpeg 国内镜像源
- **问题**：引擎下载 yt-dlp 已三源回退，ffmpeg 仅单源 gyan.dev——国内网络单点风险（首用需下载 ~100MB+）。
- **证据**：video-fetcher.ts:35-41 实读复核（YTDLP 三源 vs FFMPEG_ZIP_URLS 单源）。
- **对标**：可用性基线（引擎获取失败=剪藏功能全灭）。
- **成本/依赖**：S / 否（补 1-2 个国内镜像候选源入 FFMPEG_ZIP_URLS，复用既有停滞看门狗换源机制；实施轮探测镜像可用性）。
- **前置**：无。
- **验收**：单源失效自动切换；镜像不可达不劣化现状；下载链路 rig 验证。

### □ CR-17 窄窗响应式断点
- **问题**：sidebar 200px+list 340px 固定，窗口再窄阅读区被挤没；全 CSS 零 @media 宽度断点（仅顶栏 960px JS 阈值与分段横滚两处局部）。
- **证据**：global.css:222-223（固定宽）；App.tsx:92-98（JS 阈值）；global.css:3994-4019（v0.36.0 横滚修复）（Agent A 盘点）。
- **对标**：桌面窗口尺寸多样性基线（分屏/小窗办公场景）。
- **成本/依赖**：M-L / 否（断点方案：sidebar 可折叠抽屉/中栏可收起；设计定夺先行）。
- **前置**：设计定夺（S2）。
- **验收**：≤768/≤960 两档可用不塌缩；折叠态功能全可达。

### □ CR-18 同步文件夹风险警示+BYO 同步指南
- **问题**：知识库放云同步文件夹（OneDrive/坚果云等）有丢数据风险（原子写+多端写冲突），应用内零警示；无 BYO 同步指引——本地优先用户第一焦虑未接住。
- **证据**：思源社区避坑指南（research-evidence §C.4）；本品数据目录 userData+知识库数据实体（开发过程记忆）。
- **对标**：思源「工作空间勿放云同步盘」官方警示+自备 S3/WebDAV 支持叙事。
- **成本/依赖**：S / 否（首启/设置一次性警示+文档页（README/关于）BYO 指南：WebDAV/坚果云/OneDrive 手动方案+风险边界；官方同步不排期——占位叙事）。
- **前置**：无。
- **验收**：警示可见一次不烦；指南覆盖三主流网盘路径与禁忌。

### □ CR-19 导出口径叙事
- **问题**：导出面存在（Export 浮层/思源互导）但无格式/完整性声明——「随时可带走」是本地优先用户红线叙事（Logseq 迁移丢数据声誉代价教训）。
- **证据**：App.tsx 浮层清单 Export；README 思源导入导出段（Agent A/B 交叉）。
- **对标**：思源「随时导出 Markdown」/Bear 9 种格式/Obsidian「never locked in」叙事。
- **成本/依赖**：S / 否（导出入口可见性梳理+关于/帮助页「数据归属与导出」声明；若导出格式有缺口——如全库打包——登记为后续项不扩本轮范围）。
- **前置**：无。
- **验收**：用户 30 秒内能找到「如何带走全部数据」的答案与入口。

### □ CR-20 剪藏合规文案
- **问题**：抖音/小红书等剪藏下载存在平台协议/著作权尾部风险，应用内零定位披露。
- **证据**：video-fetcher 下载链路；市场报告 §四.3（风险面分析，推断为主建议法务复核）。
- **对标**：思源「网页剪藏保留来源链接」合规形态。
- **成本/依赖**：S / 否（定位=用户主动/本地/个人学习：仅单条、留出处链接（已有）、禁批量入口（现状即无批量——披露为特性）、App 内版权提示文案；下载页/关于同步披露）。依赖决策点 **D3**。
- **前置**：D3 裁定。
- **验收**：App 内披露可见；下载页文案同步；无批量抓取面（现状确认）。

---

## 批次三 · 打磨与长期（P2 十四项）

### □ CR-21 CSP 收紧
- **问题**：CSP style-src 'unsafe-inline'、connect-src ws: 未限源——收紧前需评估内联样式/热更依赖。
- **证据**：index.html:7-9 实读复核。
- **成本/依赖**：S-M / 否。**前置**：回归风险评估（dev HMR ws 依赖——可能仅产线收紧）。
- **验收**：产线 CSP 无 unsafe-inline（若可行）；connect-src 限源；暗色/动效/内联样式零回归。

### □ CR-22 sandbox 显式+收集窗 handler
- **问题**：webPreferences 未显式 sandbox:true（Electron 33 默认 true，显式声明防回归）；收集窗未挂 setWindowOpenHandler（主窗有）。
- **证据**：index.ts:291-295 vs tray-window.ts:153-157（Agent B 盘点）。
- **成本/依赖**：S / 否。
- **验收**：两窗配置一致；收集窗外链同样交系统浏览器。

### □ CR-23 平台键位文案统一
- **问题**：MarkdownEditor 硬编码「Ctrl+S」（:517 placeholder/:543 按钮），macOS 显示错误键位；SearchBar/ShortcutHelp 已有 IS_MAC+formatCombo 先例——同屏两种口径。
- **证据**：MarkdownEditor.tsx:517,543 实读复核；SearchBar.tsx:25 先例。
- **成本/依赖**：S / 否（formatCombo 复用；IS_MAC 判定可升级 userAgentData——Electron 内 process.platform 更稳）。
- **验收**：全应用键位文案单口径；win/mac 双平台目检。

### □ CR-24 QuickSwitcher 空态补接
- **问题**：QuickSwitcher 空态是裸文本 div，未接统一 EmptyState（CommandPalette 已接）——同浮层族两种空态形态。
- **证据**：QuickSwitcher.tsx:91-93 vs CommandPalette.tsx:218（Agent A 盘点）。
- **成本/依赖**：S / 否。
- **验收**：空态组件统一；暗色适配自动。

### □ CR-25 加载态骨架/spinner
- **问题**：加载态只有轻文本「加载中…」，全组件零 spinner/skeleton。
- **证据**：ItemList.tsx:456/ViewerEditor.tsx:718（Agent A 盘点）；EmptyState.tsx:13「loading≠empty」纪律清晰。
- **成本/依赖**：S / 否（CSS 动画 spinner 零依赖；reduced-motion 归零纪律沿用）。
- **验收**：长加载面（搜索/图谱初始化/备份）有轻量进行中视觉；动效 token 化。

### □ CR-26 package.json 元数据补全
- **问题**：无 homepage/repository/bugs 字段；author 占位「local_knowledge_base team」；private:true 与分发现实冲突（联动 D5）。
- **证据**：package.json:2-8 本轮实读复核。
- **成本/依赖**：S / 否。
- **验收**：元数据完整（仓库 URL 与 GitHub 实际一致）；builder 元数据（NSIS publisher）同步。

### □ CR-27 release/ 历史产物清理
- **问题**：release/ 滞留 0.1.0→0.36.0 全量产物 ~9.6GB/100+ 文件（.gitignore 已排除入库，但磁盘占用与检索噪声）。
- **证据**：release/ ls 实测（就绪度审计 §1.3）。
- **成本/依赖**：S / 否（保留策略：近 3 版+latest 产物；删除前列清单经用户确认——破坏性动作纪律）。
- **验收**：清理后保留集明确；体积释放量化登记。

### □ CR-28 无障碍临界两枚豁免复验
- **问题**：badge-video 4.45/badge-lock 4.15 对比度临界豁免待用户复核（否决则总档降回 Bronze 口径）。
- **证据**：et22/23 OPEN-DECISIONS 台账（Agent B §4 第 8 项）。
- **成本/依赖**：S / 否（实测复核+用户裁定）。
- **验收**：复验结论落 DECISION-LOG；总档口径定稿。

### □ CR-29 图谱键盘遍历
- **问题**：GraphView canvas 仅 role=img+计数 aria-label，键盘遍历缺席——已诚实登记 backlog。
- **证据**：GraphView.tsx:11（Agent A 盘点）。
- **成本/依赖**：M / 否（canvas 无障碍是硬课题——可先做「键盘触发节点列表浮层」降级方案）。
- **验收**：键盘可浏览节点/打开笔记；或降级方案披露登记。

### □ CR-30 分屏把手拖拽
- **问题**：分屏比例只读（50/50），把手拖拽=登记零建扩展面。
- **证据**：App.tsx:527（Agent A 盘点）。
- **成本/依赖**：M / 否（pointer 事件+比例持久化 prefs 字段只增纪律）。
- **验收**：拖拽调比例；刷新保持；窄窗不塌。

### □ CR-31 大库性能台账闭项
- **问题**：D-2 浏览器面大库响应 search IPC 4.56s vs 节点 369ms（×12.3）、boot 13.6s 启动索引窗——et21 登记候选面；C121 长文分片 1110ms@100k 观察面。
- **证据**：et21 OPEN-DECISIONS:37；开发过程记忆.md:146（Agent B §4）。
- **成本/依赖**：M-L / 否（先测基线再定优化点——沿 et21「先测基线」裁定）。
- **验收**：大库（≥1k 笔记）基准数据落册；偏差收敛或披露登记。

### □ CR-32 i18n 口径声明
- **问题**：界面纯中文硬编码无 i18n 框架——国内定位可接受，但需口径声明（出海=全量返工，届时再议）；技术词 MCP/AI/Token 中英混排需文案规范收口。
- **证据**：index.html lang="zh-CN"；grep i18n 零命中（Agent B §1.8）。
- **成本/依赖**：S / 否（README/关于页声明语言口径+文案规范条目）。
- **验收**：口径声明落册；混排规范登记入文案纪律。

### □ CR-33 portable 版说明面
- **问题**：portable 版数据目录行为（便携模式数据落盘位置）无说明面——用户误判数据去向。
- **证据**：portable target 存在（electron-builder.yml:42-43）；README 无 portable 段（Agent B §2）。
- **成本/依赖**：S / 否（README+关于页一段说明）。
- **验收**：portable 用户能找到数据目录说明。

### □ CR-34 列表手动排序拖拽
- **问题**：列表排序仅三档 select，无手动拖拽排序——与竞品（置顶/拖拽族）体验差距；置顶已有（C120），手动序是延伸。
- **证据**：ItemList.tsx:758-773（Agent A 盘点）。
- **成本/依赖**：M / 否（数据模型需 manualOrder 字段——prefs/schema 只增纪律；与虚拟滚动协调）。
- **前置**：用户需求信号（非阻塞——登记观望，有用户诉求再排）。
- **验收**：拖拽排序持久化；置顶/排序三档语义不冲突。

---

## 审定批注区

（用户勾选/批注落此，或直接在总览表勾选——实施轮以本文件终态为准）