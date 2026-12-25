// QA scratch probe: are renderer signal-source modules (with store/kb import chain) collectable in vitest node env?
import { describe, it, expect } from 'vitest';

describe('import-chain probe (QA scratch — not product test)', () => {
  it('view-state.ts importable (store/kb/react-markdown chain)', async () => {
    const m = await import('file:///E:/workspace/商城/knowledge-base/src/renderer/lib/view-state.ts');
    expect(typeof m.getViewState).toBe('function');
    expect(typeof m.recordViewStateSlice).toBe('function');
    expect(typeof m.setViewMode).toBe('function');
  });

  it('note-key-dialog.ts importable (react signal source)', async () => {
    const m = await import('file:///E:/workspace/商城/knowledge-base/src/renderer/lib/note-key-dialog.ts');
    expect(typeof m.openNoteKeyDialog).toBe('function');
    expect(typeof m.tryCloseNoteKeyDialog).toBe('function');
    expect(typeof m.isNoteKeyDialogOpen).toBe('function');
  });

  it('commands.ts importable (store chain + 44 actions surface)', async () => {
    const m = await import('file:///E:/workspace/商城/knowledge-base/src/renderer/lib/commands.ts');
    expect(m).toBeTruthy();
  });

  it('shortcut-table.ts importable (registry build)', async () => {
    const m = await import('file:///E:/workspace/商城/knowledge-base/src/renderer/lib/shortcut-table.ts');
    expect(typeof m.buildShortcutTable).toBe('function');
    const defs = m.buildShortcutTable();
    expect(defs.length).toBe(9);
  });
});