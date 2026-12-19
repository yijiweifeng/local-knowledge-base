/**
 * ImportService 集成测试（0.11.0 批次 4 T02，设计 1.11 表 T02 行；createTestEnv 临时知识库惯例）：
 * 扫描（.md 大小写不敏感、点号隐藏目录跳过、子目录递归、相对路径字典序、insideVault 判定、
 * >500 警示、样本前 10、同名计数、媒体引用计数）/ 解析（标题回退链四级、YAML 语法错误全文件作 body、
 * 字段级采纳、时间戳=导入时间）/ 媒体本地化（三形态提取、按源目录相对解析、图片魔数落位与命名、
 * 视频音频白名单流式复制、缺失保留计数、未识别保留、外部 URL 不动、引用改写、取消保留已完成）/
 * 执行（纯新增既有笔记 hash 不变、id 恒新 UUID、重复导入新副本、坏文件跳过不中断、单文件模式、
 * 二选一校验、单任务锁）/ extractFirstH1 围栏感知口径。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Note } from '../../shared/types';
import { createTestEnv, type TestEnv } from './fixtures';
import { ImportService, extractFirstH1 } from '../import-service';
import { FrontmatterCodec } from '../frontmatter';

/** 测试用 codec 实例（宽限解析复用口径） */
function codec(): FrontmatterCodec {
  return new FrontmatterCodec();
}

let env: TestEnv;
/** 导入源目录（库外临时目录，测后清理） */
let sourceDir: string;

beforeEach(async () => {
  env = await createTestEnv();
  sourceDir = await mkdtemp(join(tmpdir(), 'kb-b4-import-'));
});

afterEach(async () => {
  await env.cleanup();
  await rm(sourceDir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
});

/** 建库内既有笔记（零侵入 hash 断言用） */
async function createVaultNote(title: string, body: string): Promise<Note> {
  return env.notes.create({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
}

/** 库内文件字节 hash */
async function hashFile(abs: string): Promise<string> {
  const buf = await readFile(abs);
  return createHash('sha256').update(buf).digest('hex');
}

/** PNG 1x1（魔数探测 png） */
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

/** 无进度回调的最小执行上下文 */
function plainCtx(signal?: AbortSignal) {
  return { signal: signal ?? new AbortController().signal };
}

describe('扫描（scan）', () => {
  it('.md 大小写不敏感 + 子目录递归 + 点号隐藏目录跳过 + 相对路径字典序', async () => {
    // 普通与大小写扩展名
    await writeFile(join(sourceDir, 'b.md'), '# B\n', 'utf8');
    await writeFile(join(sourceDir, 'A.MD'), '# A\n', 'utf8');
    await writeFile(join(sourceDir, 'c.markdown'), '# C\n', 'utf8');
    // 子目录递归
    await mkdir(join(sourceDir, 'sub', 'deep'), { recursive: true });
    await writeFile(join(sourceDir, 'sub', 'deep', 'd.md'), '# D\n', 'utf8');
    // 点号隐藏目录（.git/.trash/.kbmeta/自定义隐藏）跳过
    for (const hidden of ['.git', '.trash', '.kbmeta', '.hidden']) {
      await mkdir(join(sourceDir, hidden), { recursive: true });
      await writeFile(join(sourceDir, hidden, 'x.md'), '# 隐藏\n', 'utf8');
    }
    // 非 markdown 不收
    await writeFile(join(sourceDir, 'e.txt'), 'txt', 'utf8');

    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const result = await service.scan(sourceDir);
    expect(result.fileCount).toBe(4); // b.md / A.MD / c.markdown / sub/deep/d.md
    expect(result.dir).toBe(sourceDir);
    expect(result.insideVault).toBe(false);
    // 相对路径字典序（确定性）
    expect(result.samples.map((s) => s.relPath)).toEqual(['A.MD', 'b.md', 'c.markdown', join('sub', 'deep', 'd.md').split('\\').join('/')]);
    // 隐藏目录未卷入
    expect(result.samples.some((s) => s.relPath.includes('.git'))).toBe(false);
    expect(result.tooManyFiles).toBe(false);
  });

  it('insideVault 判定：库内目录 true（Windows 大小写不敏感）；库外 false', async () => {
    await mkdir(join(env.root, 'import-me'), { recursive: true });
    await writeFile(join(env.root, 'import-me', 'a.md'), '# A\n', 'utf8');
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const inside = await service.scan(join(env.root, 'import-me'));
    expect(inside.insideVault).toBe(true);
    // Windows 大小写不敏感：路径大小写变形仍判库内
    if (process.platform === 'win32') {
      const upper = join(env.root, 'IMPORT-ME');
      const insideUpper = await service.scan(upper);
      expect(insideUpper.insideVault).toBe(true);
    }
    const outside = await service.scan(sourceDir);
    expect(outside.insideVault).toBe(false);
  });

  it('>500 警示 + 样本前 10 + 同名计数 + 媒体引用计数', async () => {
    // 501 个文件触发警示
    for (let i = 0; i < 501; i += 1) {
      await writeFile(join(sourceDir, `f${String(i).padStart(4, '0')}.md`), `# 文件${i}\n`, 'utf8');
    }
    // 库内同名标题（同名计数）
    await createVaultNote('文件3', '库内');
    // 媒体引用（可本地化 1 处：存在的 png）
    await mkdir(join(sourceDir, 'img'), { recursive: true });
    await writeFile(join(sourceDir, 'img', 'a.png'), PNG_1X1);
    await writeFile(join(sourceDir, 'ref.md'), '![x](img/a.png)\n![missing](img/nope.png)\n', 'utf8');

    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const result = await service.scan(sourceDir);
    expect(result.fileCount).toBe(502); // 501 + ref.md
    expect(result.tooManyFiles).toBe(true);
    expect(result.samples.length).toBe(10); // 前 10 条
    expect(result.duplicateTitleCount).toBe(1); // 库内「文件3」与 f0003.md 的 H1 标题同名（精确匹配）
    expect(result.mediaRefCount).toBe(1); // 仅存在的 png 计可本地化（nope.png 缺失不计）
  });

  it('空文件夹：fileCount=0、样本空、警示 false', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const result = await service.scan(sourceDir);
    expect(result.fileCount).toBe(0);
    expect(result.samples).toEqual([]);
    expect(result.tooManyFiles).toBe(false);
  });

  it('dir 校验：空/不存在中文拒绝', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await expect(service.scan('')).rejects.toThrow('请选择要导入的文件夹');
    await expect(service.scan(join(sourceDir, 'nope'))).rejects.toThrow('文件夹不存在');
  });
});

describe('解析（宽限解析 + 标题回退链）', () => {
  it('标题回退链四级：frontmatter.title → H1 → 文件名主干 →「未命名笔记」兜底', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    // ① frontmatter.title
    await writeFile(join(sourceDir, 'fm.md'), '---\ntitle: "前matter标题"\n---\n\n正文\n', 'utf8');
    // ② H1（无 frontmatter）
    await writeFile(join(sourceDir, 'h1.md'), '# H1 标题\n\n正文\n', 'utf8');
    // ③ 文件名主干（无 H1 无 frontmatter——主干即标题；清洗规则由 export-naming 既有单测钉死）
    await writeFile(join(sourceDir, 'plain-name.md'), '正文无标题\n', 'utf8');
    // ④ 「未命名笔记」兜底（主干为纯空白——清洗后为空；Windows 合法文件名）
    await writeFile(join(sourceDir, ' .md'), '正文\n', 'utf8');

    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.cancelled).toBe(false);
    expect(result.createdCount).toBe(4);
    const notes = await env.notes.listAll();
    const titles = new Set(notes.map((n) => n.meta.title));
    expect(titles.has('前matter标题')).toBe(true);
    expect(titles.has('H1 标题')).toBe(true);
    expect(titles.has('plain-name')).toBe(true);
    expect(titles.has('未命名笔记')).toBe(true);
    // 非空兜底：全部标题 trim 后非空（create 路径校验前置）
    expect([...titles].every((t) => t.trim().length > 0)).toBe(true);
  });

  it('extractFirstH1：围栏内 H1 排除；Setext H1；收尾 # 串剥离；无 H1 返回 null', () => {
    expect(extractFirstH1('# 真标题\n\ntext')).toBe('真标题');
    expect(extractFirstH1('```\n# 围栏内\n```\n\n# 围栏外')).toBe('围栏外');
    expect(extractFirstH1('~~~\n# 波浪围栏\n~~~\n# 后来者')).toBe('后来者');
    expect(extractFirstH1('段落标题\n=========\n\n正文')).toBe('段落标题');
    expect(extractFirstH1('# 收尾标题 ###\n')).toBe('收尾标题');
    expect(extractFirstH1('## 二级不算\n### 三级不算\n')).toBeNull();
    expect(extractFirstH1('无标题正文')).toBeNull();
  });

  it('YAML 语法错误：全文件作 body（永不丢内容）；元数据字段全空走回退链', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const raw = '---\ntitle: [未闭合\n---\n\n正文内容保留\n';
    await writeFile(join(sourceDir, 'broken.md'), raw, 'utf8');
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    const notes = await env.notes.listAll();
    const note = notes[0];
    // 全文件作 body（含 front-matter 原样——永不丢内容）
    expect(note.body).toContain('---');
    expect(note.body).toContain('title: [未闭合');
    expect(note.body).toContain('正文内容保留');
    // 标题走回退链（无 H1 → 文件名主干）
    expect(note.meta.title).toBe('broken');
    expect(note.meta.type).toBe('note');
    expect(note.meta.tags).toEqual([]);
  });

  it('字段级采纳：type 非法回落 note、tags 经 sanitizeTags 清洗、url/summary/favicon 非空采纳、非法字段忽略', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await writeFile(
      join(sourceDir, 'fields.md'),
      [
        '---',
        'title: "字段笔记"',
        'type: "invalid-type"',
        'tags: [" 工作 ", "", "工作", 123, null]',
        'url: "https://example.com"',
        'summary: "摘要"',
        'favicon: ""',
        'unknownField: 任意值',
        '---',
        '',
        '正文',
        ''
      ].join('\n'),
      'utf8'
    );
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    const note = (await env.notes.listAll())[0];
    expect(note.meta.title).toBe('字段笔记');
    expect(note.meta.type).toBe('note'); // 非法 type 回落
    expect(note.meta.tags).toEqual(['工作']); // sanitizeTags：trim、去空、去重、非字符串忽略
    expect(note.meta.url).toBe('https://example.com');
    expect(note.meta.summary).toBe('摘要');
    expect(note.meta.favicon).toBeUndefined(); // 空串视同未提供
  });

  it('时间戳 = 导入时间（buildMeta 补全语义）', async () => {
    const before = Date.now();
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await writeFile(join(sourceDir, 'ts.md'), '# 时间戳\n', 'utf8');
    await service.run({ dir: sourceDir }, plainCtx());
    const note = (await env.notes.listAll())[0];
    const created = Date.parse(note.meta.createdAt);
    const updated = Date.parse(note.meta.updatedAt);
    expect(created).toBeGreaterThanOrEqual(before - 1000);
    expect(updated).toBeGreaterThanOrEqual(before - 1000);
  });
});

describe('媒体本地化', () => {
  it('三形态提取 + 按源目录相对解析 + 图片落位命名 + 引用改写为 media/ 相对路径', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await mkdir(join(sourceDir, 'img'), { recursive: true });
    await writeFile(join(sourceDir, 'img', 'a.png'), PNG_1X1);
    await writeFile(join(sourceDir, 'img', 'b.png'), PNG_1X1);
    // 图片语法（./ 前缀）+ 链接语法（无前缀）+ HTML src 三形态
    await writeFile(
      join(sourceDir, 'media.md'),
      [
        '# 媒体笔记',
        '',
        '![图一](./img/a.png)',
        '',
        '[图二](img/b.png)',
        '',
        '<img src="img/a.png" alt="同一文件">'
      ].join('\n'),
      'utf8'
    );
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    expect(result.mediaCopied).toBe(2); // a.png 与 b.png 各落位一次（'./img/a.png' 归一后同目标只复制一次、多处出现全部改写）
    expect(result.mediaMissing).toBe(0);
    const note = (await env.notes.listAll())[0];
    // 引用改写为库根相对 media/ 路径（<newId>-<n>.<ext> 命名由 MediaService 保证）
    expect(note.body).toContain(`![图一](media/images/${note.meta.id}-0.png)`);
    expect(note.body).toContain('[图二](media/images/');
    // HTML src 同目标改写（a.png 与图一同文件 → 同映射）
    expect(note.body).toContain(`<img src="media/images/${note.meta.id}-`);
    expect(note.body).not.toContain('img/a.png');
    // 落盘文件存在
    const imagesDir = join(env.root, 'media', 'images');
    const files = await readdir(imagesDir);
    expect(files.some((f) => f.startsWith(`${note.meta.id}-0.`))).toBe(true);
    expect(files.some((f) => f.startsWith(`${note.meta.id}-1.`))).toBe(true);
  });

  it('按源目录相对解析：../ 上级目录引用同样本地化改写', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await mkdir(join(sourceDir, 'img'), { recursive: true });
    await writeFile(join(sourceDir, 'img', 'up.png'), PNG_1X1);
    await mkdir(join(sourceDir, 'sub'), { recursive: true });
    await writeFile(join(sourceDir, 'sub', 'x.md'), '# X\n\n![上级](../img/up.png)\n', 'utf8');
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    expect(result.mediaCopied).toBe(1);
    expect(result.mediaMissing).toBe(0);
    const note = (await env.notes.listAll())[0];
    expect(note.body).toContain(`![上级](media/images/${note.meta.id}-0.png)`);
  });

  it('视频/音频白名单流式复制落位 media/videos 与 media/audio', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await writeFile(join(sourceDir, 'clip.mp4'), Buffer.from('fake-mp4-bytes'), 'utf8');
    await writeFile(join(sourceDir, 'song.mp3'), Buffer.from('fake-mp3-bytes'), 'utf8');
    await writeFile(
      join(sourceDir, 'av.md'),
      '# 音视频\n\n<video src="clip.mp4"></video>\n\n[audio](song.mp3)\n',
      'utf8'
    );
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    expect(result.mediaCopied).toBe(2);
    const note = (await env.notes.listAll())[0];
    expect(note.body).toContain(`<video src="media/videos/${note.meta.id}-0.mp4"`);
    expect(note.body).toContain(`[audio](media/audio/${note.meta.id}-0.mp3)`);
  });

  it('缺失保留计数、未识别扩展名保留、外部 URL 与锚点与 data: 不动', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    // 未识别扩展名样本：docs/readme.txt 存在（.txt 不在识别集——引用保留不计数）
    await mkdir(join(sourceDir, 'docs'), { recursive: true });
    await writeFile(join(sourceDir, 'docs', 'readme.txt'), 'txt', 'utf8');
    await writeFile(
      join(sourceDir, 'refs.md'),
      [
        '# 引用笔记',
        '',
        '![缺失](img/nope.png)',
        '',
        '[文档](docs/readme.txt)',
        '',
        '![外链](https://example.com/x.png)',
        '',
        '[协议](file:///C:/Windows/notepad.exe)',
        '',
        '[锚点](#section)',
        '',
        '![内嵌](data:image/png;base64,AAAA)',
        '',
        '![伪装图片](fake.png)'
      ].join('\n'),
      'utf8'
    );
    await writeFile(join(sourceDir, 'fake.png'), Buffer.from('这不是图片内容，魔数不符'), 'utf8');
    const result = await service.run({ dir: sourceDir }, plainCtx());
    expect(result.createdCount).toBe(1);
    expect(result.mediaMissing).toBe(1); // img/nope.png 缺失
    expect(result.mediaCopied).toBe(0); // fake.png 魔数不符 → 未识别保留（不计缺失）；txt 未识别；外部不动
    const note = (await env.notes.listAll())[0];
    // 缺失/未识别/外部引用一律原样保留
    expect(note.body).toContain('![缺失](img/nope.png)');
    expect(note.body).toContain('[文档](docs/readme.txt)');
    expect(note.body).toContain('![外链](https://example.com/x.png)');
    expect(note.body).toContain('[协议](file:///C:/Windows/notepad.exe)');
    expect(note.body).toContain('[锚点](#section)');
    expect(note.body).toContain('![内嵌](data:image/png;base64,AAAA)');
    expect(note.body).toContain('![伪装图片](fake.png)');
  });

  it('取消：保留已完成部分（终态 cancelled）', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    for (let i = 0; i < 4; i += 1) {
      await writeFile(join(sourceDir, `n${i}.md`), `# 笔记${i}\n`, 'utf8');
    }
    const abort = new AbortController();
    const result = await service.run({ dir: sourceDir }, {
      signal: abort.signal,
      onProgress: (e) => {
        if (e.done >= 2) abort.abort(); // 前 2 篇完成后取消
      }
    });
    expect(result.cancelled).toBe(true);
    expect(result.createdCount).toBe(2); // 已完成部分保留
    const notes = await env.notes.listAll();
    expect(notes.length).toBe(2);
  });
});

describe('执行语义（纯新增 / 单文件 / 校验 / 互斥 / 容错）', () => {
  it('纯新增零合并：既有笔记 hash 不变、id 恒新 UUID、重复导入产生新副本', async () => {
    const existing = await createVaultNote('既有笔记', '既有正文');
    const existingHash = await hashFile(join(env.root, 'notes', `${existing.meta.id}.md`));
    await writeFile(join(sourceDir, 'same.md'), '---\ntitle: "既有笔记"\n---\n\n相同标题正文\n', 'utf8');
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    // 第一次导入
    const first = await service.run({ dir: sourceDir }, plainCtx());
    expect(first.createdCount).toBe(1);
    // 第二次导入（同文件夹——纯新增产生新副本，不自动跳过）
    const second = await service.run({ dir: sourceDir }, plainCtx());
    expect(second.createdCount).toBe(1);
    // 既有笔记零触碰
    const existingAfter = await hashFile(join(env.root, 'notes', `${existing.meta.id}.md`));
    expect(existingAfter).toBe(existingHash);
    // 共 3 篇：既有 + 两个新副本（标题同名——信息性披露语义，用户经回收站处置）
    const notes = await env.notes.listAll();
    expect(notes.length).toBe(3);
    const ids = new Set(notes.map((n) => n.meta.id));
    expect(ids.size).toBe(3); // id 恒新 UUID 互不相同
    expect(ids.has(existing.meta.id)).toBe(true);
    // UUID 形态
    expect([...ids].every((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))).toBe(true);
  });

  it('单文件模式：直接执行（无预览）；文件不存在中文拒绝', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await writeFile(join(sourceDir, 'single.md'), '# 单文件\n\n正文\n', 'utf8');
    const result = await service.run({ file: join(sourceDir, 'single.md') }, plainCtx());
    expect(result.createdCount).toBe(1);
    expect(result.failedCount).toBe(0);
    const note = (await env.notes.listAll())[0];
    expect(note.meta.title).toBe('单文件');
    // 文件不存在
    await expect(service.run({ file: join(sourceDir, 'nope.md') }, plainCtx())).rejects.toThrow('文件不存在');
  });

  it('dir/file 二选一校验：都传/都不传拒绝（中文）', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await expect(service.run({}, plainCtx())).rejects.toThrow('二选一');
    await expect(service.run({ dir: sourceDir, file: join(sourceDir, 'x.md') }, plainCtx())).rejects.toThrow('二选一');
  });

  it('读取失败计 issue 不中断（源文件在枚举后被删除——rmSync 同步删除确定性触发）', async () => {
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    await writeFile(join(sourceDir, 'a.md'), '# A\n', 'utf8');
    await writeFile(join(sourceDir, 'b.md'), '# B\n', 'utf8');
    let removed = false;
    const result = await service.run({ dir: sourceDir }, {
      signal: new AbortController().signal,
      onProgress: (e) => {
        // 首条完成后同步删除另一源文件——后续条目读取必失败（枚举已完成，无竞态）
        if (!removed && e.done >= 1) {
          removed = true;
          const victim = join(sourceDir, 'b.md');
          rmSync(victim, { force: true });
        }
      }
    });
    expect(result.cancelled).toBe(false);
    expect(result.createdCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(result.issues.length).toBe(1);
    expect(result.issues[0].message).toContain('读取失败');
  });

  it('单任务锁互斥：导入运行中再发起被拒（中文）', async () => {
    for (let i = 0; i < 3; i += 1) {
      await writeFile(join(sourceDir, `m${i}.md`), `# M${i}\n`, 'utf8');
    }
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    const abort = new AbortController();
    const running = service.run({ dir: sourceDir }, {
      signal: abort.signal,
      onProgress: (e) => {
        if (e.done >= 1) abort.abort();
      }
    });
    await expect(service.run({ dir: sourceDir }, plainCtx())).rejects.toThrow('已有导入任务进行中');
    const result = await running;
    expect(result.cancelled).toBe(true);
    // 释放后可再发起
    const after = await service.run({ dir: sourceDir }, plainCtx());
    expect(after.cancelled).toBe(false);
  });

  it('cancel() 公开方法：外部触发取消（终态 cancelled、已完成保留）', async () => {
    for (let i = 0; i < 6; i += 1) {
      await writeFile(join(sourceDir, `c${i}.md`), `# C${i}\n`, 'utf8');
    }
    const service = new ImportService(env.root, { notes: env.notes, media: env.media, codec: codec() });
    let started = false;
    const promise = service.run({ dir: sourceDir }, {
      signal: new AbortController().signal,
      onProgress: (e) => {
        // 首条完成后经公开 cancel() 取消（不依赖外部信号）
        if (!started && e.done >= 1) {
          started = true;
          service.cancel();
        }
      }
    });
    const result = await promise;
    expect(result.cancelled).toBe(true);
    expect(result.createdCount).toBe(1);
  });
});