/**
 * 模板文件名清洗纯函数（0.10.0 批次 3 C04，设计 1.6.1）：
 * 渲染层（展示/保存为模板）与主进程（TemplateService 写入）同一来源。
 * 口径：去路径分隔符与 Windows 非法字符 <>:"/\|?* 及控制字符、trim、限长 60 码点、
 * 空名抛 TemplateNameError（中文）。
 *
 * 分层说明（偏差登记）：设计原文「空名抛 ValidationError」——ValidationError 在
 * core/safe-fs.ts，而 shared 层 purity 硬约定（cancel.ts / video-note.ts 先例：
 * 零 Node 依赖，渲染层可安全导入）禁止 shared 反向 import core。故本模块定义
 * TemplateNameError（消息文案不变）；core 侧 TemplateService.create 捕获后映射为
 * ValidationError（IPC 信封 VALIDATION 码不变）。渲染层保存为模板失败路径经 run()
 * 落状态栏（消息逐字一致）。
 */

/** 模板名长度上限（码点） */
export const TEMPLATE_NAME_MAX = 60;

/** 非法字符：Windows 文件名禁用的 <>:"/\|?* 加全部控制字符（\x00-\x1f）与空字节 */
const ILLEGAL_CHARS_RE = /[<>:"/\\|?*\x00-\x1f]/g;

/** 模板名清洗失败错误（core 侧 TemplateService 映射为 ValidationError；消息中文不变） */
export class TemplateNameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateNameError';
  }
}

/**
 * 清洗模板名：去路径分隔符与非法字符及控制符 → 折叠空白为单空格 → trim →
 * 限长 TEMPLATE_NAME_MAX 码点（Array.from 防代理对切断）→ 空名抛 TemplateNameError。
 * 返回清洗后的名称（不含扩展名——落盘时由 TemplateService 补 .md）。
 */
export function sanitizeTemplateFileName(raw: string): string {
  if (typeof raw !== 'string') {
    throw new TemplateNameError('模板名称不能为空');
  }
  // 去路径分隔符与非法字符（含控制符）
  let cleaned = raw.replace(ILLEGAL_CHARS_RE, '');
  // 折叠连续空白为单空格 + trim（首尾空白与连续空格不入名）
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  // 限长 60 码点（防代理对切断中文/emoji）
  const chars = Array.from(cleaned);
  if (chars.length > TEMPLATE_NAME_MAX) {
    cleaned = chars.slice(0, TEMPLATE_NAME_MAX).join('');
  }
  if (cleaned.length === 0) {
    throw new TemplateNameError('模板名称不能为空（清洗后无有效字符）');
  }
  return cleaned;
}