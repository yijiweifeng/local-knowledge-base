/**
 * MergeConfirmDialog 结构断言（0.16.0 批次 5 T10，设计 D7⑥——batch3 冒泡教训设计期盘点定稿；
 * 源码级手法，tag-manage-dialog.test 先例；无 jsdom 基建豁免口径沿历批）：
 * ① mask 族口径：mask onClick = 取消（mergeRunning 锁定不关——RenameConfirmDialog L33-34 同款）；
 * ② modal 容器 stopPropagation（阻断内嵌冒泡）；
 * ③ 内嵌交互零枚（无下拉/色板/输入控件——盘点结论钉死防回归）；
 * ④ 文案定稿逐字（标题/目标行/源笔记行/影响行两态/快照行）；
 * ⑤ 按钮 [取消] [确认合并]（btn-primary 右置——视觉序 C39 先例）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = await readFile(join(here, '..', 'MergeConfirmDialog.tsx'), 'utf8');

describe('MergeConfirmDialog 结构断言（C73 冒泡面盘点钉死）', () => {
  it('mask 取消 + 任务锁：DialogShell onMaskClick 守卫 mergeRunning（执行中不关——renameConfirm 同款；expert-team-28 iter-1 CR-11 迁移）', () => {
    expect(src).toContain("from './DialogShell'");
    expect(src).toContain('onMaskClick={() => { if (!running) closeMergeConfirm(); }}');
  });

  it('modal 容器 stopPropagation（阻断内嵌冒泡——批次 3 TagManageDialog 阻断容器先例同款；expert-team-28 iter-1 CR-11：stopPropagation 归 DialogShell）', async () => {
    const shell = await readFile(join(here, '..', 'DialogShell.tsx'), 'utf8');
    expect(shell).toContain('e.stopPropagation()');
  });

  it('内嵌交互零枚：无下拉/色板/输入控件（盘点结论——防后续迭代偷渡内嵌交互）', () => {
    expect(src).not.toContain('<select');
    expect(src).not.toContain('<input');
    expect(src).not.toContain('<textarea');
    expect(src).not.toContain('TagColorPicker');
  });

  it('文案定稿逐字：标题「合并笔记」/目标行/源笔记行/影响行两态/快照行', () => {
    expect(src).toContain('<div className="modal-title">合并笔记</div>');
    expect(src).toContain('将所选笔记合并入《{plan.targetTitle}》（首选中的笔记）。');
    expect(src).toContain('源笔记（{n} 篇）：{sourceList}');
    expect(src).toContain('合并后，库中 {plan.refCount} 篇笔记对源笔记的引用将改写为《{plan.targetTitle}》。');
    expect(src).toContain('库中无笔记引用源笔记，无需改写链接。');
    expect(src).toContain('源笔记将移入回收站（可逐条还原）；正文变更将自动生成版本快照。');
  });

  it('按钮序与视觉：[取消] [确认合并]（btn-primary 右置——C39 视觉序先例；任务锁禁用）', () => {
    const iCancel = src.indexOf('onClick={closeMergeConfirm}>取消</button>');
    const iConfirm = src.indexOf('确认合并</button>');
    expect(iCancel).toBeGreaterThan(-1);
    expect(iConfirm).toBeGreaterThan(iCancel);
    expect(src).toContain('className="btn btn-primary" disabled={running}');
  });

  it('源笔记清单全列（UNCLEAR-14 定夺——选择序 join《》无分隔符）', () => {
    expect(src).toContain('plan.sourceTitles.map((t) => `《${t}》`).join(\'\')');
  });
});