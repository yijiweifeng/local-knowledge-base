/**
 * 全局共享类型定义（core / main / renderer / mcp 四处共用）。
 * 字段约定见系统设计文档 Part B 第 8 节：front-matter 键固定，
 * 时间戳统一 ISO 8601 UTC，媒体引用一律 POSIX 风格相对路径。
 */

/** 笔记类型：note=图文笔记；link=收藏链接；video=视频条目；music=音乐条目（音频/MV） */
export type NoteType = 'note' | 'link' | 'video' | 'music';

/** 自定义属性值（0.17.0 批次 1 C83；v1 标量三型——数组/对象不支持，属性面板文案如实披露；
 *  序列化形态：string 双引号 / number·boolean 无引号原生标量，YAML 反解析类型保真闭环——
 *  system-design §3.2） */
export type CustomAttrValue = string | number | boolean;

/** 笔记 front-matter 元数据（持久化在 .md 文件头部的 YAML 块中） */
export interface FrontMatter {
  /** 全局唯一 ID（crypto.randomUUID()），文件名即 <id>.md */
  id: string;
  /** 条目类型 */
  type: NoteType;
  /** 标题 */
  title: string;
  /** 标签列表（一个条目可绑定多个标签） */
  tags: string[];
  /** 原始链接（link 类型） */
  url?: string;
  /** 摘要 / 备注 */
  summary?: string;
  /** favicon（URL 或本地相对路径，尽力而为） */
  favicon?: string;
  /** 创建时间，ISO 8601 UTC */
  createdAt: string;
  /** 最后更新时间，ISO 8601 UTC */
  updatedAt: string;
  /** 自定义属性（0.17.0 批次 1 C83；键 = kebab-case 白名单校验——FrontmatterCodec.validateCustom
   *  严写/宽读剔除双闸；序列化置固定键段之后按字母序——键序分区 system-design §3.1/§3.2；
   *  不参与 noteFingerprint（思源零副作用）与倒排索引（§3.5）；未定义可选键自动省略惯例同款——
   *  undefined/{} 序列化零输出行 */
  custom?: Record<string, CustomAttrValue>;
}

/** 笔记内存模型 = front-matter 元数据 + Markdown 正文 + 路径信息 */
export interface Note {
  meta: FrontMatter;
  /** Markdown 正文（不含 front-matter） */
  body: string;
  /** 相对知识库根目录的 POSIX 风格路径，如 notes/<id>.md */
  relativePath: string;
  /** 绝对路径（可选，跨进程传输时可能省略） */
  absolutePath?: string;
  /** C106 加密标志（0.20.0 批 4 iter-5——Note 层运行时派生面 system-design §5.4：
   *  meta(FrontMatter)/body 同级可选键零键增量；零 front-matter 持久化键 OQ7 零触发
   *  （整文件密文——front-matter 全数密文内）；listAll 哨兵判别占位面 + read/update 透明
   *  解密面 = true——渲染层列表徽标「已加密」/MCP 序列化面携带 additive；明文笔记
   *  undefined 零回归（只增可选键缺省零回归惯例同款） */
  encrypted?: boolean;
}

/** 检索索引中的文档单元 */
export interface Doc {
  id: string;
  title: string;
  /** 参与分词的全文（front-matter 摘要/标签 + 正文） */
  content: string;
  updatedAt: string;
}

/** 单条搜索命中 */
export interface SearchHit {
  id: string;
  /** 命中片段（含上下文，用于 UI 高亮定位） */
  snippet: string;
  /** 相关性得分（越大越相关） */
  score: number;
}

/** 链接抓取结果（抓取失败时返回 null，触发手动填写降级） */
export interface FetchMeta {
  title: string;
  summary?: string;
  favicon?: string;
}

/** 视频链接解析结果（yt-dlp 元数据映射，字段尽力而为） */
export interface VideoInfo {
  /** 用户输入的原始链接 */
  url: string;
  title: string;
  /** 上传者/频道名 */
  uploader?: string;
  /** 时长（秒） */
  durationSeconds?: number;
  /** 发布日期（YYYY-MM-DD，已尽力格式化） */
  uploadDate?: string;
  /** 内容简介（站点原文，可能较长） */
  description?: string;
  /** 官方页面地址（与输入链接可能不同） */
  webpageUrl?: string;
}

/** 视频下载/引擎准备进度（main → renderer 推送） */
export interface VideoProgress {
  /** engine=下载引擎 parse=解析元数据 download=下载视频 merge=合并转码 copy=入库复制 */
  phase: 'engine' | 'parse' | 'download' | 'merge' | 'copy';
  /** 0-100；未知时为 null（UI 显示不确定态动画） */
  percent: number | null;
  /** 下载速度（如 1.23MiB/s） */
  speed?: string;
  /** 剩余时间（如 00:12） */
  eta?: string;
  /** 面向用户的阶段说明 */
  message?: string;
}

/** MCP 传输方式：stdio（主）或 Streamable HTTP（可选） */
export type McpTransport = 'stdio' | 'http';

/** MCP 运行配置（持久化在 userData/config.json） */
export interface McpConfig {
  transport: McpTransport;
  /** Streamable HTTP 监听端口（仅绑定 127.0.0.1） */
  port: number;
  /** 应用启动时是否自动拉起 MCP 子进程 */
  autoStart: boolean;
  /**
   * C94 读写权限开关（0.19.0 批 3；ADR-006）：是否允许外部代理（MCP 客户端）调用写工具。
   * 零键增量——键缺失 = true（缺省允许写，既有 14 工具行为零退化）；false = MCP 端写工具
   * 调用期拒绝并披露（只读工具不受影响）。传输面 = McpManager spawn CLI 参数
   * --no-write-tools（MCP 进程零接触应用配置——architecture §1.5 隔离边界三保证）；
   * 生效面 = 子进程重启即时（ConfigSet allowWrites 变更检测接线——目录切换重启先例族）。
   */
  allowWrites?: boolean;
}

/** 媒体目录布局：fixed=media/images+media/videos 固定结构（P0）；flat=media/ 平铺 */
export type MediaLayout = 'fixed' | 'flat';

/** MCP 运行状态（状态栏 / 设置页展示） */
export interface McpStatus {
  running: boolean;
  transport: McpTransport;
  /** http 模式下的实际监听端口 */
  port?: number;
  /** 子进程 pid（stdio/子进程模式） */
  pid?: number;
  /** 供 UI 展示的状态说明 */
  detail?: string;
}

/** 全局快捷键配置（0.8.0 C23 新增；旧版本配置文件缺失该段时补默认值，不改动已有设置） */
export interface ShortcutsConfig {
  /** 总开关：关闭后所有全局快捷键（Ctrl/Cmd 组合键、? 、Esc 分层）静默失效，鼠标操作不受影响 */
  enabled: boolean;
}

/** 阅读字号档位（0.9.0 批次 2 C19 新增）：compact=14px / medium=15px（默认，与 --font-size-lg 精确等值零回归）/ large=16px */
export type ReadingFontSize = 'compact' | 'medium' | 'large';

/** 阅读行宽档位（expert-team-25 it4 v0.34.0 新增——C19 ReadingFontSize 家族同款）：compact=680px / medium=840px（默认，--layout-reader-width 现值精确等值零回归）/ wide=980px */
export type ReadingLineWidth = 'compact' | 'medium' | 'wide';

/** 阅读排版配置（config.json 的 reading 段；旧版本配置文件缺失该段时 normalizeConfig 补默认，只新增不改旧） */
export interface ReadingConfig {
  /** 阅读区正文字号档位（标题体系为 em 相对制，根值一变全链等比） */
  fontSize: ReadingFontSize;
  /** 阅读区行宽档位（expert-team-25 it4——字段只增不 bump：老 config 缺该字段由 normalizeConfig 补默认 medium，C19 段同款纪律） */
  lineWidth: ReadingLineWidth;
}

/** 主题模式（0.9.0 批次 2 C14 新增；默认 light = 与现状一致，旧 config 无 theme 字段行为不变） */
export type ThemeMode = 'light' | 'dark' | 'system';

/** 主题配置（config.json 的 theme 段；缺失/非法时 normalizeConfig 回落 light，只新增不改旧） */
export interface ThemeConfig {
  /** 主题模式：light=浅色（默认）/ dark=深色 / system=跟随系统（matchMedia 实时跟随，免重启） */
  mode: ThemeMode;
}

/** 列表排序方式（0.12.0 批次 5-1 C33 新增）：updated=更新时间倒序（默认，与现状一致零回归）/ created=创建时间倒序 / title=标题升序 */
export type ListSortMode = 'updated' | 'created' | 'title';

/** 列表密度档位（0.13.0 批次 5-2 C50 新增；normalizeConfig 保证补默认 standard，必选）：
 *  compact=紧凑（行距收紧 + 摘要行隐藏）/ standard=标准（默认，与 v0.12.0 像素级一致零回归）/ loose=宽松 */
export type ListDensityMode = 'compact' | 'standard' | 'loose';

/** 列表视图模式（0.18.0 批 2 C85/C84 新增 + 0.20.0 批 4 iter-3 C101 周度扩展 + iter-4 C105 复习
 *  扩展；prefs viewState.viewMode 值域——字段级 normalize 缺键/非法值回落 list（现状列表视图零
 *  回归）：list=普通列表（默认）/ calendar=日历月格视图（C85，ItemList viewMode 分支）/
 *  database=数据库轻量视图（C84，批 2 iter-2 承载渲染）/ weekly=周度回顾视图（C101，system-design
 *  §3.3 值域扩展零 bump——weekly-stats.ts 聚合纯函数面承载；WeeklyView 组件 = 施工轮承载，本周
 *  新增/编辑计数只读聚合零新存储零新频道）/ review=复习视图（C105，system-design §4.5 值域扩展
 *  零 bump——shared/srs.ts SM-2 简化调度纯函数面承载；ReviewView 组件 = 施工轮承载，```srs 围栏
 *  载体 + .kbmeta/srs.json 侧车零 front-matter 新键零笔记写入）/ graph=图谱视图
 *  （expert-team-25 it1 v0.31.0——research Cand-1；canvas 手写力导引 graph-layout.ts 纯函数层 +
 *  GraphView.tsx 组件层承载——零新增依赖零新增 token 零新增图标） */
export type ListViewMode = 'list' | 'calendar' | 'database' | 'weekly' | 'review' | 'graph';

/** 数据库子视图（0.18.0 批 2 C84 新增；prefs viewState.dbSubView 值域——字段级 normalize 缺键/
 *  非法值回落 table：table=表格投影（默认）/ board=看板（类型固定四列）；C85 不消费仅同频道持久化 */
export type DbSubView = 'table' | 'board';

/** 列表配置（config.json 的 list 段；旧版本配置文件缺失该段时 normalizeConfig 补默认，只新增不改旧） */
export interface ListConfig {
  sort: ListSortMode;
  density: ListDensityMode;
}

/**
 * 智能文件夹（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01 落册；Apple Notes
 * 智能文件夹/Bear 智能分组对标）：命名过滤快照——类型/标签/搜索三元组与列表过滤态同口径
 * （应用 = 过滤三元组写入）；id 唯一键（渲染层生成）；存 prefs.smartFolders 列表。
 */
export interface SmartFolder {
  id: string;
  name: string;
  /** 类型过滤（null = 不限——store filterType 值域同口径） */
  type: NoteType | null;
  /** 标签过滤（null = 不限） */
  tag: string | null;
  /** 搜索词（空串 = 不限） */
  query: string;
}

/**
 * 置顶与最近存储结构（.kbmeta/prefs.json，version=PREFS_VERSION；跨进程契约）。
 * 写权限归 PrefsService 独占；笔记 .md / front-matter / 思源属性 / MCP 零接触。
 */
export interface PrefsData {
  version: number;
  /** 置顶笔记 id（不剪枝：笔记入回收站后还原可恢复置顶） */
  pins: string[];
  /** 最近访问笔记 id（MRU 序，上限 RECENT_MAX；读与写都按 notes/<id>.md 存在性剪枝） */
  recent: string[];
  /** 标签名 → 色键（TAG_COLOR_KEYS 值域；0.13.0 批次 5-2 C46 新增；v1 文件迁移回落 {}；
   *  非法色键读取时剔除；陈旧标签色项不剪枝——标签回归即恢复颜色，克制） */
  tagColors: Record<string, string>;
  /** 笔记 id → 色键（TAG_COLOR_KEYS 值域；0.35.0 expert-team-25 it5 新增；v1 文件迁移回落 {}；
   *  非法色键读取时剔除；陈旧笔记色项不剪枝——笔记回归即恢复颜色，克制） */
  noteColors: Record<string, string>;
  /** 最近搜索词（MRU 序，上限 QUERY_HISTORY_MAX=10；0.13.0 批次 5-2 C47 新增，同 v2 版本追加
   *  不再 bump；v2 文件缺字段补默认 []；pushQuery 单一口径——trim/去重/截断/不可变） */
  queries: string[];
  /** 最近一次成功备份时间（ISO 8601 UTC 字符串；null = 从未备份；0.14.0 批次 3 C58 新增，
   *  同 v2 版本字段只增不 bump——C46/C47 模式延续；仅备份成功终态写入（取消/失败不记录）；
   *  core 直调 PrefsService.setLastBackupAt 场景（零新增 IPC）；v2 文件缺字段补默认 null；
   *  非字符串值 normalize 回落 null（宽松口径——时间串格式不校验，展示层格式化容错） */
  lastBackupAt: string | null;
  /** 锁定笔记 id 清单（0.14.0 批次 3 C55 新增，同 v2 版本字段只增不 bump；编辑态误改防护——
   *  tryBeginEditing 单一守卫入口消费；仅存本地 prefs 永不进 front-matter/noteFingerprint/同步记录
   *  （思源零破坏红线）；v2 文件缺字段补默认 []；非字符串项剔除；陈旧 id 无害保留不剪枝） */
  locks: string[];
  /** 媒体播放位置记忆（媒体相对路径归一化 key → 上次 currentTime 秒；iter50-post5 新增，
   *  同 v2 版本字段只增不 bump——C46/C47/C55 模式延续；MediaPlayer timeupdate 节流(≈1s)/
   *  pause/卸载 flush 经 prefs:setMediaState 写入（受控例外唯一新频道，C75 先例登记）；
   *  ended 置 0 使下次从头；v2 文件缺字段补默认 {}；键非空字符串/值有限非负才收（脏数据剔除）；
   *  陈旧 key 无害保留不剪枝（媒体删除即自然废弃，克制——locks 同口径）；仅存本地 prefs 零笔记写入 */
  mediaPositions: Record<string, number>;
  /** 上次媒体音量（0–1；iter50-post5 新增，同 v2 版本字段只增不 bump；volumechange 节流持久化、
   *  loadedmetadata 恢复；v2 文件缺字段补默认 1（默认音量=现状零回归）；非 [0,1] 有限数回落 1；
   *  跨媒体共享单值（视频/音乐同口径——用户裁定「音量记忆」未分媒体粒度） */
  mediaVolume: number;
  /** 视图态（0.18.0 批 2 C85/C84 新增，PREFS_VERSION 2→3 bump——batch2 设计 §1.2 裁定；零键增量
   *  惯例：键缺失 = 默认（viewMode list / dbSubView table）天然成立，v2 文件读齐迁移不主动补写
   *  viewState 键，首次 setViewState 写即自然落盘。0.20.0 批 4 C99 split 子键增补——
   *  PREFS_VERSION 3→4 bump 触发面 §2.4）。字段级 normalize（C46 tagColors 先例口径——
   *  缺键/非法值静默回落 list/table 非 ValidationError 中断）；浏览月份/选中日期为组件本地瞬态
   *  不落盘（uiux §5.4 纯 UI 瞬态档）；仅存本地 prefs——笔记 .md/思源指纹/同步记录零接触 */
  viewState?: {
    /** 列表视图模式（list/calendar/database；缺省 list = 现状列表视图零回归） */
    viewMode?: ListViewMode;
    /** 数据库子视图（table/board；缺省 table——C84 表格/看板子视图缺省表格） */
    dbSubView?: DbSubView;
    /** 分屏布局（0.20.0 批 4 C99 新键——§2.4 键设计锁定：enabled 缺省 false = 现状单 pane
     *  零回归 / ratio 缺省·非法 0.5、clamp [0.2,0.8]（§2.3 分隔条拖拽界）——字段级 normalize
     *  C46 宽容口径（enabled 非布尔回落 false / ratio 非有限数回落 0.5 静默非报错中断）；
     *  零键增量惯例：split 键缺失 = 默认天然成立（v3 文件迁移零主动补写，getData 读齐回落，
     *  首次 setViewState({split}) 写即自然落盘——v2 viewState 键先例口径同款） */
    split?: {
      enabled?: boolean;
      ratio?: number;
    };
  };
  /** 智能文件夹列表（expert-team-25 it3 v0.33.0 新增——字段只增不 bump C46/C47/C55/
   *  iter50-post5 先例族同口径：老 v4 文件缺字段由 normalizeSmartFolders 补默认 []；
   *  写通道 prefs:setSmartFolders 全量替换（PrefsSetSmartFoldersPayload）；仅存本地 prefs——
   *  笔记 .md/指纹/思源同步记录零接触） */
  smartFolders: SmartFolder[];
}

/** 应用配置（userData/config.json 持久化结构） */
export interface AppConfig {
  /** 知识库根目录（用户数据目录，与代码目录分离） */
  kbRoot: string;
  /** 媒体目录布局 */
  mediaLayout: MediaLayout;
  /** MCP 配置 */
  mcp: McpConfig;
  /** 思源笔记同步配置（0.6.0 新增；旧版本配置文件缺失该段时补默认值，不改动已有设置） */
  siyuan: SiyuanConfig;
  /** 全局快捷键配置（0.8.0 C23 新增；normalizeConfig 保证补默认，必选） */
  shortcuts: ShortcutsConfig;
  /** 阅读排版配置（0.9.0 批次 2 C19 新增；normalizeConfig 保证补默认，必选） */
  reading: ReadingConfig;
  /** 主题配置（0.9.0 批次 2 C14 新增；normalizeConfig 保证补默认 light，必选） */
  theme: ThemeConfig;
  /** 列表排序配置（0.12.0 批次 5-1 C33 新增；normalizeConfig 保证补默认 updated，必选） */
  list: ListConfig;
  /** 窗口尺寸记忆（0.16.0 批次 5 T04 C79 新增；主进程专属段——不入 ConfigPatch/渲染层零改动；
   *  可选段口径：normalizeConfig 缺省/非法省略键（不补默认键——「无记录」= 首启 1280×840 现状默认零回归，
   *  与 C33「必选补默认」族语义差异如实登记设计 D4①）；x/y 可缺省回落 Electron 默认居中 */
  window?: WindowBounds;
  /** 新建笔记默认模板（0.16.0 批次 5 T06 C80 新增；第十段——渲染层驱动段经 ConfigPatch.templates 补丁；
   *  名字引用口径 OQ8① 定稿：模板删除回落空白而非冻结旧内容；undefined/空串 = 无默认零回归 */
  templates?: TemplatesConfig;
  /** 定时备份配置（0.17.0 批次 1 C91 新增——第十一段；可选段零键增量：缺省 = 定时关闭，
   *  现状手动备份行为零回归；normalizeConfig 字段级宽容归一——非法字段省略键、
   *  段空/全非法/非对象整段省略（window/templates 段同纪律）；保存期校验闸见
   *  ipc-handlers validateBackupPatch，执行期复核见 main/backup-scheduler） */
  backup?: BackupScheduleConfig;
  /** AI 问答配置（0.19.0 批 3 C95 新增——第十二段；可选段零键增量：缺省 = 未启用
   *  （EARS「默认关闭」opt-in），现状本地特性行为零回归；密钥不在本段——safeStorage
   *  专档 userData/ai-secret.enc（apiKey 仅 ConfigPatch 传输面，mergeConfigPatch 剥离
   *  不落盘）；渲染层可见面经 toPublicConfig 派生（toAiConfigPublic——hasKey 布尔） */
  ai?: AiConfig;
}

/** 模板配置（0.16.0 批次 5 T06 C80——templates 段字段形态） */
export interface TemplatesConfig {
  /** 默认模板名（内置名或自定义模板名精确引用；空/缺省 = 无默认——createBlankNote 现状空白恒等） */
  defaultTemplate?: string;
}

/** 定时备份配置（0.17.0 批次 1 C91——config.json backup 段字段形态；system-design §2.1 Schema 终稿，
 *  C-6 目标目录锁定裁定：dir 键 = dialog:chooseDir 选定 + config:set 持久化，否决会话内存沿用与固定默认目录两案） */
export interface BackupScheduleConfig {
  /** 缺省/false = 定时关闭（opt-in——自动写盘行为须用户显式开启；现状手动备份行为零回归） */
  enabled?: boolean;
  /** 计划频率：daily = 自然日（本地日历日界）；weekly = 自然周（本地周一 00:00 为周界）——截止时刻制（PRD 锁定两档） */
  frequency?: 'daily' | 'weekly';
  /** 保留代数 N：整数 1-99；缺省 = 不启用滚动淘汰（全保留）——EARS「While 保留策略启用」的光学 */
  retention?: number;
  /** 目标目录（备份根，库外绝对路径）；enabled=true 时必填（保存期校验 + 执行期复核双闸——system-design §2.1 约束 1） */
  dir?: string;
}

/** AI 问答配置（0.19.0 批 3 C95——config.json ai 段第十二段；OQ4 代理裁定/safeStorage 终裁
 *  system-design §2.2/§8；window/templates/backup 三段先例同族零键增量惯例） */
export interface AiConfig {
  /** 启用开关（缺省 false = 默认关闭——EARS「默认关闭」opt-in 总开关；非敏感 UI 态键） */
  enabled?: boolean;
  /** OpenAI 兼容端点基址（http/https——validateAiPatch URL 校验危险协议阻断；拼接规则
   *  去尾斜杠 + /chat/completions——用户配置基址面 system-design §2.3） */
  baseUrl?: string;
  /** 模型名（以端点文档为准——ask 受理闸非空判据源） */
  model?: string;
  /**
   * API 密钥（**IPC 传输面字段仅**——ConfigPatch.ai 一次性载荷「省略=保持、空串=清除」
   * 思源 Token 同族语义：main 侧 safeStorage 加密落 userData/ai-secret.enc 专档，
   * mergeConfigPatch 剥离——**绝不落盘 config.json**（spec L91/L213 绝对清单 + OQ4 终裁）；
   * 显示面恒 hasKey 布尔派生（toAiConfigPublic——渲染层永不见真实值）
   */
  apiKey?: string;
}

/** config:get 返回给渲染层的 ai 段公开面：apiKey 恒为空串，另附 hasKey
 * （SiyuanConfigPublic token/hasToken 同构先例——「真实密钥只存在于主进程内存与磁盘
 * （safeStorage 专档），永不回渲染层」口径承接；OQ4 代理裁定） */
export interface AiConfigPublic {
  enabled: boolean;
  baseUrl: string;
  model: string;
  /** 恒为空串：真实密钥永不返回渲染层 */
  apiKey: '';
  /** 是否已保存密钥（存在性布尔披露——「未配置」引导态判据源） */
  hasKey: boolean;
  /** 系统加密不可用降级登记（true = 密钥仅会话内存有效——UI 披露文案面；Windows DPAPI
   *  常态缺席——防御登记非预期常态，system-design §8 终裁建议第 4 条零静默降级） */
  keyDegraded?: boolean;
}

/** 窗口边界记录（0.16.0 批次 5 T04 C79——window 段字段形态；clampWindowBounds 消费 + 主进程写缝写入） */
export interface WindowBounds {
  /** 窗口左上角 X 坐标（可缺省——回落 Electron 默认居中；多显示器断开 clamp 兜底） */
  x?: number;
  /** 窗口左上角 Y 坐标（可缺省——同上） */
  y?: number;
  /** 窗口宽度（正整数；clamp minWidth 下限钳制） */
  width: number;
  /** 窗口高度（正整数；clamp minHeight 下限钳制） */
  height: number;
}

// ---- 思源笔记同步（0.6.0）----

/** 同步方向：push=本地→思源；pull=思源→本地 */
export type SiyuanSyncDirection = 'push' | 'pull';

/** 同步模式：manual=用户发起；auto=自动推送（默认关闭，P0-23） */
export type SiyuanSyncMode = 'manual' | 'auto';

/** 思源笔记本（lsNotebooks / createNotebook 的公开字段；已关闭与已加密在界面置灰） */
export interface SiyuanNotebook {
  id: string;
  name: string;
  icon: string;
  /** 已关闭的笔记本不在索引中，其中的文档 SQL 查不到（不算悬挂，不触发删除） */
  closed: boolean;
  /** 加密笔记本本期不支持（界面置灰并标注） */
  encrypted: boolean;
  unlocked: boolean;
}

/** 保护阈值设置（设计 1.9 / 1.7②，均可在设置中调整） */
export interface SiyuanThresholds {
  /** 单次更新 ≥ N 篇触发大规模保护 */
  largeUpdateCount: number;
  /** 单次新增 ≥ N 篇触发大规模保护 */
  largeCreateCount: number;
  /** 批量删除保护：候选数 ≥ min(batchDeleteCount, 已同步篇数 × batchDeleteRatio) 时默认不删除 */
  batchDeleteCount: number;
  batchDeleteRatio: number;
}

/** 「测试连接」的结果状态（随配置持久化；指纹与当前「地址+Token」不符即视为未测试，P0-03） */
export interface SiyuanConnectionState {
  /** 上次成功测试时「地址+Token」的指纹（SHA-256）；只读与版本过低不写入，同样视为未通过 */
  testedFp: string;
  /** 上次测试到的思源版本号（空串=从未测到） */
  version: string;
  /** 上次成功测试时的笔记本数 */
  notebookCount: number;
  /** 上次测试是否发现只读（只读实例推送与拉取都不可发起，P0-02） */
  readonly: boolean;
  /** 上次测试时间（ISO 8601 UTC，含失败的测试，供设置页展示） */
  testedAt: string;
}

/** 思源同步配置（config.json 的 siyuan 段；Token 只存主进程，不回显渲染层） */
export interface SiyuanConfig {
  /** 思源地址（http://host:port） */
  baseUrl: string;
  /** API token（在思源「设置 → 关于」中查看；config:get 恒返回空串） */
  token: string;
  /** 自动推送开关（默认关闭） */
  autoPush: boolean;
  thresholds: SiyuanThresholds;
  connection: SiyuanConnectionState;
}

/** config:get 返回给渲染层的 siyuan 段：token 恒为空串，另附 hasToken（S7） */
export interface SiyuanConfigPublic {
  baseUrl: string;
  /** 恒为空串：真实 Token 永不返回渲染层 */
  token: '';
  /** 是否已保存 Token */
  hasToken: boolean;
  /**
   * 当前「地址 + Token」是否已通过连接测试（主进程算指纹比对；只读实例同样视为未通过，P0-02/P0-03）。
   * 渲染层拿不到 Token，同步入口与自动推送开关的可用性只能靠该标志判断。
   */
  connectionPassed: boolean;
  autoPush: boolean;
  thresholds: SiyuanThresholds;
  connection: SiyuanConnectionState;
}

/** config:get / config:set 返回的配置视图：与 AppConfig 同构，siyuan 段做 Token 掩码、
 *  ai 段做密钥掩码（0.19.0 批 3 C95——apiKey 恒空串 + hasKey 派生，OQ4/safeStorage 终裁） */
export interface AppConfigPublic extends Omit<AppConfig, 'siyuan' | 'ai'> {
  siyuan: SiyuanConfigPublic;
  ai?: AiConfigPublic;
}

/** 「测试连接」结果分类（六种用户可感知结果 + 限流；文案见设计 1.13） */
export type SiyuanConnectionKind =
  | 'success'
  | 'token-invalid'
  | 'rate-limited'
  | 'timeout'
  | 'unreachable'
  | 'version-too-low'
  | 'readonly'
  | 'sql-unavailable';

/** 「测试连接」结果（siyuan:testConnection 响应） */
export interface SiyuanConnectionResult {
  ok: boolean;
  kind: SiyuanConnectionKind;
  /** 面向用户的说明（简体中文，文案与设计 1.13 一致） */
  message: string;
  /** 思源版本号（探测到时给出） */
  version?: string;
  /** 笔记本数（成功时给出） */
  notebookCount?: number;
  /** 是否只读实例 */
  readonly?: boolean;
  /** 思源所在机器的时区偏移（分钟，东正西负）；null=探测失败，退回按本机时区换算 */
  timezoneOffsetMinutes?: number | null;
  /** 时区探测失败退回本机时区时的说明 */
  timezoneNote?: string;
}

/** 同步运行阶段（P0-20）：connect → scan → media → write → verify → done */
export type SyncPhase = 'connect' | 'scan' | 'media' | 'write' | 'verify' | 'done';

/** 同步运行状态机（设计 1.4）；interrupted=应用退出/被强杀，下次启动可见、再次同步即续跑 */
export type SyncRunState =
  | 'prechecking'
  | 'waiting-confirm'
  | 'running'
  | 'completed'
  | 'cancelled'
  | 'failed'
  | 'interrupted';

/** 预览确认原因（设计 1.4）：命中任一项都必须停在 waiting-confirm */
export type SyncConfirmReason =
  | 'first-sync'
  | 'conflict'
  | 'has-delete'
  | 'batch-delete'
  | 'large-scale'
  | 'target-unconfirmed'
  | 'inbound-refs';

/** inbound-refs 的单个文档明细（预览逐篇展示；noteId/docId 供点击定位） */
export interface SyncInboundDoc {
  noteId?: string;
  docId?: string;
  /** 文档标题（思源侧标题优先，回退本地笔记标题） */
  title?: string;
  /** 该文档内部块被引用的处数 */
  refCount: number;
}

/** siyuan:progress 推送载荷（节流为每 300 毫秒至多一条） */
export interface SyncProgress {
  runId: string;
  phase: SyncPhase;
  /** 当前项序号（i/n 的 i） */
  current: number;
  /** 总项数（i/n 的 n） */
  total: number;
  /** 0-100；未知时为 null */
  percent: number | null;
  /** 速度（如 1.23MiB/s） */
  speed?: string;
  /** 剩余时间（如 00:12） */
  eta?: string;
  successCount: number;
  failCount: number;
  /** 当前项说明（笔记标题或媒体文件名） */
  currentItem?: string;
  /** 面向用户的阶段说明 */
  message?: string;
}

/** 一次同步的结果计数 */
export interface SyncRunCounts {
  added: number;
  updated: number;
  deleted: number;
  conflicts: number;
  skipped: number;
  /** 媒体文件数与总字节数（预览与结果都展示） */
  mediaCount: number;
  mediaBytes: number;
}

/** 结果中的单个问题项（失败/冲突/降级/跳过；界面可点击定位到笔记，设计 1.12） */
export interface SyncRunIssue {
  noteId?: string;
  docId?: string;
  /** 笔记标题或文档标题（展示用） */
  title?: string;
  /** 简体中文说明 */
  message: string;
}

/** 同步运行快照（siyuan:start / siyuan:confirm 响应，也是顶栏状态入口的数据源） */
export interface SyncRunSnapshot {
  runId: string;
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  state: SyncRunState;
  startedAt: string;
  finishedAt?: string;
  /** state=waiting-confirm 时非空：停下等确认的原因 */
  confirmReasons: SyncConfirmReason[];
  counts: SyncRunCounts;
  /** 内部块被其他文档引用的篇数与处数（inbound-refs 预览，S11） */
  docsWithInboundRefs: number;
  inboundRefCount: number;
  /** inbound-refs 逐篇明细（预览逐篇展开文档标题与引用处数、可点击定位，S11） */
  inboundDocs?: SyncInboundDoc[];
  /** 最近一次进度（running 期间随推送更新） */
  progress?: SyncProgress;
  /** 失败/取消/完成的用户可读说明（简体中文） */
  message?: string;
  /** 待手动处理事项（自动推送零写入场景的常驻提示，如「N 篇删除待手动推送」） */
  pending?: string[];
  /** 问题项列表（失败/冲突/降级/跳过；预览与结果都展示） */
  issues?: SyncRunIssue[];
}

/** 单次同步运行汇总（持久化在同步记录 lastRuns，最近 20 次，含中断的那次） */
export interface SyncRunSummary {
  runId: string;
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  state: SyncRunState;
  startedAt: string;
  finishedAt?: string;
  counts: SyncRunCounts;
  message?: string;
}

/** siyuan:getOverview 响应：面板打开与应用启动时拉取，避免漏掉订阅前的进度 */
export interface SyncOverview {
  /** 当前或最近一次运行（从未运行时为 null） */
  run: SyncRunSnapshot | null;
  lastRuns: SyncRunSummary[];
  /** 自动推送常驻提示（无待处理事项时为 null） */
  autoPushHint: string | null;
}

/** 笔记的思源关联信息（来源路径与徽标；MCP get_note 只读返回，P1-11/P1-13） */
export interface SyncAssociation {
  docId: string;
  notebookId: string;
  /** 来源路径（思源 hpath，如「工作笔记/项目/某文档」） */
  hPath: string;
  /** 关联来源：push=推送建立；pull=拉取建立 */
  origin: 'push' | 'pull';
  /** 上次同步时间（ISO 8601 UTC） */
  syncedAt: string;
  /** 含不完整内容（降级转换，P0-14 徽标） */
  lossy: boolean;
  /** 媒体不完整（P0-19 徽标） */
  mediaIncomplete: boolean;
}

/** 同步计划的单项动作 */
export type SyncPlanAction = 'create' | 'update' | 'delete-remote' | 'trash-local' | 'skip';

/** 计划项（T02 计划器产出；字段以设计 1.7/1.9 为准） */
export interface SyncPlanItem {
  noteId: string;
  action: SyncPlanAction;
  /** 文档 ID（更新/删除时给出） */
  docId?: string;
  /** 是否冲突项（本地与思源都改过） */
  conflict?: boolean;
  /** 内部块被其他文档引用的处数（inbound-refs，未命中为 0） */
  inboundRefCount?: number;
  /** 跳过/待处理原因（简体中文，进结果列表） */
  reason?: string;
  /** 本地内容指纹（执行成功后写回记录） */
  localHash?: string;
}

/** 计划计数（预览展示：新增/更新/删除/冲突/跳过） */
export interface SyncPlanCounts {
  added: number;
  updated: number;
  deleted: number;
  conflicts: number;
  skipped: number;
}

/** 同步计划（T02 纯函数产出） */
export interface SyncPlan {
  direction: SiyuanSyncDirection;
  items: SyncPlanItem[];
  counts: SyncPlanCounts;
  confirmReasons: SyncConfirmReason[];
  /** 是否允许执行删除（六条保护全过才为 true，S2–S6） */
  deleteAllowed: boolean;
  /** 是否达到批量删除阈值（达到时只有 proceed-with-delete 才删除） */
  batchDeleteProtected: boolean;
}

// ---- 批量操作（0.7.0）----

/**
 * 批量操作类型：trash=移入回收站；tag=打标签；restore=还原；export=导出；
 * undo=撤销（0.10.0 批次 3 C27 只增——仅经 bulk:progress 终态推送表达，bulk:start 仍拒 undo，
 * VALID_OPERATIONS 不变）。
 */
export type BulkOperation = 'trash' | 'tag' | 'restore' | 'export' | 'undo';

/** 批量标签模式：add=并集（幂等，已有者不重复）；remove=差集（只删指定标签） */
export type BulkTagMode = 'add' | 'remove';

/** 批量操作单条结果状态 */
export type BulkItemStatus = 'success' | 'skip' | 'fail';

/** 批量结果中的单条问题（失败或跳过，简体中文原因） */
export interface BulkIssue {
  /** 笔记 id */
  id: string;
  /** 笔记标题（展示用；读取不到时可省略） */
  title?: string;
  /** 简体中文原因 */
  message: string;
}

/** 批量操作终态结果（bulk:progress 终态推送附带） */
export interface BulkResult {
  operation: BulkOperation;
  successCount: number;
  skipCount: number;
  failCount: number;
  /** 逐条失败/跳过清单（简体中文原因） */
  issues: BulkIssue[];
  /** 仅导出：导出目录（绝对路径） */
  exportDir?: string;
  /** 仅导出：复制的媒体文件数 */
  mediaCopied?: number;
  /** 仅导出：存在缺失媒体引用的笔记篇数 */
  mediaMissingNotes?: number;
  /** 仅打标成功篇：任务前快照引用（0.10.0 批次 3 C27 只增；渲染层撤销记录的唯一还原依据） */
  undoSnapshots?: Array<{ id: string; file: string }>;
}

/** bulk:progress 推送载荷（执行期间逐条推送；终态附带 result） */
export interface BulkProgress {
  runId: string;
  operation: BulkOperation;
  /** running=执行中；completed/cancelled/failed=终态 */
  state: 'running' | 'completed' | 'cancelled' | 'failed';
  /** 当前项序号（i/n 的 i） */
  current: number;
  /** 总条数（i/n 的 n） */
  total: number;
  successCount: number;
  skipCount: number;
  failCount: number;
  /** 当前项说明（笔记标题或 id） */
  currentItem?: string;
  /** 面向用户的说明（终态附带） */
  message?: string;
  /** 终态（completed/cancelled/failed）附带的结果 */
  result?: BulkResult;
}

/** 批量执行上下文：取消信号 + 逐条进度回调（纯数据，不依赖 electron） */
export interface BulkRunContext {
  signal: AbortSignal;
  /**
   * 单条完成回调（每条判定后调用）：done=已处理条数、total=总条数、
   * currentItem=笔记标题或 id、status=该条结果（供编排层累计运行中计数）。
   */
  onItemDone?: (done: number, total: number, currentItem?: string, status?: BulkItemStatus) => void;
}

/** 批量执行统计（BulkService/ExportService 产出；编排层据此转 BulkProgress/BulkResult） */
export interface BulkOutcome {
  successCount: number;
  skipCount: number;
  failCount: number;
  issues: BulkIssue[];
  /** 是否被取消（取消后已完成部分保留，剩余不再处理） */
  cancelled: boolean;
  /** 已处理条数（success + skip + fail） */
  doneCount: number;
  /** 打标成功篇的任务前快照引用（0.10.0 批次 3 C27 只增；编排层复制入 BulkResult.undoSnapshots） */
  undoSnapshots?: Array<{ id: string; file: string }>;
}

/** 回收站计数（清空回收站确认弹窗用） */
export interface BulkTrashCounts {
  /** 回收站笔记数 */
  noteCount: number;
  /** .trash/media/ 下媒体文件数（递归计数，跳过 .tmp） */
  mediaCount: number;
}

// ---- 本地版本历史（0.10.0 批次 3 C05）----

/** 快照来源（编码于快照文件名，零 sidecar）：auto=自动（保存钩子）/ manual=手动 / bulk=批量打标前 / safety=还原前 */
export type HistorySource = 'auto' | 'manual' | 'bulk' | 'safety';

/** 单条版本快照条目（.kbmeta/history/<noteId>/<ts>__<source>.md；ts 与 source 编码于文件名） */
export interface HistoryEntry {
  /** 快照文件名（<yyyyMMdd-HHmmss-SSS>__<source>.md；同毫秒冲突追加 -2/-3 序号） */
  file: string;
  /** 快照时间（ISO 8601，由文件名 ts 本地时间换算） */
  ts: string;
  /** 来源 */
  source: HistorySource;
  /** 快照字节数 */
  bytes: number;
}

/** 快照存储体检（P1：设置页存储体检面板摘要行；孤儿目录仅列清单不自动删除，OQ4 保守裁定） */
export interface HistoryStats {
  /** 有快照的笔记篇数（.kbmeta/history/ 子目录数） */
  dirs: number;
  /** 快照总份数 */
  files: number;
  /** 快照总字节数 */
  bytes: number;
  /** 孤儿目录 id 清单（id 在 notes/ 与 .trash/ 均不存在；仅列清单不自动删除） */
  orphanIds: string[];
}

// ---- 一键全库备份与还原（0.11.0 批次 4 C06）----

/**
 * 备份清单（成功完成未取消才写 <产物目录>/backup-manifest.json，原子写）。
 * 不完整产物无身份：取消或任务级致命失败不写；单文件失败计 failCount/issues 仍写
 * （忠实副本语义：失败如实披露）。还原校验的身份锚（manifest 门禁）。
 */
export interface BackupManifest {
  /** 清单结构版本 */
  version: 1;
  /** 备份完成时刻（ISO 8601 UTC） */
  createdAt: string;
  /** 应用版本（main 以 app.getVersion() 注入；core 不 import electron） */
  appVersion: string;
  /** 库根目录名 = path.basename(kbRoot) */
  vaultName: string;
  /** notes/ 下成功复制的 .md 篇数 */
  noteCount: number;
  /** media/ 下成功复制的文件数（含孤儿媒体——忠实副本） */
  mediaCount: number;
  /** 复制总字节数 */
  bytes: number;
  /** 复制耗时（毫秒） */
  durationMs: number;
  /** 单文件失败计数（0 = 全数成功） */
  failCount: number;
  /** 逐条失败清单（简体中文原因；path = 库内相对路径） */
  issues: Array<{ path: string; message: string }>;
}

/** 备份终态结果（backup:start 等待完成；终态同时经 backup:progress 推送携带） */
export interface BackupRunResult {
  /** 产物目录（<用户目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]） */
  targetDir: string;
  /** 是否被取消（取消后已完成部分保留；产物不完整、无 manifest） */
  cancelled: boolean;
  /** 清单（null = 取消或任务级失败——不完整产物无身份） */
  manifest: BackupManifest | null;
  /** 已处理条数 / 枚举总条数 */
  doneCount: number;
  totalCount: number;
  /** 已复制字节数 */
  bytesCopied: number;
  /** 逐条失败清单（简体中文） */
  issues: Array<{ path: string; message: string }>;
  /** P1 自检：重扫产物目录与 manifest 计数/字节比对（仅 manifest 写入后执行；差异披露不修正） */
  selfCheck?: { ok: boolean; diff?: string };
}

/** 还原预览（manifest 门禁 + id 集合 diff 统计；valid=false 时 reason 为简体中文拒绝原因） */
export interface RestorePreview {
  /** 门禁是否通过（manifest 存在且可解析且必备字段齐 + notes/ 子目录存在） */
  valid: boolean;
  /** 门禁拒绝原因（简体中文；valid=true 时缺省） */
  reason?: string;
  /** manifest.createdAt（有效时） */
  backupCreatedAt?: string;
  /** 将覆盖篇数（备份 id ∩ 当前库 id） */
  overwriteCount: number;
  /** 将新增篇数（备份独有 id） */
  newCount: number;
  /** 备份媒体总数 */
  mediaTotal: number;
  /** 当前库缺失待复制媒体数 */
  mediaToCopy: number;
  /** 不可恢复坏文件数（备份 notes/ 下 codec 解析失败或非 UUID id；设计 1.4.2 披露口径，只增可选字段） */
  badCount?: number;
}

/** 还原终态结果（保守合并：只触碰 notes/ 与 media/；永不删除备份外笔记） */
export interface RestoreResult {
  /** 是否被取消（取消后已完成部分保留） */
  cancelled: boolean;
  /** 覆盖更新篇数（id 已存在 → safety 快照 + update） */
  updatedCount: number;
  /** 新增篇数（id 不存在 → create 保留原 id 与 createdAt） */
  createdCount: number;
  /** 媒体复制数（缺失才复制） */
  mediaCopied: number;
  /** 媒体同名跳过数（不覆盖现有字节） */
  mediaSkipped: number;
  /** 逐条问题清单（坏文件/冲突/失败；简体中文；path = 备份内相对路径） */
  issues: Array<{ path: string; message: string }>;
}

/** backup:progress 推送载荷（执行期间逐条推送；终态附带 result 与摘要） */
export interface BackupProgressEvent {
  /** running=执行中；done/cancelled/error=终态 */
  phase: 'running' | 'done' | 'cancelled' | 'error';
  /** 已处理条数 */
  done: number;
  /** 总条数 */
  total: number;
  /** 已复制字节数 */
  bytesCopied: number;
  /** 当前条目相对路径 */
  title: string;
  /** 终态携带（备份 BackupRunResult / 还原 RestoreResult） */
  result?: BackupRunResult | RestoreResult;
  /** 终态摘要（简体中文） */
  message?: string;
}

/** 备份/还原执行上下文：取消信号 + 逐条进度回调（纯数据，不依赖 electron；BulkRunContext 同构惯例） */
export interface BackupRunContext {
  signal: AbortSignal;
  onProgress?: (e: Omit<BackupProgressEvent, 'phase' | 'result' | 'message'>) => void;
}

// ---- 导入生态（0.11.0 批次 4 C10）----

/** 导入扫描样本条目（前 IMPORT_SCAN_SAMPLE_MAX 条；relPath = 选中文件夹内相对路径，title = 回退链解析结果） */
export interface ImportScanItem {
  relPath: string;
  title: string;
}

/** 导入扫描结果（文件夹导入一律经此预览确认——防呆；insideVault 警示不拦截） */
export interface ImportScanResult {
  /** 选中文件夹（绝对路径） */
  dir: string;
  /** 选中目录位于知识库内（规范化、Windows 大小写不敏感；警示「导入将产生重复笔记」） */
  insideVault: boolean;
  /** 枚举到的 .md 文件数（递归、大小写不敏感、跳过点号隐藏目录） */
  fileCount: number;
  /** 前 10 条样本（相对路径字典序） */
  samples: ImportScanItem[];
  /** 可本地化媒体引用总数（三形态提取、按源目录解析存在性判定，全量扫描） */
  mediaRefCount: number;
  /** 与库内标题同名计数（信息性披露——精确匹配不清洗不归一，UNCLEAR-6） */
  duplicateTitleCount: number;
  /** fileCount > IMPORT_WARN_FILE_MAX 警示（「文件较多，请确认范围」） */
  tooManyFiles: boolean;
}

/** 导入终态结果（纯新增零合并：既有笔记零触碰；源文件夹只读） */
export interface ImportRunResult {
  /** 是否被取消（取消后已完成部分保留） */
  cancelled: boolean;
  /** 成功新建篇数（id 恒新 UUID） */
  createdCount: number;
  /** 失败篇数（逐条 issues 简体中文原因） */
  failedCount: number;
  /** 媒体本地化成功数（改写为库根相对 media/ 路径） */
  mediaCopied: number;
  /** 缺失媒体引用数（引用原样保留） */
  mediaMissing: number;
  /** 逐条问题清单（source = 源相对路径；简体中文） */
  issues: Array<{ source: string; message: string }>;
}

/** import:progress 推送载荷（执行期间逐条推送；终态附带 result 与摘要） */
export interface ImportProgressEvent {
  /** running=执行中；done/cancelled/error=终态 */
  phase: 'running' | 'done' | 'cancelled' | 'error';
  /** 已处理条数 */
  done: number;
  /** 总条数 */
  total: number;
  /** 当前条目（源相对路径） */
  title: string;
  /** 终态附带 */
  result?: ImportRunResult;
  /** 终态摘要（简体中文） */
  message?: string;
}

/** 导入执行上下文：取消信号 + 逐条进度回调（纯数据，不依赖 electron；BackupRunContext 同构惯例） */
export interface ImportRunContext {
  signal: AbortSignal;
  onProgress?: (e: Omit<ImportProgressEvent, 'phase' | 'result' | 'message'>) => void;
}

// ---- 标签治理（0.12.0 批次 5-1 C40）----

/** 标签治理终态结果（tag:rename / tag:merge 响应；镜像 BulkIssue 形态——types.ts L484-491 同款） */
export interface TagGovernResult {
  /** 成功更新篇数 */
  successCount: number;
  /** 失败篇数（单条失败不中断——已完成部分保留） */
  failCount: number;
  /** 逐条失败清单（简体中文原因；title 读取不到时可省略） */
  issues: Array<{ id: string; title?: string; message: string }>;
}

/**
 * 重命名引用同步终态结果（note:rewriteRefs 响应；0.13.0 批次 5-2 C43——镜像 TagGovernResult 形态）：
 * body 有变 → 自动快照合法触发（每篇被改笔记可经历史面板还原，D1 辨析）。
 */
export interface RenameRefsResult {
  /** 成功改写篇数（replaced=0 计 skip 不入本计数——并发已改） */
  successCount: number;
  /** 失败篇数（单条失败不中断——已完成部分保留） */
  failCount: number;
  /** 逐条失败清单（简体中文原因；title 读取不到时可省略） */
  issues: Array<{ id: string; title?: string; message: string }>;
}

/** 存储体检报告（设置页展示 + 孤儿清理依据） */
export interface StorageReport {
  /** 三大目录字节数（notes / media / trash） */
  dirSizes: {
    notes: number;
    media: number;
    trash: number;
  };
  /** 知识库总字节数（三目录之和） */
  totalBytes: number;
  /** 活跃笔记数 */
  noteCount: number;
  /** 回收站笔记数 */
  trashCount: number;
  /** 未被任何笔记引用的孤儿媒体（相对路径 + 字节数） */
  orphans: Array<{
    /** 相对知识库根目录的路径（如 media/images/x.png） */
    relPath: string;
    size: number;
  }>;
  /** 版本历史快照统计（0.10.0 批次 3 C05 P1；未注入 HistoryService 时缺省不渲染该摘要行——只增可选字段） */
  history?: HistoryStats;
  /** 媒体目录细分字节数（0.15.0 批次 4 C71，设计 §1.5：fixed 布局三子目录分解——dirSizes.media
   *  的细分分解，和 = media 恒等；flat 布局三值 0 诚实口径；缺失子目录 = 0；只增可选字段——
   *  history? 先例同款形态；运行时契约字段非持久化，零 prefs 零 config） */
  mediaDetail?: { images: number; videos: number; audio: number };
}