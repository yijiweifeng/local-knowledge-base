/**
 * SearchService 集成测试（真实临时文件系统）：
 * reindexAll / 增量 reindexDoc / ensureFresh 跨进程增量刷新 / search 端到端。
 * 依据：设计 C2（跨进程索引一致性）、4.4/4.5 流程。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { createTestEnv, type TestEnv } from './fixtures';
import { FrontmatterCodec } from '../frontmatter';
import type { Note } from '../../shared/types';
// iter-5b D-1 索引陈旧窗口守护（受控修复验证面——append-only 零弱化）：加密纯函数 + 密钥库接口
import { encryptNote, decryptNote } from '../note-crypto';
import type { NoteKeyStore } from '../note-service';

let env: TestEnv;
const codec = new FrontmatterCodec();

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function draftNote(title: string, body: string, extra: Partial<Note> = {}): Note {
  return {
    meta: {
      id: randomUUID(),
      type: 'note',
      title,
      tags: [],
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body,
    relativePath: '',
    ...extra
  };
}

describe('SearchService 端到端检索', () => {
  it('保存的笔记可被全文检索命中（含标题/摘要/标签/URL）', async () => {
    const n = draftNote('高血压饮食', '低盐饮食有助于控制血压。');
    n.meta.tags = ['健康', '医学'];
    n.meta.summary = '关于高血压的日常管理';
    const created = await env.notes.create(n);

    // 首次 search 触发懒加载全量重建
    const hits = await env.search.search('高血压');
    expect(hits.map((h) => h.id)).toContain(created.meta.id);

    // 标签参与索引
    const tagHits = await env.search.search('医学');
    expect(tagHits.map((h) => h.id)).toContain(created.meta.id);
  });

  it('search 尊重 limit 参数；空查询返回空', async () => {
    for (let i = 0; i < 3; i++) {
      await env.notes.create(draftNote(`笔记${i}`, '共同关键词甲乙'));
    }
    const limited = await env.search.search('共同关键词', 2);
    expect(limited).toHaveLength(2);
    expect(await env.search.search('   ')).toEqual([]);
  });

  it('命中片段包含关键词上下文', async () => {
    const created = await env.notes.create(draftNote('x', '前置铺垫内容。松果体钙化是常见影像表现。后续内容。'));
    const hits = await env.search.search('松果体');
    const hit = hits.find((h) => h.id === created.meta.id);
    expect(hit).toBeDefined();
    expect(hit!.snippet).toContain('松果体');
  });
});

describe('SearchService 增量与跨进程刷新（设计 C2）', () => {
  it('删除笔记后增量移除：检索不再命中', async () => {
    const created = await env.notes.create(draftNote('临时笔记', '唯一词 松果体钙化'));
    expect((await env.search.search('松果体')).length).toBe(1);

    await env.notes.delete(created.meta.id);
    expect(await env.search.search('松果体')).toEqual([]);
  });

  it('外部进程直接改写文件后，ensureFresh 增量同步新内容', async () => {
    // 模拟只读端进程：新建独立的 SearchService 实例（同一索引目录）
    const created = await env.notes.create(draftNote('原始笔记', '原始内容'));
    await env.search.search('原始'); // 确保索引已建立

    // 另一进程（如 MCP/文本编辑器）直接改写文件
    const rewritten = codec.serialize(
      { ...created.meta, title: '外部修改的标题', updatedAt: new Date().toISOString() },
      '外部新增的独特词汇 紫罗兰'
    );
    await fsp.writeFile(created.absolutePath!, rewritten, 'utf8');
    // 确保 mtime 与索引戳不同
    await new Promise((r) => setTimeout(r, 20));
    await fsp.writeFile(created.absolutePath!, rewritten, 'utf8');

    // 新实例（模拟只读端进程冷启动）
    const { SearchService } = await import('../search/search-service');
    const reader = new SearchService(env.vault, env.notes, env.indexDir);
    const hits = await reader.search('紫罗兰');
    expect(hits.map((h) => h.id)).toContain(created.meta.id);

    // 旧内容已不在索引中
    const stale = await reader.search('原始内容');
    expect(stale.map((h) => h.id)).not.toContain(created.meta.id);
  });

  it('外部删除文件后，ensureFresh 将文档从索引移除', async () => {
    const created = await env.notes.create(draftNote('将删除', '内容 独一无二词'));
    expect((await env.search.search('独一无二')).length).toBe(1);

    await fsp.unlink(created.absolutePath!);
    const hits = await env.search.search('独一无二');
    expect(hits).toEqual([]);
  });

  it('索引持久化到磁盘（模拟应用数据目录分库）', async () => {
    await env.notes.create(draftNote('持久化', '内容'));
    await env.search.search('持久化'); // 触发 persist
    const files = await fsp.readdir(env.indexDir);
    expect(files.some((f) => f.endsWith('.idx.json'))).toBe(true);
  });
});

// ---- iter-5b D-1 索引陈旧窗口守护（受控修复——OPEN-DECISIONS D-1 裁决「受控变更修复」；编排者
//      批末注入裁决 + rig 报告 §3.6 证据链 + rig-forensic-stale.ts 同谱复刻）。不变量：「加密后搜索
//      索引无陈旧明文条目」。六例覆盖三收敛点（reindexDoc 加密面 / refreshChanged 密文面 / 持久化磁盘
//      面）+ MCP 长驻进程面（reader 共享索引目录）+ decrypt 自愈面。append-only 零弱化——上方四
//      describe 七例（端到端检索/增量跨进程刷新）零触零改；设计终态语义 = 占位条目「加密笔记」入索引
//      面（system-design §1.5/§1.6 + DESIGN §1.6 文案表——沿用既有设计零发明新语义）。零真实库零网络
//      （createTestEnv mkdtemp 临时目录面）。----
const ENC_TITLE = '陈旧窗口实证笔记';
const ENC_FRAGMENT = '甲午机密数据片段XYZW';
const ENC_PASS = 'iter5b-guard-pass';

/** 内存密钥库桩（NoteKeyStore 接口——会话密钥在/缺双态承载；main NoteKeyStoreMemory 同构零依赖） */
function makeKeyStore(): NoteKeyStore {
  const map = new Map<string, string>();
  return {
    get: (id) => map.get(id),
    set: (id, passphrase) => {
      map.set(id, passphrase);
    },
    delete: (id) => {
      map.delete(id);
    }
  };
}

/** 复刻 ipc note:encrypt 写路径：读 raw → encryptNote → atomicWrite（零 notifyIndex——取证脚本同谱） */
async function encryptFileRaw(abs: string, passphrase: string): Promise<void> {
  const raw = await fsp.readFile(abs, 'utf8');
  const { fileContent } = encryptNote(raw, passphrase);
  await env.safeFs.atomicWrite(abs, fileContent);
}

/** 复刻 ipc note:decrypt 写路径（文件级解密落盘——零 notifyIndex） */
async function decryptFileRaw(abs: string, passphrase: string): Promise<void> {
  const raw = await fsp.readFile(abs, 'utf8');
  const plain = decryptNote(raw, passphrase);
  await env.safeFs.atomicWrite(abs, plain);
}

describe('D-1 索引陈旧窗口守护（iter-5b 受控修复——不变量：加密后搜索索引无陈旧明文条目）', () => {
  it('例1 refreshChanged 面（取证不变量同谱）：加密后搜索零命中明文标题/片段，占位「加密笔记」可命中', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `# ${ENC_TITLE}\n\n${ENC_FRAGMENT}——索引陈旧窗口实证专用明文特征词族。`));
    // 基线：明文特征词命中（索引已建）
    expect((await env.search.search(ENC_FRAGMENT)).map((h) => h.id)).toContain(created.meta.id);
    // 复刻 ipc 加密写（零 notifyIndex——取证脚本 rig-forensic-stale 同谱）
    await encryptFileRaw(created.absolutePath!, ENC_PASS);
    // 加密后：明文片段零残留（陈旧条目经 refreshChanged 密文占位面替换——leakConfirmed→false 同谱）
    const fragHits = await env.search.search(ENC_FRAGMENT);
    expect(fragHits.some((h) => (h.snippet ?? '').includes(ENC_FRAGMENT)), '明文片段零残留').toBe(false);
    expect(fragHits.map((h) => h.id), '明文片段零命中本笔记').not.toContain(created.meta.id);
    // 原标题检索零命中（AND 交集——占位 doc 缺标题全 token 族）
    const titleHits = await env.search.search(ENC_TITLE);
    expect(titleHits.map((h) => h.id)).not.toContain(created.meta.id);
    // 占位面：「加密笔记」可命中（设计终态语义——占位条目入索引面；CJK 2-gram 分词同源）
    const placeholderHits = await env.search.search('加密笔记');
    expect(placeholderHits.map((h) => h.id)).toContain(created.meta.id);
  });

  it('例2 reindexDoc 锁定态面（EncryptedNoteError 零密钥分支）：加密后 reindexDoc 收敛占位零明文入索引', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `${ENC_FRAGMENT} 明文正文`));
    await env.search.search(ENC_FRAGMENT); // 建立索引基线
    await encryptFileRaw(created.absolutePath!, ENC_PASS); // 零密钥库注入 → notes.read 锁定态抛 EncryptedNoteError
    await env.search.reindexDoc(created.meta.id); // 复刻 handler/updateEncrypted notifyIndex 面（锁定态分支）
    const fragHits = await env.search.search(ENC_FRAGMENT);
    expect(fragHits.some((h) => (h.snippet ?? '').includes(ENC_FRAGMENT)), '锁定态占位收敛零明文').toBe(false);
    expect(fragHits.map((h) => h.id)).not.toContain(created.meta.id);
  });

  it('例3 reindexDoc 会话密钥在面（encrypted:true 透明解密分支——handler encrypt 成功后刷新/updateEncrypted 同谱）：零明文入索引', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `${ENC_FRAGMENT} 明文正文`));
    await env.search.search(ENC_FRAGMENT);
    const keyStore = makeKeyStore();
    env.notes.setNoteKeyStore(keyStore);
    keyStore.set(created.meta.id, ENC_PASS); // handler encrypt 成功 = 注册面（§5.2）
    await encryptFileRaw(created.absolutePath!, ENC_PASS);
    await env.search.reindexDoc(created.meta.id); // notes.read → 透明解密 encrypted:true → 占位收敛
    const fragHits = await env.search.search(ENC_FRAGMENT);
    expect(fragHits.some((h) => (h.snippet ?? '').includes(ENC_FRAGMENT)), '会话密钥在占位收敛零明文').toBe(false);
    expect(fragHits.map((h) => h.id)).not.toContain(created.meta.id);
    // 占位面可命中（设计终态语义）
    expect((await env.search.search('加密笔记')).map((h) => h.id)).toContain(created.meta.id);
  });

  it('例4 MCP 长驻进程面（reader 共享索引目录 bin.ts:118——M2 内存陈旧面）：加密后 reader 搜索不再命中明文', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `${ENC_FRAGMENT} 明文正文`));
    expect((await env.search.search(ENC_FRAGMENT)).map((h) => h.id)).toContain(created.meta.id);
    // reader 独立实例（模拟 MCP 进程——冷启动 load 持久化索引含明文 doc + stamp）
    const { SearchService } = await import('../search/search-service');
    const reader = new SearchService(env.vault, env.notes, env.indexDir);
    expect((await reader.search(ENC_FRAGMENT)).map((h) => h.id)).toContain(created.meta.id); // reader 载入明文陈旧面
    // 应用侧加密（reader 内存陈旧明文未重加载——长驻进程面；共享索引目录 stamp 不一致触发刷新）
    await encryptFileRaw(created.absolutePath!, ENC_PASS);
    // reader 搜索 → ensureFresh→refreshChanged 密文占位面 → 内存陈旧明文替换（MCP 披露矛盾闭合）
    const fragHits = await reader.search(ENC_FRAGMENT);
    expect(fragHits.some((h) => (h.snippet ?? '').includes(ENC_FRAGMENT)), 'MCP 长驻进程面零明文').toBe(false);
    expect(fragHits.map((h) => h.id)).not.toContain(created.meta.id);
  });

  it('例5 解密自愈面（selfHealOnDecrypt 保持——rig 在册判定零改动自证）：解密后搜索恢复明文命中', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `# ${ENC_TITLE}\n\n${ENC_FRAGMENT}——特征词族。`));
    await env.search.search(ENC_FRAGMENT); // 基线明文命中
    await encryptFileRaw(created.absolutePath!, ENC_PASS);
    expect((await env.search.search(ENC_FRAGMENT)).map((h) => h.id)).not.toContain(created.meta.id); // 加密后零命中
    await decryptFileRaw(created.absolutePath!, ENC_PASS); // 复刻 ipc 解密写（零 notifyIndex）
    const restored = await env.search.search(ENC_FRAGMENT);
    expect(restored.some((h) => (h.snippet ?? '').includes(ENC_FRAGMENT)), '解密自愈明文恢复').toBe(true);
    expect(restored.map((h) => h.id)).toContain(created.meta.id);
  });

  it('例6 持久化索引磁盘面：加密 + 刷新后索引文件零明文片段/标题（MCP 冷启动 load 面）', async () => {
    const created = await env.notes.create(draftNote(ENC_TITLE, `${ENC_FRAGMENT} 明文正文`));
    await env.search.search(ENC_FRAGMENT); // 建立 + 持久化（明文面——create reindexDoc persist）
    await encryptFileRaw(created.absolutePath!, ENC_PASS);
    await env.search.search(ENC_FRAGMENT); // refreshChanged 密文占位替换 + persist（覆写磁盘面）
    const files = await fsp.readdir(env.indexDir);
    const idxFile = files.find((f) => f.endsWith('.idx.json'));
    expect(idxFile, '索引文件存在').toBeDefined();
    const raw = await fsp.readFile(join(env.indexDir, idxFile!), 'utf8');
    expect(raw, '索引磁盘面零明文片段').not.toContain(ENC_FRAGMENT);
    expect(raw, '索引磁盘面零明文标题').not.toContain(ENC_TITLE);
    expect(raw, '占位标题入索引面（设计终态语义）').toContain('加密笔记');
  });
});