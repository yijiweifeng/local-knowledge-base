import type { NoteType } from './types';

/** 应用名：Electron userData 目录名与 package.json name 保持一致，
 *  保证独立 MCP 进程也能推算出同一个应用数据目录（共享索引）。 */
export const APP_NAME = 'local-knowledge-base';

// ---- 知识库目录结构（相对用户所选知识库根目录 kbRoot）----
/** 笔记存放目录（扁平，note/link/video 均在此） */
export const NOTES_DIR = 'notes';
/** 媒体根目录 */
export const MEDIA_DIR = 'media';
/** 图片子目录（fixed 布局） */
export const IMAGES_SUBDIR = 'images';
/** 视频子目录（fixed 布局） */
export const VIDEOS_SUBDIR = 'videos';
/** 音频子目录（fixed 布局，音乐条目提取的音频） */
export const AUDIO_SUBDIR = 'audio';
/** 知识库级元信息目录（不放笔记内容） */
export const META_DIR = '.kbmeta';
/** 笔记文件扩展名 */
export const NOTE_FILE_EXT = '.md';
/** 回收站目录（软删除落点，保留知识库根目录下，卸载应用后数据仍存活） */
export const TRASH_DIR = '.trash';
/** 回收站内孤儿媒体落点子目录（清理时移入，可恢复不永久删） */
export const TRASH_MEDIA_SUBDIR = 'media';

// ---- 媒体扩展名白名单（0.14.0 批次 3 C59 自 core/media-service 迁入，D4 定夺）----
/** 允许的视频扩展名（小写，含点；单一事实源——渲染层 drop-media 与 core media-service/import-service
 *  双端同源消费；core import shared 方向合法、渲染层不得反向 import core。
 *  0.11.0 批次 4 T02 增 export 历史沿革见 media-service 别名再导出注释） */
export const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v']);

/** 允许的音频扩展名（小写，含点；mp3 为 yt-dlp 提取产物，其余覆盖本地音频入库场景；同源纪律同上） */
export const AUDIO_EXTS = new Set(['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.opus', '.aac']);

// ---- 应用数据目录（userData，与知识库分离，Git 不追踪）----
/** 索引目录名 */
export const INDEX_DIR_NAME = 'index';
/** 配置文件名 */
export const CONFIG_FILE_NAME = 'config.json';
/** 视频下载引擎目录名（yt-dlp / ffmpeg，首次使用自动下载） */
export const ENGINES_DIR_NAME = 'engines';

// ---- 检索 ----
/** 索引文件结构版本（升级时用于失效重建） */
export const INDEX_FILE_VERSION = 1;
/** search_knowledge 默认返回条数上限 */
export const SEARCH_DEFAULT_LIMIT = 50;
/** 命中片段在命中位置两侧的上下文半径（字符数） */
export const SNIPPET_RADIUS = 60;

// ---- MCP ----
/** Streamable HTTP 默认端口（仅绑定 127.0.0.1） */
export const DEFAULT_MCP_PORT = 37321;

// ---- 链接抓取 ----
/** 抓取超时（PRD 验收：粘贴 URL 后 10 秒内完成） */
export const FETCH_TIMEOUT_MS = 10_000;
/** 抓取正文最大字节数（防御超大页面） */
export const FETCH_MAX_BYTES = 1024 * 1024;

// ---- 并发控制 ----
/** 进程内写锁默认 TTL（毫秒） */
export const LOCK_TTL_MS = 10_000;

/** 合法的笔记类型集合 */
export const VALID_NOTE_TYPES: readonly NoteType[] = ['note', 'link', 'video', 'music'];

/** front-matter 标准键顺序（序列化时按此输出，保持稳定 diff） */
export const FRONTMATTER_KEYS = [
  'id',
  'type',
  'title',
  'tags',
  'url',
  'summary',
  'favicon',
  'createdAt',
  'updatedAt'
] as const;

/** 笔记 id 合法格式（UUID v4 形态） */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---- 自定义属性（0.17.0 批次 1 C83；FrontmatterCodec 严写校验与渲染层属性面板前端预检
//      共享同一常量来源——「前端预检 + 主进程白名单终校」双层纪律 system-design §3.4，
//      规则单一来源防漂移；键序分区固定段 FRONTMATTER_KEYS 零改动红线见上） ----
/** 自定义属性键名形态：kebab-case 小写 ASCII（§3.1 白名单规则——与图标命名同族纪律；
 *  小写形态与固定键 camelCase/纯小写天然低碰撞，FRONTMATTER_KEYS 集合判定显式兜底） */
export const CUSTOM_ATTR_KEY_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
/** 自定义属性键名长度界（码点 2-64；有界防 abuse——§3.1） */
export const CUSTOM_ATTR_KEY_MIN_LEN = 2;
export const CUSTOM_ATTR_KEY_MAX_LEN = 64;
/** 自定义属性单值上限（string 码点；number/boolean 各有类型规则——§3.1 值规则） */
export const CUSTOM_ATTR_VALUE_MAX_LEN = 500;
/** 单篇自定义属性键数上限（front-matter 体积有界——diff/解析/备份复制面；§3.1） */
export const CUSTOM_ATTR_MAX_COUNT = 20;
/** 自定义属性 number 序列化安全域（|v| 上界——YAML 反解析类型保真闭环；§3.1） */
export const CUSTOM_ATTR_NUMBER_MAX = 1e15;
/** 自定义属性保留键前缀（思源身份属性命名空间 SIYUAN_ATTR_* 同族——防未来互通歧义；§3.1） */
export const CUSTOM_ATTR_RESERVED_PREFIX = 'custom-kb-';
/** 自定义属性 string 控制字符拒面（C0/C1 全拒含换行——标量属性纪律，多行内容属正文；§3.1） */
export const CUSTOM_ATTR_CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/;

// ---- 思源笔记同步（0.6.0）----
/** 同步记录文件名（位于 .kbmeta/ 目录，随知识库走，不含 Token） */
export const SIYUAN_SYNC_RECORD_FILE = 'siyuan-sync.json';
/** 同步记录结构版本（修改结构时递增并写迁移） */
export const SIYUAN_RECORD_VERSION = 1;
/** 最低支持思源版本（createDocByParent 等关键行为自 v3.9.0 起核实） */
export const SIYUAN_MIN_VERSION = '3.9.0';
/** 思源文档 ID 形态（14 位时间戳-7 位随机）；SQL 只允许拼入通过此校验的 ID（S9） */
export const SIYUAN_DOC_ID_PATTERN = /^\d{14}-[0-9a-z]{7}$/;
/** SQL 单次 IN 批次上限 */
export const SIYUAN_SQL_IN_BATCH = 400;
/** 思源侧删除可恢复性开关（P0-12⑤：真实环境验证若推翻「删除先备份可回滚」的结论，置 false 整体关闭推送方向删除） */
export const SIYUAN_REMOTE_DELETE_RECOVERABLE = true;
/** 思源文档上的身份与状态属性名（custom-kb- 前缀，小写字母、数字、连字符） */
export const SIYUAN_ATTR_NOTE_ID = 'custom-kb-note-id';
export const SIYUAN_ATTR_VAULT_ID = 'custom-kb-vault-id';
export const SIYUAN_ATTR_SYNCED_HASH = 'custom-kb-synced-hash';
export const SIYUAN_ATTR_SYNCED_UPDATED = 'custom-kb-synced-updated';
export const SIYUAN_ATTR_TYPE = 'custom-kb-type';
export const SIYUAN_ATTR_URL = 'custom-kb-url';
export const SIYUAN_ATTR_SUMMARY = 'custom-kb-summary';
export const SIYUAN_ATTR_CREATED_AT = 'custom-kb-created-at';
/** 大规模保护阈值默认值（设置中可调，P1-05） */
export const SIYUAN_LARGE_UPDATE_COUNT = 30;
export const SIYUAN_LARGE_CREATE_COUNT = 100;
/** 批量删除阈值默认值：min(batchDeleteCount, 已同步篇数 × batchDeleteRatio) */
export const SIYUAN_BATCH_DELETE_COUNT = 10;
export const SIYUAN_BATCH_DELETE_RATIO = 0.5;
/** 「测试连接」全程时限（毫秒）：探测顺序共 6 步，必须在此期限内出结果 */
export const SIYUAN_PROBE_TIMEOUT_MS = 10_000;
/** 单个 JSON 接口请求默认超时（毫秒）；流式上传/下载不设短超时（大文件耗时由用户网络决定） */
export const SIYUAN_REQUEST_TIMEOUT_MS = 10_000;
/** 自动推送防抖（毫秒）：连续改动合并为一次推送 */
export const SIYUAN_AUTO_PUSH_DEBOUNCE_MS = 30_000;
/** siyuan:progress 推送节流（毫秒）：至多每 300ms 一条，满足 P0-20 每秒至少刷新 1 次 */
export const SIYUAN_PROGRESS_THROTTLE_MS = 300;
/** 同步运行汇总保留条数（lastRuns，P1-09） */
export const SIYUAN_LAST_RUNS_MAX = 20;
/** 思源笔记本名称长度上限（内核限制 512 码点，kernel/model/mount.go createBox） */
export const SIYUAN_NOTEBOOK_NAME_MAX = 512;

// ---- 批量操作（0.7.0）----
/** 批量操作规模阈值：移入回收站超过该条数需二次确认；渲染层进度/确认判定共用同一常量。
 *  PRD 裁定 5：本期不新增配置项，故为常量而非设置字段。 */
export const BULK_BATCH_THRESHOLD = 20;

// ---- 置顶与最近（0.8.0 C25）----
/** 置顶/最近存储文件名（位于 .kbmeta/ 目录，随知识库走；写权限归 PrefsService 独占） */
export const PREFS_FILE_NAME = 'prefs.json';
/** prefs 文件结构版本（修改结构时递增并写迁移；不符时隔离降级空态）。
 *  0.13.0 批次 5-2 C46：1→2（新增 tagColors 字段；v1 文件读齐迁移 + 立即回写 v2——quarantine
 *  仅对真损坏/真未知版本生效，v1 读路径必须兼容，误伤 = 用户置顶/最近丢失红线，OQ3）。
 *  同批 C47 queries 字段为 v2 追加不再 bump（T05）。
 *  0.18.0 批 2 C85：2→3（新增 viewState 字段——视图态 viewMode/dbSubView 持久化，batch2 设计
 *  §1.2 裁定 bump；v2 文件读齐迁移 + viewState 键不主动补写（零键增量惯例——键缺失 = 默认
 *  list/table 天然成立）+ version 回写 3；v1 分支扩展至 v3 形状直达读齐；降级面诚实登记：
 *  v0.17.0（PREFS_VERSION=2）读 v3 文件 → version!==2 → 隔离 + 空档，备份白名单已含
 *  prefs.json 可恢复 + CHANGELOG v0.18.0 发版说明登记降级风险）。
 *  0.20.0 批 4 C99：3→4（viewState.split 分屏布局新键——批 4 架构师 system-design §2.4 三理由
 *  裁定 bump：①EARS L203「分屏布局 prefs 持久化」直读结构性增量非值域扩展 ②批 2 viewState
 *  2→3 先例同构 ③C101/C105 视图模式值域扩展零 bump 触发面；v3 文件迁移分支读齐（split 键零
 *  主动补写 + version 回写 4 best-effort）先于版本等值判定（quarantine 红线——v3 文件零
 *  *.corrupt-* 产生）；降级面诚实登记：v0.19.0（PREFS_VERSION=3）读 v4 文件 → version!==3 →
 *  隔离 + 空档（批 2 先例同族已接受口径——备份白名单已含 prefs.json 可恢复 + CHANGELOG
 *  v0.20.0 发版说明登记降级风险 = 发版时点登记面）。 */
export const PREFS_VERSION = 4;
/** 标签色板八键（0.13.0 批次 5-2 C46 新增；prefs tagColors 值域单一来源——存键不存值，
 *  色值 --tag-color-{key} token 可安全调校；八色相环克制取八，避开主色青绿近邻） */
export const TAG_COLOR_KEYS = ['red', 'orange', 'amber', 'green', 'sky', 'indigo', 'violet', 'pink'] as const;
/** 最近列表容量上限（主进程剪枝与渲染层共用同一口径） */
export const RECENT_MAX = 20;
/** 最近搜索词上限（0.13.0 批次 5-2 C47；prefs queries 截断口径——pushQuery 纯函数与
 *  PrefsService.recordQuery 服务端强制同款单一来源） */
export const QUERY_HISTORY_MAX = 10;
/** 备份提醒阈值（0.14.0 批次 3 C58，设计 1.6.2/D3）：lastBackupAt 距今足 24 小时天数差
 *  超过本阈值 → 启动状态栏轻提示「距上次备份已 {n} 天」；常量单一来源（backup-status 纯函数消费；
 *  可调性列 P2 观察——OQ6①） */
export const BACKUP_REMIND_DAYS = 30;

// ---- 本地版本历史（0.10.0 批次 3 C05）----
/** 快照目录名（位于 .kbmeta/ 下，随知识库走；写权限归 HistoryService 独占，bulk 经注入方法间接写入） */
export const HISTORY_DIR = 'history';
/** 单篇快照容量上限：写后按文件名序淘汰最旧（删除失败静默不阻断） */
export const HISTORY_KEEP_MAX = 20;

// ---- 笔记模板（0.10.0 批次 3 C04）----
/** 自定义模板目录名（位于 .kbmeta/ 下，随知识库走；写权限归 TemplateService 独占，*.md） */
export const TEMPLATES_DIR = 'templates';

// ---- 一键全库备份（0.11.0 批次 4 C06）----
/** 备份清单文件名（落用户自选备份目录的产物根；成功完成未取消才写——还原校验的身份锚） */
export const BACKUP_MANIFEST_FILE = 'backup-manifest.json';
/** 备份产物子目录名后缀（<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]；同名冲突追加序号） */
export const BACKUP_DIR_SUFFIX = '-backup';

// ---- 导入生态（0.11.0 批次 4 C10）----
/** 导入扫描预览样本条数上限（前 N 条标题样本含相对路径） */
export const IMPORT_SCAN_SAMPLE_MAX = 10;
/** 导入扫描文件数警示阈值（超过时预览警示「文件较多，请确认范围」——警示不拦截） */
export const IMPORT_WARN_FILE_MAX = 500;

// ---- 智能相关笔记（0.17.0 批次 1 C88；shared/related-notes.ts 纯函数模块消费——双端同源）----
/** 相关笔记 top-N 缺省上限（C-7 锁定：设计侧建议 8，架构批准——面板一屏半可读量；
 *  与 RECENT_MAX=20/HISTORY_KEEP_MAX=20 容量族同量级克制；scoreRelated limit 参数可覆盖缺省） */
export const RELATED_TOP_N = 8;

// ---- 摘录式自动摘要（0.17.0 批次 1 C92；shared/summary.ts 纯函数模块消费——双端同源，
//      批 3 MCP get_summaries 复用面预留 system-design §5.6；缓存结构 §5.2 锁定）----
/** 摘要总长上限（码点口径；句界截断——整句粒度取舍零半句残留，system-design §5.1 步 5） */
export const SUMMARY_MAX_CHARS = 160;
/** 缺省选句数（选句数上限 3——显式传值亦钳制，防摘要过长；§5.1 常量行锁定） */
export const SUMMARY_MAX_SENTENCES = 2;
/** 摘要缓存目录名（位于 .kbmeta/ 下，随知识库走；写权限归 SummaryService 独占——
 *  PrefsService/HistoryService/TemplateService 独占写先例族；三重隔离：watcher 不监听
 *  .kbmeta / 倒排索引不枚举 .kbmeta / MCP listAll 走 notes/——system-design §5.2。
 *  红线（OQ7 复核裁定）：摘要数据只落本侧车——笔记 front-matter summary 写回方案红线级否决
 *  （summary 参与 noteFingerprint → 误推送风暴 + 覆盖思源侧属性），手动 meta.summary 为
 *  既有只读消费面零回归但新写路径禁触） */
export const SUMMARIES_DIR = 'summaries';
/** 摘要缓存结构版本（修改结构时递增并写迁移——PREFS_VERSION/SIYUAN_RECORD_VERSION 同款；
 *  批 1 无结构升级议题 = 1，batch1-contract-guards 数据面守护同族口径） */
export const SUMMARY_CACHE_VERSION = 1;
/** 摘要生成失败披露标记（单篇）：进度泵零新增频道——既有 kb:changed 标记路径族先例
 *  （system-design §5.4「.kbmeta 标记路径语义诚实」）；调度器一次性发送，渲染层 App.tsx
 *  命中落一次性 statusMessage（DESIGN §5.5 错误态；StatusBar 5s 自清既有机制）。
 *  SummaryService.invalidateChanged 对非 notes/ 路径 no-op——标记路径与缓存零触碰
 *  （summary-service.test「进度标记路径不得清空缓存」P0 回归防线钉死） */
export const SUMMARY_FAIL_MARKER_NOTE = '.kbmeta/summaries/!fail-note';
/** 摘要生成失败披露标记（全库首算中断）：与单篇标记分类披露两态（分类口径 DESIGN §5.5
 *  错误态「首次全库计算失败 → 状态栏分类披露」；队列下次启动幂等续算——文案诚实） */
export const SUMMARY_FAIL_MARKER_VAULT = '.kbmeta/summaries/!fail-vault';

// ---- AI 问答（0.19.0 批 3 C95；system-design §2.3/§2.4/§2.5 常量追加段——shared/ai-answer.ts
//      与 main/ai-client.ts 双端消费；只增追加段体例 SUMMARY_* 段先例同族）----
/** RAG 检索 top-k 缺省（倒排 top-k 复用——AI_RAG_TOP_K=5 提案缺省；buildAiContext topK 钳制
 *  [1,20] 下界缺省值；AI_RAG_TOP_K_MAX=20 上界为 buildAiContext 内联钳制界值——测试契约面） */
export const AI_RAG_TOP_K = 5;
/** 问题字数上限（码点口径——超限 VALIDATION 前置披露；ai:ask 受理闸边界态，DESIGN §2.6 边界维） */
export const AI_MAX_QUESTION_CHARS = 2000;
/** 首字节超时（毫秒——首块到达后清定时器；超时族 → timeout 分类可重试；施工轮可调设计登记） */
export const AI_FIRST_BYTE_TIMEOUT_MS = 30_000;

// ---- 全局收集窗（0.19.0 批 3 C102；system-design §5.4/§7.2 常量追加段——只增追加段体例
//      AI_* 段先例同族；托盘图标常量双落位登记：base64 资产面归 main/tray-icon.ts 承载——
//      icon-paths path 常量 vendoring 先例同族代码级 vendoring，零 npm 依赖红线不破）----
/** 全局收集窗加速键（Phase-2 C-18 裁定锁定——DECISION-LOG L41 在册：注册表键位族
 *  mod+k/o/f/s/e/d/j + esc/? 均不撞核实；system-design §5.4 'CommandOrControl+Shift+Space'
 *  候选面作废；系统级平面 globalShortcut 注册——C23 应用内快捷键体系两平面分立零触碰；
 *  isRegistered 冲突预检义务 + 注册失败降级披露归 main/tray-window.ts 承载；
 *  用户自定义键位 = 批 3+ 议题登记——零配置面扩展范围控制） */
export const CAPTURE_WINDOW_ACCELERATOR = 'CommandOrControl+Alt+J';

// ---- 大库性能（0.20.0 批 4 C100；system-design §1.2 常量追加段——只增追加段体例
//      AI_*/C102 段先例同族；renderer/lib/virtual-list.ts 纯函数消费——零 IPC 零跨进程面）----
/** 虚拟滚动过扫行数缺省（computeWindow overscan 入参缺省值——上下过扫缓冲；可变行高
 *  防御面：meta 行 flex-wrap 多标签行高溢出经 ±overscan 行容差吸收，§1.2 诚实设计）。
 *  施工轮承载面登记零预置：行高常量族 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE =
 *  施工轮 CSS 实测标定义务（§1.2）；分片常量族 VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_
 *  BLOCKS = 调度器施工轮承载面（§1.3——首屏优先分片调度编排归施工轮） */
export const VIRTUAL_OVERSCAN = 5;

// ---- 施工轮承载面落位（0.21.0 expert-team-21 iter-5 C120/C121；上方 C100 段登记面 :261-263
//      施工轮承载义务承接落位——只增追加段体例 AI_*/C102/C100 段先例同族，既有行零修改）----
/** 列表行高常量族——三密度档映射（ItemList 行高推导消费；system-design §5.4 三步标定法步骤①
 *  CSS 结构估算面：compact ≈ padding 12 + 标题行 21.6 + meta 行 26 ≈ 64；standard ≈ compact
 *  面 + snippet 2 行 clamp 37.2 ≈ 108；loose ≈ padding 28 + standard 同构 ≈ 116——估算区间
 *  ITERATION-NOTES 登记；可变行高防御面 = 首版常量行高假设 + overscan 缓冲吸收（§1.2 诚实
 *  设计）；rig 抽样实测标定义务 §5.4 步骤②③在位——估算值仅参考，实测为准，实测数据落
 *  ITERATION-NOTES 后回写本段注释（测量前后对照纪律 AC-09 measure-before-change） */
export const VIRTUAL_ROW_HEIGHT_COMPACT = 64;
export const VIRTUAL_ROW_HEIGHT_STANDARD = 108;
export const VIRTUAL_ROW_HEIGHT_LOOSE = 116;
/** 置顶标题行高（.pin-section-title——窗口计算常量偏移面：start>0 时 padTop 偏移吸收标题行
 *  空间，§5.3 统一索引空间口径；CSS 结构估算 = padding 6+2 + micro 11px×1.6 ≈ 26；行高常量
 *  族同批实测标定义务 §5.4——H_TITLE 同批登记面） */
export const VIRTUAL_PIN_TITLE_HEIGHT = 26;
/** 首屏优先分片常量族（调度器承载面落位——system-design §5.2 预置值提案结构估算：首屏覆盖
 *  公式 30 块 ≈ 2-3× 首屏可见 10-15 块（滚动惯性缓冲 + 追加间隙零闪动余量）；VIEWER_CHUNK_
 *  BLOCKS = 空闲单批承载量（react-markdown 每块管线 25 块 ≈ 50-150ms/批量级）；rig 实测
 *  标定义务 AC-09 measure-before-change 在位——校准数据面 ITERATION-NOTES（首屏分片耗时
 *  渲染面 = rig 走查承载；纯函数决策面 = 无头实测承载，iter-5 ITERATION-NOTES §3） */
export const VIEWER_FIRST_CHUNK_BLOCKS = 30;
export const VIEWER_CHUNK_BLOCKS = 25;

// ---- 闪卡与间隔重复（0.20.0 批 4 iter-4 C105；system-design §4.3/§4.4/§7.2 常量追加段——
//      只增追加段体例 AI_*/C100 段先例同族；shared/srs.ts 纯函数 + core/srs-service.ts 侧车
//      + main ipc-handlers srs 域 + MCP list_due_cards 多端消费面）----
/** SRS 进度侧车结构版本（.kbmeta/srs.json——修改结构时递增并写迁移先例族；PREFS_VERSION/
 *  SUMMARY_CACHE_VERSION 同款惯例；spec §6 L128「SRS_VERSION=1」锁定；batch4-contract-guards
 *  it9 数据面守护同族口径——SrsFile.version 唯一合法值） */
export const SRS_VERSION = 1;
/** 今日复习队列截断上限缺省（filterDueCards limit 缺省 SRS_DUE_MAX；MCP list_due_cards
 *  inputSchema min(1).max(200) 同口径 §4.7；桌面 srs:due limit 校验上界同族——单一来源登记） */
export const SRS_DUE_MAX = 200;
// ---- 更新检查与官网下载页（expert-team-27 it3 v0.39.0 CR-03/D4——仓库 URL 定位 = git remote
//      origin 实读（github.com/yijiweifeng/local-knowledge-base）；双端同源单一事实源：
//      main/update-check.ts（Releases API 比对）+ renderer/AboutDialog（降级引导面回落）
//      + docs/index.html（官网下载区——静态页同源文案纪律；v0.39.1 同步 site/→docs/ 迁移）三端消费）----
/** 仓库属主（LICENSE/README/package.json author 同源） */
export const KB_REPO_OWNER = 'yijiweifeng';
/** 仓库名（package.json name 同源） */
export const KB_REPO_NAME = 'local-knowledge-base';
/** GitHub Releases latest API（更新检查数据源——仅用户手动触发零后台轮询；隐私政策披露面） */
export const KB_RELEASES_API_URL = `https://api.github.com/repos/${KB_REPO_OWNER}/${KB_REPO_NAME}/releases/latest`;
/** 下载页（引导面——有新版/检查失败两态共用；系统浏览器打开经既有 setWindowOpenHandler 外链链） */
export const KB_RELEASES_PAGE_URL = `https://github.com/${KB_REPO_OWNER}/${KB_REPO_NAME}/releases`;
