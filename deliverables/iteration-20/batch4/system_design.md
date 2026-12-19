# 本地知识库 · 批次 4（v0.11.0 数据与收尾）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-20/batch4/prd.md`（9 条 OQ 已全部由主理人代理裁定，§6 决策记录为最终依据；§5 事实基线 16 条为源码核实结论，本文行号与结论直接引用不重复调研）、批次 1/2/3 先例（`batch1/system_design.md`、`batch2/system_design.md`、`batch3/system_design.md` 结构照此）、开工前对关键先例签名的定点核对（ExportNaming/MediaService/BulkService.runSerial/dialog:chooseDir/FrontmatterCodec/global.css 类名与 token 行号——均为核实性抽查，事实以 PRD §5 为准）
> 同目录附图：`class-diagram.mermaid`（§3 类图独立文件）、`sequence-diagram.mermaid`（§4 主干时序独立文件）

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：5 个迭代 = 5 次 git 提交，按施工顺序 ①C06 一键全库备份（T01）→ ②C10 导入生态（T02）→ ③C11 单篇导出增强（T03）→ ④C16 空状态设计（T04）→ ⑤C18 动效微交互（T05）。数据「安全网（C06）→ 进（C10）→ 出（C11）」三面闭环后，以空态（C16）与动效（C18）统一收尾质感。本批为 20 迭代计划最后一批。
- 基线：v0.10.0（提交 `edd32e9`）批次 1/2/3 已交付，全量测试 888/888（42 文件）。Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 2560 行（token 分区 L12-146 + `[data-theme="dark"]` 覆盖分区）；渲染层自研 CSS。
- 硬约束（全批次生效，主理人指令 + PRD §1）：**零新增 npm 依赖**（zip/PDF/动画库均因此排除）；**零 config 段变更**（`backupLastDir`/`importLastDir` 为 store 会话字段，沿用 `exportLastDir` 先例不落盘）；**库内零新增目录**（备份/导出产物全落用户自选外部目录；导入只向既有 `notes/`、`media/` 增写；还原安全快照落既有 `.kbmeta/history/`）；**不更改既有设置**；**C06 还原 = 本批唯一大规模写库特性**（四重兜底：safety 快照 / 不删备份外笔记 / 媒体同名跳过 / manifest 门禁 + mtime 乐观锁 + 确认框）；**C11 用既有 react-dom `renderToStaticMarkup`**（零新增依赖）；**C18 token 只增不改**（既有值红线）+ reduced-motion 归零沿用 + 默认态零回归；**C16 空态字符图标零资源**；**ESC 层序插入须三处同步**（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单，另有 shortcuts.test 清单）；**思源推送语义零触碰**。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（888 例基线不回归 + 本批新增）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明。迭代期不动 `package.json` 版本号（批次末统一 0.11.0）。

#### 1.2 总体方案与架构模式

批次 4 的五个特性沿用既有三层模式，按「数据面新服务走 core（纯 Node、可 fixtures 单测）+ 导出渲染走渲染层纯函数 + 收尾两特性纯渲染层 CSS」落位：

1. **一键全库备份（T01/C06）**：core 新服务 `BackupService`（纯 Node、零 electron）——备份 = 字节级白名单递归复制（notes/ + media/ 整树 + siyuan-sync.json + prefs.json + templates/），逐文件流式复制 + 取消逐条检查 + 失败计 issues 不中断；成功完成才写 `backup-manifest.json` 校验锚；P1 还原走「manifest 门禁 → 统计预览 → 确认框 → 逐篇 safety 快照 + NoteService 正常写路径 → 媒体同名跳过/缺失流式复制」。编排**参照 runSerial 口径而不复用其代码**（独立私有串行驱动，理由见 1.3-D1）。IPC 5 频道 `backup:*`；`BackupDialog` 模态入 Esc 层序；产物落用户自选外部目录（`dialog:chooseDir` 复用 + `backupLastDir` 会话记忆）。
2. **导入生态（T02/C10）**：core 新服务 `ImportService`（纯 Node）——扫描（递归 `.md` 大小写不敏感、跳过点号隐藏目录）→ 宽限解析（gray-matter 既有依赖 + codec.sanitizeTags/buildMeta 复用，标题四级回退链）→ 媒体本地化（三形态提取按源目录解析、MediaService 白名单委托、引用改写、缺失计数）→ 纯新增 `NoteService.create`（id 恒新 UUID、既有笔记零触碰）。文件夹导入一律预览确认（`import:scan` 统计 + 库内目录警示）；单文件直接执行。IPC 5 频道 `import:*`；`ImportDialog` 模态入 Esc 层序；入口 = 命令面板动作（T04 空态按钮复用接线）。
3. **单篇 HTML 导出（T03/C11）**：渲染层纯函数模块 `lib/export-html.ts`——正文经既有 react-markdown 插件栈 + react-dom/server `renderToStaticMarkup` 产出片段，包装自包含 HTML 模板（手写内嵌浅色样式表，token 值快照口径见 1.3-D3）；站内图片 `kbmedia://` fetch 字节 → base64 data URI 内嵌（8MB 护栏）、音视频转 `file://` 可点击链接、缺失占位；命名落盘走 `ExportNaming`（`uniqueFileName` 扩展扩展名参数，只增）+ 新 IPC `export:html`（主进程 SafeFs 原子写）；目录选择复用 `dialog:chooseDir` + `exportLastDir` 会话记忆。
4. **空状态（T04/C16）**：渲染层新组件 `EmptyState`（字符图标渐变容器 + 主/副文案 + 行动按钮插槽）+ `global.css` 空态统一分区（全 token、暗色自适应）；替换 7 处 P0 裸文本空态（文案定稿 PRD §3.1）；行动按钮复用既有动作（新建/导入/清除搜索/清除过滤）。加载态保持轻文本（语义区分）。零 IPC 零落盘。
5. **动效微交互（T05/C18）**：`global.css` token 分区只增 4 枚动效 token（`--ease-out` / `--motion-distance-sm` / `--motion-translate-md` / `--motion-scale-press`）+ 3 组 `@keyframes`，六项微交互全部 CSS-only 落在既有类名上（模态族/右侧面板族/列表行/hover 卡与下挂卡/chip/按钮态）；入场为主退场即时；reduced-motion 全局归零沿用；默认态零回归（批次 2 像素对照模式）。

架构模式总结：渲染层「纯函数模块（lib/）+ 组件（components/）+ store 动作（state/）」三层不变；主进程延续「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」；**数据写路径一律经 NoteService/MediaService/HistoryService 既有公共路径，零新写路径**（批次 3 T03 同款纪律）；备份与导出产物零库内落盘；新模态一律入 overlayOpen 名单与 Esc 固定层序。

#### 1.3 关键设计问题定夺（对应主理人 5 个技术方案要求）

**D1 C06 备份主链路与还原编排**（详见 1.4）：

- **目录选择**：沿用导出目录选择先例——复用既有 `dialog:chooseDir` 频道（`DialogChooseDirOptions { title?, defaultPath? }` 0.7.0 扩展形态），备份传 `{ title: '选择备份目录', defaultPath: backupLastDir }`、还原传 `{ title: '选择备份目录', defaultPath: backupLastDir }`；`backupLastDir` = store 会话字段（`exportLastDir` L102/L613 先例同款：选定成功后回写、不落盘、头注登记）。**零新增选择器通道、零 config 变更**。
- **字节复制实现**：core 新 `BackupService`（纯 Node，HistoryService/PrefsService 同款惯例可 fixtures 单测）。逐文件**流式复制**（`createReadStream → createWriteStream`，统一 `streamCopy` 私有助手——备份与还原共用）：取消粒度 = 逐文件（文件间检查信号，与 runSerial 同口径；单文件大媒体不可中途打断，媒体流式写支持取消中断并清理半截——还原媒体复制走可取消流式，备份复制取消时删除半截产物文件）；产物结构 = `<用户目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>/`（同名冲突追加序号 `-2`）；`notes/`、`media/` 目录树按相对路径镜像落产物。
- **manifest 校验锚写入时机**：**复制循环完整跑完（未取消）才写** `backup-manifest.json`——取消或任务级致命失败（枚举崩溃/目标目录不可写）不写（不完整产物无身份）；单文件失败计 issues + failCount 但**不阻断 manifest**（忠实副本语义：失败如实披露，manifest 记录 failCount 与 issues 清单）。P1 自检 = 完成后重扫产物目录与 manifest 计数/字节比对，差异入结果披露。
- **进度与取消——编排选择：独立编排，参照 runSerial 口径不复用代码**。理由（定夺）：① `BulkService.runSerial` 为 private，且签名/产出耦合批量域类型（`BulkOutcome`/`BulkIssue`/`StepResult`/笔记 id 语义），导入渲染层类型需参数化泛型改造，收益低于耦合成本；② PRD §5-13 明示「进度/取消/结果口径参照而不复用代码」；③ 骨架本身约 10 行（取消逐条检查/单条失败计 issues 不中断/onItemDone 进度/已完成部分保留），`BackupService` 内一份私有助手服务备份与还原两条链、`ImportService` 内一份，重复成本可忽略。互斥语义：BackupService 内单任务锁（备份与还原互斥，占用中发起另一任务 → ValidationError 中文「已有备份/还原任务进行中」）；取消 = `AbortController` 信号（`backup:cancel` 触发）。
- **P1 还原全链**：`backup:restorePreview`（manifest 校验门禁 + notes/ 子目录存在 + id 集合 diff 统计：将覆盖 N / 新增 M / 媒体待复制数）→ 渲染层确认框（文案 PRD 定稿逐项明示）→ `backup:restore`（逐篇：codec 解析坏文件跳过计 issues → id 已存在则 HistoryService safety 快照（经注入方法写入）→ `NoteService.update`（`history:'skip'` 防双份 + mtime 乐观锁 + ConflictError 中文透传不强覆）→ id 不存在则 `NoteService.create` 保留原 id 与 createdAt → 媒体同名跳过/缺失流式复制可取消 → 终态如实报告；不恢复 prefs/同步记录/模板；watcher 天然实时刷新）。

**D2 C10 导入的扫描、解析、媒体与入口**（详见 1.5）：

- 扫描：递归枚举 `.md`（`extname().toLowerCase() === '.md'` 大小写不敏感）；**跳过点号开头隐藏目录**（`.git`/`.trash`/`.kbmeta`/`node_modules` 等——遍历每层先滤 `name.startsWith('.')`）；结果按相对路径字典序（确定性）；`insideVault` = 选中目录（规范化、Windows 大小写不敏感）位于 kbRoot 内 → 预览警示「导入将产生重复笔记」（警示不拦截）。
- 解析：**宽限解析**定夺——外部文件通常无 `id`，既有 `FrontmatterCodec.parseFull` 严格校验（缺 id/title 抛 ValidationError）不适用；`ImportService` 直接用 **gray-matter（既有依赖，零新增）** 做 YAML 解析：解析成功 → 字段级逐个采纳（title 非空字符串采纳；type ∈ VALID_NOTE_TYPES 否则回落 `'note'`；tags 经 `codec.sanitizeTags` 同口径；url/summary/favicon 非空字符串采纳；非法字段忽略不整文件拒绝）；YAML 语法错误或非对象 → **全文件作 body、元数据字段全空**（永不丢内容）。标题四级回退链 = frontmatter.title → 正文首个 H1 → 文件名主干（`ExportNaming.sanitizeFileStem` 清洗口径，core 同层直接复用）→ 「未命名笔记」（非空兜底）。首个 H1 提取 = ImportService 内 `extractFirstH1(body)` 私有助手（围栏 ``` /~~~ 感知的行扫描，与 `headings.ts`/批次 2 同款口径——headings.ts 在渲染层，core 不跨层 import，口径重复登记 §8 共享约定并单测钉死）。时间戳 = 导入时间（`buildMeta` 补全语义）。
- 媒体本地化：三形态引用提取（图片语法/链接语法/HTML src——正则族镜像 `ExportNaming` 约定，**不限 `media/` 前缀**：源文件相对引用如 `./img/a.png`、`assets/x.png` 也要收）按**源 .md 所在目录** `path.resolve` 解析；外部 URL（http(s)/file:///siyuan://锚点）原样不动；识别与落盘**委托 MediaService 单一事实源**——图片扩展名 → 读 buffer → `saveImage(noteRel, buffer, ext)`（内部魔数五类探测，非图片抛 ValidationError → 捕获后引用原样保留计未识别）；视频/音频扩展名（`VIDEO_EXTS`/`AUDIO_EXTS` 白名单——media-service 两枚 const 增 `export`，纯增量零行为变化）→ `saveVideoByCopy`/`saveAudioByCopy`（流式 + 取消信号）；缺失 → 引用原样保留 + 缺失计数披露；命中 → 返回值（库根相对 POSIX 路径 `media/<子目录>/<新noteId>-<n>.<ext>`）改写原引用目标。
- 预览确认与入口：文件夹导入一律经 `import:scan` 预览面板（文件数 + 前 10 条标题样本含相对路径 + 媒体引用统计 + 同名计数 + >500 警示 + 库内目录警示）→【开始导入】；单文件直接执行（`import:pickFile` 选择通道，`media:pickVideo` 先例形态：openFile + filters `.md`）终态落状态栏轻提示。入口 = 命令面板动作「导入 Markdown」→ `ImportDialog` 模态；顶栏不新增；T04 空态按钮接线复用本动作。

**D3 C11 HTML 导出的管线、模板与字节路径**（详见 1.6）：

- 渲染管线：**渲染层组装**定夺——react-markdown 插件栈与 `renderToStaticMarkup` 均在渲染层运行（react-dom/server 为既有依赖的 browser 可用入口；主进程 bundle React 属反模式，否）。管线 = 正文预处理（媒体引用解析为替换映射后三形态改写）→ ReactMarkdown（remarkGfm + rehypeRaw + 既有插件栈，默认组件集产出静态标签）→ `renderToStaticMarkup` → 片段注入模板。
- **模板 CSS 取舍（token 值快照进 HTML？）**：**不采运行时 token 读取，采手写内嵌浅色样式表（token 值快照）**。对比：① 运行时 `getComputedStyle(document.documentElement)` 读 CSS 变量内联——随 token 自动同步，但应用处于暗色主题时读到的是暗色值，违反 PRD「导出产物为静态浅色文件、不随应用主题」口径（要拿浅色值需另建离线 :root 快照，复杂度反超）；② 手写紧凑样式表（纸白画布/阅读列宽/系统字体/打印友好，取值自浅色 token 分区快照）——确定性、纯函数可单测、零运行时耦合，代价是 token 值日后调整需手工同步模板。**采 ②**：模板值同步义务登记 §8 共享约定 + 单测断言关键值（画布底色/主色）存在。
- 图片字节路径：**`kbmedia://` 协议通道 fetch 优先，零新增读 IPC**（`kb.ts` 既有 `toMediaUrl(rel)` 构造 URL；`fetch → arrayBuffer → 分块 base64`）；fetch 失败（文件缺失/协议异常）→ 按缺失占位处理（与引用缺失同口径）。**大小护栏**：单图 > 8MB（常量 `EXPORT_HTML_IMAGE_MAX_BYTES`）不内嵌 → 占位说明「（媒体过大未内嵌：路径）」+ 状态栏计数提示（避免 data URI 膨胀失控；不用 file:// 兜底避免路径泄露进分享产物）。
- 音视频：不内嵌（体积），转 `file://` 绝对路径**可点击链接**——渲染层 `config.kbRoot`（store 既有，StatusBar 先例）+ 纯函数 `toFileUrl(kbRoot, mediaRel)`（Windows 盘符/逐段 encodeURIComponent）构造；markdown 链接形态改写为 `[文件名](file:///…)`；HTML `<video>/<audio>` src 形态替换为 file:// URL（浏览器本地播放尝试）——细节属裁量，登记 UNCLEAR-4。
- 落盘：`ExportNaming.uniqueFileName` **扩展可选扩展名参数**（`uniqueFileName(stem, taken, ext = '.md')`——缺省行为与现状完全一致，零回归）；`.html` 既有名扫描（`fsp.readdir` 过滤）在 `export:html` handler 内完成（fs 职责留主进程，纯函数模块不沾 fs）；原子写 SafeFs 惯例；目录选择复用 `dialog:chooseDir`「选择导出目录」+ `exportLastDir` 记忆回写（导出口径同源同记忆）。

**D4 C16 EmptyState 契约与接入面**（详见 1.7）：

- 组件契约：`EmptyState({ icon, title, description?, actions?, className? })`——icon = Unicode 字符（零资源红线延续）；title/description = 定稿文案；actions = ReactNode 按钮插槽（按钮组由接入方组装，组件不内置动作逻辑——纯展示零 IPC 零落盘）；className = 布局槽位兼容（原空态类名挂接点保留，布局槽位不变）。
- 样式：`.empty-state` 统一分区——字符图标置 token 渐变圆角容器（`viewer-empty::before` 52px 渐变方角先例 → `.empty-state-icon` 收编同款 52px 渐变容器），全部颜色走既有 token（`--text-faint`/`--bg-alt`/`--accent-softer` 等），暗色 `[data-theme="dark"]` 自动适配，零新增颜色字面量。
- 7 处 P0 接入点与文案/图标定稿、加载态边界（「加载中…」「正在初始化…」不入空态）、P1 三处（侧栏标签/命令面板/过滤面板，无行动按钮）——详见 1.7.2/1.7.3。

**D5 C18 动效 token 命名、六项落点与零回归口径**（详见 1.8）：

- token 只增 4 枚（命名与取值见 1.8.1 表）：`--ease-out`、`--motion-distance-sm: 4px`、`--motion-translate-md: 8px`、`--motion-scale-press: 0.98`；**不增 `--duration-slow`**（六项全部落在既有 `--duration-fast` 0.15s / `--duration-base` 0.25s 档，150–250ms 区间覆盖，克制从简）；既有 token 值一律不改（红线）；**不列入 tokens.test 必备名单**（C19 `--reader-font-size` 家族未列名单先例——tokens.test 零改动，分区内只增天然通过既有断言）。
- 六项微交互 CSS 落点（选择器/属性/keyframes 逐一钉死，见 1.8.2 表）：全部只动 `transform`/`opacity` + 既有颜色/边框过渡族；CSS-only 零 JS 动画库零 matchMedia；入场为主退场即时（避开 React 条件渲染退场状态机）。
- 默认态零回归验证口径：沿用批次 2 像素对照模式——隔离 rig（`kb-verify-b4`）默认态（无交互）全视图截图与 v0.10.0 基线对照；入场动画 `both` 填充终态即自然静态值，动画只发生于状态变化（挂载/交互）；DevTools 渲染面板确认只动 transform/opacity；`progress-slide`/`sync-pulse` 1.2s 结构豁免不动；reduced-motion 全局 `* !important` 归零规则自动覆盖全部新增动效（零逐组件处理）。

#### 1.4 C06 一键全库备份与还原（T01）

##### 1.4.1 BackupService（`src/core/backup-service.ts`，纯 Node 零 electron）

```ts
export interface BackupManifest {
  version: 1;
  createdAt: string;              // ISO 8601（备份完成时刻）
  appVersion: string;             // 构造注入（main 以 app.getVersion() 传入；core 不 import electron）
  vaultName: string;              // 库根目录名 = path.basename(kbRoot)
  noteCount: number;              // notes/ 下 .md 篇数
  mediaCount: number;             // media/ 下文件数
  bytes: number;                  // 复制总字节
  durationMs: number;
  failCount: number;              // 单文件失败计数（0 = 全数成功）
  issues: Array<{ path: string; message: string }>;  // 简体中文原因
}
export interface BackupRunResult {
  targetDir: string;              // 产物目录（<dir>/<vaultName>-backup-<ts>[-序号]）
  cancelled: boolean;
  manifest: BackupManifest | null; // null = 取消或任务级失败（无身份产物）
  doneCount: number; totalCount: number; bytesCopied: number;
  issues: Array<{ path: string; message: string }>;
  selfCheck?: { ok: boolean; diff?: string };  // P1 自检：重扫产物 vs manifest 差异披露
}
export interface RestorePreview {
  valid: boolean; reason?: string;          // 门禁拒绝原因（简体中文）
  backupCreatedAt?: string;                 // manifest.createdAt（有效时）
  overwriteCount: number; newCount: number; // 将覆盖 / 新增（按 id 集合 diff）
  mediaTotal: number; mediaToCopy: number;  // 备份媒体总数 / 当前库缺失待复制数
}
export interface RestoreResult {
  cancelled: boolean;
  updatedCount: number; createdCount: number;
  mediaCopied: number; mediaSkipped: number;
  issues: Array<{ path: string; message: string }>;  // 坏文件/冲突/失败逐条简体中文
}
export interface BackupProgressEvent {
  phase: 'running' | 'done' | 'cancelled' | 'error';
  done: number; total: number; bytesCopied: number; title: string;  // 当前条目相对路径
  result?: BackupRunResult | RestoreResult;   // 终态携带
  message?: string;                            // 终态摘要（简体中文）
}
export class BackupService {
  constructor(kbRoot: string, deps: {
    notes: NoteService;
    history: HistoryService | null;      // 还原安全快照依赖（装配必注入；null 时还原逐篇 fail「无法保证可回退」）
    appVersion?: string;
  });
  async start(payload: { dir: string }, ctx: BackupRunContext): Promise<BackupRunResult>;
  async restorePreview(dir: string): Promise<RestorePreview>;
  async restore(payload: { dir: string }, ctx: BackupRunContext): Promise<RestoreResult>;
  cancel(): void;                        // AbortController 信号置位（备份/还原共用单任务锁）
}
export interface BackupRunContext { signal: AbortSignal; onProgress?: (e: Omit<BackupProgressEvent, 'phase' | 'result' | 'message'>) => void }
```

- 私有串行驱动 `runFilesSerial(items, ctx, step)`（备份/还原共用，1.3-D1 定夺口径）：逐条检查 `signal.aborted`（取消即停、已完成保留）→ 单条异常捕获计 fail 不中断 → `onProgress(done, total, bytesCopied, title)` 回调 → 终态汇总。
- 私有 `streamCopy(src, dest, signal)`：`createReadStream → createWriteStream` 流式复制；取消中断时删除半截产物文件；返回复制字节数。备份与还原媒体复制统一走此助手（大文件可取消、不阻塞 UI——异步流天然让出事件循环）。
- 备份枚举白名单（OQ2 裁定清单，纯常量）：`notes/` 整树（全部 `.md`）、`media/` 整树（全部文件，含孤儿媒体——忠实副本）、`.kbmeta/siyuan-sync.json`、`.kbmeta/prefs.json`、`.kbmeta/templates/` 整树；**排除**：`.kbmeta/history/`（不枚举即排除）、`.trash/`（库根下不在白名单）、userData `config.json`（天然不在库根）、文件名含 `.corrupt-` 的隔离现场（枚举时滤除）。枚举序确定性：notes → media → .kbmeta（各类内相对路径字典序）；total = 枚举总数（进度分母）。
- 产物落点：`<dir>/<vaultName>-backup-<yyyyMMdd-HHmmss>/`；同名已存在 → 追加序号 `-2`/`-3`。复制保持相对路径镜像（`notes/<id>.md`、`media/images/…` 原样）。
- manifest 写入时机（1.3-D1）：循环完整跑完（未取消）→ 汇总计数/字节/耗时/failCount/issues → `SafeFs` 语义原子写 `<targetDir>/backup-manifest.json`；取消/任务级致命失败 → 不写。**P1 自检**：manifest 写入后重扫产物目录（文件数与字节和）比对 manifest 计数，差异入 `selfCheck.diff` 披露（仅披露不修正）。

##### 1.4.2 P1 还原全链（保守合并，只触碰 notes/ 与 media/）

1. **门禁校验**（`restorePreview`，同步统计）：`backup-manifest.json` 存在且 JSON 可解析且必备字段齐（version/createdAt/noteCount）→ 否：`{ valid: false, reason: '该目录不是有效的备份' }`；`notes/` 子目录存在 → 否：同上拒绝。通过后：读备份 notes 全部 `.md`（codec 解析——坏文件计入 preview 的不可恢复计数披露），当前库 id 集合（`notes/` 目录枚举）求 diff → overwriteCount（id 交集）/ newCount（备份独有）；media 枚举 → mediaTotal / mediaToCopy（当前库缺失数）。
2. **确认框**（渲染层 `window.confirm`，文案 PRD 定稿逐项明示）：「覆盖前每篇自动保存安全快照到版本历史（可回退）；备份未包含的当前笔记将保留、不会删除；媒体同名不覆盖、缺失才复制；恢复后的内容变化将被思源同步视为本地改动；置顶/最近/同步记录/模板不恢复」。
3. **执行**（`restore`，串行 + 取消 + issues 不中断 + 已完成部分保留）：逐篇备份笔记——codec 解析（坏文件跳过计 issues「文件损坏，已跳过」）→ id 已存在于当前库 → `history.create(noteId, 'safety')`（经注入 HistoryService 方法写入，不直接触碰目录——头注写权限归属惯例；history 未注入 → 该篇 fail「无法保证可回退，已跳过」，安全快照是还原的前置条件不静默降级）→ `notes.readWithMtime(id)` → `notes.update(id, { title/tags/url/summary/favicon + body }, mtimeMs, { history: 'skip' })`（防双份快照；ConflictError 中文透传计 fail 不强覆；id/type/createdAt 不可变由既有 update 保证）→ id 不存在 → `notes.create({ …备份 meta（保留原 id 与 createdAt，type 防御校验非法回落 'note'）, body })`（同库血统，与导入/还原语义一致）；单篇异常捕获计 issues 不中断。
4. **媒体**：逐文件——目标 `media/<相对路径>` 已存在 → 跳过（不覆盖现有字节，mediaSkipped++）；缺失 → `streamCopy`（可取消，mediaCopied++ 计字节）；取消保留已完成部分。
5. **终态**：watcher 对 `notes/` 写入天然实时刷新（300ms 防抖）；索引重建/历史钩子联动为预期行为；还原内容指纹变化 → 下次思源同步按「本地改动」既有语义处理（§5-16，零特殊处理）；结果面板如实报告（更新 N / 新增 M / 媒体复制 K / 跳过 J / issues 逐条）。

**顺序语义**：先笔记后媒体（PRD 文案顺序同款）；取消落在媒体段时笔记已还原、部分媒体缺失——引用悬空按既有「缺失媒体」语义展示，终态明示不完整。

##### 1.4.3 零侵入红线（备份侧）

- 备份全程对库**只读**：只 `fsp.readFile`/读流，零写零删零 rename；验收断言——备份前后库内全部 `.md` 字节 hash 不变、`siyuan-sync.json` 不变、watcher 不触发（只读不产生 FS 事件）、同步指纹不变（§5-4/§5-16）。
- 还原仅经 NoteService/MediaService/HistoryService 公共写路径（零新写路径纪律）；`*.corrupt-*` 隔离现场不读不写不复制。
- 库内零新增目录：产物全在用户自选外部目录；`.kbmeta/history/` 为既有目录（快照沿用）。

##### 1.4.4 IPC 契约（5 频道，`<域>:<动作>` 惯例）

| 频道 | 载荷 → 响应 | handlers 委托 |
|---|---|---|
| `backup:start` | `{ dir }` → `{ total }`（枚举总数；占用中 → ValidationError 中文） | `ctx.services.backup.start(payload, ctx)`，ctx.onProgress → `backup:progress` 广播 |
| `backup:cancel` | 无 → `void` | `ctx.services.backup.cancel()` |
| `backup:progress` | （推送，无请求载荷）`BackupProgressEvent` | `webContents.send` 广播所有窗口（bulk:progress 同款口径） |
| `backup:restorePreview` | `{ dir }` → `RestorePreview` | `ctx.services.backup.restorePreview(dir)` |
| `backup:restore` | `{ dir }` → `{ total }`（立即返回，终态经 progress 推送；占用中拒绝） | `ctx.services.backup.restore(...)`，进度/终态复用 `backup:progress`（单任务锁天然互斥） |

- 【打开目录】复用既有 `bulk:reveal`（`{ dir }` → `shell.openPath`，Electron 能力留 ipc-handlers 先例）——**通道归属定夺：复用不新增**（载荷语义即「打开目录」，与导出通用；避免 `backup:reveal` 重复建设）。
- `shared/ipc.ts`：IPC 常量 5 枚 + `KbApi` 方法 `backupStart/backupCancel/backupRestorePreview/backupRestore` + `onBackupProgress(callback): () => void`（preload 事件订阅先例 `onBulkProgress` 同款）+ 载荷类型；`shared/types.ts`：`BackupManifest/BackupRunResult/RestorePreview/RestoreResult/BackupProgressEvent`（跨进程契约）；`shared/constants.ts`：`BACKUP_MANIFEST_FILE = 'backup-manifest.json'`、`BACKUP_DIR_PREFIX_SUFFIX = '-backup'`。
- preload 白名单 4 方法 + 1 订阅；ipc-handlers 5 个注册（progress 广播）；ipc-contract 测试循环自动覆盖 + 显式断言（线名钉死、委托 `ctx.services.backup.*`、`core/backup-service.ts` 不 import electron）。

##### 1.4.5 UI 与入口

- **BackupDialog.tsx**（模态，`modal-mask`/`modal` 家族 + `--layout-modal-width`）：两路径分区——「立即备份」（目录展示行 `[路径] [选择…]`（`kb.chooseDir({ title: '选择备份目录', defaultPath: backupLastDir })` → 回写 `backupLastDir`）+ 内容说明行「笔记 + 媒体 + 同步记录 + 置顶/最近 + 自定义模板（不含历史快照与回收站）」+【开始备份】）与「从备份恢复…」（P1：选目录 → `backup:restorePreview` → 统计预览行 →【开始恢复】→ 确认框 → 执行）。运行中：进度行「备份中 n/N · 已复制 x MB」+【取消】；终态：结果卡（篇数/媒体数/字节/耗时/目录 +【打开目录】(bulk:reveal) +【完成】）；取消/失败终态明示「不完整，请勿当作完整备份」。
- **任务锁语义**：运行中 Esc 与遮罩点击不关闭对话框（exportDialog「锁定语义」先例同款——closeTopLayer 对 backupDialogOpen 且运行中时跳过该层）；取消只能经【取消】按钮。
- **Esc 层序登记（三处同步 + 测试清单）**：`shortcut-table.ts` 头注序表与 `closeTopLayer` 在 **advancedFilter 之后、焦点模式之前**插入 `backupDialog`（本批两枚新模态按施工顺序 backupDialog → importDialog，最终序表见 §8）；`App.tsx` `overlayOpen` 布尔名单 +`backupDialogOpen`；`shortcuts.test.ts` 层序断言更新。浮层组件禁止自建 window Esc 监听（共享约定）。
- store：`backupDialogOpen: boolean`、`backupLastDir: string`（会话态不落盘，`exportLastDir` 先例注释同款登记）；动作 `openBackupDialog()/closeBackupDialog()`；进度/终态订阅在 BackupDialog 组件内（`onBackupProgress` effect 订阅，瞬态 UI 态惯例——不入全局 store）。
- 命令面板动作：`data.backup`「备份与恢复」（group 动作；keywords：备份/恢复/backup/还原/数据安全；when 恒真）。
- P1：SettingsDialog「存储体检」分区（L617 先例）增「立即备份」入口（打开 BackupDialog 并切到备份路径）；备份自检（1.4.1）；P2 备份历史列表（扫 `backupLastDir` 时间戳子目录，会话级）与「打开备份目录」快捷入口——本期仅登记不排期实现细节（BackupDialog 恢复路径的目录选择已覆盖主要场景）。

#### 1.5 C10 导入生态（T02）

##### 1.5.1 ImportService（`src/core/import-service.ts`，纯 Node 零 electron）

```ts
export interface ImportScanItem { relPath: string; title: string }
export interface ImportScanResult {
  dir: string;
  insideVault: boolean;            // 选中目录位于知识库内（警示不拦截）
  fileCount: number;
  samples: ImportScanItem[];       // 前 10 条（相对路径字典序）
  mediaRefCount: number;           // 可本地化媒体引用总数（全量扫描）
  duplicateTitleCount: number;     // 与库内标题同名计数（信息性披露）
  tooManyFiles: boolean;           // fileCount > IMPORT_WARN_FILE_MAX(500) 警示
}
export interface ImportRunResult {
  cancelled: boolean;
  createdCount: number; failedCount: number;
  mediaCopied: number; mediaMissing: number;   // 本地化成功数 / 缺失引用数
  issues: Array<{ source: string; message: string }>;  // 逐条简体中文（source = 源相对路径）
}
export interface ImportProgressEvent {
  phase: 'running' | 'done' | 'cancelled' | 'error';
  done: number; total: number; title: string;
  result?: ImportRunResult; message?: string;
}
export class ImportService {
  constructor(kbRoot: string, deps: { notes: NoteService; media: MediaService; codec: FrontmatterCodec });
  async scan(dir: string): Promise<ImportScanResult>;
  async run(payload: { dir?: string; file?: string }, ctx: ImportRunContext): Promise<ImportRunResult>;
  cancel(): void;
}
```

- `scan`：递归枚举（跳过点号隐藏目录，1.3-D2）；全量读文件做统计（个人库 KB 级规模可承受；只读源、不缓存——run 重读保证一致性）：每文件宽限解析取标题（样本前 10）+ 三形态媒体引用计数（按源目录解析存在性判定「可本地化」）+ 标题集合（与 `notes.list()` 标题集求同名计数）。
- `run`（dir 或 file 二选一；dir 模式先内部 scan 复用清单）：私有串行驱动（口径同 1.3-D1）逐文件——读文件失败/编码异常 → fail issue「读取失败：<原因>」不中断 → 宽限解析（1.3-D2 定夺）→ 标题回退链四级 → `codec.buildMeta({ title, type, tags, url, summary, favicon })`（id 恒新 UUID 由 buildMeta 生成；createdAt/updatedAt = 导入时间）→ `noteRel = notes/<id>.md` → 媒体本地化（1.5.2）→ body 引用改写 → `notes.create({ …meta, body })`（同 id 冲突理论上不可能——新 UUID；create 抛错计 fail issue）。
- **纯新增零合并**：同名/同内容照样新建（不做自动跳过）；既有笔记零触碰；源文件夹只读；回收站可清（重复可见由用户处置）。

##### 1.5.2 媒体本地化（导出媒体复制的逆操作）

1. 提取：正文三形态引用（图片语法 `![alt](target)` / 链接语法 `[alt](target)` / HTML `src="target"`——正则族镜像 `ExportNaming` 约定但不限 `media/` 前缀；外部 URL（带协议 `scheme://` 与 `#锚点`）不收）。
2. 解析：`path.resolve(path.dirname(源文件绝对路径), target)` → 归一（Windows 反斜杠/大小写）→ 文件存在性检查；不存在 → 缺失计数 + 引用原样保留。
3. 识别与落盘（MediaService 单一事实源）：图片扩展名（.png/.jpg/.jpeg/.gif/.webp/.bmp）→ `fsp.readFile` buffer → `media.saveImage(noteRel, buffer, ext)`（魔数五类探测；非图片抛 ValidationError → 捕获 → 引用原样保留计未识别，不中断）；扩展名 ∈ `VIDEO_EXTS` → `media.saveVideoByCopy(源绝对路径, noteRel, { signal })`；∈ `AUDIO_EXTS` → `saveAudioByCopy`（流式 + 取消；取消 → 该篇剩余步骤停止、已完成部分保留）。落盘命名 `<新noteId>-<n>.<ext>` 与 `media/images|videos|audio/` 子目录布局由 MediaService 既有口径保证。
4. 改写：命中引用的原目标字符串 → 替换为 `saveImage/saveVideoByCopy` 返回值（库根相对 POSIX 路径）；三形态正则回调映射替换（同目标多处出现全部改写）；未命中/外部/缺失一律原样。

##### 1.5.3 IPC 契约（5 频道）

| 频道 | 载荷 → 响应 | handlers 委托 |
|---|---|---|
| `import:scan` | `{ dir }` → `ImportScanResult` | `ctx.services.import.scan(dir)` |
| `import:run` | `{ dir?: string; file?: string }` → `{ total }`（立即返回，终态经 progress 推送；dir/file 二选一校验） | `ctx.services.import.run(...)`，onProgress → `import:progress` 广播 |
| `import:cancel` | 无 → `void` | `ctx.services.import.cancel()` |
| `import:progress` | （推送）`ImportProgressEvent` | `webContents.send` 广播（bulk:progress 同款） |
| `import:pickFile` | 无 → `string \| null`（选中的 .md 绝对路径） | `dialog.showOpenDialog`（openFile + filters `[{ name: 'Markdown 文件', extensions: ['md', 'markdown'] }, { name: '所有文件', extensions: ['*'] }]`，标题「选择 Markdown 文件」——`media:pickVideo` 先例形态；通道归属定夺：独立 `import:pickFile` 不重载 media:pickVideo（标题/过滤语义不同）） |

- 文件夹选择复用 `dialog:chooseDir`（title「选择导入文件夹」，defaultPath = `importLastDir` 会话记忆）——零新增目录选择通道。
- `shared/`：ipc 常量 5 枚 + KbApi（`importScan/importRun/importCancel/importPickFile` + `onImportProgress`）+ 载荷类型；types.ts：`ImportScanResult/ImportRunResult/ImportProgressEvent`；constants.ts：`IMPORT_SCAN_SAMPLE_MAX = 10`、`IMPORT_WARN_FILE_MAX = 500`。preload 白名单 4 方法 + 1 订阅；ipc-contract 显式断言。
- `core/media-service.ts` 修改：`const VIDEO_EXTS` / `const AUDIO_EXTS` 增 `export`（两行纯增量导出，零行为变化——ImportService 引用白名单单一事实源，不复制清单）。

##### 1.5.4 ImportDialog 与入口接线

- **ImportDialog.tsx**（模态，modal 家族）：顶部两路径按钮【选择文件夹…】【选择 .md 文件…】；文件夹路径 → `import:scan` 预览确认面板：「发现 N 个 Markdown 文件（含子目录，跳过隐藏目录）」+ 前 10 条样本行（标题 +（相对路径））+「媒体引用 X 处可本地化 · 与库内同名 Y 篇」+ >500 警示行「文件较多，请确认范围」+ 库内目录警示行「⚠ 该目录位于知识库内，导入将产生重复笔记」（警示不拦截）+【开始导入】【取消】；单文件路径 → 直接 `import:run`（无预览）。运行中：进度「导入中 n/N」+【取消】；终态结果清单（新增 N / 失败 M 逐条原因 / 缺失媒体计数 / 同名提示）+【完成】。单文件导入终态另落状态栏轻提示（`statusMessage` 先例：「已导入 1 篇笔记（新增 N · 失败 M · 缺失媒体 K）」）。
- **Esc 层序登记**：`closeTopLayer` 在 backupDialog 之后、焦点模式之前插入 `importDialog`（最终序表 §8）；`App.tsx` overlayOpen +`importDialogOpen`；`shortcuts.test.ts` 更新。任务锁语义同 BackupDialog（运行中 Esc/遮罩不关）。
- store：`importDialogOpen: boolean`、`importLastDir: string`（会话态）；动作 `openImportDialog()/closeImportDialog()`；进度订阅在组件内。
- 命令面板动作：`data.import`「导入 Markdown」（keywords：导入/import/markdown/文件夹）；when 恒真。**T04 空态【导入 Markdown】按钮接线复用本动作**（施工顺序 C10 在前保证动作可用——OQ6 裁定）。顶栏不新增按钮（已 7 入口，克制）。
- 实时刷新：导入落盘经 `NoteService.create` → watcher/索引天然联动（硬约束④）；新笔记无同步记录 → 下次推送按「新增」语义（既有引擎口径零特殊处理）。

#### 1.6 C11 单篇导出增强（T03）

##### 1.6.1 渲染管线与模板（`src/renderer/lib/export-html.ts`，纯函数模块）

```ts
export const EXPORT_HTML_IMAGE_MAX_BYTES = 8 * 1024 * 1024;   // 图片内嵌大小护栏
export type ExportMediaAction =
  | { kind: 'embed'; dataUri: string }        // 站内图片 → data URI 内嵌
  | { kind: 'link'; url: string }             // 音视频 → file:// 可点击链接
  | { kind: 'placeholder'; text: string }     // 缺失/过大 → 占位说明
  | { kind: 'keep' };                          // 外部 URL/未识别 → 原样
export function rewriteBodyForExport(body: string, resolve: (ref: { target: string; form: 'image' | 'link' | 'html' }) => ExportMediaAction): string;
export function toFileUrl(kbRoot: string, mediaRel: string): string;   // file:/// Windows 盘符/逐段编码
export function buildExportHtml(input: {
  title: string; typeLabel: string; tags: string[]; updatedAt: string; bodyHtml: string;
}): string;   // 完整自包含 HTML 文档字符串（内嵌 <style>，标题/meta 行转义）
export function extractExportMediaRefs(body: string): string[];  // 三形态提取（镜像 ExportNaming 约定，库根相对 media/ 引用）
```

- 模板 = `<!DOCTYPE html>` + `<html lang="zh-CN">` + `<head>`（`<meta charset="utf-8">` + viewport + `<title>`（转义）+ 内嵌 `<style>`）+ `<body><article>`（h1 标题（转义）+ meta 行（类型徽标文本 · 标签 · 更新时间，「导出于浅色纸面，不随应用主题」说明由状态栏承担、模板内注明一行小字）+ 正文片段 `</article>` + 紧凑脚注（导出时间/来源应用名）。
- 内嵌样式表：手写浅色固定值（纸白画布 `#fafaf9` 族/墨色文字/青绿主色/发丝边框/阅读列宽 720px/系统字体栈/打印友好 `@media print` 分页与隐藏无关元素）——**token 值快照口径**（1.3-D3 取舍②：取值自 `global.css` 浅色 token 分区，token 调整时手工同步，登记 §8；单测断言关键值存在与零外链）。
- 零外链断言：产物无 `<link rel=stylesheet>`、无 `<script>`、无 `@import`、无 `url(http` 资源引用、无 http(s) 图片 src（正文中的外部**超链接** `<a href="https://…">` 属用户内容，保留——非资源加载）。
- 渲染接线（ViewerEditor/store 动作 `exportCurrentHtml()`）：守卫（selected 非 null 且非编辑态）→ `kb.chooseDir({ title: '选择导出目录', defaultPath: exportLastDir })`（null → 静默取消）→ 回写 `exportLastDir` → 组装（见 1.6.2/1.6.3）→ `kb.exportHtml({ dir, noteId, title, html })` → 状态栏「已导出 <文件名>」/失败中文原因。

##### 1.6.2 媒体处理（字节路径与护栏）

- 站内引用判定：`extractExportMediaRefs(body)` 提取库根相对 `media/` 引用（阅读态正文引用口径 = 库根相对 POSIX，§5-3）；逐引用分类——图片扩展名（镜像五类清单）→ 字节内嵌候选；`VIDEO_EXTS`/`AUDIO_EXTS` → `toFileUrl(config.kbRoot, ref)` 链接；其余未识别 → keep。
- 图片内嵌：`fetch(toMediaUrl(ref))`（kb.ts 既有 `toMediaUrl`；kbmedia:// 协议通道优先——**定夺：零新增读 IPC**）→ `arrayBuffer` → 分块 base64（`String.fromCharCode` 8KB 分块 + btoa，避免大 buffer 展开栈溢出）→ data URI（`data:<mime>;base64,`）；`blob.size > EXPORT_HTML_IMAGE_MAX_BYTES` → 占位「（媒体过大未内嵌：路径）」；fetch 失败/404 → 占位「（媒体缺失：路径）」（与 PRD 缺失占位口径合并）；状态栏附计数提示（「视频/音频未内嵌，已转为本地文件链接」/「N 个媒体未内嵌」按实际发生项拼接）。
- 改写：`rewriteBodyForExport(body, resolver)`——图片语法目标 → data URI；markdown 链接目标为音视频 → `[文件名](file:///…)`（图片形态的音视频引用降级为普通链接文本）；HTML `<video>/<audio>` src → file:// URL（浏览器本地播放尝试，UNCLEAR-4）；占位 → 整个引用替换为占位文本节点；外部 URL/未识别 → 原样。三形态正则族镜像 `ExportNaming` 约定（core 模块不跨层 import，§8 登记）。
- 缺失媒体（引用存在但文件缺失/不可读）：占位说明「（媒体缺失：路径）」——口径明示。

##### 1.6.3 命名与落盘

- `ExportNaming.uniqueFileName` 扩展（只增）：`uniqueFileName(stem: string, taken: Set<string>, ext: string = '.md'): string`——缺省 `.md` 行为与现状完全一致（既有导出/测试零回归）；`.html` 场景传 `'.html'`。同名序号 `(2)`/`(3)` 惯例沿用。
- 新 IPC `export:html`（载荷 `{ dir, noteId, title, html }`）→ handler（主进程）：`stem = ExportNaming.sanitizeFileStem(title, noteId)` → `fsp.readdir(dir)` 过滤 `.html` 入 taken（小写形态）→ `uniqueFileName(stem, taken, '.html')` → `SafeFs.atomicWrite(path.join(dir, unique), html)` → 返回 `{ fileName }`；dir 不存在/不可写 → ValidationError 中文。渲染层捕获 → 状态栏终态。
- 命令面板动作（P1）：`note.exportHtml`「导出当前笔记为 HTML」（when：`selected !== null && !editing`；run = 同一 `exportCurrentHtml()` 动作）。
- P1：结果【打开目录】（`bulk:reveal` 复用——终态状态栏或轻提示携带）；类型感知模板（link 类型 meta 行突出 URL 与摘要、video/music 展示对应信息——`buildExportHtml` 增可选 `linkUrl/summary` 入参，模板分支渲染）。

##### 1.6.4 零侵入红线

- 全程对库**只读**：笔记 `.md` 字节 hash 不变、库内零写文件（产物只落用户选定目录）；不动思源同步任何状态；`kbmedia://` fetch 为只读协议通道（Range 支持，协议处理器既有）。
- 导出按钮位置（viewer-actions 字符图标零资源）：「⇗ 导出」插入于「复制正文」之前（阅读动作族邻接，PRD 线框建议位）；`.btn` 既有形态零新样式。

#### 1.7 C16 空状态设计（T04）

##### 1.7.1 EmptyState 组件契约（`src/renderer/components/EmptyState.tsx`）

```tsx
export interface EmptyStateProps {
  icon: string;                 // Unicode 字符图标（零资源红线；☰🔗⟲💾⛶★ 先例族）
  title: string;                // 主文案（定稿，简体中文）
  description?: string;         // 副文案（定稿）
  actions?: ReactNode;          // 行动按钮插槽（按钮组由接入方组装——组件纯展示，零动作逻辑零 IPC 零落盘）
  className?: string;           // 布局槽位兼容（原空态类名挂接点保留，槽位不变纯形态升级）
}
```

- 样式（`global.css` 新增「空态统一分区」）：`.empty-state`（纵向居中、间距节奏沿用既有轻提示族）+ `.empty-state-icon`（52px 渐变圆角容器——`viewer-empty::before` 52px 渐变方角先例收编，token 渐变 `--bg-alt`/`--accent-softer` 族）+ `.empty-state-title`（`--text-main` 级字重）+ `.empty-state-desc`（`--text-faint`）；行动按钮复用既有 `.btn` 家族。**全部颜色走既有 token，零新增颜色字面量**——暗色 `[data-theme="dark"]` 覆盖分区自动适配；tokens.test 分区断言持续生效。
- 渲染为纯展示：零文件写入零 IPC（验收断言走查）。

##### 1.7.2 7 处 P0 接入点与文案定稿（图标选型属视觉裁量，S4 可在同族字符内微调——批次 3 UNCLEAR-14 先例）

| # | 接入点 | 现状（§5-12） | 图标 | 主文案 / 副文案（定稿） | 行动按钮 |
|---|---|---|---|---|---|
| ① | 列表空（新库） | ItemList（L329 无命中分支的新库形态） | 🗒 | 知识库还是空的 / 新建第一条笔记，或导入已有的 Markdown 文件 | 【新建笔记】(`createBlankNote`) +【导入 Markdown】(打开 ImportDialog，复用 `data.import` 动作) |
| ② | 搜索无结果 | ItemList L329 无命中 | 🔍 | 未找到匹配的笔记 / 换个关键词试试，或清除搜索后浏览全部 | 【清除搜索】(沿用既有 Esc 清空语义动作) |
| ③ | 过滤无结果 | ItemList L379 无符合过滤 | 🧹 | 没有符合当前过滤条件的笔记 / 移除部分过滤条件再试 | 【清除全部过滤】(沿用既有清除动作：advFilter + 侧栏过滤) |
| ④ | 回收站空 | ItemList L287 | 🗑 | 回收站是空的 / 删除的笔记会移入这里，可随时恢复 | 无 |
| ⑤ | 历史面板空 | HistoryPanel L107-108 暂无快照 | ⟲ | 暂无快照 / 保存笔记时会自动生成快照，也可点击「快照」手动保存 | 无（⟲ 与既有历史按钮字符同族一致） |
| ⑥ | 模板对话框自定义模板空 | TemplateDialog L105 | 📋 | 暂无自定义模板 / 「保存为模板」动作可将当前笔记存入 .kbmeta/templates/ | 无 |
| ⑦ | 阅读区未选择 | ViewerEditor L172 从左侧选择 | 📖 | 选择一条笔记 / 从左侧列表选择，或新建笔记 | 无（顶栏「新建笔记」恒在，克制） |

- 接入方式：替换既有裸文本节点为 `<EmptyState …>`，**布局槽位不变**（原容器/类名挂接点保留，`.list-empty`/`.viewer-empty` 等旧类中由 EmptyState 承担的部分收编——纯形态升级零布局回归）；ViewerEditor ⑦ 保留 `viewer-empty::before` 装饰口径由 `.empty-state-icon` 渐变容器承接（二选一，不叠加双装饰）。
- 文案①的【导入 Markdown】接线 = 调用与命令面板 `data.import` 相同的 store 动作（`openImportDialog()`）——施工顺序 C10 在前（迭代 2）保证动作已存在（PRD 明示）。

##### 1.7.3 边界与 P1

- **加载态不入统一空态**（loading ≠ empty 语义区分）：ItemList L269「加载中…」、ViewerEditor L165「正在初始化…」、HistoryPanel 加载失败提示保持轻文本原样。
- P1：侧栏「暂无标签」（Sidebar L86）、命令面板空态（CommandPalette L187 palette-empty + hint）、过滤面板「暂无标签」（FilterPanel L76）统一形态（无行动按钮）；空态文案深色模式对比度走查（隔离手工）。
- P2：空态图标入场淡入（与 C18 联动——`.empty-state-icon` 追加 `kb-fade-in`，迭代 5 顺带）；「最近」分区空态文案微调。范围外：插画/SVG 资源（零资源红线）、新手引导、状态持久化。

#### 1.8 C18 动效微交互（T05）

##### 1.8.1 动效 token 增补（`global.css` token 分区 L143-145 既有动效行之后，只增不改）

| token | 取值 | 用途 | 备注 |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | 入场缓动（减速出位，轻盈克制） | 既有 `--ease-standard: ease` 不动（过渡集体选择器继续消费） |
| `--motion-distance-sm` | `4px` | 小位移（hover 卡/下挂卡/chip 行入场） | PRD 线框示意同款命名 |
| `--motion-translate-md` | `8px` | 中位移（模态面板/右侧面板入场 translateY） | 同上 |
| `--motion-scale-press` | `0.98` | 按压缩放（列表行/按钮 `:active`） | 单 token 两处复用（克制） |

- **不增 `--duration-slow`**：六项全部落在既有 `--duration-fast`（0.15s）/`--duration-base`（0.25s）档（150–250ms 区间），从简。
- **不列入 tokens.test 必备名单**（C19 `--reader-font-size` 家族先例：未列名单同样通过——必备名单是最小集，分区内新增 token 天然合法）；**tokens.test 零改动**；既有值保留断言/分区外零字面量断言/豁免清单全部不动。
- keyframes（token 分区之后、动效使用处就近或统一「微交互分区」注释块）：

```css
@keyframes kb-fade-in    { from { opacity: 0; } to { opacity: 1; } }
@keyframes kb-rise-in    { from { opacity: 0; transform: translateY(var(--motion-translate-md)); } to { opacity: 1; transform: translateY(0); } }
@keyframes kb-rise-sm-in { from { opacity: 0; transform: translateY(var(--motion-distance-sm)); } to { opacity: 1; transform: translateY(0); } }
```

##### 1.8.2 六项微交互 CSS 落点（选择器/属性钉死；全部只动 transform/opacity + 既有过渡族）

| # | 微交互 | 落点（既有类名） | 实现 |
|---|---|---|---|
| ① | 模态与浮层入场 | `.modal-mask` / `.modal`（覆盖命令面板/快速切换器/设置/同步面板/收藏链接/保存资源/导出/打标/模板/快捷键帮助/帮助面板全部模态 + **本批新增 BackupDialog/ImportDialog**（复用 modal 家族天然覆盖）） | `.modal-mask { animation: kb-fade-in var(--duration-fast) var(--ease-out) both; }`；`.modal { animation: kb-rise-in var(--duration-base) var(--ease-out) both; }`——只**追加** animation 属性，既有静态样式（背景/圆角/阴影/宽度）零改动；`.modal-wide` 等变体继承 `.modal` 天然覆盖 |
| ② | 右侧悬浮面板入场 | `.outline-panel` / `.link-panel` / `.history-panel`（z-index 45 族与三面板互斥逻辑零改动） | 三类共同追加 `animation: kb-rise-sm-in var(--duration-base) var(--ease-out) both;`（淡入 + 4px 位移） |
| ③ | 列表行按压反馈 | `.list-item`（L322-327 过渡集体已含 .list-item 的颜色/边框/阴影过渡） | 过渡族追加 `transform var(--duration-fast) var(--ease-out)` 一项 + `.list-item:active { transform: scale(var(--motion-scale-press)); }`（仅 transform，克制） |
| ④ | hover 预览卡与下挂卡片入场 | `.hover-preview-card` / `.filter-panel`（搜索栏下挂） | 共同追加 `animation: kb-rise-sm-in var(--duration-fast) var(--ease-out) both;`（淡入 + 4px 位移，fast 档） |
| ⑤ | 过滤 chip 出现 | `.search-chip`（C28 激活条件 chip 行） | 追加 `animation: kb-fade-in var(--duration-fast) var(--ease-out) both;`（chip 行容器 `.search-chip-row` 不动） |
| ⑥ | 按钮 hover/active 既有过渡核对补齐 | `button` 族（过渡集体 L322-327 已覆盖 bg/color/border/box-shadow） | 核对补齐：过渡族追加 `transform var(--duration-fast) var(--ease-out)` + `.btn:active { transform: scale(var(--motion-scale-press)); }`；**不新增大面积阴影过渡**（box-shadow 既有过渡原样） |

- 入场动效为主、**退场即时**：全部为挂载时 `animation`（React 条件渲染卸载即消失），零退场状态机；S2 无低成本退场方案提出（`animationend` + 延迟卸载属复杂度倒挂，克制不做）。
- 性能红线：禁止布局属性动画（width/height/top/left——既有进度条 width 过渡豁免原样）；`progress-slide`/`sync-pulse` 1.2s 结构豁免不动（tokens.test 钉死项）；大列表无 stagger（P2 默认不做——性能与噪音风险）。
- reduced-motion：既有全局规则（L329-333 `* { transition: none !important; animation: none !important; }`）自动归零全部新增 CSS 动效——**零逐组件处理、零 JS 动效、零 matchMedia**（本批不引入任何 JS 驱动动效）。
- 深色模式：动效 token 属结构族（暗色覆盖分区不动）；动效观感深色下自然一致（只动 transform/opacity）。

##### 1.8.3 默认态零回归验证口径（批次 2 像素对照模式沿用）

1. 隔离 rig（`kb-verify-b4`）以 v0.10.0 与本批交付版分别启动，默认态（无交互）全视图截图（主列表/阅读区/侧栏/设置页）逐张像素对照——入场动画 `both` 填充的终态即自然静态值，无交互时动画不发生或已终态化，静态观感必须一致。
2. DevTools 渲染面板走查六项动效：确认只动 transform/opacity（合成层动画，无布局抖动）。
3. 系统开启「减少动态效果」→ 全部动效瞬时归零（全局规则覆盖验证）。
4. Esc 层序/焦点模式/交互状态机/批量进度条/同步脉冲行为不变（迭代 5 验收含批次 3 移交的链上下文过滤面板 Esc 首按竞态复测——新浮层入场动效不得影响 Esc 层序行为，§7.5）。

#### 1.9 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | 备份/C11 导出全程库只读；C10 导入纯新增（既有笔记零触碰）；C06 还原仅经 NoteService 正常写路径（用户显式动作 + 四重兜底）；C16/C18 纯渲染层零写文件 | T01 单测 fixtures hash 断言（备份前后库 `.md` 字节不变）；T02 单测（导入前后既有笔记 hash 不变）；T03 单测（导出零库内写）；隔离手工复核 `siyuan-sync.json` 不变 |
| 思源同步 | 推送/拉取/指纹引擎零触碰；还原后指纹变化按「本地改动」既有语义（无特殊处理）；导入新笔记无同步记录按「新增」语义（既有引擎口径） | T01 隔离手工：还原后隔离思源实例同步确认语义符合、无异常删除；单测：`siyuan-sync.json` 备份只读断言 |
| watcher / 索引 / MCP | watcher（仅 notes/+.trash/）与 `.kbmeta/` 不可见边界零改动；还原/导入写 `notes/` 走正常链天然实时刷新；还原安全快照落既有 `.kbmeta/history/`（HistoryService 独占写，经注入方法） | 既有测试不改且通过；隔离手工列表实时刷新走查 |
| 既有设置 | **零 config 段变更**（`AppConfig` 结构不动；`backupLastDir`/`importLastDir` 为 store 会话字段不落盘）；prefs.json 结构零变更 | 既有 config-store/prefs 测试不改且通过 |
| 既有快捷键与 Esc 层序 | 零新增快捷键组合；Esc 层序插入 backupDialog → importDialog 两层（advancedFilter 之后、焦点层之前），既有层相对序不变；**三处同步**（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 清单） | shortcuts.test 增量断言（新序表钉死）+ 既有断言不改且通过 |
| 批量域 | `BulkService`/`runSerial`/`VALID_OPERATIONS`/`BulkOperation` 零改动（备份/导入独立服务独立 IPC 域，口径参照不复用代码） | bulk 既有测试不改且通过 |
| 既有 token 与动效 | C18 token 只增不改（既有值红线）；过渡集体只追加 transform 项；结构豁免清单不动；reduced-motion 规则不动 | tokens.test 全断言零改动且通过；默认态像素对照（1.8.3） |
| 媒体管线 | `MediaService` 仅两枚白名单 const 增 export（零行为变化）；导入/还原媒体复制走既有公共方法 | media 既有测试不改且通过 + T02/T01 增量用例 |
| 测试基线 | v0.10.0 全量 888 例不回归；新增测试只增不改既有断言（fixtures/ipc-contract/shortcuts/export-naming/media-service 测试为增量扩展） | 每迭代 `npm test` 全量绿 |

#### 1.10 框架与库选型及理由

- **零新增依赖**（硬约束）：备份复制 = Node fs 流式 API（`createReadStream/createWriteStream/fsp`）手写 `streamCopy`；导入 YAML 宽限解析 = **gray-matter（既有依赖**——frontmatter.ts 已用）直接消费；HTML 导出 = 既有 react-markdown 9 插件栈 + **react-dom/server `renderToStaticMarkup`（react-dom ^18.3.1 既有依赖）**；动效 = 纯 CSS keyframes/transition（零 JS 动画库）；空态 = Unicode 字符图标（零图片/SVG 资源）。
- 图片字节：`kbmedia://` 协议通道 fetch（Electron 既有能力，零新增读 IPC）；base64 编码 = 浏览器 `btoa` + 分块（零依赖）。
- 落位理由：数据面新服务（BackupService/ImportService）进 `src/core/`（无 electron 依赖硬约定，ipc-contract 钉死，fixtures tmpdir 可单测）；HTML 组装纯函数进 `src/renderer/lib/`（headings/templates 先例——渲染管线在渲染层）；命名清洗复用 core `ExportNaming`（导出/导入/还原三处同源）；进度推送订阅沿 `onBulkProgress` preload 事件先例。
- 不复用 `BulkService` 域：批量域语义 =「对既有笔记的批量操作」（`BulkOperation` union），备份/导入为目录级/新建级任务——独立服务避免 union 扩容与语义耦合（PRD §5-13 明示口径参照不复用）。
- 不复用 `codec.parseFull` 做导入解析：严格 id 校验不适用于外部文件——gray-matter 宽限解析 + 字段级采纳（1.3-D2）。

#### 1.11 测试设计（vitest，逐迭代成表）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `core/__tests__/backup-service.test.ts`（新增，createTestEnv/fixtures 惯例） | 备份产物结构镜像（notes/media 相对路径）与字节一致；manifest 字段与计数/字节核对一致；排除清单断言（history//.trash/corrupt 不入产物；siyuan-sync/prefs/templates 入产物）；时间戳子目录命名与同名序号；取消 → 不写 manifest + 已完成部分保留 + 终态 cancelled；单文件失败（只读源模拟）计 issues 不中断；单任务锁互斥（备份中再发起拒绝）；还原门禁拒绝（无 manifest/坏 JSON/缺 notes/ 子目录 → valid:false 中文原因）；还原统计（覆盖/新增/媒体待复制计数正确）；还原逐篇 safety 快照生成（source=safety、history:'skip' 防双份）与 id 冲突走 update / 新 id 走 create（原 id/createdAt 保留）；媒体同名跳过缺失复制；坏 .md 跳过计 issues；mtime 冲突 ConflictError 中文透传不强覆；备份外笔记保留不删除；**零侵入断言**：备份前后库 `.md` 与 `siyuan-sync.json` 字节 hash 不变；P1 自检差异披露；还原取消保留已完成部分 |
| T01 `shared/__tests__/ipc-contract.test.ts`（增量） | backup 5 频道显式断言：线名钉死、handlers 委托 `ctx.services.backup.*`、`core/backup-service.ts` 不 import electron；`bulk:reveal` 复用不新增 |
| T01 `lib/__tests__/shortcuts.test.ts`（增量） | backupDialog 入层序断言（advancedFilter 后、焦点前）+ overlayOpen 名单含 backupDialogOpen；运行中锁定语义（Esc 不关） |
| T02 `core/__tests__/import-service.test.ts`（新增） | 扫描：.md 大小写（.MD/.Markdown 口径）、点号隐藏目录跳过（.git/.trash/.kbmeta/自定义隐藏目录）、子目录递归、相对路径字典序、insideVault 判定（Windows 大小写不敏感）、>500 警示、样本前 10、同名计数；解析：标题回退链四级（frontmatter/H1 含围栏排除/文件名主干清洗/「未命名笔记」兜底）、YAML 语法错误全文件作 body、字段级采纳（非法 type 回落 note、非法 tags 忽略、sanitizeTags 口径）、时间戳=导入时间；媒体本地化：三形态提取、按源目录相对解析（`./img/a.png`/`../assets/b.png`）、图片魔数落位与命名 `<newId>-<n>.<ext>`、视频音频白名单流式复制、缺失保留计数、未识别保留、外部 URL 不动、引用改写为 media/ 相对路径、取消保留已完成；执行：纯新增（既有笔记 hash 不变）、id 恒新 UUID、重复导入产生新副本、坏文件跳过不中断、单文件模式 |
| T02 `shared/__tests__/ipc-contract.test.ts` + `lib/__tests__/shortcuts.test.ts`（增量） | import 5 频道显式断言（含 pickFile filters 契约）；importDialog 入层序断言（backupDialog 后）+ overlayOpen 名单 |
| T03 `lib/__tests__/export-html.test.ts`（新增） | rewriteBodyForExport：图片语法/链接语法/HTML src 三形态改写（embed/link/placeholder/keep 四态）、外部 URL 原样、同目标多处改写、占位文本替换；toFileUrl：Windows 盘符/反斜杠归一/逐段编码/中文文件名；buildExportHtml：模板结构（doctype/lang/charset/title 转义）、meta 行（类型徽标/标签/更新时间）、内嵌样式表关键值断言（纸白画布/主色存在）、**零外链断言**（无 link/script/@import/url(http/http 图片 src——正文外部超链接保留）；extractExportMediaRefs：media/ 归一、外部排除、去重；图片大小护栏常量断言 |
| T03 `core/bulk/__tests__/export-naming.test.ts`（增量） | uniqueFileName 扩展名参数：缺省 .md 行为不变（既有断言不改且通过）、'.html' 序号 (2)/(3)、大小写不敏感 taken 比对 |
| T03 `shared/__tests__/ipc-contract.test.ts`（增量） | export:html 显式断言（载荷 {dir,noteId,title,html} → {fileName}） |
| T04 无新增测试文件（组件渲染为 DOM 交互、无 jsdom 基建——批次 3 §1.10 现状） | tokens.test 全断言继续通过（空态分区零字面量新增违规——S2 核对 .empty-state 全部 var() 引用）；组件以隔离手工覆盖为准 |
| T05 `styles/__tests__/tokens.test.ts` **零改动**（新 token 不入必备名单——C19 先例）；核对清单：分区外零 hex/rgba 字面量（keyframes 全 var() 引用）、既有值不改、豁免清单不动 | 以既有断言全过 + 隔离手工走查（1.8.3 四步）为准 |
| 既有回归（全批次） | note/media/history/bulk/siyuan/prefs/config-store/storage/template 全部测试、mcp、shortcuts/fuzzy/headings/preview-text/export-naming/wiki-links 等既有测试不改且通过；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/note-service.ts`（还原/导入复用既有 create/update 路径，零签名变更）、`src/core/history-service.ts`（经公共方法注入使用）、`src/core/prefs-service.ts`、`src/core/bulk/bulk-service.ts`（runSerial 口径参照不复用）、思源同步引擎/规划器/客户端/存储主体（语义零触碰）、MCP 工具主体、`src/renderer/lib/shortcuts.ts`（注册表本体零改动——本批零新增快捷键）、`src/renderer/styles/__tests__/tokens.test.ts`（零改动，1.8.1 定夺）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                       [修改][T01] BackupManifest / BackupRunResult / RestorePreview / RestoreResult / BackupProgressEvent / BackupRunContext
    │   │                                  [修改][T02] ImportScanResult / ImportScanItem / ImportRunResult / ImportProgressEvent / ImportRunContext
    │   │                                  [修改][T03] ExportHtmlPayload
    │   ├── constants.ts                   [修改][T01] BACKUP_MANIFEST_FILE / BACKUP_DIR_SUFFIX
    │   │                                  [修改][T02] IMPORT_SCAN_SAMPLE_MAX / IMPORT_WARN_FILE_MAX
    │   ├── ipc.ts                         [修改][T01] backup 5 频道 + KbApi（backupStart/backupCancel/backupRestorePreview/backupRestore/onBackupProgress）+ 载荷类型
    │   │                                  [修改][T02] import 5 频道 + KbApi（importScan/importRun/importCancel/importPickFile/onImportProgress）+ 载荷类型
    │   │                                  [修改][T03] export:html 频道 + KbApi.exportHtml + ExportHtmlPayload
    │   └── __tests__/
    │       └── ipc-contract.test.ts       [修改][T01][T02][T03] backup/import/export 频道显式断言（三次增量）
    ├── core/
    │   ├── backup-service.ts              [新增][T01] 备份/还原服务（streamCopy + runFilesSerial + manifest + 门禁 + 合并写回）
    │   ├── import-service.ts              [新增][T02] 导入服务（扫描/宽限解析/媒体本地化/串行执行）
    │   ├── media-service.ts               [修改][T02] VIDEO_EXTS / AUDIO_EXTS 增 export（两行纯增量）
    │   ├── bulk/export-naming.ts          [修改][T03] uniqueFileName 增可选 ext 参数（缺省 '.md' 零回归）
    │   ├── bulk/__tests__/export-naming.test.ts [修改][T03] .html 扩展参数用例（增量）
    │   └── __tests__/
    │       ├── fixtures.ts                [修改][T01] TestEnv 装配 backup（notes/history 注入）
    │       │                              [修改][T02] TestEnv 装配 import（notes/media/codec 注入）
    │       ├── backup-service.test.ts     [新增][T01]
    │       └── import-service.test.ts     [新增][T02]
    ├── main/
    │   └── ipc-handlers.ts                [修改][T01] bundle.backup 装配（appVersion 注入）+ backup 5 频道注册（progress 广播）
    │   │                                  [修改][T02] bundle.import 装配 + import 5 频道注册（pickFile 对话框）
    │   │                                  [修改][T03] export:html 注册（.html 名扫描 + unique + SafeFs 原子写）
    ├── preload/
    │   └── index.ts                       [修改][T01] backup 4 方法 + onBackupProgress 订阅
    │   │                                  [修改][T02] import 4 方法 + onImportProgress 订阅
    │   │                                  [修改][T03] exportHtml 方法
    └── renderer/
        ├── api/
        │   └── kb.ts                      [修改][T01] backup 4 包装 + onBackupProgress
        │   │                              [修改][T02] import 4 包装 + onImportProgress
        │   │                              [修改][T03] exportHtml 包装
        ├── state/
        │   └── store.ts                   [修改][T01] backupDialogOpen / backupLastDir（会话态）+ open/closeBackupDialog
        │   │                              [修改][T02] importDialogOpen / importLastDir（会话态）+ open/closeImportDialog
        │   │                              [修改][T03] exportCurrentHtml 动作（守卫/目录选择/exportLastDir 回写/组装/落盘/状态栏）
        ├── App.tsx                        [修改][T01] overlayOpen 名单 + backupDialogOpen、BackupDialog 挂载
        │   │                              [修改][T02] overlayOpen 名单 + importDialogOpen、ImportDialog 挂载
        ├── lib/
        │   ├── export-html.ts             [新增][T03] HTML 组装纯函数（rewrite/toFileUrl/buildExportHtml/extract + 护栏常量）
        │   ├── commands.ts                [修改][T01] data.backup「备份与恢复」
        │   │                              [修改][T02] data.import「导入 Markdown」
        │   │                              [修改][T03] note.exportHtml（P1）
        │   ├── shortcut-table.ts          [修改][T01] closeTopLayer 插入 backupDialog 层 + 头注序表 + overlay.close label
        │   │                              [修改][T02] closeTopLayer 插入 importDialog 层 + 头注序表 + label 更新
        │   └── __tests__/
        │       ├── export-html.test.ts    [新增][T03]
        │       └── shortcuts.test.ts      [修改][T01][T02] Esc 新层序断言（两次增量）
        └── components/
            ├── BackupDialog.tsx           [新增][T01] 备份与恢复对话框（两路径 + 进度/取消 + 结果卡 + 任务锁）
            ├── ImportDialog.tsx           [新增][T02] 导入对话框（两路径 + 预览确认 + 警示 + 结果清单）
            ├── ViewerEditor.tsx           [修改][T03] viewer-actions「⇗ 导出」按钮 + exportCurrentHtml 接线
            │   │                          [修改][T04] ⑦ 阅读区未选择空态接 EmptyState
            ├── ItemList.tsx               [修改][T04] ①②③④ 四处空态接 EmptyState（加载态轻文本保留）
            ├── HistoryPanel.tsx           [修改][T04] ⑤ 历史空态接 EmptyState
            ├── TemplateDialog.tsx         [修改][T04] ⑥ 自定义模板空态接 EmptyState
            ├── Sidebar.tsx                [修改][T04] P1 侧栏「暂无标签」统一形态
            ├── CommandPalette.tsx         [修改][T04] P1 命令面板空态统一形态
            ├── FilterPanel.tsx            [修改][T04] P1 过滤面板「暂无标签」统一形态
            ├── EmptyState.tsx             [新增][T04] 统一空态组件（icon/title/description/actions/className 契约）
            └── SettingsDialog.tsx         [修改][T01] P1 存储体检分区「立即备份」入口
        └── styles/
            └── global.css                 [修改][T01] BackupDialog 样式（复用 modal 家族，增量块）
            │                              [修改][T02] ImportDialog 样式（同上）
            │                              [修改][T04] 空态统一分区（.empty-state 族，全 token）
            │                              [修改][T05] token 分区动效增补 4 枚 + 3 keyframes + 六项微交互（1.8.2 落点）
```

合计（去重）：**新增 9 个文件**（2 个 core 服务 + 1 个 lib 纯函数模块 + 2 个对话框组件 + 1 个 EmptyState 组件 + 3 个测试文件）、**修改 25 个文件**（跨迭代文件按各迭代分别计入 §7 任务行，任务行文件数合计 59 大于去重值）。零新增依赖；新增 IPC 频道 11 枚（backup 5 + import 5 + export 1）。

---

### 3. 数据结构与接口

> 完整类图见同目录 `class-diagram.mermaid`（内容与本节内嵌图一致）。`«模块»` 表示纯函数模块（无实例状态），`«组件»` 表示 React 组件。

```mermaid
classDiagram
    direction LR

    %% ========== C06 备份与还原（T01） ==========
    class BackupManifest {
        +number version
        +string createdAt
        +string appVersion
        +string vaultName
        +number noteCount
        +number mediaCount
        +number bytes
        +number durationMs
        +number failCount
        +Array issues
    }
    class BackupRunResult {
        +string targetDir
        +boolean cancelled
        +BackupManifest manifest
        +number doneCount
        +number totalCount
        +number bytesCopied
        +Array issues
        +object selfCheck
    }
    class RestorePreview {
        +boolean valid
        +string reason
        +string backupCreatedAt
        +number overwriteCount
        +number newCount
        +number mediaTotal
        +number mediaToCopy
    }
    class RestoreResult {
        +boolean cancelled
        +number updatedCount
        +number createdCount
        +number mediaCopied
        +number mediaSkipped
        +Array issues
    }
    class BackupService {
        -string kbRoot
        -NoteService notes
        -HistoryService history
        -AbortController controller
        -boolean busy
        +start(payload, ctx) Promise~BackupRunResult~
        +restorePreview(dir) Promise~RestorePreview~
        +restore(payload, ctx) Promise~RestoreResult~
        +cancel() void
        -runFilesSerial(items, ctx, step) Promise
        -streamCopy(src, dest, signal) Promise~number~
    }
    class BackupDialog {
        <<组件>>
        +dir string
        +phase idle|running|done
        +preview RestorePreview
    }

    %% ========== C10 导入（T02） ==========
    class ImportScanResult {
        +string dir
        +boolean insideVault
        +number fileCount
        +ImportScanItem[] samples
        +number mediaRefCount
        +number duplicateTitleCount
        +boolean tooManyFiles
    }
    class ImportRunResult {
        +boolean cancelled
        +number createdCount
        +number failedCount
        +number mediaCopied
        +number mediaMissing
        +Array issues
    }
    class ImportService {
        -string kbRoot
        -NoteService notes
        -MediaService media
        -FrontmatterCodec codec
        -AbortController controller
        +scan(dir) Promise~ImportScanResult~
        +run(payload, ctx) Promise~ImportRunResult~
        +cancel() void
        -extractFirstH1(body) string
        -localizeMedia(body, noteRel, srcFile, ctx) Promise
    }
    class ImportDialog {
        <<组件>>
        +scan ImportScanResult
        +phase idle|preview|running|done
    }

    %% ========== C11 HTML 导出（T03） ==========
    class ExportHtmlModule {
        <<模块 lib/export-html.ts>>
        +rewriteBodyForExport(body, resolve) string
        +toFileUrl(kbRoot, mediaRel) string
        +buildExportHtml(input) string
        +extractExportMediaRefs(body) string[]
        +EXPORT_HTML_IMAGE_MAX_BYTES number
    }
    class ExportMediaAction {
        <<type>>
        embed dataUri | link url | placeholder text | keep
    }
    class ExportNamingX {
        <<core/bulk/export-naming.ts 扩展>>
        +uniqueFileName(stem, taken, ext='.md') string
    }

    %% ========== C16 空态（T04） ==========
    class EmptyState {
        <<组件>>
        +string icon
        +string title
        +string description
        +ReactNode actions
        +string className
    }

    %% ========== store 增量 ==========
    class AppStateSlice4 {
        <<store.ts 增量字段>>
        +boolean backupDialogOpen
        +string backupLastDir
        +boolean importDialogOpen
        +string importLastDir
    }

    BackupService o-- BackupManifest : 成功完成才写
    BackupService ..> BackupRunResult : start 产出
    BackupService ..> RestorePreview : restorePreview 产出
    BackupService ..> RestoreResult : restore 产出
    BackupService ..> NoteService : update/create（history:'skip'）
    BackupService ..> HistoryService : create(noteId,'safety')
    BackupDialog ..> RestorePreview : 预览确认
    ImportService ..> ImportScanResult : scan 产出
    ImportService ..> ImportRunResult : run 产出
    ImportService ..> MediaService : saveImage/saveVideoByCopy/saveAudioByCopy
    ImportService ..> NoteService : create（id 恒新 UUID）
    ImportDialog ..> ImportScanResult : 预览面板
    ExportHtmlModule ..> ExportMediaAction : resolver 四态
    ExportNamingX ..> ExportHtmlModule : 命名同源（.html 扩展参数）
    AppStateSlice4 ..> BackupDialog : backupDialogOpen/backupLastDir
    AppStateSlice4 ..> ImportDialog : importDialogOpen/importLastDir
```

关键接口补充说明：

- `BackupService` 构造 `(kbRoot, { notes, history, appVersion? })`——还原需经 NoteService/HistoryService 公共写路径（注入依赖倒置，IndexWriter/HistoryService 装配同款惯例）；备份路径对库只读（deps 仅还原消费）。单任务锁 `busy`（备份/还原互斥）。
- `NoteService`/`HistoryService`/`MediaService` 本体零签名变更（还原/导入全部复用既有公共方法：`create/update/readWithMtime`、`create(noteId,'safety')`、`saveImage/saveVideoByCopy/saveAudioByCopy`）；`MediaService` 仅两枚白名单 const 增 `export`。
- `ImportService` 的宽限解析不经过 `FrontmatterCodec.parseFull`（严格 id 校验不适用外部文件）——直接消费 gray-matter（既有依赖）+ `codec.sanitizeTags/buildMeta` 复用清洗与补全口径。
- `ExportNaming.uniqueFileName(stem, taken, ext = '.md')`——扩展名参数只增（缺省零回归），导出域既有调用方零改动。
- `AppState` 增量字段全部沿用既有惯例：布尔浮层字段、会话态字符串字段（`exportLastDir` 先例注释登记，不落盘）；进度/终态为对话框组件本地态（`onBackupProgress`/`onImportProgress` effect 订阅，不入全局 store——瞬态 UI 态惯例）。

---

### 4. 程序调用流程

> 主干时序（C06 备份 → C06 还原 → C10 导入 → C11 导出 → C16/C18 渲染层收尾）见同目录 `sequence-diagram.mermaid`。以下给出各特性关键序列要点。

**流程一：C06 一键备份（目录选择 → 流式复制 → manifest 锚）**

1. 命令面板 `data.backup`（或设置页 P1 入口）→ `backupDialogOpen: true` → BackupDialog 挂载（Esc 层序 backupDialog 层生效）。
2. 【选择…】→ `kb.chooseDir({ title: '选择备份目录', defaultPath: backupLastDir })` → 选定回写 `backupLastDir`（会话态）。
3. 【开始备份】→ `kb.backupStart({ dir })` → handlers 构造 ctx（AbortController + onProgress → `backup:progress` 广播）→ `BackupService.start`：白名单枚举（notes → media → .kbmeta 三资产，滤 history/.trash/corrupt）→ total → 私有串行驱动逐文件 `streamCopy`（取消逐条检查、失败计 issues 不中断、进度推送）→ 未取消 → 汇总计数/字节/耗时 → 原子写 `backup-manifest.json` → P1 自检重扫比对 → 终态推送（result 携带）。
4. 结果卡：篇数/媒体数/字节/耗时/目录 +【打开目录】(`bulk:reveal` → `shell.openPath`) +【完成】；取消终态明示「不完整、无 manifest」。
5. **零侵入断言**：全程库只读——备份前后库内 `.md` 字节 hash 不变、`siyuan-sync.json` 不变、watcher 不触发。

**流程二：C06 从备份恢复（P1 全链，四重兜底）**

1. BackupDialog「从备份恢复…」→ `kb.chooseDir`（defaultPath = backupLastDir）→ `kb.backupRestorePreview({ dir })`：manifest 门禁（存在/可解析/字段齐）+ `notes/` 子目录存在 → 否 `{ valid:false, reason:'该目录不是有效的备份' }`；是 → id 集合 diff + media 枚举 → 统计预览行（将覆盖 N / 新增 M / 媒体待复制 K）。
2. 【开始恢复】→ `window.confirm`（文案逐项明示：安全快照可回退 / 不删除备份外笔记 / 媒体同名跳过 / 同步视为本地改动 / 配置不恢复）→ 取消不执行。
3. `kb.backupRestore({ dir })` → 串行逐篇：codec 解析（坏文件跳过计 issues）→ id 存在 → `history.create(noteId,'safety')` → `readWithMtime` → `notes.update(patch, mtime, { history:'skip' })`（ConflictError 中文透传不强覆）；id 不存在 → `notes.create` 保留原 id/createdAt → 媒体段：同名跳过 / 缺失 `streamCopy`（可取消）。
4. watcher 实时刷新（写 `notes/` 天然联动）→ 终态结果（更新/新增/媒体/跳过/issues）；还原内容指纹变化 → 下次同步按「本地改动」既有语义。

**流程三：C10 文件夹导入（扫描 → 预览确认 → 纯新增执行）**

1. 命令面板 `data.import`（或 T04 空态按钮同动作）→ ImportDialog → 【选择文件夹…】→ `kb.chooseDir({ title: '选择导入文件夹', defaultPath: importLastDir })` → `kb.importScan({ dir })`：递归枚举（跳隐藏目录）+ 宽限解析统计（样本前 10 / 媒体引用 / 同名计数 / >500 / insideVault 警示）。
2. 预览确认面板 →【开始导入】→ `kb.importRun({ dir })` → 串行逐文件：读文件 → 宽限解析 → 标题四级回退链 → `buildMeta`（id 恒新 UUID、时间戳=导入时间）→ 媒体本地化（三形态解析源目录 → MediaService 落位 `<newId>-<n>.<ext>` → 引用改写；缺失计数）→ `notes.create`（纯新增，既有笔记零触碰）。
3. 进度推送「导入中 n/N」+ 取消保留已完成；终态结果清单（新增 N / 失败 M 逐条 / 缺失媒体 / 同名提示）+【完成】；watcher 实时刷新列表出现新笔记。
4. 单文件路径：`import:pickFile` → 直接 `importRun({ file })` → 状态栏轻提示终态。

**流程四：C11 单篇 HTML 导出（渲染层组装 → 主进程原子落盘）**

1. 阅读区「⇗ 导出」→ `exportCurrentHtml()`：守卫（selected 非 null 且非编辑态）→ `kb.chooseDir({ title: '选择导出目录', defaultPath: exportLastDir })` → 回写 `exportLastDir`。
2. 组装：`extractExportMediaRefs(body)` → 逐引用分类（图片 → `fetch(toMediaUrl(ref))` 字节 + 8MB 护栏 + 分块 base64 data URI；音视频 → `toFileUrl(config.kbRoot, ref)`；缺失/过大 → 占位；外部 → keep）→ `rewriteBodyForExport` → ReactMarkdown（既有插件栈）+ `renderToStaticMarkup` → 片段注入 `buildExportHtml`（标题/meta 行/内嵌浅色样式表，转义）。
3. `kb.exportHtml({ dir, noteId, title, html })` → handler：`sanitizeFileStem` → `.html` 名扫描 taken → `uniqueFileName(stem, taken, '.html')` → `SafeFs.atomicWrite` → 返回 fileName。
4. 状态栏「已导出 <文件名>」+ 发生项提示（视频/音频未内嵌已转本地链接 / N 个媒体未内嵌）；全程库只读零库内写文件。

**流程五：C16 空态与 C18 动效（纯渲染层收尾）**

1. 空态：列表/搜索/过滤/回收站/历史/模板/阅读区七处条件渲染分支改挂 `<EmptyState icon title description actions?>`；【导入 Markdown】按钮 → `openImportDialog()`（T02 动作）；加载态分支原样轻文本。
2. 动效：模态挂载 → `.modal-mask`/`.modal` keyframes 入场（BackupDialog/ImportDialog 天然覆盖）；面板/卡片/chip 挂载入场；`:active` 按压缩放；全部 `both` 终态化 + reduced-motion 全局归零 + 默认态静态值与 v0.10.0 像素一致。

---

### 5. Anything UNCLEAR（含所做假设）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明。

1. **备份取消粒度 = 逐文件**：文件间检查取消信号，单文件复制中途不中断（与 runSerial 同口径）；还原媒体段的大文件走可中断流式（`streamCopy` 支持）。**假设**：个人库单文件体量下可接受；若要求备份全程可即时中断，`streamCopy` 加信号监听一处改定。
2. **单文件失败仍写 manifest**：manifest 记录 failCount/issues（忠实副本语义——失败如实披露），仅取消/任务级失败不写。**假设**：PRD「取消或失败不写 manifest」的「失败」读作任务级失败；若主理人读作「任何失败即无身份」，start 终态一处分支改定（不写 manifest）。
3. **`extractFirstH1` 口径重复**：headings.ts 在渲染层，core 不跨层 import——ImportService 内实现同款围栏感知 H1 扫描（口径登记 §8 + 单测钉死）。**假设**：可接受（正则族镜像在代码库有 ExportNaming/siyuan-convert 双先例）；若要求单一来源，可下沉 headings 提取至 shared（跨层重构，本批不做）。
4. **HTML `<video>/<audio>` src 形态的音视频处理**：替换为 file:// URL 保留标签（浏览器本地播放尝试）；markdown 形态音视频引用降级为可点击链接。PRD 只定「file:// 绝对路径可点击链接」。**假设**：两形态分别处理为最贴近口径；若要求一律纯链接（弃播放器），rewrite 一处改定。
5. **`fetch(kbmedia://)` 渲染层可行性**：协议经 `protocol.handle` 注册、`<img src>` 既有可用；fetch 同一处理器应可消费（Range 支持）。**假设**：S4 实施首验；若 fetch 受限，回退方案 = 新增主进程读字节 IPC（PRD 预留「必要时新增读 IPC」），行为以 data URI 内嵌口径不变。
6. **同名披露计数口径**：`duplicateTitleCount` = 导入文件解析标题 ∩ 当前库标题集合（信息性）。**假设**：标题精确匹配（不清洗不归一）；若要求模糊口径属增强（观察）。
7. **模板 CSS token 快照的手工同步义务**：导出模板取值为浅色 token 快照，token 日后调整需手工同步 `export-html.ts`（登记 §8）。**假设**：可接受（导出产物「不随应用主题」本就是 PRD 口径）；若要求自动同步，需运行时读 token 方案（暗色污染问题需另解，见 1.3-D3）。
8. **`import:pickFile` 通道独立命名**：不复用 `media:pickVideo`（标题/过滤语义不同）。**假设**：`<域>:<动作>` 惯例下 import 域自洽；若主理人偏好通用 `dialog:chooseFile` 扩展形态，改名成本一行。
9. **还原时 history 未注入的处置**：装配保证注入；若 null 则逐篇 fail「无法保证可回退，已跳过」（安全快照是还原前置条件，不静默降级——批次 3 UNCLEAR-5 同款严格口径）。**假设**：严格口径；若要求无快照也还原（该篇不可回退），一处降级。
10. **空态图标字符选型**（🗒🔍🧹🗑⟲📋📖）：零资源原则下的视觉裁量。**假设**：S4 实施可在同族字符内微调（批次 3 UNCLEAR-14 先例）。
11. **`data.backup`/`data.import` 动作 id 命名**：既有 id 为动词域点分（note./view./prefs./app./siyuan./adv.）；本批引入 `data.` 前缀域。**假设**：符合点分惯例；若偏好 `backup.open`/`import.open` 形态，commands.ts 两处改定（不影响行为）。
12. **C18 ③⑥ 按压 scale 共用一枚 token（0.98）**：行与按钮按压幅度一致（克制从简）。**假设**：可接受；若需分设，增一枚 token 即可（分区内只增）。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- node:fs / node:path / node:crypto：BackupService/ImportService 目录遍历、流式复制、randomUUID（经既有惯例）
- gray-matter（既有依赖，frontmatter.ts 已用）：导入宽限 YAML 解析（不新增解析库）
- react-dom/server renderToStaticMarkup（react-dom ^18.3.1 既有依赖）：HTML 导出静态渲染
- react-markdown 9 + remark-gfm + rehype-raw + 既有插件栈：导出正文片段渲染
- Electron 33 既有通道：ipcMain.handle / ipcRenderer.invoke / webContents.send / dialog.showOpenDialog /
  shell.openPath（bulk:reveal 复用）/ kbmedia:// 协议（图片字节 fetch）
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- vitest：全量测试（node 环境默认收集 src/**/*.test.ts）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写/零依赖替代方案（零依赖原则）：
- 备份/还原/导入串行编排：私有 runFilesSerial/streamCopy（参照 runSerial 口径不复用代码，1.3-D1）
- 媒体引用三形态提取改写：正则族镜像 ExportNaming 约定（export-html.ts / import-service.ts 各一份，口径登记 §8）
- base64 编码：btoa + 8KB 分块（浏览器原生，不引编码库）
- 动效：纯 CSS keyframes/transition（不引动画库；JS 动效零引入）
- 空态图标：Unicode 字符（不引图标库/图片/SVG 资源）
- PDF 导出/zip 压缩/定期备份调度：范围外（观察池，零依赖排除）
```

### 7. 任务列表（按依赖排序，共 5 个 = 5 个迭代 = 5 次提交）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority |
|---------|------|:--:|:--:|--------------|----------|
| T01 | C06 备份与还原：BackupService（备份主链路 + manifest 锚 + P1 还原全链）+ IPC 5 频道 + BackupDialog + 命令动作 + Esc 层序 + P1 存储体检入口 | 1 | 18 | 无 | P0 |
| T02 | C10 导入生态：ImportService（扫描/宽限解析/媒体本地化/纯新增执行）+ IPC 5 频道 + ImportDialog + 预览确认 + 命令动作 + Esc 层序 | 2 | 18 | 无 | P0 |
| T03 | C11 单篇 HTML 导出：export-html 纯函数 + renderToStaticMarkup 管线 + uniqueFileName 扩展 + export:html IPC + 导出按钮 + 状态栏（P1 打开目录/类型感知/命令动作） | 3 | 13 | 无 | P0 |
| T04 | C16 空状态设计：EmptyState 组件 + 空态统一分区样式 + 7 处接入（文案定稿）+ 行动按钮接线（P1 三处统一） | 4 | 9 | T02 | P0 |
| T05 | C18 动效微交互：token 分区增补 4 枚 + 3 keyframes + 六项微交互 CSS 落点 + 默认态零回归走查 | 5 | 1 | 无 | P0 |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入，合计与 §2 去重总数有交叉，以清单为准）。仅 **T04 硬依赖 T02**（空态【导入 Markdown】按钮接线复用 `data.import` 动作与 ImportDialog——PRD 明示施工顺序 C10 在前保证动作可用）；T01/T02 共享 shortcut-table/commands/App.tsx 追加面、T01–T04 共享 global.css 追加面、T03 与 T02 共享 viewer-actions/store 追加面——均为纯追加式共存，提交顺序串行即无冲突。每任务文件数 T01–T04 均 ≥3；**T05 为单文件 CSS 任务（豁免说明）**：动效经既有类名落地、组件零改动正是设计目标（1.8.2），迭代=任务映射下粒度规则让位于零侵入目标（批次 1 T01 两文件先例同款豁免口径）。无「项目基础设施」任务——零新增依赖、零配置变更，本批不存在基础设施面（批次 1/2/3 先例同款：T01 即特性任务）。

**T01 · C06 一键全库备份与还原（迭代 1）**

- 新增：`src/core/backup-service.ts`、`src/core/__tests__/backup-service.test.ts`、`src/renderer/components/BackupDialog.tsx`
- 修改：`src/shared/types.ts`（备份/还原契约类型）、`src/shared/ipc.ts`（backup 5 频道 + KbApi + 载荷）、`src/shared/constants.ts`（BACKUP_MANIFEST_FILE/BACKUP_DIR_SUFFIX）、`src/main/ipc-handlers.ts`（bundle.backup 装配 + 5 频道注册 + progress 广播）、`src/preload/index.ts`（4 方法 + 订阅）、`src/renderer/api/kb.ts`（包装）、`src/renderer/state/store.ts`（backupDialogOpen/backupLastDir + 动作）、`src/renderer/lib/commands.ts`（data.backup）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer 插入 backupDialog + 头注序表 + label）、`src/renderer/App.tsx`（overlayOpen + 挂载）、`src/core/__tests__/fixtures.ts`（装配 backup）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/renderer/lib/__tests__/shortcuts.test.ts`（层序断言）、`src/renderer/styles/global.css`（对话框增量块）、`src/renderer/components/SettingsDialog.tsx`（P1 存储体检「立即备份」入口）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；backup-service 单测覆盖 1.11 表 T01 行全部用例（产物结构/manifest 核对/排除清单/取消不写 manifest/失败披露/单任务锁/还原门禁/统计/安全快照/update-create 分路/媒体同名跳过/坏文件跳过/mtime 冲突/不删除断言/零侵入 hash 断言/P1 自检）；ipc-contract 显式断言通过；shortcuts 层序断言更新（**三处同步达成**：头注序表 + closeTopLayer + overlayOpen）；
  2. **零侵入验收**：备份全程库只读——备份前后库内全部 `.md` 字节 hash 不变、`siyuan-sync.json` 不变、watcher 不触发（单测 fixtures 钉死 + 隔离手工复核）；库内零新增目录（产物全在外部目录）；
  3. 隔离手工（提交说明列明）：一键备份 → manifest 篇数/字节与库核对一致 → 打开目录抽查文件字节一致；取消 → 结果明示不完整且无 manifest；**还原全链（P1）**：预览统计正确 → 确认框文案逐项明示 → 还原后历史面板逐篇安全快照可回退 → 列表实时刷新 → 备份未包含的库内笔记完好保留 → 媒体同名不覆盖；**隔离思源实例上还原后发起同步**，确认「恢复内容按本地改动处理」语义符合预期、无异常删除（本批唯一大规模写库特性，全链覆盖）；
  4. 任务锁走查：运行中 Esc/遮罩不关对话框；【取消】生效且已完成部分保留；还原中再发起备份被拒（中文）；
  5. P1：存储体检「立即备份」入口打开对话框；自检差异披露正确。

**T02 · C10 导入生态（迭代 2）**

- 新增：`src/core/import-service.ts`、`src/core/__tests__/import-service.test.ts`、`src/renderer/components/ImportDialog.tsx`
- 修改：`src/core/media-service.ts`（VIDEO_EXTS/AUDIO_EXTS 增 export 两行）、`src/shared/types.ts`（导入契约类型）、`src/shared/ipc.ts`（import 5 频道 + KbApi + 载荷）、`src/shared/constants.ts`（IMPORT_SCAN_SAMPLE_MAX/IMPORT_WARN_FILE_MAX）、`src/main/ipc-handlers.ts`（bundle.import + 5 频道 + pickFile 对话框）、`src/preload/index.ts`（4 方法 + 订阅）、`src/renderer/api/kb.ts`（包装）、`src/renderer/state/store.ts`（importDialogOpen/importLastDir + 动作）、`src/renderer/lib/commands.ts`（data.import）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer 插入 importDialog + 头注序表 + label）、`src/renderer/App.tsx`（overlayOpen + 挂载）、`src/core/__tests__/fixtures.ts`（装配 import）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/renderer/lib/__tests__/shortcuts.test.ts`（层序断言）、`src/renderer/styles/global.css`（对话框增量块）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；import-service 单测覆盖 1.11 表 T02 行全部用例（扫描排除/回退链四级/宽限解析/媒体本地化全形态/纯新增/取消/issues）；ipc-contract 显式断言（含 pickFile filters）；shortcuts 层序断言更新（**三处同步达成**）；
  2. **零侵入验收**：导入前后既有笔记字节 hash 不变（单测钉死）；源文件夹只读；媒体复制不动源文件；库内零新增目录（只向既有 notes/、media/ 增写）；
  3. 隔离手工（提交说明列明）：含子目录/图片引用/无 front-matter/坏 front-matter/隐藏目录（.git/.trash）样本文件夹 → 预览确认清单数字与样本正确、库内目录警示出现、>500 警示按需；导入后列表实时出现新笔记、标题回退链逐类正确、图片在库内渲染正常（media/ 落位）、外部 URL 原样、缺失媒体计数披露；重复导入同文件夹产生新副本（纯新增断言）；单文件导入直接执行 + 状态栏提示；取消后已完成笔记保留、失败项原因逐条简体中文；
  4. 走查：ImportDialog 复用 modal 家族与 token；命令面板动作 label/keywords 简体中文惯例；导入笔记下次思源推送按「新增」语义（隔离实例抽查，零特殊处理确认）。

**T03 · C11 单篇导出增强（迭代 3）**

- 新增：`src/renderer/lib/export-html.ts`、`src/renderer/lib/__tests__/export-html.test.ts`
- 修改：`src/core/bulk/export-naming.ts`（uniqueFileName 增 ext 参数）、`src/core/bulk/__tests__/export-naming.test.ts`（增量）、`src/shared/ipc.ts`（export:html + KbApi + 载荷）、`src/shared/types.ts`（ExportHtmlPayload）、`src/main/ipc-handlers.ts`（export:html 注册）、`src/preload/index.ts`（exportHtml）、`src/renderer/api/kb.ts`（包装）、`src/renderer/state/store.ts`（exportCurrentHtml 动作）、`src/renderer/components/ViewerEditor.tsx`（「⇗ 导出」按钮 + 接线）、`src/renderer/lib/commands.ts`（P1 note.exportHtml）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；export-html 单测覆盖 1.11 表 T03 行全部用例（三形态改写四态/toFileUrl/模板结构与转义/零外链断言/大小护栏常量）；export-naming 增量用例（缺省 .md 零回归 + .html 序号）；ipc-contract 显式断言；
  2. 隔离手工（提交说明列明）：含图片/视频/音频/缺失媒体/过大图片引用的笔记导出 → 浏览器离线打开：图片显示（内嵌）、过大图片占位文案正确、视频音频可点击（本地链接）、缺失媒体占位文案正确、零外链请求（DevTools Network 断言）；深色模式下导出产物仍为浅色纸白；导出前后库内笔记 hash 不变、零库内写文件；连续导出同名两次 → 序号 (2) 正确；状态栏终态提示（含未内嵌计数）；
  3. P1 走查：link 类型笔记导出 meta 行突出 URL 与摘要；【打开目录】生效；命令面板动作 when 守卫正确（无选中/编辑态不触发）。

**T04 · C16 空状态设计（迭代 4）**

- 新增：`src/renderer/components/EmptyState.tsx`
- 修改：`src/renderer/components/ItemList.tsx`（①②③④ 四处）、`src/renderer/components/ViewerEditor.tsx`（⑦）、`src/renderer/components/HistoryPanel.tsx`（⑤）、`src/renderer/components/TemplateDialog.tsx`（⑥）、`src/renderer/components/Sidebar.tsx`（P1）、`src/renderer/components/CommandPalette.tsx`（P1）、`src/renderer/components/FilterPanel.tsx`（P1）、`src/renderer/styles/global.css`（空态统一分区，全 token）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿（tokens.test 全断言继续通过——空态分区零字面量新增违规）；组件渲染为 DOM 交互、无 jsdom 基建——以隔离手工覆盖为准（批次 3 §1.10 现状口径）；
  2. 隔离手工（提交说明列明）：空库首启 → ① 列表空态文案 + 两行动按钮（新建可用、导入打开 ImportDialog——T02 动作接线验证）；搜索无结果 → ② 清除搜索生效；过滤无结果 → ③ 清除全部过滤生效；④ 回收站空/⑤ 历史空/⑥ 模板空/⑦ 阅读区未选择逐处走查（文案与定稿逐字一致）；加载态（加载中…/正在初始化…）仍为轻文本；深色模式下全部空态对比度正常、无亮色残留；行动按钮与既有动作行为一致（零回归）；
  3. 走查：7 处布局槽位不变（纯形态升级）；空态零文件写入零 IPC（DevTools 断言）；P1 三处（侧栏标签/命令面板/过滤面板）统一形态且无行动按钮。

**T05 · C18 动效微交互（迭代 5）**

- 修改：`src/renderer/styles/global.css`（token 分区增补 4 枚动效 token + 3 组 keyframes + 1.8.2 表六项落点）——**单文件任务**（豁免说明见任务表注）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；**tokens.test 零改动且全断言通过**（分区外零 hex/rgba 字面量——keyframes 全 var() 引用；既有值不改；`progress-slide`/`sync-pulse` 豁免清单钉死项不动）；
  2. 隔离手工（提交说明列明）：逐特性走查——①模态/浮层入场（含本批 BackupDialog/ImportDialog）②右侧面板入场 ③列表行按压 ④hover 卡/下挂卡入场 ⑤过滤 chip 淡入 ⑥按钮态核对——轻盈一致（150–250ms 档，宁可轻不可闹）；DevTools 渲染面板确认只动 transform/opacity（无布局抖动）；**系统开启「减少动态效果」后全部动效瞬时归零**；深色模式下动效观感正常；
  3. **默认态零回归（批次 2 像素对照模式）**：v0.10.0 基线截图与本批默认态全视图截图逐张对照一致；
  4. 行为不变走查：Esc 层序/焦点模式/批量进度条（width 过渡豁免）/同步脉冲不变；**批次 3 §7.5 移交复测：链上下文过滤面板 Esc 首按竞态**（新浮层入场动效不得影响 Esc 层序行为）；
  5. P1：动效取值经隔离手工走查定稿；命令面板结果行选中态过渡核对。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/core/backup-service.ts 与 import-service.ts 不得 import electron（ipc-contract 显式断言钉死，
  prefs/history 先例同款）；NoteService/MediaService/HistoryService 经构造注入（依赖倒置惯例）
- 数据写路径一律经 NoteService/MediaService/HistoryService 既有公共方法，零新写路径纪律
  （批次 3 T03 同款）；还原安全快照经 history.create(noteId,'safety') 注入方法写入，不直接触碰目录
- src/renderer/lib/export-html.ts 纯函数模块：零 DOM、零 store、零 electron（node 可单测）；
  渲染接线（fetch/kbmedia、renderToStaticMarkup 调用）在 store 动作与组件层
- Electron 能力只出现在 main 层（对话框/原子写/shell.openPath/协议）；preload 只做白名单转发

串行编排口径（备份/还原/导入三链一致，参照 runSerial 不复用代码）
- 取消逐条检查（AbortController 信号；取消即停、已完成部分保留、终态 cancelled 如实报告）
- 单条失败计 issues（简体中文原因）不中断；进度推送 n/N + 当前条目 + 字节（备份域附 bytesCopied）
- 单任务锁：BackupService 备份与还原互斥；ImportService 自身互斥；占用中发起 → ValidationError 中文
- 终态经各自 progress 频道推送（bulk:progress 广播口径同款：webContents.send 所有窗口）

备份与还原（C06）
- 备份白名单（OQ2 裁定）：notes/ 整树 + media/ 整树（含孤儿媒体）+ siyuan-sync.json + prefs.json +
  templates/；排除 .kbmeta/history/、.trash/、userData config.json（含思源 Token）、*.corrupt-* 现场
- 产物 = <用户目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]/；manifest 成功完成（未取消）才写，
  单文件失败计 failCount/issues 仍写（如实披露）；P1 自检重扫比对仅披露不修正
- 还原四重兜底：manifest 门禁 + 确认框明示 + 逐篇 safety 快照（history:'skip' 防双份）+ mtime 乐观锁
  （ConflictError 中文透传不强覆）；永不删除（备份外笔记保留）；媒体同名跳过缺失复制；
  只触碰 notes/ 与 media/（prefs/同步记录/模板不恢复）；id 已存在走 update、不存在走 create 保留原 id/createdAt
- 备份全程库只读（hash 不变/watcher 不触发/同步指纹不变）；还原后指纹变化按「本地改动」既有语义

导入（C10）
- 纯新增零合并：id 恒新 UUID（buildMeta 生成）、同名同内容照样新建、同名仅信息性披露、时间戳=导入时间
- 宽限解析：gray-matter 直接消费（不走 codec.parseFull 严格 id 校验）；YAML 错误全文件作 body（永不丢内容）；
  字段级采纳（type 非法回落 note、tags 经 sanitizeTags、非法字段忽略）
- 标题回退链：frontmatter.title → 首个 H1（extractFirstH1 围栏感知，口径镜像 headings.ts——
  core 不跨层渲染层，重复登记此处并单测钉死）→ 文件名主干（ExportNaming.sanitizeFileStem 清洗）→ 「未命名笔记」
- 媒体本地化 = 导出媒体复制的逆操作：三形态提取（正则族镜像 ExportNaming 约定，不限 media/ 前缀）按源目录
  解析；识别与落盘委托 MediaService 单一事实源（saveImage 魔数/saveVideoByCopy/saveAudioByCopy 白名单——
  VIDEO_EXTS/AUDIO_EXTS 已增 export）；缺失保留引用计数；外部 URL 原样；改写为库根相对 media/ 路径
- 扫描跳过点号开头隐藏目录；文件夹一律预览确认（insideVault 警示不拦截）；单文件直接执行

HTML 导出（C11）
- 渲染管线 = 渲染层组装：正文预处理（媒体替换映射）→ ReactMarkdown 既有插件栈 → renderToStaticMarkup →
  buildExportHtml 模板；模板 CSS = 手写内嵌浅色固定值（token 值快照——global.css 浅色分区取值，
  token 调整时手工同步 export-html.ts；导出产物不随应用主题）
- 图片字节 = kbmedia:// fetch 优先（零新增读 IPC）+ 分块 base64；8MB 护栏超出占位；缺失占位；
  音视频 file:// 可点击链接（toFileUrl 纯函数，config.kbRoot 渲染层既有）
- 命名 = ExportNaming 同源（sanitizeFileStem + uniqueFileName(stem, taken, ext) 扩展参数缺省 '.md' 零回归）；
  落盘 = export:html IPC 主进程 SafeFs 原子写；目录 = dialog:chooseDir + exportLastDir 会话记忆回写
- 零外链 = 无外部 CSS/JS/字体/图片资源引用（正文外部超链接属用户内容保留）

空态与动效（C16/C18）
- EmptyState 契约：icon/title/description?/actions?/className?——组件纯展示零 IPC 零落盘；
  字符图标零资源红线；加载态（loading）不入空态（语义区分）；文案以 PRD §3.1 定稿逐字为准
- 动效 token 只增不改（--ease-out/--motion-distance-sm/--motion-translate-md/--motion-scale-press；
  不增 --duration-slow）；不入 tokens.test 必备名单（C19 先例，tokens.test 零改动）；
  只动 transform/opacity + 既有过渡族；入场为主退场即时；CSS-only 零 JS 动效零 matchMedia
- reduced-motion 全局 * !important 归零规则自动覆盖全部新增动效；progress-slide/sync-pulse 结构豁免不动；
  默认态零回归 = 批次 2 像素对照模式（动画 both 终态化即自然静态值）

Esc 分层固定序（本批两次更新，shortcuts.test 单测清单同步钉死）
- T01 后：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector
  → videoSaver → exportDialog（锁定语义）→ tagDialog（锁定语义）→ templateDialog → advancedFilter
  → backupDialog（锁定语义：运行中不关））→ 焦点模式 → 编辑态 → 搜索态
- T02 后（最终序）：浮层（… → backupDialog → importDialog（锁定语义））→ 焦点模式 → 编辑态 → 搜索态
- overlayOpen 布尔名单（App.tsx 上下文构造）同步 +backupDialogOpen +importDialogOpen（共 13 项）
- 浮层组件禁止自建 window Esc 监听（批次 1 约定延续）；本批零新增快捷键（? 帮助面板不动）

命令面板动作增量（buildCommandActions 惯例：id 点分、label 简体中文、keywords、group、when）
- data.backup「备份与恢复」（恒真）；data.import「导入 Markdown」（恒真）；
  P1 note.exportHtml「导出当前笔记为 HTML」（selected !== null && !editing）
- 空态【导入 Markdown】按钮 = 与 data.import 同一 store 动作（openImportDialog）

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径（库根相对）；
  既有目录（notes/、media/、.trash/、.kbmeta/*）与既有文件语义零触碰；库内零新增目录结构
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename（SafeFs）
- 界面文案全部简体中文；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG（批次末统一）
- 思源推送语义零触碰（wiki/相对链接普通文本透传、零新增属性、绝不生成 ((块引用))——本批无正文语义改动）

验证与隔离（硬约定，沿用 0.6.0～0.10.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；
  禁止用真实用户配置启动；禁读真实应用数据目录（F:\tool\zsk\data）与真实思源；验证后清理自建临时目录
- 本批 rig 建议名 kb-verify-b4（§7.2 收尾清单：发布验证通过后经用户确认再删）
- core 测试一律 createTestEnv/fixtures 临时知识库 + 测后 cleanup；渲染层纯逻辑测试放 lib/__tests__
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["v0.10.0 基线（888 例测试 · token 分区 · Esc 层序 · HistoryService/MediaService/ExportNaming 在位）"]
    BASE -.惯例复用.-> T01["T01 C06 备份与还原（迭代1）"]
    BASE -.惯例复用.-> T02["T02 C10 导入生态（迭代2）"]
    BASE -.惯例复用.-> T03["T03 C11 HTML 导出（迭代3）"]
    T02 ==data.import 动作接线==> T04["T04 C16 空状态（迭代4）"]
    BASE -.纯 CSS.-> T05["T05 C18 动效（迭代5）"]
    T01 -.global.css/shortcut-table 追加面串行.-> T02
    T02 -.viewer-actions/shortcut-table 追加面串行.-> T03
    T01 -.global.css 追加面串行.-> T05
```

依赖说明：仅 **T02 → T04 为硬依赖**（空态【导入 Markdown】行动按钮复用 C10 的命令面板动作与 ImportDialog——PRD 施工顺序 C10 在前的施工图表达）；T01/T03 与其余任务零代码依赖（虚线表达的是对已交付基线惯例的复用：core 服务惯例、token 分区、Esc 层序机制、ExportNaming/MediaService/HistoryService 公共路径）。T01/T02 均追加 `shortcut-table.ts` 层序与 `commands.ts` 动作、T01–T04 均追加 `global.css`、T02/T03 共享 `store.ts`/viewer 追加面——均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突，不构成等待依赖。提交顺序即迭代顺序（PRD 施工顺序 C06→C10→C11→C16→C18）；最长耦合链 BASE→T02→T04；每任务文件数 18/18/13/9/1（T05 单文件豁免说明见 §7 注）。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C06 BackupService（core 纯 Node、字节级白名单递归复制、排除清单） | 1.4.1 | T01 | fixtures 单测；notes/media/sync/prefs/templates 白名单 |
| C06 备份落点（用户自选目录 + backupLastDir 会话记忆 + 时间戳子目录 + 序号） | 1.3-D1、1.4.1、1.4.5 | T01 | dialog:chooseDir 复用；零 config 变更 |
| C06 manifest 校验锚（成功才写、失败计数、issues 披露、P1 自检） | 1.4.1 | T01 | 取消/任务级失败不写 |
| C06 进度与取消（n/N + 逐条检查 + 已完成保留 + 不完整明示） | 1.3-D1、1.4.1 | T01 | runSerial 口径参照不复用（定夺理由 D1） |
| C06 结果报告（终态 + 统计 + 打开目录 bulk:reveal 复用） | 1.4.4、1.4.5 | T01 | 通道归属定夺：复用不新增 |
| C06 还原全链（门禁/预览/确认框/安全快照/合并写回/媒体跳过/不恢复配置） | 1.3-D1、1.4.2 | T01 | P1 行完整实现；四重兜底 |
| C06 IPC 5 频道 + preload + 契约测试 | 1.4.4 | T01 | progress 广播口径同款 |
| C06 入口（命令面板 + BackupDialog + Esc 层序三处同步 + 任务锁） | 1.4.5 | T01 | 浮层零自建 Esc 监听 |
| C06 零侵入红线（备份只读 hash 不变/watcher 不触发/库内零新增目录） | 1.4.3、1.9 | T01 | 单测钉死 + 隔离手工 |
| C06 P1（自检/存储体检入口/备份历史列表） | 1.4.1、1.4.5 | T01 | P2 登记不排期 |
| C10 格式最小集（文件夹递归 .md 大小写不敏感 + 隐藏目录跳过 + 单文件） | 1.3-D2、1.5.1 | T02 | zip 留观察池 |
| C10 纯新增零合并（id 恒新 UUID、同名披露不拦截、回收站可清） | 1.5.1 | T02 | 既有笔记零触碰 |
| C10 元数据解析（宽限 front-matter + 标题四级回退链 + type 回落 + 时间戳 + 永不丢内容） | 1.3-D2、1.5.1 | T02 | gray-matter 既有依赖 + codec 复用 |
| C10 媒体本地化（三形态/源目录解析/白名单/命名落位/改写/缺失计数） | 1.5.2 | T02 | MediaService 单一事实源 |
| C10 预览确认（统计 + 样本 + 库内警示 + >500）与单文件直接执行 | 1.5.4 | T02 | BULK_BATCH_THRESHOLD 二次确认文化同款 |
| C10 进度/结果口径（串行 + 取消 + issues + 已完成保留 + 终态清单） | 1.5.1、1.5.3 | T02 | 独立 ImportService 不进批量域 |
| C10 IPC 5 频道（含 pickFile）+ preload + 契约测试 | 1.5.3 | T02 | media:pickVideo 先例形态 |
| C10 入口（命令面板 + ImportDialog + Esc 层序；顶栏不新增） | 1.5.4 | T02 | T04 空态接线复用 |
| C10 实时刷新（watcher/索引天然联动 + 推送按新增语义） | 1.5.4 | T02 | 零特殊处理 |
| C11 渲染管线（react-markdown 栈 + renderToStaticMarkup 零新增依赖） | 1.3-D3、1.6.1 | T03 | 渲染层组装定夺 |
| C11 自包含模板（内嵌浅色样式表 + meta 行 + 转义 + 零外链） | 1.6.1 | T03 | token 值快照取舍定夺（D3） |
| C11 媒体处理（图片 data URI + 大小护栏 + 音视频 file:// + 缺失占位） | 1.6.2 | T03 | kbmedia fetch 优先零新增读 IPC |
| C11 入口与落盘（导出按钮 + 目录记忆 + uniqueFileName 扩展 + SafeFs 原子写 + 状态栏） | 1.6.3、1.6.4 | T03 | export:html IPC |
| C11 零侵入红线（库只读 + 产物落外部目录 + 思源零触碰） | 1.6.4、1.9 | T03 | hash 断言 |
| C11 P1（打开目录/类型感知模板/命令动作） | 1.6.3 | T03 | — |
| C16 统一 EmptyState（字符图标渐变容器 + 全 token + 暗色自适应） | 1.7.1 | T04 | 零资源红线 |
| C16 7 处 P0 接入 + 文案定稿 + 行动按钮接线 | 1.7.2 | T04 | 布局槽位不变纯形态升级 |
| C16 加载态边界（loading ≠ empty）与零 IPC 零落盘 | 1.7.3 | T04 | 轻文本保留 |
| C16 P1（侧栏/命令面板/过滤面板统一 + 暗色对比度走查） | 1.7.3 | T04 | — |
| C18 token 只增不改（4 枚新 token + 既有值红线 + 名单处置定夺） | 1.8.1 | T05 | tokens.test 零改动 |
| C18 六项微交互（CSS-only 落点钉死 + 入场为主退场即时 + transform/opacity 红线） | 1.8.2 | T05 | 布局属性动画禁止 |
| C18 reduced-motion 归零沿用 + 默认态零回归（像素对照） | 1.8.2、1.8.3 | T05 | 结构豁免不动 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01～T05 | v0.10.0 基线 888 例不回归 |

*本设计为批次 4（20 迭代计划最后一批）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 收尾清单相关事项（rig 清理/卸载观察项/观察池复评/关机准备）由 S5 发布阶段与主理人按 PRD §7 引用执行，不在本批施工范围。*