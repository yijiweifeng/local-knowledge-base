/**
 * MCP 写入工具：save_note / update_note / delete_note / restore_note / rename_tag。
 * 写入路径全部经 core 服务（VaultService 路径校验 + SafeFs 原子写），
 * 与桌面应用行为一致；update_note 内部先读 mtime 再更新（读-改窗口极小）。
 * delete_note 为软删除（移入 .trash/），restore_note 为其逆操作。
 * rename_tag（0.13.0 批次 5-2 C49）复用 TagGovernanceService（C40 交付资产零改动）：
 * to 为既有标签自动转合并语义；串行 + mtime 乐观锁 + issues 简体中文不中断；
 * 纯标签变更 body 不变 → 历史快照去重规则②天然零噪音（C40 口径）。
 */
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { FrontMatter, Note, NoteType } from '../shared/types';
import { ValidationError } from '../core/safe-fs';
import type { ToolContext, ToolDef } from './server';
import { guard, textResult, type ToolResult } from './tools-read';

/** 用调用方字段构造 Note 模型（id/时间戳由 NoteService.buildMeta 补全） */
function draftNote(meta: Partial<FrontMatter>, body: string): Note {
  return {
    meta: {
      id: meta.id ?? randomUUID(),
      type: meta.type ?? 'note',
      title: meta.title ?? '',
      tags: meta.tags ?? [],
      ...(meta.url !== undefined ? { url: meta.url } : {}),
      ...(meta.summary !== undefined ? { summary: meta.summary } : {}),
      ...(meta.favicon !== undefined ? { favicon: meta.favicon } : {}),
      createdAt: meta.createdAt ?? new Date().toISOString(),
      updatedAt: meta.updatedAt ?? new Date().toISOString()
    },
    body,
    relativePath: '',
    absolutePath: undefined
  };
}

/**
 * C94 读写权限开关前置闸（0.19.0 批 3；ADR-006 裁定面）：writeToolsEnabled=false →
 * 调用期 isError 披露——工具注册不变（tools/list 稳定，agent 可发现性零变化），
 * 「拒写」语义 = 调用期拒绝非列表隐藏（Notion 管控思想落地口径：列表稳定可预测 +
 * 拒绝原因显式披露）。键缺席/true = 允许写（零键增量缺省 true——spec「MCP 14 工具
 * 行为零退化」兑现）。披露文案 = DESIGN §1.2 定稿框架（措辞设计待定项 §7.2-2
 * 设计轮定稿归属；system-design §1.3 变体文案登记 iter-1 笔记）。
 */
function writeToolsDeniedResult(): ToolResult {
  return {
    content: [{ type: 'text', text: '写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。' }],
    isError: true
  };
}

/** 权限闸判定（五写工具 handler 前置统一入口）：缺省/true = 放行（零回归）；false = 拒绝 */
function isWriteDenied(ctx: ToolContext): boolean {
  return ctx.writeToolsEnabled === false;
}

/** 注册全部写入工具，返回工具定义列表 */
export function registerWriteTools(ctx: ToolContext): ToolDef[] {
  return [
    {
      name: 'save_note',
      description:
        '新建笔记（Markdown 图文 / 收藏链接 / 视频条目 / 音乐条目）。title 必填，返回新笔记 id 与相对路径。已存在同 id 时报校验错误。',
      inputSchema: {
        title: z.string().min(1, 'title 不能为空').describe('标题'),
        content: z.string().optional().describe('Markdown 正文'),
        tags: z.array(z.string()).optional().describe('标签列表'),
        type: z.enum(['note', 'link', 'video', 'music']).optional().describe('条目类型，默认 note；music=音乐条目（音频/MV）'),
        url: z.string().optional().describe('原始链接（link 类型）'),
        summary: z.string().optional().describe('摘要/备注'),
        favicon: z.string().optional().describe('favicon URL（尽力而为）')
      },
      handler: guard(async (args) => {
        // C94 权限闸（ADR-006）：writeToolsEnabled=false → 调用期拒绝（零写入不变量——库侧零副作用）
        if (isWriteDenied(ctx)) return writeToolsDeniedResult();
        const note = draftNote(
          {
            type: args['type'] as NoteType | undefined,
            title: args['title'] as string,
            tags: args['tags'] as string[] | undefined,
            url: args['url'] as string | undefined,
            summary: args['summary'] as string | undefined,
            favicon: args['favicon'] as string | undefined
          },
          (args['content'] as string | undefined) ?? ''
        );
        const created = await ctx.notes.create(note);
        return textResult({
          id: created.meta.id,
          title: created.meta.title,
          relativePath: created.relativePath,
          createdAt: created.meta.createdAt
        });
      })
    },
    {
      name: 'update_note',
      description:
        '更新已有笔记的标题/正文/标签/摘要（至少提供一个字段）。id/type/createdAt 不可变；更新前先读取文件 mtime 作为乐观锁基准。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）'),
        title: z.string().min(1).optional().describe('新标题'),
        content: z.string().optional().describe('新 Markdown 正文'),
        tags: z.array(z.string()).optional().describe('新标签列表（整体替换）'),
        summary: z.string().optional().describe('新摘要/备注')
      },
      handler: guard(async (args) => {
        // C94 权限闸（ADR-006）：writeToolsEnabled=false → 调用期拒绝（零写入不变量——库侧零副作用）
        if (isWriteDenied(ctx)) return writeToolsDeniedResult();
        const id = args['id'] as string;
        const title = args['title'] as string | undefined;
        const content = args['content'] as string | undefined;
        const tags = args['tags'] as string[] | undefined;
        const summary = args['summary'] as string | undefined;
        if (title === undefined && content === undefined && tags === undefined && summary === undefined) {
          throw new ValidationError('update_note 至少需要提供一个可更新字段');
        }

        // 读-改-写：以刚读到的文件状态为乐观锁基准
        const { note: existing, mtimeMs } = await ctx.notes.readWithMtime(id);
        const patch: Note = {
          ...existing,
          meta: {
            ...existing.meta,
            ...(title !== undefined ? { title } : {}),
            ...(tags !== undefined ? { tags } : {}),
            ...(summary !== undefined ? { summary } : {})
          },
          body: content !== undefined ? content : existing.body
        };
        const updated = await ctx.notes.update(id, patch, mtimeMs);
        return textResult({
          id: updated.meta.id,
          title: updated.meta.title,
          relativePath: updated.relativePath,
          updatedAt: updated.meta.updatedAt
        });
      })
    },
    {
      name: 'delete_note',
      description: '按 id 删除笔记（软删除：移入 .trash/ 回收站，可经 restore_note 一键还原；其引用的媒体文件保留在 media/ 目录）。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        // C94 权限闸（ADR-006）：writeToolsEnabled=false → 调用期拒绝（零写入不变量——库侧零副作用）
        if (isWriteDenied(ctx)) return writeToolsDeniedResult();
        const id = args['id'] as string;
        const note = await ctx.notes.read(id);
        await ctx.notes.delete(id);
        return textResult({ deleted: id, title: note.meta.title, relativePath: note.relativePath });
      })
    },
    {
      name: 'rename_tag',
      description:
        '重命名标签（全部笔记）。to 为既有标签时自动转合并语义。串行 + mtime 乐观锁，单条失败逐条报告不中断。',
      inputSchema: {
        from: z.string().min(1, 'from 不能为空').describe('原标签名'),
        to: z.string().min(1, 'to 不能为空').describe('新标签名（已存在时自动转合并）')
      },
      handler: guard(async (args) => {
        // C94 权限闸（ADR-006）：writeToolsEnabled=false → 调用期拒绝（零写入不变量——库侧零副作用）
        if (isWriteDenied(ctx)) return writeToolsDeniedResult();
        const from = args['from'] as string;
        const to = args['to'] as string;
        // 空校验/同名校验由 TagGovernanceService.acquire 既有防御（ValidationError → isError 中文信封）
        const result = await ctx.tagGovernance.rename({ source: from, target: to });
        return textResult(result);
      })
    },
    {
      name: 'restore_note',
      description: '按 id 还原回收站笔记（移回 notes/）。同 id 活跃笔记存在时报校验错误；回收站内不存在时报 NOT_FOUND。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        // C94 权限闸（ADR-006）：writeToolsEnabled=false → 调用期拒绝（零写入不变量——库侧零副作用）
        if (isWriteDenied(ctx)) return writeToolsDeniedResult();
        const id = args['id'] as string;
        const note = await ctx.notes.restore(id);
        return textResult({
          id: note.meta.id,
          title: note.meta.title,
          relativePath: note.relativePath,
          updatedAt: note.meta.updatedAt
        });
      })
    }
  ];
}