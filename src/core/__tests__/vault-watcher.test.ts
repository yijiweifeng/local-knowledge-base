/**
 * VaultWatcher 单测：验证外部 .md 写入触发防抖回调、.tmp 中间态被忽略、stop 后静默。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { VaultWatcher, type VaultChangeInfo } from '../vault-watcher';
import { createTestEnv, type TestEnv } from './fixtures';

const DEBOUNCE_MS = 50;
/** 等待超过防抖窗口，确保回调已触发 */
const SETTLE_MS = DEBOUNCE_MS * 6 + 200;

let env: TestEnv | null = null;
let watcher: VaultWatcher | null = null;

afterEach(async () => {
  watcher?.stop();
  watcher = null;
  await env?.cleanup();
  env = null;
});

/** 创建环境并启动一个短防抖监听器，返回变更收集数组 */
async function startCollector(): Promise<{ changes: VaultChangeInfo[]; notesDir: string; trashDir: string }> {
  env = await createTestEnv();
  const changes: VaultChangeInfo[] = [];
  watcher = new VaultWatcher(env.vault, (info) => changes.push(info), { debounceMs: DEBOUNCE_MS });
  watcher.start();
  return { changes, notesDir: env.vault.notesDir(), trashDir: env.vault.trashDir() };
}

describe('VaultWatcher', () => {
  it('外部写入 .md 文件后防抖触发一次回调', async () => {
    const { changes, notesDir } = await startCollector();
    await writeFile(join(notesDir, 'external-note.md'), '# 外部写入\n');
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    expect(changes).toHaveLength(1);
    expect(changes[0].files).toContain('external-note.md');
  }, 10_000);

  it('窗口内多次写入合并为一次通知', async () => {
    const { changes, notesDir } = await startCollector();
    await writeFile(join(notesDir, 'a.md'), '# A\n');
    await writeFile(join(notesDir, 'b.md'), '# B\n');
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    expect(changes).toHaveLength(1);
    expect(changes[0].files.sort()).toEqual(['a.md', 'b.md']);
  }, 10_000);

  it('忽略 .tmp 中间态文件', async () => {
    const { changes, notesDir } = await startCollector();
    await writeFile(join(notesDir, 'draft.md.tmp'), 'atomic write temp');
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    expect(changes).toHaveLength(0);
  }, 10_000);

  it('stop() 之后不再产生回调', async () => {
    const { changes, notesDir } = await startCollector();
    watcher?.stop();
    watcher = null;
    await writeFile(join(notesDir, 'after-stop.md'), '# after stop\n');
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    expect(changes).toHaveLength(0);
  }, 10_000);

  it('目录不可用时 start() 静默降级不抛错', async () => {
    env = await createTestEnv();
    // 删除 notes 目录使监听目标不可用
    const notesDir = env.vault.notesDir();
    await rm(notesDir, { recursive: true, force: true });
    const w = new VaultWatcher(env.vault, () => {
      /* noop */
    });
    watcher = w;
    expect(() => w.start()).not.toThrow();
    w.stop();
  }, 10_000);

  it('回收站目录写入 .md 文件触发防抖回调（双目录监听）', async () => {
    const { changes, trashDir } = await startCollector();
    await writeFile(join(trashDir, 'trash-note.md'), '# 回收站写入\n');
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    expect(changes).toHaveLength(1);
    expect(changes[0].files).toContain('trash-note.md');
  }, 10_000);
});