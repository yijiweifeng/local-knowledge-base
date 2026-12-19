/**
 * TemplateService 集成测试（批次 3 T03，设计 1.11 表 T03 行；createTestEnv 临时知识库惯例）：
 * list 空目录/非 .md 跳过/子目录跳过容错；list 携带 body（UNCLEAR-4）；
 * create 写入与清洗；同名无 overwrite → ConflictError；overwrite=true 覆盖；
 * 空名 → ValidationError（shared TemplateNameError 映射）；模板目录对笔记列表不可见。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTestEnv, type TestEnv } from './fixtures';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function templatesDir(): string {
  return join(env.root, '.kbmeta', 'templates');
}

describe('TemplateService.list 容错', () => {
  it('目录缺失 → 空列表（静默降级）', async () => {
    expect(await env.templates.list()).toEqual([]);
  });

  it('只收 *.md：非 .md 文件与子目录跳过', async () => {
    await mkdir(templatesDir(), { recursive: true });
    await writeFile(join(templatesDir(), '周报.md'), '# 周报', 'utf8');
    await writeFile(join(templatesDir(), 'readme.txt'), '非模板', 'utf8');
    await mkdir(join(templatesDir(), '子目录.md'), { recursive: true }); // 目录名以 .md 结尾：isFile 判定跳过
    const list = await env.templates.list();
    expect(list.map((t) => t.name)).toEqual(['周报']);
  });

  it('list 携带 body 与 bytes（UNCLEAR-4：避免第三频道）', async () => {
    await mkdir(templatesDir(), { recursive: true });
    const body = '# 会议纪要\n\n- [ ] 行动项';
    await writeFile(join(templatesDir(), '会议纪要.md'), body, 'utf8');
    const list = await env.templates.list();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('会议纪要');
    expect(list[0].body).toBe(body);
    expect(list[0].bytes).toBe(Buffer.byteLength(body, 'utf8'));
  });

  it('多模板全量列出（目录扫描不遗漏；升序为 zh-CN locale 口径——集合断言环境无关）', async () => {
    await mkdir(templatesDir(), { recursive: true });
    await writeFile(join(templatesDir(), '周报.md'), 'w', 'utf8');
    await writeFile(join(templatesDir(), '读书笔记.md'), 'r', 'utf8');
    await writeFile(join(templatesDir(), '会议纪要.md'), 'm', 'utf8');
    const list = await env.templates.list();
    expect(list).toHaveLength(3);
    expect(new Set(list.map((t) => t.name))).toEqual(new Set(['周报', '读书笔记', '会议纪要']));
  });
});

describe('TemplateService.create 写入与冲突', () => {
  it('create 写入与清洗（非法字符去除；落盘 <清洗名>.md）', async () => {
    const entry = await env.templates.create('my/template:name', '# 正文');
    expect(entry.name).toBe('mytemplatename');
    expect(entry.body).toBe('# 正文');
    const raw = await readFile(join(templatesDir(), 'mytemplatename.md'), 'utf8');
    expect(raw).toBe('# 正文');
    const list = await env.templates.list();
    expect(list.map((t) => t.name)).toContain('mytemplatename');
  });

  it('create 超长名截断至 60 码点', async () => {
    const entry = await env.templates.create('字'.repeat(100), 'x');
    expect(Array.from(entry.name)).toHaveLength(60);
  });

  it('同名无 overwrite → ConflictError（信封 CONFLICT 中文「已存在同名模板」）', async () => {
    await env.templates.create('周报', 'v1');
    await expect(env.templates.create('周报', 'v2')).rejects.toThrow(/已存在同名模板：周报，确认覆盖？/);
    // 冲突不改写既有内容
    const list = await env.templates.list();
    expect(list[0].body).toBe('v1');
  });

  it('overwrite=true 覆盖同名', async () => {
    await env.templates.create('周报', 'v1');
    const overwritten = await env.templates.create('周报', 'v2', true);
    expect(overwritten.name).toBe('周报');
    const list = await env.templates.list();
    expect(list[0].body).toBe('v2');
  });

  it('空名（清洗后无有效字符）→ ValidationError（shared TemplateNameError 映射）', async () => {
    await expect(env.templates.create('   ', 'x')).rejects.toThrow(/模板名称不能为空/);
    await expect(env.templates.create('', 'x')).rejects.toThrow(/模板名称不能为空/);
  });

  it('模板目录对 watcher/索引/笔记列表天然不可见（.kbmeta/ 口径）', async () => {
    const note = await env.notes.create({
      meta: { id: '', type: 'note', title: '既有笔记', tags: [], createdAt: '', updatedAt: '' },
      body: '正文',
      relativePath: '',
      absolutePath: undefined
    });
    const before = await env.notes.listAll();
    await env.templates.create('周报', '# 周报');
    const after = await env.notes.listAll();
    expect(after.map((n) => n.meta.id)).toEqual(before.map((n) => n.meta.id));
    expect(after).toHaveLength(1);
    expect(after[0].meta.id).toBe(note.meta.id);
  });
});