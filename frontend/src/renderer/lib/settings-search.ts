/**
 * 设置搜索匹配（0.16.0 批次 5 T07 C81，设计 D8——OQ9 定夺）：
 * 匹配元数据常量表 SETTINGS_ROWS（行 id + label 文本 + 所属语义分区名——分区名仅作匹配
 * 元数据**不渲染**：既有结构无分区标题字段，UNCLEAR-8 登记「分区标题命中」验收口径经元数据达成）
 * + filterSettingsRows 纯函数（label 大小写不敏感子串命中 → 保留；query 命中任一分区名 →
 * 该分区全部行保留；空 query → 全量 id 集——清空全量恢复现状零回归）。
 * 过滤实现 = SettingsDialog 条件渲染（OQ9② 倾向定稿——隐藏行不占滚动空间；结构断言适配）。
 */

/** 设置行元数据（id 唯一；label = 行可见文本匹配源；section = 语义分区名——不渲染） */
export interface SettingsRowMeta {
  id: string;
  label: string;
  section: string;
}

/**
 * 设置行清单（与 SettingsDialog form-row 一一对应——顺序 = 渲染序；完整性由单测钉死：
 * 行 id 全局唯一 + 分区名清单钉死 + 组件源码逐 id show() 接线断言）。
 */
export const SETTINGS_ROWS: ReadonlyArray<SettingsRowMeta> = [
  { id: 'kb-root', label: '知识库根目录', section: '知识库与媒体' },
  { id: 'media-layout', label: '媒体目录布局', section: '知识库与媒体' },
  { id: 'theme', label: '主题', section: '外观' },
  { id: 'list-density', label: '列表密度', section: '外观' },
  { id: 'default-template', label: '默认模板', section: '外观' },
  { id: 'reading-font-size', label: '阅读字号', section: '阅读' },
  { id: 'reading-line-width', label: '阅读行宽', section: '阅读' }, // expert-team-25 it4（分区名复用「阅读」零钉碰）
  { id: 'shortcuts-enabled', label: '启用全局快捷键', section: '通用' },
  { id: 'siyuan-url', label: '思源地址', section: '思源笔记同步' },
  { id: 'siyuan-token', label: 'API Token', section: '思源笔记同步' },
  { id: 'siyuan-connection', label: '连接状态', section: '思源笔记同步' },
  { id: 'siyuan-autopush', label: '自动推送', section: '思源笔记同步' },
  { id: 'siyuan-thresholds', label: '保护阈值', section: '思源笔记同步' },
  { id: 'mcp-transport', label: '传输方式', section: 'MCP 服务' },
  { id: 'mcp-port', label: 'HTTP 端口', section: 'MCP 服务' },
  { id: 'mcp-autostart', label: '启动时自动运行', section: 'MCP 服务' },
  // C94 写权限开关（0.19.0 批 3；DESIGN §1.2 定稿——行序即语义序：传输 → 端口 → 自启 → 权限 → 状态）
  { id: 'mcp-write-permission', label: '写权限', section: 'MCP 服务' },
  { id: 'mcp-status', label: '状态', section: 'MCP 服务' },
  // C95 AI 问答分区（0.19.0 批 3；DESIGN §2.7 定稿四行——分区位置 = MCP 服务之后；行序 =
  // 渲染序：启用 → 端点 → 模型 → 密钥；行数/分区清单守护钉随批同步——任务书 §5④ 条件面登记）
  { id: 'ai-enabled', label: '启用 AI 问答', section: 'AI 问答' },
  { id: 'ai-base-url', label: '端点地址', section: 'AI 问答' },
  { id: 'ai-model', label: '模型名称', section: 'AI 问答' },
  { id: 'ai-api-key', label: 'API 密钥', section: 'AI 问答' },
  { id: 'storage-usage', label: '目录占用', section: '存储体检' },
  { id: 'storage-media', label: '媒体细分', section: '存储体检' },
  { id: 'storage-history', label: '版本历史快照', section: '存储体检' },
  { id: 'storage-backup', label: '数据备份', section: '存储体检' },
  { id: 'storage-orphans', label: '孤儿媒体', section: '存储体检' },
  // 备份分区（0.17.0 批次 1 C91，DESIGN §2.1/§2.8）：行序随 config backup 段键序终稿
  // enabled/frequency/retention/dir，结果行「最近备份」居末（storage-last-backup 分区归属
  // 存储体检 → 备份迁移——搜索「存储体检」不再命中该行属分区迁移预期结果，DESIGN §2.8 登记）
  { id: 'backup-enabled', label: '定时备份', section: '备份' },
  { id: 'backup-frequency', label: '备份频率', section: '备份' },
  { id: 'backup-retention', label: '保留代数', section: '备份' },
  { id: 'backup-dir', label: '备份目录', section: '备份' },
  { id: 'storage-last-backup', label: '最近备份', section: '备份' },
  { id: 'client-example', label: '客户端接入示例', section: '客户端接入' },
  // 关于分区（expert-team-27 it2 v0.38.0 CR-04）：版本号/许可/隐私/第三方声明入口行——
  // 分区清单/行数钉随批受控同步（settings-search.test 十分区→十一分区 + 33→34 行）
  { id: 'about-entry', label: '关于', section: '关于' }
];

/**
 * 分区匹配键归一化（0.20.0 批 4 iter-5g 收敛轮 P2-1——rig-0.19.0 登记 + 批 4 DESIGN §7.2 P2-1 裁定）：
 * 分区头显示名可携全角括号后缀描述（如 SettingsDialog 'MCP 服务（供 AI 客户端读写本知识库）'），
 * 元数据匹配键 = 短名（SETTINGS_ROWS.section 'MCP 服务'）——显示名参与匹配键比较前剥离全角括号
 * 后缀（显示名与匹配键分立——单点纯函数；元数据 = 匹配键语义保持，设置搜索「MCP」词族命中零
 * 变化 C81 纪律）。幂等：无后缀名原样返回。
 */
export function sectionMatchKey(section: string): string {
  return section.replace(/\s*（[^）]*）\s*$/, '');
}

/**
 * 过滤纯函数：返回可见行 id 集。
 * @param rows 行元数据表（缺省 SETTINGS_ROWS——node 可单测注入）
 * @param query 搜索文本（调用侧已 trim；空 → 全量）
 */
export function filterSettingsRows(rows: ReadonlyArray<SettingsRowMeta>, query: string): Set<string> {
  const q = query.trim().toLowerCase();
  if (q.length === 0) {
    return new Set(rows.map((r) => r.id)); // 空查询 = 全量（清空全量恢复现状零回归）
  }
  const visible = new Set<string>();
  // 分区名命中 → 该分区全部行保留（「阅读」→ 阅读分区行保留——D8 元数据口径）
  const hitSections = new Set(rows.filter((r) => r.section.toLowerCase().includes(q)).map((r) => r.section));
  for (const row of rows) {
    if (row.label.toLowerCase().includes(q) || hitSections.has(row.section)) {
      visible.add(row.id);
    }
  }
  return visible;
}