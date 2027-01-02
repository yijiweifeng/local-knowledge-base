/**
 * C39 草稿保护纯函数模块（50 迭代计划批次 1 T07，设计 1.10.1/D3）：零依赖、零 DOM、零 store——
 * node 环境直接单测。store 草稿镜像（editorDraft/editorBaseline）同构契约与脏判定单一来源。
 *
 * 脏口径（D3 定夺，单测钉死）：逐字段 trim 后比对——行尾空白/首尾空格差异属录入噪音，
 * 不应触发打断（PRD「纯空白差异口径 S2 定夺，倾向 trim 后比对」采纳）。
 */

/** 编辑器草稿四字段（镜像 store.editorDraft / editorBaseline 同构；MarkdownEditor 挂载快照与击键镜像产出） */
export interface EditorDraft {
  title: string;
  tagsText: string;
  summary: string;
  body: string;
}

/**
 * 脏判定：逐字段 trim 后比对（任一变即脏；纯空白差异不判脏）；
 * 任一为 null → false（无镜像不判脏——非编辑态/未挂载路径零回归）。
 */
export function isDraftDirty(baseline: EditorDraft | null, draft: EditorDraft | null): boolean {
  if (baseline === null || draft === null) return false;
  return (
    baseline.title.trim() !== draft.title.trim() ||
    baseline.tagsText.trim() !== draft.tagsText.trim() ||
    baseline.summary.trim() !== draft.summary.trim() ||
    baseline.body.trim() !== draft.body.trim()
  );
}

/**
 * 草稿 tagsText → 标签数组（MarkdownEditor 既有 parseTags 口径提取为单一来源：
 * 逗号/中文逗号/空格分隔、trim 去空；行为零变化）。
 */
export function parseDraftTags(tagsText: string): string[] {
  return tagsText
    .split(/[,，\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}