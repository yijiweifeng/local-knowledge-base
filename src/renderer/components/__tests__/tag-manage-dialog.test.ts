/**
 * TagManageDialog 色板挂载点结构断言（C62/D6 修复，rig kb-verify-i50b3 实探 P2）：
 * 原缺陷属 DOM 事件冒泡（色块/「无颜色」click 沿 mask 子树外路径冒泡触发 mask onClick 关框）——
 * 无 jsdom 基建，豁免口径沿历批；此处以源码级结构断言部分钉死修复形态（App.tsx overlayOpen
 * 名单源码断言先例，shortcuts.test）：
 * ① TagColorPicker 挂载必须包于 stopPropagation 点击阻断容器内（无样式 div——零布局贡献，
 *    fixed 子树定位不受影响；mask 空白关框语义不经本容器、零回归）；
 * ② mask onClick 关框路径原样保留（running 锁语义）；
 * ③ 色板单挂载点（防双挂载双 backdrop 回归——Sidebar 条件卸载配套之镜像约束）。
 * 活体行为（对话框留存/空白关框/侧栏零影响）待 rig 手工复核清单在案。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dialogSrc = await readFile(join(here, '..', 'TagManageDialog.tsx'), 'utf8');

describe('TagManageDialog 色板挂载点点击阻断（C62/D6 修复结构断言）', () => {
  it('TagColorPicker 挂载包于 stopPropagation 点击阻断容器内', () => {
    // 阻断容器形态：无样式 div onClick stopPropagation 紧邻色板挂载（修复前挂载与 .modal 平级裸挂 mask 内）
    expect(dialogSrc).toMatch(/<div onClick=\{\(e\) => e\.stopPropagation\(\)\}>\s*<TagColorPicker/);
  });

  it('mask onMaskClick 关框路径原样保留（running 锁语义零回归；expert-team-28 iter-1 CR-11：遮罩回调经 DialogShell onMaskClick）', () => {
    expect(dialogSrc).toContain('onMaskClick={running ? undefined : closeTagManageDialog}');
  });

  it('色板单挂载点（单 TagColorPicker 挂载——防双挂载双 backdrop 回归）', () => {
    const mounts = dialogSrc.match(/<TagColorPicker\b/g) ?? [];
    expect(mounts).toHaveLength(1);
  });
});