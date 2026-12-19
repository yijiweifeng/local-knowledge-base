/**
 * TemplateService（0.10.0 批次 3 C04 笔记模板）：<kbRoot>/.kbmeta/templates/*.md
 * - 自定义模板扫描与写入（目录缺失 → 空列表；只收 *.md；单文件读失败跳过——PrefsService 容错惯例）；
 * - list 携带 body（UNCLEAR-4：模板 KB 级小文件，避免新增 template:read 第三频道）；
 * - create：清洗名（shared/template-name.ts 双层同源）→ 原子写；同名存在且
 *   overwrite !== true → ConflictError「已存在同名模板：<名>，确认覆盖？」（信封 CONFLICT，
 *   渲染层确认后 overwrite:true 重试——唯一潜在破坏点有确认框兜底）；
 * - 纯 Node 实现，不依赖 electron（ipc-contract 显式断言钉死）；SafeFs 可注入以便测试；
 * - .kbmeta/templates/ 写权限归本服务独占（对 watcher/倒排索引/MCP 天然不可见——.kbmeta/ 口径）。
 */
import { promises as fsp, type Dirent } from 'node:fs';
import { join } from 'node:path';
import { META_DIR, TEMPLATES_DIR } from '../shared/constants';
import type { TemplateEntry } from '../shared/ipc';
import { sanitizeTemplateFileName, TemplateNameError } from '../shared/template-name';
import { ConflictError, SafeFs, ValidationError } from './safe-fs';

const MD_EXT = '.md';

export class TemplateService {
  private readonly templatesDir: string;
  private readonly fs: SafeFs;

  constructor(kbRoot: string, opts?: { fs?: SafeFs }) {
    this.templatesDir = join(kbRoot, META_DIR, TEMPLATES_DIR);
    this.fs = opts?.fs ?? new SafeFs();
  }

  /** 自定义模板列表（按文件名升序；目录缺失/不可读 → 空列表；坏文件跳过不阻断） */
  async list(): Promise<TemplateEntry[]> {
    let dirents: Dirent[];
    try {
      dirents = (await fsp.readdir(this.templatesDir, { withFileTypes: true })).sort((a, b) =>
        a.name.localeCompare(b.name, 'zh-CN')
      );
    } catch {
      return []; // 目录缺失/不可读：空态（静默降级）
    }
    const entries: TemplateEntry[] = [];
    for (const dirent of dirents) {
      if (!dirent.isFile()) continue;
      if (!dirent.name.toLowerCase().endsWith(MD_EXT)) continue; // 只收 *.md
      const abs = join(this.templatesDir, dirent.name);
      try {
        const body = await fsp.readFile(abs, 'utf8');
        entries.push({
          name: dirent.name.slice(0, -MD_EXT.length),
          bytes: Buffer.byteLength(body, 'utf8'),
          body
        });
      } catch {
        continue; // 单文件读失败：跳过（容错惯例）
      }
    }
    return entries;
  }

  /**
   * 创建模板：清洗名 → 同名冲突检查（overwrite !== true 时存在即 ConflictError）→ 原子写。
   * 清洗失败（空名等）映射为 ValidationError（shared 层 purity：TemplateNameError → CoreError）。
   */
  async create(name: string, content: string, overwrite?: boolean): Promise<TemplateEntry> {
    let cleanName: string;
    try {
      cleanName = sanitizeTemplateFileName(name);
    } catch (err) {
      if (err instanceof TemplateNameError) {
        throw new ValidationError(err.message);
      }
      throw err;
    }
    const file = join(this.templatesDir, `${cleanName}${MD_EXT}`);
    if (overwrite !== true) {
      const exists = await fsp
        .access(file)
        .then(() => true)
        .catch(() => false);
      if (exists) {
        throw new ConflictError(`已存在同名模板：${cleanName}，确认覆盖？`, 0);
      }
    }
    await this.fs.atomicWrite(file, content);
    return { name: cleanName, bytes: Buffer.byteLength(content, 'utf8'), body: content };
  }
}