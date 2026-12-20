/**
 * UnsavedChangesDialog 结构断言（0.16.0 批次 5 T08 C75，设计 D5⑤——'quit' 意图三按钮文案映射；
 * 源码级手法，tag-manage-dialog.test 先例；无 jsdom 基建豁免口径沿历批）：
 * ① quit 意图文案定稿 [取消] [放弃并退出] [保存并退出]（btn-primary = 保存并退出）；
 * ② 既有三意图文案逐字零回归（[取消] [放弃更改] [保存并继续]）；
 * ③ 标题/提示复用零变更；④ 放弃清镜像 + 终态应答通道接线（分支来源双特征）。
 * 分支来源口径：quit 与既有意图以文案映射变量（discardLabel/saveLabel）与 respondQuitHandshake
 * 接线断言区分——禁止仅凭「有按钮」跨分支通过。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = await readFile(join(here, '..', 'UnsavedChangesDialog.tsx'), 'utf8');

describe('UnsavedChangesDialog quit 意图扩展（C75 结构断言）', () => {
  it('意图映射在位：quit → discardLabel「放弃并退出」/ saveLabel「保存并退出」', () => {
    expect(src).toContain("const isQuit = intent.kind === 'quit';");
    expect(src).toContain("const discardLabel = isQuit ? '放弃并退出' : '放弃更改';");
    expect(src).toContain("const saveLabel = isQuit ? '保存并退出' : '保存并继续';");
  });

  it('既有三意图文案逐字零回归：缺省分支「放弃更改」「保存并继续」；btn-primary = 保存（视觉序 C39 先例）', () => {
    // 三元缺省值即既有文案（零回归）
    expect(src).toContain(": '放弃更改';");
    expect(src).toContain(": '保存并继续';");
    // 按钮渲染序：取消 → 放弃 → 保存（btn-primary 末位）
    const iCancel = src.indexOf('onClick={onCancel}>取消</button>');
    const iDiscard = src.indexOf('onClick={onDiscard}>{discardLabel}</button>');
    const iSave = src.indexOf('className="btn btn-primary" disabled={busy}');
    expect(iCancel).toBeGreaterThan(-1);
    expect(iDiscard).toBeGreaterThan(iCancel);
    expect(iSave).toBeGreaterThan(iDiscard);
  });

  it('标题/提示复用零变更：「有未保存的更改」/「当前笔记的修改尚未保存。」', () => {
    expect(src).toContain('<div className="modal-title">有未保存的更改</div>');
    expect(src).toContain('当前笔记的修改尚未保存。');
  });

  it('终态应答接线：saved/放弃 → respondQuitHandshake(true)；failed/取消 → false（closeUnsavedChanges quit 分支幂等）', () => {
    // saved 路径（onSaveAndContinue）与放弃路径（onDiscard）双接线
    const savedBranch = src.slice(src.indexOf('const outcome = await commitDraft(draft)'));
    expect(savedBranch).toContain("if (intent.kind === 'quit') respondQuitHandshake(false);"); // failed 保持
    expect(savedBranch).toContain("if (pending.kind === 'quit') respondQuitHandshake(true);"); // saved 放行
    const discardBranch = src.slice(src.indexOf('const onDiscard'));
    expect(discardBranch.slice(0, 400)).toContain("if (pending.kind === 'quit') respondQuitHandshake(true);");
  });

  it('放弃先清镜像（解除守卫自锁 C39 口径同款——quit 语义前置）', () => {
    const discardBranch = src.slice(src.indexOf('const onDiscard'), src.indexOf('const onDiscard') + 400);
    expect(discardBranch.indexOf('store.set({ editorDraft: null })')).toBeLessThan(discardBranch.indexOf('respondQuitHandshake(true)'));
  });

  it('executeIntent quit 分支在位（零动作——应答通道接管语义）', () => {
    expect(src).toContain("} else if (target.kind === 'quit') {");
  });
});