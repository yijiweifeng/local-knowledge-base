/**
 * ItemList 列表行锁定徽标结构断言（0.15.0 批次 4 C70，迭代 31/T01；设计 §1.4/D 三分支同位接入）：
 * 无 jsdom 基建豁免口径沿历批——组件交互（锁定/解锁实时刷新、与类型徽标并存渲染）为隔离手工
 * 验证项；此处以源码级结构断言部分钉死接入形态（tag-manage-dialog.test 先例同款手法）：
 * ① 三分支（普通/置顶组行 · 回收站行 · 待办行 meta 区）badge-lock 接入点数 = 3（防漏接/重复接入）；
 * ② 徽标形态双特征（badge badge-lock 类名 + 「已锁定」文案——与 C55 阅读区徽标同源逐字；
 *    与类型徽标 badge-{type}/TYPE_LABEL 分支来源区分，batch2 P3-2 纪律）；
 * ③ 判定纯函数 isNoteLocked 同源消费（note-lock.ts 零改动资产复用——locks 切片数据源订阅在位）；
 * ④ 搜索分支不接入（搜索行 title 无类型徽标——徽标同位面不存在，§1.1-⑧ 实读如实登记非遗漏）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const listSrc = await readFile(join(here, '..', 'ItemList.tsx'), 'utf8');

describe('ItemList 列表行锁定徽标（C70 结构断言）', () => {
  it('三分支 badge-lock 接入点数 = 3（普通/置顶组行 + 回收站行 + 待办行 meta 区）', () => {
    const mounts = listSrc.match(/badge badge-lock/g) ?? [];
    expect(mounts).toHaveLength(3);
  });

  it('徽标形态双特征：badge badge-lock 类名 + 「已锁定」文案（C55 同源逐字；与类型徽标分支区分）', () => {
    const occurrences = listSrc.match(/className="badge badge-lock">已锁定<\/span>/g) ?? [];
    expect(occurrences).toHaveLength(3);
    // 类型徽标分支来源特征（badge-{type} 动态类名 + TYPE_LABEL）与本徽标形态不同源
    expect(listSrc).toContain('badge badge-${note.meta.type}');
  });

  it('判定纯函数 isNoteLocked 同源消费 + locks 切片订阅在位（零新增 IPC 零新增存储）', () => {
    expect(listSrc).toContain("import { isNoteLocked } from '../lib/note-lock';");
    expect(listSrc).toContain('const locks = useApp((s) => s.locks);');
    const usages = listSrc.match(/isNoteLocked\(locks, note\.meta\.id\)/g) ?? [];
    expect(usages).toHaveLength(3);
  });

  it('搜索分支不接入（搜索行无类型徽标同位面——锁定徽标同位原则天然止于三分支）', () => {
    // 搜索模式 title 行仅 BulkRowCheck + Highlighted（无 badge 族挂载）——接入点计数恰为三分支 3 枚即证
    expect((listSrc.match(/badge badge-lock/g) ?? []).length).toBe(3);
  });
});