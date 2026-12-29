# 三路调研证据附录（expert-team-26）

**纪律**：代码面证据一律 file:line（审计当日 2026-12-29 实读；append-only 文件行号跨轮漂移在册，引用须重锚）；网络面证据区分【事实】（有来源 URL）与【推断】；搜索受限未取到原文处注明。P0 全部锚点+P1 抽 5 项经主会话独立实读复核（标注「★本轮复核」）。

---

## §A UI/UX 代码面证据（路 A）

### A.1 信息架构锚点

- 壳层：src/renderer/App.tsx（593 行）——顶栏 :469-506（品牌+SearchBar+动作组，窄窗 ≤960px 收起次级 4 钮 :92-98,435-452）；主体 :508-538（Sidebar 200px｜中栏 TabBar+ItemList 340px｜右区 ViewerEditor，分屏双 pane+PaneBPicker :522-536，把手拖拽登记零建 :527）；StatusBar :540；收集窗分支 :90,461-463；浮层挂载区 :542-591（23 个条件渲染浮层）。
- 视图组件：ItemList.tsx / MarkdownEditor.tsx / ViewerEditor.tsx（1544 行）/ PaneBPicker.tsx / CalendarView.tsx / DatabaseView.tsx / WeeklyView.tsx / ReviewView.tsx / GraphView.tsx / RecallDialog.tsx / SettingsDialog.tsx（1311 行）/ CommandPalette.tsx / QuickSwitcher.tsx / TabBar.tsx / StatusBar.tsx / BulkActionBar.tsx / ShortcutHelpDialog.tsx / CaptureWindow.tsx。
- 状态/动作层：src/renderer/state/store.ts（2347 行，useSyncExternalStore 极简 store+全部业务动作）；src/renderer/lib/ 60+ 模块（模块级信号源+纯函数库）；lib/commands.ts（命令面板 47 动作）；lib/shortcut-table.ts（9 条全局快捷键+Esc 分层 closeTopLayer :131-375）；api/kb.ts（KbError 拆信封 :79-93）。

### A.2 缺口证据（P0/P1）

- **ErrorBoundary 零**★本轮复核：src/renderer/main.tsx:13-17 直接 createRoot().render(<React.StrictMode><App/></React.StrictMode>)；grep ErrorBoundary 全 renderer 0 命中。
- **window.confirm 家族**★本轮复核：生产面 20 处调用点/7 文件（grep 机械计数；含测试 mock 共 25）。位置：store.ts:1296（删除单篇）/:1611（批量回收站）/:2073（清空回收站）/:969（保存冲突覆盖）；BackupDialog.tsx:149；HistoryPanel.tsx:111；SettingsDialog.tsx:464/:477；commands.ts:546；BulkActionBar.tsx:64；lib/delete-confirm.ts:17（自认「隔离手工验证项」，多行文案 \n 硬拼）。
- **列表键盘断层**★本轮复核：ItemList.tsx:397-404 .list-item 纯 div onClick 无 role/tabIndex；回收站行 :478、待办行 :532-541、搜索命中行 :616-632 同族。
- **错误披露单槽**★本轮复核：store.ts:521-527（run 落唯一 statusMessage）；StatusBar.tsx:33-36（5s 自动清除）；messageOf 非 KbError 直接 String(err) store.ts:511-515；原始错误面 MarkdownEditor.tsx:192、SettingsDialog.tsx:448；重试先例仅 ReviewView.tsx:206-217,350-356。
- **模态语义缺失**：23 浮层零 role="dialog"/aria-modal（grep 0 命中）；焦点还原仅 OverflowMenu/SelectionAi（lib/overflow-menu.ts）。
- **智能文件夹直删**★本轮复核：Sidebar.tsx:236-238 行尾 x → removeSmartFolder 直接 persist（lib/smart-folders.ts:143-145）。
- **搜索无加载指示**：SearchBar.tsx:22,160-167（300ms 防抖后静默）。
- **窄窗无断点**：global.css:222-223（sidebar/list 固定宽）；全 CSS 零 @media 宽度断点；仅 App.tsx:92-98 JS 阈值+global.css:3994-4019 分段横滚（v0.36.0 修复）。
- **无 onboarding**：grep onboard|welcome|欢迎|引导 零命中；空库 CTA 已有 ItemList.tsx:776-797。
- **无 autosave**：MarkdownEditor.tsx:69-92 手动保存+lib/draft-guard.ts；退出拦截 index.ts:49-72,329-352,493-502。
- **P2 锚点**：MarkdownEditor.tsx:517,543 硬编码 Ctrl+S★本轮复核（SearchBar.tsx:25/ShortcutHelpDialog.tsx:11 已有 IS_MAC+formatCombo 先例）；QuickSwitcher.tsx:91-93 裸空态 vs CommandPalette.tsx:218 已接 EmptyState；加载态轻文本 ItemList.tsx:456/ViewerEditor.tsx:718（零 spinner/skeleton）；GraphView.tsx:11 键盘遍历登记 backlog；ItemList.tsx:758-773 排序三档 select。

### A.3 好实践（可复用清单）

① EmptyState.tsx 统一空态（11+ 调用点，空态→CTA 闭环：ItemList.tsx:780-795、CalendarView.tsx:123-127、AiPanel.tsx:353+；loading≠empty 纪律 EmptyState.tsx:13）② closeTopLayer Esc 分层（shortcut-table.ts:131-375，浮层不得自建 Esc 监听约定）③ 批量操作闭环（进度/取消/终态汇总/undo——lib/bulk-undo.ts+lib/delete-confirm.ts 引用披露）④ 草稿保护链（快照→脏检查→UnsavedChangesDialog 三意图→mtime 冲突确认 store.ts:944-990）⑤ 快捷键发现性三通道（? 面板 ShortcutHelpDialog.tsx:17 注册表驱动+状态栏 StatusBar.tsx:142-156+面板 kbd 徽章 shortcut-table.ts:500-515）⑥ token 体系（global.css:11-256 唯一字面量分区+styles/__tests__/tokens.test.ts 守护+对比度台账 :155-179）⑦ 暗色零组件改动（[data-theme=dark] 整组覆盖 global.css:262+，system 跟随 App.tsx:269-281）⑧ reduced-motion 全局归零（global.css:469-474）⑨ 图标治理（30 名锁定+__tests__/icon-governance.test.ts:347-358,496-499）⑩ 搜索高完成度（防抖/<mark> 高亮 ItemList.tsx:151-168/双空态文案 :84-104,593-607/截断披露 lib/search-truncation.ts/最近搜索全键盘流 SearchBar.tsx:205-239/操作符语法）⑪ 窄窗披露纪律（收起落一次性状态栏提示 App.tsx:92-98,446-452）⑫ 文案单点纪律（lib/* 纯函数集中，替换 confirm 形态文案零改动迁移）。

---

## §B 发版就绪度证据（路 B）

- **包元数据**★本轮复核：package.json:2-8——name local-knowledge-base/version 0.36.0/private:true/license MIT/author 占位；无 homepage/repository/bugs。
- **构建配置**★本轮复核：electron-builder.yml——appId com.kb.local-knowledge-base（:2）、productName LocalKnowledgeBase（:3）、files/asar/extraResources（:10-22）、win target nsis+portable（:29-31）、**signAndEditExecutable:false 注释自证无签名无图标（:25-28）**、NSIS oneClick:false+中文升级弹窗 installer.nsh（:34-40）、无 publish 段。
- **品牌资产**★本轮复核：仓库根 ls 无 LICENSE 文件；build/ 仅 installer.nsh；tray-icon.ts:1-10 vendored base64 PNG（注释自证「仓库零既有图标资源」）。
- **法务**：README.md 5.3KB 开发者向（技术栈/构建/MCP/思源导入），无终端用户安装说明/截图/隐私章节；ffmpeg(LGPL)/yt-dlp 运行时下载无第三方声明（video-fetcher.ts:35-41★本轮复核：yt-dlp 三源 GitHub+ghfast+ghproxy / ffmpeg 单源 gyan.dev）；出网面=引擎下载/link-fetcher（10s/1MB 上限 constants.ts:58-60）/AI 调用。
- **更新**：全仓 grep electron-updater|autoUpdater|checkForUpdates 零命中；release/latest.yml+blockmap 为 builder 自动产物无消费方；引擎不随包分发（首用下载 ~100MB+，开发过程记忆.md:24）；非 win32 拒绝（video-fetcher.ts:330-332）；兜底机制齐（20s 停滞看门狗/10min 超时/tmp+rename/系统 tar/中文聚合报错）。
- **安全**：contextIsolation:true/nodeIntegration:false（index.ts:291-295）；收集窗同配置（tray-window.ts:153-157）但**未挂 setWindowOpenHandler**（主窗有 index.ts:299-304）；CSP★本轮复核 index.html:7-9（script-src 'self' 无 inline/eval；弱点 style-src 'unsafe-inline'、connect-src ws: 未限源）；kbmedia 协议+路径穿越防护（index.ts:107-112,185-226）；preload 白名单（preload/index.ts:13-213）；MCP 绑 127.0.0.1（mcp/server.ts:163,227）；AI 密钥 safeStorage/DPAPI 主进程独占（ai-key-store.ts:5,27,41；ai-client.ts:3-8）。
- **可观测**：grep render-process-gone|child-process-gone|unresponsive|uncaughtException|unhandledRejection|crashReporter 全零命中；无日志落盘（仅 console.warn/error index.ts:381,454,525）；启动失败 console.error+quit（index.ts:543-546）；et23 FINAL-REPORT.md:55「可观测 Bronze」自证；et21 OPEN-DECISIONS.md:36「商用交付口径需重开（埋点面+发布管线）」预警。
- **备份/原子写（强项）**：backup-service.ts:1-38（白名单复制+manifest+自检+保守还原四重兜底）+backup-scheduler.ts（日/周+保留 1-99 config-store.ts:104-116）；config-store.ts:1-10,44-45,76-120（tmp+rename/.bak/损坏隔离/未知键保留/宽容归一）；defaultConfig 版本注释链 index.ts:114-147；单实例锁 index.ts:356-365。
- **性能**：虚拟滚动（lib/virtual-list.ts C100）、长文分片（viewer-chunk.ts C121，累计 1110ms@100k 登记回滚候选 开发过程记忆.md:146）、搜索懒加载（search-service.ts:127-140）；未闭台账：D-2 浏览器面 search IPC 4.56s vs 369ms/boot 13.6s（et21 OPEN-DECISIONS:37）。
- **测试/CI**：147 个 *.test.ts(x)（find 计数）/官方口径 2410 例全绿（et25 FINAL-REPORT:23,41）；typecheck 在位（package.json:14★本轮复核）；无 e2e 框架/无 CI/无 lint（devDependencies 零命中）。
- **i18n**：index.html:2 lang="zh-CN"★本轮复核；grep i18n/intl 零命中；yt-dlp 报错中文映射 video-fetcher.ts:620-622。
- **体积**：setup ≈85.3MB/portable ≈85.1MB（release/ 实测 0.36.0）；win-unpacked 295MB；历史全量产物滞留 ~9.6GB。

### 台账承接（13 项中商用相关者）

① OQ-25-01 视频转录降级复核（et25 OPEN-DECISIONS:10）② 笔记本层级缓做（OQ9 触发条件未出现）③ 排除面 Backlog（PDF 标注/Mermaid/OCR/画布/WebDAV 同步）④⑤⑥ et22/23/21 代理裁定待复核族 ⑦ **Bronze 总档「商用口径需重开」触发条件具备（→CR-05/CR-06）** ⑧ 无障碍两枚豁免复验（→CR-28）⑨ bytedance:// 拦截用户未复验 ⑩ zsk 遗留目录/rig 临时目录清理裁定 ⑪ 性能候选池（D-2/C123/C125 等，→CR-31）⑫ C121 观察面 ⑬ DEF-1 纪律（已闭合）。

---

## §C 市场面证据（路 C，2026-12-29 抓取）

### C.1 竞品基线

- **Obsidian**【事实】核心永久免费；本地 Markdown 开放格式「never locked in」；Sync $4-5/月（E2EE/版本历史）、Publish $8-10/站/月、Commercial $50/人/年（鼓励非强制）、Catalyst $25 一次性。来源：obsidian.md/pricing、obsidian.md。
- **思源 SiYuan**【事实】本地永久免费；E2EE 同步订阅制或自备 S3/WebDAV；块级双链/关系图/PDF 标注/网页剪藏/卡片复习/数据库/AI（自配模型+外发披露）/插件市场/kernel API；「即使开发方停止运营，软件依然能用」。来源：b3log.org/siyuan、siyuannote.com。
- **Logseq**【事实】开源 privacy-first；2025-2026 分裂 Markdown 版与 SQLite DB 版；DB 版启动 20s→1-2s 但闪卡不兼容、白板/Excalidraw/Org 移除；官方承认标准 Markdown 导出非无损；设 db-test 仓库收集迁移错误。来源：logseq.com、ic.work/article/logseq-2-0-beta-database-split。
- **Notion**【事实】桌面 Win(x64/ARM64/MSIX/exe)+mac；Free/Plus $10/Business $20/Enterprise；AI credits 为商业化核心（Business 1500+500/月）；Web Clipper；2026 releases 全 AI Agent 化、**无离线模式记录**。来源：notion.com/desktop、/pricing、/releases。
- **flomo**【事实】多设备永久免费同步；免费/Pro ¥99/年/Max ¥299/年，差异在附件存储（500MB/20GB/500GB）/AI 次数/语音转写；API/MCP/每日回顾/随机漫步为 Pro；客户端含**鸿蒙**；微信输入全版本。来源：flomoapp.com、help.flomoapp.com/membership/pro.html、/basic/app.html、/basic/wechat-input.html。
- **Wolai**【事实】wolai.io 现跳转 JANDI（团队协作转型）；知乎摘要「几乎全面拥抱付费用户」（正文 403 未直读）。来源：wolai.io 实测、zhuanlan.zhihu.com/p/523644138。
- **RemNote**【事实】免费层无限笔记/闪卡/同步设备，限 3 标注 PDF/250 AI credits；Pro $8/月；AI Tutor $18/月。来源：remnote.com/pricing。
- **Capacities**【事实】Basic 免费层无限 spaces/objects/blocks+全设备同步+**离线**+完整导入导出+搜索/双链/图谱+全平台；Pro $9.99/月加 AI/白板/智能查询/版本历史/Public API/Readwise/Kindle 导入。来源：capacities.io/pricing。
- **Heptabase**【事实】无免费层（仅试用）；Pro $8.99/月、Premium $17.99（无限 PDF/OCR+AI）、Premium+ $53.99；AI credits 100/1800/8100；插件+MCP&CLI；iOS/Android。来源：heptabase.com/pricing。
- **Tana**【事实】转型 agentic meeting platform；原产品更名 Tana Outliner；Free/Pro $19/Business $30+；桌面全平台+Web+iOS。来源：tana.inc。
- **Bear**【事实】Apple 生态+Web 版（Win/Linux 可读写）；免费层 iCloud 同步+9 种导出格式；Pro $3.99/月或 $39.99/年（主题/图标/OCR）。来源：bear.app。
- **Joplin**【事实】开源免费 E2EE；浏览器剪藏扩展；插件+主题；双编辑器；同步 Joplin Cloud/Dropbox/OneDrive；全平台+终端版。来源：joplinapp.org。
- **Anytype**【事实】local-first+E2EE+本地网络 P2P+开放协议；免费 100MB 远程存储；Plus $4/Pro $8/Ultra $16；自托管免会员。来源：anytype.io、/pricing。
- **Readwise Reader**【事实】捆绑订阅 $9.99/月；聚合文章/RSS/newsletter/PDF/EPUB/YouTube 字幕；高亮→复习→导出 Obsidian/Notion；Ghostreader AI+MCP。来源：readwise.io/read。

### C.2 商用发版标准

- SmartScreen 信誉制【事实】：未签名/低信誉文件触发「可能不安全」警告；签名含数字签名校验。来源：learn.microsoft.com（Defender SmartScreen 文档）；Authenticode/SignTool/时间戳：learn.microsoft.com/win32/seccrypto/cryptography-tools。
- 托管签名【事实】：微软 Artifact Signing（原 Azure Trusted Signing）FIPS 140-3 HSM 托管证书+Public Trust 模型，Smart App Control/SmartScreen 友好。来源：learn.microsoft.com/azure/artifact-signing/overview、/concept-trust-models。传统 OV/EV 年费数百美元量级【推断，未取到可引用定价页】。
- Electron 更新教程【事实】：内置 autoUpdater（Squirrel/RELEASES）+update-electron-app（启动+每 10 分钟）；免费托管 update.electronjs.org 需公开 GitHub Releases；仅打包环境启用+error/update-downloaded 事件处理。来源：electronjs.org/docs/latest/tutorial/updates。
- Sentry Electron SDK【事实】：主/渲染/utility 分别初始化，自动上报异常崩溃，要求 Electron ≥35（本品 33——引入前需评估版本面）。来源：docs.sentry.io/platforms/javascript/electron。
- 落地页标配【事实-产品页观察】：定价边界表/平台图标/下载直达/FAQ/退款（Obsidian、Heptabase、Capacities）；x64/ARM64 双架构（Notion 桌面页）。微软商店隐私政策 URL 必选【部分事实，对应页 404 未直引】。
- 许可体系【推断，Paddle 文档 404 未引用】：单机应用常见邮箱+密钥本地校验+宽限期；建议 EULA 从第一天写好。

### C.3 付费意愿

- HN 证据【事实】：「为同步付费」直接认可（Obsidian Sync worth paying；付费≈支持开发）——news.ycombinator.com/item?id=33527296、id=37247767；《Ditching Obsidian and building my own》471 分/559 评论（正文抓取超时仅元数据）——id=44022448。
- 商业模式对照【事实见 C.1】：同步付费（Obsidian/Logseq/Anytype）vs 同步免费增值付费（flomo/Capacities/Bear/Joplin）vs AI credits 计量（RemNote/Heptabase/Notion）vs 纯付费（Heptabase）。
- 排序【推断】：多端同步 > AI > 存储额度 > 模板/高级整理；「本地永久免费+同步订阅」是本地优先被验证路径。

### C.4 中文市场

- 微信生态【事实】：flomo 微信输入全版本；印象笔记剪藏+微信收藏助手（搜索摘要）。来源：见 C.1 flomo/印象笔记条目。
- 网盘同步文化【事实】：思源自备 S3/WebDAV；社区坚果云/NAS 同步实践（sspai.com/post/69503 搜索摘要）；「工作空间勿放云同步文件夹」避坑指南（siyuannote.com/article/1724525755 搜索摘要）。
- 剪藏合规【推断为主】：搜索引擎对「抖音解析/下载 法律风险」类查询持续过滤，**未取到判例原文**；风险面=平台协议禁第三方爬取/信息网络传播权/绕过技术措施（反不正当竞争法乃至刑事红线）/个人信息；建议定位「用户主动、本地、个人学习、留出处、禁批量、版权提示」，商用前法务复核。
- 搜索局限披露【事实】：cn.bing 对中文法律/社区内容过滤严重；知乎/Reddit/HN 正文多次抓取失败——相关内容以搜索摘要为据并已注明。