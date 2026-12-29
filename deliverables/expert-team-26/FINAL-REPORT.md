# 本地知识库 · 商用发版质量审计报告

**项目**：本地笔记本知识库 APP（E:\workspace\商城\knowledge-base）
**轮次**：expert-team-26（第九轮 · 审计专项——非迭代轮，纯文档产出）
**审计基线**：v0.36.0（装机版，2410 测试绿，八轮专家迭代闭合）
**审计日期**：2026-12-29
**视角**：专业市场调研（13 家竞品对标）+ 代码面盘点 + 工程就绪度审计三路并行
**状态**：**报告+清单落盘，待用户审定**；审定后另起实施轮按既定流水线施工
**纪律声明**：本轮零代码改动（测试基线不受影响）；不触碰 E:\tool\zsk 保护区；行号以审计当日实读为准（跨轮行号漂移坑在册）。

---

## 一、执行摘要

**一句话结论：功能面已接近甚至超出「本地优先」阵营基线，与商用发版的真实差距不在功能数量，而在「信任基础设施」「体验一致性硬伤」「数据安全感叙事」三块——恰是成本最低、感知最高的三块。**

三路调研收敛于同一判断：

1. **工程内核是强项**：原子写+备份还原链、安全配置（contextIsolation/CSP/preload 白名单）、2410 测试、虚拟滚动+长文分片、搜索体系——达到很高的单人精品水准。
2. **商用发版被六项信任基建阻塞**：无代码签名（SmartScreen 拦截）、无自动更新通道、法务三件套缺失（LICENSE/第三方声明/隐私政策）、零可观测（崩溃捕获/日志落盘零命中）、**无应用图标（exe/安装器/托盘全是 Electron 默认图标）**、无 CI。项目自身 QA 台账（et21 OPEN-DECISIONS:36「可观测/发布安全两维 Bronze，商用交付口径需重开」）早已点名此二维，触发条件已具备。
3. **体验侧有三处发版级硬伤**：无 ErrorBoundary（渲染崩溃白屏）、20 处生产面 window.confirm 与自建模态体系割裂（机械计数口径）、笔记列表行键盘完全不可达（产品最核心浏览交互）。
4. **市场对标**：免费分发定位下，用户留存关键=「本地永久免费 + 信任感 + 数据安全感」；付费意愿排序（同步>AI>存储>模板）在免费定位下转译为「信任与体验优先，商业化后置」的路线。中文市场特殊性：微信生态入口、网盘同步文化、抖音/小红书剪藏需合规改造。

**改进清单共 34 项**（improvement-list.md）：P0 九项（批次一）/ P1 十一项（批次二）/ P2 十四项（批次三）。**待用户审定决策点五项**（§七）：签名方案、更新通道、剪藏合规文案、官网落地页、LICENSE 语义。

### 评分卡总览

| 维度 | 评级 | 一句话 |
|---|---|---|
| 工程内核（可靠性/安全/测试） | **强** | 原子写/备份还原/安全配置/2410 例全绿 |
| 功能广度 | **超出基线** | 双链/图谱/回顾/剪藏/智能文件夹，超出思源之外的差异化 |
| 信任基建（签名/更新/法务/可观测/CI） | **缺失** | 六项 P0 阻塞，QA 台账两维 Bronze 早已预警 |
| 体验一致性 | **有硬伤** | ErrorBoundary 零/confirm 家族/列表键盘断层 |
| 数据安全感叙事 | **部分** | 备份链强；同步策略/风险警示/导出口径未成叙事 |
| 品牌门面 | **缺失** | 无图标/无落地页/应用内无版本号入口 |

---

## 二、调研方法与基线

### 2.1 三路并行调研（2026-12-29，只读）

| 路 | 内容 | 产出 |
|---|---|---|
| A · UI/UX 代码盘点 | renderer 全量信息架构、交互完整度、状态覆盖、可访问性、首用体验、文案、视觉体系 | 缺口 P0×3/P1×8/P2×7 + 好实践 12 项（research-evidence §A） |
| B · 发版就绪度审计 | 包元数据/许可法务/更新分发/安全面/可靠性可观测/性能/测试/未决台账/i18n | 评分卡 + P0×6/P1×6/P2×4 + 台账 13 项（research-evidence §B） |
| C · 市场竞品调研 | 13 家竞品官网/定价页/文档直接抓取 + 独立开发者商用发版标准 + 付费意愿 + 中文市场特殊性 | 基线七项 + Top10 排序（research-evidence §C） |

### 2.2 竞品样本（13 家）

Obsidian、思源笔记 SiYuan、Logseq、Notion（桌面）、flomo、Wolai、RemNote、Capacities、Heptabase、Tana、Bear、Joplin、Anytype、Readwise Reader。证据 URL 全量见 research-evidence.md §C。

### 2.3 定位口径换算（用户已定调）

- **国内个人开发者 · 免费分发**：不设付费门槛 → 许可/激活体系后置；重点=体验打磨+信任感（签名/更新/隐私）+数据安全感叙事。Obsidian「核心永久免费」与思源「本地永久免费」是被验证的同类定位。
- **商业化基建允许必要新依赖**：自动更新/崩溃上报/日志等按需引入（electron-updater、electron-log 量级）；UI/体验类改进仍零新增依赖。
- **装机仍需用户确认**：纪律沿用（仅打包不装机）。

---

## 三、现状资产盘点（强项——避免重复建设）

### 3.1 工程内核

- **原子写+演进**：config-store tmp+rename、.bak 回退、损坏隔离、未知键保留（版本升降级不丢设置）、normalizeConfig 宽容归一（src/main/config-store.ts:1-10,44-45,76-120）；defaultConfig 逐版本「字段只增」注释链（src/main/index.ts:114-147）。
- **备份/恢复链（全应用最强面）**：白名单字节级复制+manifest+自检+保守还原（history 前置安全快照、mtime 乐观锁、永不删除、四重兜底）（src/core/backup-service.ts:1-38）+ 定时备份调度（日/周频率+保留 1-99）。
- **安全配置**：contextIsolation:true/nodeIntegration:false（src/main/index.ts:291-295）、setWindowOpenHandler 全 deny+外链交系统浏览器（:299-304）、CSP script-src 'self'（index.html:7-9）、kbmedia 特权协议+路径穿越防护+Range/206（:107-112,185-226）、preload 白名单不暴露 ipcRenderer 本体（src/preload/index.ts:13-213）、MCP 仅绑 127.0.0.1（src/mcp/server.ts:163,227）、AI 密钥 safeStorage/DPAPI 主进程独占（src/main/ai-key-store.ts:5,27,41）。
- **测试与性能**：147 文件/2410 例全绿、typecheck 零错；虚拟滚动（src/renderer/lib/virtual-list.ts）、长文分片（viewer-chunk.ts）、搜索索引懒加载（src/core/search/search-service.ts:127-140）。
- **升级体验亮点**：build/installer.nsh 覆盖内置进程检测——中文弹窗+taskkill 温和/强制两段关闭旧进程。

### 3.2 交互与视觉好实践（12 项择要，全量见 research-evidence §A.3）

统一空态组件 EmptyState（11+ 调用点、空态→行动 CTA 闭环）｜Esc 分层单一入口 closeTopLayer（shortcut-table.ts:131-375）｜批量操作「披露-确认-可撤销」完整闭环（bulk-undo+引用披露）｜草稿保护链（基线快照→脏检查→三意图对话框→mtime 冲突确认）｜快捷键发现性三通道（? 面板+状态栏链接+面板内 kbd 徽章）｜设计 token 唯一字面量分区+治理测试（global.css:11-256）｜暗色模式零组件改动（data-theme 整组 token 覆盖）｜动效克制+reduced-motion 全局归零｜图标 30 名锁定+治理测试｜搜索高完成度（防抖/高亮/双空态文案/截断披露/操作符语法）｜窄窗披露纪律｜文案单点纪律（lib/* 纯函数）。

**结论：替换 confirm 形态、补 ErrorBoundary、补键盘可达时，上述体系可直接复用，改造成本被既有纪律大幅压低。**

### 3.3 功能面 vs 跨竞品「不合格线」对照

| 不合格线（2025-2026 笔记产品基线） | 本品覆盖 |
|---|---|
| ① 本地数据+开放格式导出 | **已覆盖**（Markdown 库+导出面+思源互导）；口径叙事未成（§五） |
| ② 全平台（桌面+移动，至少 Web） | **缺口**（仅 Windows 桌面；批次三观望位） |
| ③ 同步（免费或低价） | **缺口**（无同步；BYO 指南为低成本占位，§六批次二） |
| ④ 搜索/双链/图谱 | **已覆盖且强**（操作符语法/图谱/反向链接） |
| ⑤ AI 入口（自带密钥） | **已覆盖**（BYO key+safeStorage；合规披露在册） |
| ⑥ 插件/API 生态 | **部分**（MCP 进程内置是差异化；对外 API 雏形批次三） |
| ⑦ 免费层真实可用 | **已覆盖**（完全免费） |

---

## 四、缺口清单总览（明细见 improvement-list.md，CR-01~CR-34）

### 4.1 P0 · 信任基建六项（商用发版阻塞面）

| # | 项 | 证据锚点 | 成本 |
|---|---|---|---|
| CR-01 | **无应用图标/品牌资产**：exe/安装器/托盘均 Electron 默认图标（感知度最差缺项） | electron-builder.yml:26-28 自证、build/ 仅 installer.nsh、tray-icon.ts:1-10 vendored base64 | S-M |
| CR-02 | **无代码签名**：SmartScreen 信誉制拦截=商用第一信任门槛 | electron-builder.yml:25-27 signAndEditExecutable:false 注释自证 | M+外部证书（决策点 D1） |
| CR-03 | **无自动更新通道**：release/latest.yml+blockmap 由 builder 自动生成但无消费方（死产物），装机用户无法升级 | 全仓 grep electron-updater/autoUpdater/checkForUpdates 零命中；release/latest.yml | M（新依赖 electron-updater 量级；决策点 D2） |
| CR-04 | **法务三件套缺失**：根目录无 LICENSE 文件（package.json:8 MIT 声明悬空+private:true 冲突）；ffmpeg(LGPL)/yt-dlp 运行时下载无第三方声明；有出网面（引擎下载/link-fetch/AI）却无隐私政策文本 | 仓库根 ls 实测、video-fetcher.ts:35-41、README.md 全文无隐私章节 | S（决策点 D5） |
| CR-05 | **零可观测**：render-process-gone/uncaughtException/unhandledRejection/crashReporter 全零命中；无日志落盘仅 console | 全仓 grep 零命中；et21 OPEN-DECISIONS:36 预警在册 | S-M（electron-log 量级新依赖） |
| CR-06 | **无 CI/发布管线**：打包-核验全手工（npm run pack+人工三证）；无 lint/e2e/CI 配置 | package.json scripts、全仓 CI 配置零命中 | M |

### 4.2 P0 · 体验硬伤三项

| # | 项 | 证据锚点 | 成本 |
|---|---|---|---|
| CR-07 | **无 ErrorBoundary**：渲染崩溃=白屏无恢复，用户无重启/上报路径 | src/renderer/main.tsx:13-17 直接 createRoot；全 renderer grep ErrorBoundary 零命中（本轮实读复核） | S（零依赖） |
| CR-08 | **window.confirm 家族与自建模态割裂**：**20 处生产面调用点/7 个生产文件**（机械计数；含测试 mock 共 25 处）——删除/清空回收站/备份恢复/版本还原/模板覆盖等数据丢失路径全走原生 confirm，阻断渲染、暗色刺眼、与 23 浮层模态体系并存 | store.ts:1296 等；BackupDialog/BulkActionBar/SettingsDialog/HistoryPanel/commands.ts/delete-confirm.ts（本轮 grep 复核） | M（零依赖，文案 lib/* 单点纪律可零改动迁移） |
| CR-09 | **列表主导航面键盘完全不可达**：.list-item 行纯 div onClick，无 role/tabIndex/Enter/Space——产品最核心浏览交互键盘断层（侧栏/按钮族可用，唯中栏断链） | ItemList.tsx:397-404 实读复核；回收站/待办/搜索命中行同族（:478,532-541,616-632） | M（零依赖） |

### 4.3 P1 · 体验打磨十一项（批次二）

错误披露易逝单槽无重试（StatusBar 5s 即焚，store.ts:521-527+StatusBar.tsx:33-36 实读复核）｜模态无 dialog 语义/焦点管理（23 浮层零 role="dialog"/aria-modal，Tab 穿透）｜原始 err.message 直通用户（store.ts:511-515 messageOf 非 KbError 直接 String(err)）｜智能文件夹删除零确认（Sidebar.tsx:236-238 实读复核）｜搜索无加载指示（SearchBar 300ms 防抖后静默）｜无 autosave（仅手动保存+草稿守卫，崩溃窗口期草稿全失）｜无功能发现引导/onboarding（且应用内无版本号入口——台账在册）｜ffmpeg 单源下载风险（video-fetcher.ts:41 仅 gyan.dev，yt-dlp 已三源）｜窄窗无响应式断点（sidebar 200px+list 340px 固定，全 CSS 零 @media 断点）｜同步文件夹风险警示缺失（思源社区「勿放云同步盘」避坑指南对标）｜导出口径未成叙事（导出面存在但无格式/完整性声明）。

### 4.4 P2 · 打磨与长期十四项（批次三）

CSP 收紧（connect-src ws: 未限源/style-src unsafe-inline，index.html:7-9 实读复核）｜webPreferences 显式 sandbox+收集窗补 setWindowOpenHandler｜平台键位文案统一（MarkdownEditor.tsx:517/543 硬编码 Ctrl+S 实读复核，SearchBar 已有 formatCombo 先例）｜QuickSwitcher 空态补接 EmptyState｜加载态骨架/spinner｜package.json 元数据补全（homepage/repository/bugs/author 占位）｜release/ 历史产物清理（~9.6GB 滞留）｜无障碍临界两枚豁免复验（badge-video 4.45/badge-lock 4.15）｜图谱键盘遍历（GraphView.tsx:11 已登记 backlog）｜分屏把手拖拽（App.tsx:527 登记零建）｜大库性能台账闭项（D-2 search IPC 4.56s vs 369ms/boot 13.6s）｜i18n 口径声明（纯中文定位明示，出海再议）｜portable 版数据目录说明面｜列表手动排序拖拽。

---

## 五、市场对标关键结论（证据 URL 全量见 research-evidence §C）

### 5.1 竞品商业化基线（2025-2026）

- **本地优先阵营**（Obsidian/思源/Logseq/Anytype/Joplin）：本地文件+开放格式是前提；同步是头号付费点（Obsidian Sync $4-5/月、思源 E2EE 订阅或自备 S3/WebDAV）；「即使开发方停止运营，软件依然能用」的叙事赢得信任（思源社区口号）；Logseq 因迁移丢数据付出声誉代价——**数据格式兼容/迁移安全是笔记用户红线**。
- **云优先阵营**（Notion/Wolai/Tana/Heptabase）：Notion 2026 releases 全面 AI Agent 化、无离线模式记录——**弱离线恰是本地优先产品的差异化机会**；Wolai 转向团队协作（JANDI）、Tana 转型 AI 会议——个人笔记赛道收敛，**「个人免费单机+信任感」反而有缝隙**。
- **卡片/对象阵营**（flomo/Capacities/Bear/RemNote）：flomo「同步永久免费、按存储/AI 收费」+微信输入全版本基础功能；Capacities 免费层含离线+全设备同步（异常慷慨）；Bear 订阅只买美观/OCR——**增值付费点=存储/AI/美观，而非核心功能**。

### 5.2 付费意愿 → 免费分发定位映射

社区证据（HN）：「为同步付费」被直接认可（Obsidian Sync worth paying）；弃用帖《Ditching Obsidian》471 分——同步/移动端/体验摩擦足以驱动流失。付费意愿排序：**多端同步 > AI 能力 > 存储/附件额度 > 模板/高级整理**。免费定位下转译：不做付费墙，把同等资源投入**信任基建与留存体验**；「本地永久免费+开放格式+备份可恢复」叙事前置。

### 5.3 中文市场特殊性

- **微信生态入口是刚需**（flomo 微信输入全版本基础功能；印象笔记剪藏+微信收藏助手）——本品已有收集窗/快捷捕获，可评估微信文件传输助手导入路径（批次三观望）。
- **网盘同步文化**：思源支持自备 S3/WebDAV，社区大量坚果云/NAS 同步实践——**BYO 同步指南（WebDAV/坚果云/OneDrive 手动方案+风险警示）是低成本占位**（§六批次二）。
- **抖音/小红书剪藏合规**（推断为主，商用前建议法务复核）：风险面=平台协议禁第三方爬取/内容著作权/绕过技术措施/个人信息；**产品建议=定位「用户主动、本地、个人学习用途」：仅下载用户指定单条、保留出处链接、不做批量/矩阵抓取、不做二次分发、App 内明示「内容版权归原作者」**（思源「网页剪藏保留来源链接」为合规形态参照）。→ 决策点 D3。

### 5.4 独立开发者商用发版通行标准（对标）

①代码签名/SmartScreen 信任（微软托管签名 Artifact Signing 类方案对独立团队性价比高于传统 OV/EV）；②自动更新（Electron 官方 autoUpdater/update-electron-app 教程，免费托管需公开 GitHub Releases）；③崩溃上报（Sentry Electron SDK 事实标配，需隐私政策声明）；④许可体系后置但 EULA/许可条款从第一天写好；⑤落地页标配=下载直达/平台支持/FAQ/隐私政策/系统要求（x64/ARM64 双架构参照 Notion 桌面页）。

---

## 六、改进路线图建议（三批次）

> 排序依据=用户感知价值/成本比，与免费分发定位对齐；每批次标注新依赖需求。审定后可整批或挑选施工。

### 批次一 · 发版阻塞面（P0 九项）——「商用发版最小可信集」

**建议顺序**（依赖关系驱动）：
1. **CR-07 ErrorBoundary**（S，零依赖，独立）——先兜底，后续改造的保险。
2. **CR-01 应用图标+品牌资产**（S-M）——感知度最高；注意 exe 图标写入需 electron-builder 资源编辑工具链，国内网络或需镜像/手动 rcedit 后处理（实施轮探测）。
3. **CR-08 confirm 模态化**（M，零依赖）——复用 23 浮层体系+文案单点纪律，数据路径观感统一。
4. **CR-09 列表键盘可达**（M，零依赖）——核心交互补齐，与 CR-08 同属交互面。
5. **CR-04 法务三件套**（S）——LICENSE+第三方声明+隐私政策文本（依赖决策点 D5）。
6. **CR-05 可观测基建**（S-M）——崩溃捕获+日志落盘（隐私政策须同步声明，与 CR-04 联动）。
7. **CR-02 代码签名**（M+证书，依赖 D1）与 **CR-03 自动更新**（M，依赖 D2）——**同批做**（更新校验与签名绑定）；若 D1 选「暂缓」，则 CR-03 降级为轻量更新检查（检查版本→引导下载页，零服务器）。
8. **CR-06 CI 管线**（M）——可与上述并行；GitHub Actions 免费额度内。

### 批次二 · 体验打磨与数据安全感（P1 十一项）

错误披露系统（toast+重试+错误映射）→ 模态焦点语义 → 智能文件夹删除确认（并入 CR-08 体系）→ 搜索加载指示 → autosave → onboarding lite+版本号显示面（一并解台账「应用内无版本入口」）→ ffmpeg 镜像源 → 窄窗响应式 → 同步文件夹风险警示+BYO 同步指南 → 导出口径叙事 → 剪藏合规文案（依赖 D3）。

### 批次三 · 打磨与长期（P2 十四项）

安全收尾（CSP/sandbox/收集窗 handler）→ 打磨面（键位统一/空态/骨架屏/元数据/release 清理/无障碍复验）→ 长期面（图谱键盘/分屏拖拽/性能闭项/i18n 声明/portable 说明/列表拖拽排序）。**多端（Web/PWA）与微信入口为观望位，不排期**，待用户量与反馈驱动。

### 新依赖边界声明

- 批次一允许引入：electron-updater（若 D2 选全量更新）、electron-log（若 CR-05 选成熟库而非自建）、Sentry SDK（若 D 系列选崩溃上报）——均以用户「商业化基建允许必要新依赖」裁定为准，逐项登记。
- 批次二/三 UI/体验项：零新增依赖红线不变。
- 零依赖替代方案在清单内逐项标注（如自建轻量更新检查/自建日志轮转）。

---

## 七、待用户审定决策点（五项）

| # | 决策点 | 选项与推荐 |
|---|---|---|
| **D1** | 代码签名方案与预算 | ①微软托管签名（Artifact Signing 类，FIPS HSM 托管证书，独立团队性价比高）②传统 OV/EV 证书（年费数百美元量级，EV 信誉积累快）③**暂缓**（推荐短期项：免费分发先做信任面缓解——下载页说明+版本透明，台账在册待用户量起来再评）。若预算允许推荐①；签名与更新校验绑定，暂缓则 CR-03 走轻量方案 |
| **D2** | 自动更新通道 | ①GitHub Releases+electron-updater（免费，国内可达性依赖用户网络）②Gitee Releases（国内快，需平台账号）③自建静态服务器（可控需运维）④**轻量版**（推荐起步：应用内检查版本→比对→引导打开下载页，零服务器零新依赖）。远期可升级① |
| **D3** | 剪藏合规文案 | 是否采纳「用户主动/本地/个人学习/留出处/禁批量/版权提示」定位+App 内披露（推荐采纳；商用前建议法务复核） |
| **D4** | 官网落地页 | 是否启动轻量静态页（下载直达+FAQ+隐私政策+系统要求；GitHub/Gitee Pages 零成本）。推荐启动——免费分发的信任门面，与 CR-04 隐私政策联动 |
| **D5** | LICENSE 语义 | ①MIT 开源（与 GitHub 仓库已推送状态一致，推荐——消除 private:true 与 license 字段冲突）②专有免费（license 改专有+EULA 文本）。无论哪种，许可条款从发版第一天落定 |

**台账承接（不阻塞本报告，在册披露）**：OQ-25-01 视频转录降级复核、bytedance:// 拦截用户复验、et22/23/21 代理裁定待复核族、E:\tool\zsk 遗留目录与 rig 临时目录清理裁定——均沿既有台账，实施轮启动时一并提示。

---

## 八、证据与引用纪律

- 代码面证据：全量 file:line 见 research-evidence.md §A/§B；本轮审计对 P0 全部锚点与 P1 抽 5 项做了独立实读复核（main.tsx/ItemList.tsx/store.ts/StatusBar.tsx/index.html/video-fetcher.ts/tray-icon.ts/Sidebar.tsx/MarkdownEditor.tsx/window.confirm 机械计数）。
- 网络面证据：research-evidence.md §C，区分【事实】（有 URL）与【推断】；搜索受限未取到原文处已注明（知乎/Reddit 正文 403、抖音法律判例未直引）。
- 行号漂移声明：global.css/store.ts 等 append-only 文件行号随迭代增长，跨轮引用须重锚当日实读值（et23 在册坑）。
- 配套文件：**improvement-list.md**（CR-01~CR-34 逐项字段）+ **research-evidence.md**（三路证据附录）。工作区镜像：E:\workspace\笔记本知识库\deliverables\expert-team-26\。