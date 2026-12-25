/**
 * Phase 4 rig 轮——索引陈旧窗口 core 级确定性实证（OPEN-DECISIONS 登记项承载；
 * iter-1 分歧⑰附带发现复核面）：
 * - 命题：note:encrypt/note:decrypt 写盘经 safeFs.atomicWrite 不经 notifyIndex（ipc-handlers
 *   实读核验在册）→ 加密/解密后搜索索引陈旧窗口至下次 reindexAll/refreshChanged；
 * - 实证链：建库（特征词族明文笔记）→ 索引基线（search 命中）→ 复刻 ipc 加密写（encryptNote
 *   + atomicWrite 零 notifyIndex）→ 立即搜索旧标题/明文片段（残留判定 = 泄漏实证）→ 复刻
 *   ipc 解密写 → 再搜索（自愈判定）；
 * - 关键机理观测点：refreshChanged 对密文文件 readFile → codec.parseFull 行为（抛错跳过 =
 *   陈旧条目残留 / 成功解析 = 占位替换）——决定「泄漏窗口」还是「占位污染」两种陈旧形态；
 * - 零触纪律：mkdtemp 临时库（真实库 E:\tool\zsk 零触达）；零网络；运行毕 rm 零残留；
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-21/design/.scratch/rig-forensic-stale.ts
 */
import { mkdtemp, rm, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VaultService } from '../../../../src/core/vault';
import { SafeFs } from '../../../../src/core/safe-fs';
import { NoteService } from '../../../../src/core/note-service';
import { SearchService } from '../../../../src/core/search/search-service';
import { FrontmatterCodec } from '../../../../src/core/frontmatter';
import { encryptNote, decryptNote, isEncryptedFile } from '../../../../src/core/note-crypto';
import { UUID_PATTERN } from '../../../../src/shared/constants';

const NOTE_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'; // UUID 形态合法 id（UUID_PATTERN 核验面）
const PASSPHRASE = 'rig-forensic-pass';
const TITLE = '陈旧窗口实证笔记';
const FRAGMENT = '甲午机密数据片段XYZW';

async function main(): Promise<void> {
  const codec = new FrontmatterCodec();
  const root = await mkdtemp(join(tmpdir(), 'kb-rig-stale-'));
  const out: Record<string, unknown> = { noteId: NOTE_ID, title: TITLE, fragment: FRAGMENT };
  try {
    const vaultDir = join(root, 'vault');
    await mkdir(join(vaultDir, 'notes'), { recursive: true });
    const vault = new VaultService(vaultDir);
    const safeFs = new SafeFs();
    const notes = new NoteService(vault, safeFs);
    const indexDir = join(root, 'index');
    const search = new SearchService(vault, notes, indexDir);

    // ---- ① 建库：特征词族明文笔记 ----
    const meta = {
      id: NOTE_ID, type: 'note' as const, title: TITLE, tags: ['实证'],
      createdAt: new Date('2025-06-01T00:00:00.000Z').toISOString(),
      updatedAt: new Date('2025-06-01T00:00:00.000Z').toISOString(),
    };
    const body = `# ${TITLE}\n\n${FRAGMENT}——索引陈旧窗口实证专用明文特征词族。正文常规内容：知识库数据系统索引搜索结构。\n`;
    const abs = join(vaultDir, 'notes', `${NOTE_ID}.md`);
    await writeFile(abs, codec.serialize(meta, body), 'utf8');
    out.uuidValid = UUID_PATTERN.test(NOTE_ID);

    // ---- ② 索引基线：首搜触发懒构建（reindexAll）→ 命中 ----
    const baseHits = await search.search(FRAGMENT, 50);
    out.baseline = {
      fragmentHits: baseHits.length,
      hitIds: baseHits.map((h) => h.id),
      snippetHasFragment: baseHits.some((h) => (h.snippet ?? '').includes(FRAGMENT)),
    };

    // ---- ③ 复刻 ipc note:encrypt 写路径（readNoteRawForCrypto 等价 + encryptNote + atomicWrite 零 notifyIndex）----
    const rawBefore = await readFile(abs, 'utf8');
    const { fileContent } = encryptNote(rawBefore, PASSPHRASE);
    await safeFs.atomicWrite(abs, fileContent);
    out.encryptWrite = {
      sentinelWritten: fileContent.startsWith('%%kb-enc:v1%%'),
      isEncryptedFile: isEncryptedFile(fileContent),
      notifyIndexCalled: false, // 代码路径事实（ipc-handlers :1426 atomicWrite 后零 notifyIndex——实读核验）
    };

    // ---- ④ 加密后立即搜索（陈旧窗口判定——GUI 同构时序）----
    const afterEncFrag = await search.search(FRAGMENT, 50);
    const afterEncTitle = await search.search(TITLE, 50);
    // listAll 面观测（占位 title「加密笔记」语义——note-service 加密钩子面）
    const listAfterEnc = await notes.listAll();
    const listed = listAfterEnc.find((n) => n.meta.id === NOTE_ID);
    // refreshChanged 机理观测：密文文件 parseFull 行为（抛错跳过 vs 解析成功）
    let parseFullBehavior = 'unknown';
    try {
      const rawCipher = await readFile(abs, 'utf8');
      const parsed = codec.parseFull(rawCipher);
      parseFullBehavior = `parsed-ok title=${JSON.stringify(parsed.meta?.title ?? null)} bodyLen=${(parsed.body ?? '').length}`;
    } catch (e) {
      parseFullBehavior = `threw: ${String((e as Error)?.message).slice(0, 80)}`;
    }
    out.afterEncrypt = {
      fragmentHits: afterEncFrag.length,
      fragmentHitIds: afterEncFrag.map((h) => h.id),
      fragmentHitSnippets: afterEncFrag.map((h) => (h.snippet ?? '').slice(0, 60)),
      // 泄漏判定 = 加密后搜索仍返回含明文特征词片的命中（陈旧条目残留——索引未随加密刷新）
      plaintextLeak: afterEncFrag.some((h) => (h.snippet ?? '').includes(FRAGMENT)),
      titleHits: afterEncTitle.length,
      listAllPlaceholder: listed ? { title: listed.meta.title, bodyEmpty: listed.body === '', encrypted: listed.encrypted } : null,
      cipherParseFullBehavior: parseFullBehavior,
    };

    // ---- ⑤ 复刻 ipc note:decrypt 写路径（文件级解密落盘——atomicWrite 零 notifyIndex）----
    const rawCipher = await readFile(abs, 'utf8');
    const plain = decryptNote(rawCipher, PASSPHRASE);
    await safeFs.atomicWrite(abs, plain);
    out.decryptWrite = { roundTripIdentity: plain === rawBefore, notifyIndexCalled: false };

    // ---- ⑥ 解密后再搜索（自愈判定）----
    const afterDecFrag = await search.search(FRAGMENT, 50);
    out.afterDecrypt = {
      fragmentHits: afterDecFrag.length,
      plaintextRestored: afterDecFrag.some((h) => (h.snippet ?? '').includes(FRAGMENT)),
      hitIds: afterDecFrag.map((h) => h.id),
    };

    // ---- ⑦ 强制 reindexAll 后搜索（陈旧窗口闭合口径参照）----
    await search.reindexAll();
    const afterReindex = await search.search(FRAGMENT, 50);
    out.afterReindexAll = { fragmentHits: afterReindex.length, ids: afterReindex.map((h) => h.id) };

    out.verdict = {
      leakConfirmed: out.afterEncrypt ? (out.afterEncrypt as Record<string, unknown>).plaintextLeak === true : null,
      selfHealOnDecrypt: out.afterDecrypt ? (out.afterDecrypt as Record<string, unknown>).plaintextRestored === true : null,
    };
    console.log(JSON.stringify(out, null, 1));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});