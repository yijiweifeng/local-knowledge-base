/**
 * MCP 写入工具：save_note / update_note / delete_note / restore_note。
 * 写入路径全部经 core 服务（VaultService 路径校验 + SafeFs 原子写），
 * 与桌面应用行为一致；update_note 内部先读 mtime 再更新（读-改窗口极小）。
 * delete_note 为软删除（移入 .trash/），restore_note 为其逆操作。
 */
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { FrontMatter, Note, NoteType } from '../shared/types';
import { ValidationError } from '../core/safe-fs';
import type { ToolContext, ToolDef } from './server';
import { guard, textResult } from './tools-read';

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
        const id = args['id'] as string;
        const note = await ctx.notes.read(id);
        await ctx.notes.delete(id);
        return textResult({ deleted: id, title: note.meta.title, relativePath: note.relativePath });
      })
    },
    {
      name: 'restore_note',
      description: '按 id 还原回收站笔记（移回 notes/）。同 id 活跃笔记存在时报校验错误；回收站内不存在时报 NOT_FOUND。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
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