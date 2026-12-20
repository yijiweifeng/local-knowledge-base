/**
 * StorageService：存储体检与孤儿媒体清理（设置页「存储体检」面板依据）。
 * 体检报告三目录字节数 + 笔记/回收站计数 + 未被引用的孤儿媒体清单；
 * 清理把孤儿媒体移入 .trash/media/（可恢复，不永久删）；
 * 清空回收站为永久删除（保留目录结构）。
 */
import { promises as fsp } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { MEDIA_DIR, IMAGES_SUBDIR, VIDEOS_SUBDIR, AUDIO_SUBDIR } from '../shared/constants';
import type { StorageReport } from '../shared/types';
import { VaultService } from './vault';
import type { HistoryService } from './history-service';

/**
 * 笔记/回收站正文中的媒体引用提取（POSIX 风格相对路径）。
 * 路径字符取「分隔符以外的全部字符」，兼容中文等非 ASCII 文件名；
 * 空白、引号、括号、尖括号、竖线、反引号为引用终止符（Markdown / HTML 写法通用）。
 */
const MEDIA_REF_PATTERN = /media\/([^\s"'<>()[\]\\|`]+)/g;

/** 路径构成字符：引用在其首个非路径字符处截断后的前缀同样视为引用 */
const PATH_CHAR_PATTERN = /[A-Za-z0-9._-]/;

/** 媒体目录内临时文件后缀（下载管线中间产物，体检与清理均跳过） */
const TMP_SUFFIX = '.tmp';

export class StorageService {
  constructor(
    private readonly vault: VaultService,
    /** 版本历史服务（0.10.0 批次 3 C05 P1 可选注入：体检报告附快照统计与孤儿清单；
     *  缺省 null = 报告不含 history 字段，行为与现状完全一致——快照扫描实体在 HistoryService.stats） */
    private readonly history: HistoryService | null = null
  ) {}

  /** 目录字节数递归汇总（跳过 .tmp 临时文件；目录不存在视为 0） */
  private async dirBytes(dir: string): Promise<number> {
    let entries: string[];
    try {
      entries = await fsp.readdir(dir);
    } catch {
      return 0;
    }
    let total = 0;
    for (const name of entries) {
      if (name.toLowerCase().endsWith(TMP_SUFFIX)) continue;
      const abs = join(dir, name);
      const stat = await fsp.stat(abs).catch(() => null);
      if (!stat) continue;
      if (stat.isFile()) {
        total += stat.size;
      } else if (stat.isDirectory()) {
        total += await this.dirBytes(abs);
      }
    }
    return total;
  }

  /** 收集全部笔记（活跃 + 回收站）正文/favicon 中的媒体引用集合 */
  private async referencedMedia(): Promise<Set<string>> {
    const referenced = new Set<string>();
    const files = [...(await this.vault.listNoteFiles()), ...(await this.vault.listTrashFiles())];
    for (const rel of files) {
      const abs = this.vault.resolveSafe(rel);
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        for (const match of raw.matchAll(MEDIA_REF_PATTERN)) {
          const ref = match[1].replace(/\\/g, '/');
          referenced.add(ref);
          // 引用后紧跟标点或正文（如「见 ![](media/images/a.png)，如图」）时，正则会把尾巴一并捕获；
          // 补齐到每个非路径字符为止的前缀，避免把仍被引用的媒体误判为孤儿
          for (let i = 0; i < ref.length; i++) {
            if (!PATH_CHAR_PATTERN.test(ref[i])) referenced.add(ref.slice(0, i));
          }
        }
      } catch {
        // 单个坏文件不影响整体引用收集
        continue;
      }
    }
    return referenced;
  }

  /** 存储体检：三目录字节数 + 笔记/回收站计数 + 孤儿媒体清单 */
  async inspect(): Promise<StorageReport> {
    const notesBytes = await this.dirBytes(this.vault.notesDir());
    const mediaBytes = await this.dirBytes(this.vault.resolveSafe(MEDIA_DIR));
    const trashBytes = await this.dirBytes(this.vault.trashDir());
    const noteCount = (await this.vault.listNoteFiles()).length;
    const trashCount = (await this.vault.listTrashFiles()).length;

    // 扫描 media/ 递归目录找出未被引用的文件（跳过 .tmp）
    const referenced = await this.referencedMedia();
    const orphans: Array<{ relPath: string; size: number }> = [];
    const mediaAbs = this.vault.resolveSafe(MEDIA_DIR);

    // 媒体目录细分（0.15.0 批次 4 C71，设计 §1.5）：三 fixed 子目录常量路径直构只读统计
    // （不经 vault.imageDir() 等方法——flat 布局下方法返回 media 根会重复计入，§1.1-⑨ 约束）；
    // 缺失子目录 = 0（dirBytes 缺失 = 0 口径同款）；dirSizes.media 既有合计口径零变更
    const mediaDetail = {
      images: await this.dirBytes(join(mediaAbs, IMAGES_SUBDIR)),
      videos: await this.dirBytes(join(mediaAbs, VIDEOS_SUBDIR)),
      audio: await this.dirBytes(join(mediaAbs, AUDIO_SUBDIR))
    };
    const scanDir = async (dir: string): Promise<void> => {
      let entries: string[];
      try {
        entries = await fsp.readdir(dir);
      } catch {
        return;
      }
      for (const name of entries) {
        if (name.toLowerCase().endsWith(TMP_SUFFIX)) continue;
        const abs = join(dir, name);
        const stat = await fsp.stat(abs).catch(() => null);
        if (!stat) continue;
        if (stat.isDirectory()) {
          await scanDir(abs);
          continue;
        }
        // 相对知识库根目录的路径（POSIX 风格）
        const relPath = abs.slice(mediaAbs.length + 1).replace(/\\/g, '/');
        if (!referenced.has(relPath)) {
          orphans.push({ relPath: `media/${relPath}`, size: stat.size });
        }
      }
    };
    await scanDir(mediaAbs);

    // 版本历史快照统计（0.10.0 批次 3 C05 P1）：注入 HistoryService 时附报告
    // （篇数/份数/字节数/孤儿目录清单——孤儿仅列清单不自动删除，OQ4 保守裁定）
    const historyStats = this.history !== null ? await this.history.stats() : undefined;

    return {
      dirSizes: { notes: notesBytes, media: mediaBytes, trash: trashBytes },
      totalBytes: notesBytes + mediaBytes + trashBytes,
      noteCount,
      trashCount,
      orphans,
      mediaDetail,
      ...(historyStats !== undefined ? { history: historyStats } : {})
    };
  }

  /** 孤儿媒体清理：未被引用的媒体移入 .trash/media/<basename>（可恢复） */
  async cleanOrphans(): Promise<{ moved: number }> {
    const report = await this.inspect();
    const trashMediaAbs = this.vault.trashMediaDir();
    // 旧版本知识库可能尚未初始化 .trash/media/：按需补建，保证清理落点存在
    await fsp.mkdir(trashMediaAbs, { recursive: true });
    let moved = 0;
    for (const orphan of report.orphans) {
      const abs = this.vault.resolveSafe(orphan.relPath);
      try {
        // 回收站内不覆盖已有文件：同名时换名落盘，保证已回收的文件始终可恢复
        const target = await this.availableTarget(trashMediaAbs, basename(orphan.relPath));
        await fsp.rename(abs, target);
        moved += 1;
      } catch {
        // 单个文件移动失败不阻断整体清理（如权限/占用）
        continue;
      }
    }
    return { moved };
  }

  /** 回收站内的可用落点：目标已存在时依次尝试 <name>-1<ext>、<name>-2<ext>… */
  private async availableTarget(dir: string, fileName: string): Promise<string> {
    const ext = extname(fileName);
    const stem = fileName.slice(0, fileName.length - ext.length);
    for (let n = 0; ; n += 1) {
      const candidate = join(dir, n === 0 ? fileName : `${stem}-${n}${ext}`);
      const occupied = await fsp
        .access(candidate)
        .then(() => true)
        .catch(() => false);
      if (!occupied) return candidate;
    }
  }

  /** 清空回收站：永久删除 .trash/ 内全部文件（保留目录结构，后续软删除仍可用） */
  async emptyTrash(): Promise<void> {
    const trashAbs = this.vault.trashDir();
    let entries: string[];
    try {
      entries = await fsp.readdir(trashAbs);
    } catch {
      return;
    }
    for (const name of entries) {
      const abs = join(trashAbs, name);
      const stat = await fsp.stat(abs).catch(() => null);
      if (!stat) continue;
      if (stat.isDirectory()) {
        await fsp.rm(abs, { recursive: true, force: true });
      } else {
        await fsp.rm(abs, { force: true });
      }
    }
    // 目录结构保留（.trash/ 与 .trash/media/ 空目录仍存在）
    await fsp.mkdir(this.vault.trashMediaDir(), { recursive: true });
  }
}