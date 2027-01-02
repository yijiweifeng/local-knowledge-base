/**
 * 笔记锁定守卫纯函数（0.14.0 批次 3 C55，设计 1.7.2/D2）：零依赖、零 DOM、零 store——
 * node 环境直接单测。
 *
 * 锁定语义边界（UNCLEAR-4 裁定，OQ3 批准逐字落实）：「编辑态误改防护」而非「一切写入禁行」——
 * 判定基准三条：① 写路径是否用户显式意图动作（quick-capture 按 Enter 捕获、C43「同步更新引用」
 * 经确认框明示、导入/MCP/拉取均显式或外部治理）；② 守卫清单只含编辑态置位点；③ 既有防护充分
 * （删除有回收站、改写有确认框）。quick-capture 追加 / C43 引用改写 / 文件夹导入 / MCP update_note /
 * 思源拉取覆写 / 删除锁定笔记均豁免不拦截。
 *
 * 状态存储：prefs locks: string[]（version=2 字段只增不 bump）——仅存本地 prefs，
 * 永不进 front-matter / noteFingerprint / 同步记录（思源零破坏红线，OQ3①）。
 * 陈旧 id 无害保留不剪枝（剪枝需删除路径挂钩收益低，C55 口径单测钉死）。
 */

/** 拦截文案（单一来源——store tryBeginEditing 唯一消费；PRD 定稿逐字） */
export const LOCK_BLOCKED_MESSAGE = '该笔记已锁定，请先解锁再编辑。';

/**
 * 锁定判定：id 是否在 locks 清单内（prefs locks 切片）。
 * @param locks 锁定笔记 id 清单（store.locks 切片）
 * @param id 目标笔记 id
 * @returns true = 已锁定（编辑态入口须拦截）
 */
export function isNoteLocked(locks: string[], id: string): boolean {
  return locks.includes(id);
}