/**
 * SyncPlanner：同步计划器（设计 1.7 / 1.8 / 1.9，纯函数）。
 *
 * 硬约束（设计 8 / T02 完成判定）：
 * - 不 import 任何做 IO 的模块：运行时只有 node:crypto（哈希/UUID，非 IO）与 shared/constants；
 *   对 store 与 shared/types 只做 `import type`（编译期擦除，不产生运行时依赖）。
 * - SQL 拼接（buildIdInClause）对不符合 SIYUAN_DOC_ID_PATTERN 的 ID 一律抛错（S9）；
 *   违规抛普通 Error（简体中文），不依赖 safe-fs 的 ValidationError——那是 IO 模块。
 * - 计划器只做判定与枚举，不做任何写操作；执行与落盘全部在引擎（T03）。
 */
import { createHash, randomUUID } from 'node:crypto';
import {
  SIYUAN_DOC_ID_PATTERN,
  SIYUAN_REMOTE_DELETE_RECOVERABLE,
  SIYUAN_SQL_IN_BATCH
} from '../../shared/constants';
import type {
  Note,
  SiyuanSyncDirection,
  SiyuanSyncMode,
  SiyuanThresholds,
  SyncConfirmReason,
  SyncPlan,
  SyncPlanItem
} from '../../shared/types';
import type { SiyuanSyncRecord } from './siyuan-sync-store';

// ---- 输入类型 ----

/** 思源快照文档行（引擎分页 SQL 取全后传入；已关闭笔记本中的文档不在索引里，查不到） */
export interface PlanRemoteDoc {
  docId: string;
  /** 当前所在笔记本（位置以思源为准，P0-06） */
  notebookId: string;
  /** 思源文档路径 hpath */
  hPath: string;
  /** 思源的 updated（ISO 8601 UTC，引擎按思源时区换算） */
  updated: string;
  /** 文档属性 custom-kb-note-id（空/省略=无同步标记；重建认领与⑥不复活判定用） */
  noteIdMark?: string;
}

/** 笔记本状态与勾选（引擎从 lsNotebooks 与本次拉取范围汇总） */
export interface PlanNotebook {
  id: string;
  /** 已关闭：不在索引中，其中文档查不到——不算悬挂、不触发删除（S4） */
  closed: boolean;
  /** 已加密：本期不支持（界面置灰），计划器不读取其中文档 */
  encrypted: boolean;
  /** 本次拉取范围是否勾选（push 方向由 record.target 决定去向，与此无关） */
  selected: boolean;
}

/** 删除护栏上下文（设计 1.7③④⑤ + S2；引擎在预检时汇总） */
export interface DeleteGuardContext {
  direction: SiyuanSyncDirection;
  /** record.trust.<方向>DeleteFollow：一次该方向完整成功同步后才置 true；取消/失败/中断不恢复（S3） */
  trustDeleteFollow: boolean;
  /** 本次记录是否由思源侧重建（1.8：重建后 trust 两方向均 false、不删除） */
  rebuilt: boolean;
  /** 记录的 endpointFp 与当前思源地址是否一致（false=换了实例，原映射不可信） */
  endpointMatches: boolean;
  /** 清单是否完整（S4：笔记本关闭/未勾选、分页未取全或 truncated → false） */
  listComplete: boolean;
  /** 每个删除候选的身份是否已复核（S2：custom-kb-note-id/vault-id 与本地笔记及本库一致；任一不符 → false） */
  identitiesVerified: boolean;
}

/** 删除许可（computeDeletePermit 产物） */
export interface DeletePermit {
  deleteAllowed: boolean;
  /** 不允许删除的原因（简体中文，引擎写入结果说明「本次未执行删除：…」） */
  reason?: string;
}

/** 保护评估结果（evaluateProtections 产物） */
export interface ProtectionResult {
  /** 是否达到批量删除阈值：deleteCount ≥ min(batchDeleteCount, 已同步篇数 × batchDeleteRatio) */
  batchDeleteProtected: boolean;
  /** 实际使用的阈值（预览文案与测试用） */
  threshold: number;
}

/**
 * planSync 输入。
 * remoteDocs 的口径（两方向共用同一形状，引擎按需填充）：
 * - push：引擎按记录的 docId 批量查询所得的文档行（含更新/标题/标记列）；
 * - pull：全部「已打开」笔记本的完整文档清单（已选与未选都取，分页取全）——
 *   这样「记录的 docId 不在清单里」即等价于「按 ID 在全部笔记本复查确认不存在」（1.7 拉取判据），
 *   排除「只是被移到未勾选笔记本」的情形。
 */
export interface PlanInput {
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  /** 本地活跃笔记（notes/ 列目录成功；列目录失败属整次同步失败，不进计划；
   *  C106：引擎供给面已剔除加密笔记——范围排除 §5.6①） */
  notes: Note[];
  /** C106 加密笔记 ID 集（范围外集合——0.20.0 批 4 iter-5 system-design §5.6②：引擎 listAll
   *  供给面哨兵判别（core/note-crypto isEncryptedFile）加密行占位面聚合 n.encrypted 而来；
   *  S4 范围外删除护栏豁免——加密笔记的思源侧文档不算悬挂、不触发删除（closed 笔记本先例
   *  :46-47 同构承载）+ skip 披露词族「笔记已加密，已排除出同步范围」。可选键缺席 = 空集
   *  零回归（坑 #12 纪律——siyuan 族 192 受保护例未加密夹具零行为变更） */
  encryptedIds?: string[];
  /** 每篇本地笔记的内容指纹（引擎预计算，size+mtime 未变时复用缓存，P0-04；缺失时计划器自算兜底） */
  fingerprints: Record<string, string>;
  /** 本地回收站中的笔记 ID（⑥不复活判定：带标记文档的笔记在回收站 → 不拉取） */
  trashNoteIds: string[];
  /** 同步记录中计划器要读的部分 */
  record: Pick<SiyuanSyncRecord, 'target' | 'items' | 'tombstones'>;
  /** 思源快照文档（口径见上） */
  remoteDocs: PlanRemoteDoc[];
  /** 笔记本状态（lsNotebooks 汇总；closed 判定优先于悬挂判定，1.9） */
  notebooks: PlanNotebook[];
  thresholds: SiyuanThresholds;
  /** 删除护栏上下文（S2–S5） */
  guards: DeleteGuardContext;
  /** 内部块引用数（docId → 处数；仅 push 预检查询，未命中不进表=0；S11） */
  inboundRefs?: Record<string, number>;
  /** 记录是否不可信（损坏隔离或本次由思源侧重建；首次同步保护同时生效，1.8④/P0-10） */
  identityUntrusted?: boolean;
  /** 冲突取舍（用户确认后引擎可带选择重规划；未给=冲突未解决） */
  conflictChoice?: 'local' | 'siyuan';
  /** 含不完整内容的笔记是否仍然覆盖（S8，默认不覆盖） */
  overwriteLossy?: boolean;
}

// ---- 内容指纹 ----

/** 正文规范化：统一行尾（跨平台编辑不改判「变过」） */
function normalizeBody(body: string): string {
  return body.replace(/\r\n/g, '\n');
}

/**
 * 笔记内容指纹（设计 1.9 / 8）：规范化字符串的 SHA-256。
 * 字段顺序固定：标题、标签(排序)、类型、链接、摘要、创建时间、正文。
 * updatedAt 不参与——只改 updatedAt 而内容没变 → 指纹不变（P0-04 第 3 次推送零写入）。
 */
export function noteFingerprint(note: Note): string {
  const parts = [
    note.meta.title,
    [...note.meta.tags].sort(),
    note.meta.type,
    note.meta.url ?? '',
    note.meta.summary ?? '',
    note.meta.createdAt,
    normalizeBody(note.body)
  ];
  return createHash('sha256').update(JSON.stringify(parts), 'utf8').digest('hex');
}

// ---- SQL 拼接（S9） ----

/**
 * 拼 SQL `IN (...)` 的 ID 列表：每个 ID 必须匹配 SIYUAN_DOC_ID_PATTERN，否则抛错（S9）；
 * 空列表与超过单批上限（SIYUAN_SQL_IN_BATCH=400）同样抛错——调用方必须自行分批。
 * 返回形如 `'id1', 'id2'`（ID 已通过形态校验，只含数字/小写字母/连字符，无需转义）。
 */
export function buildIdInClause(ids: string[]): string {
  if (ids.length === 0) {
    throw new Error('文档 ID 列表为空，无法拼接 SQL IN 子句');
  }
  if (ids.length > SIYUAN_SQL_IN_BATCH) {
    throw new Error(`单批文档 ID 过多：最多 ${SIYUAN_SQL_IN_BATCH} 个，本次 ${ids.length} 个，请分批`);
  }
  for (const id of ids) {
    if (!SIYUAN_DOC_ID_PATTERN.test(id)) {
      throw new Error(`思源文档 ID 不合法，拒绝拼接 SQL：${id}`);
    }
  }
  return ids.map((id) => `'${id}'`).join(', ');
}

// ---- 删除保护（1.7 六条中的②③④⑤） ----

/**
 * 删除许可（保护③身份不可信 + ④清单不完整 + ⑤思源侧可恢复性）。
 * 任一不满足 → deleteAllowed=false，并给出中文原因（引擎写入结果说明）。
 * 保护①（has-delete 必停）与②（批量阈值）在 planSync/evaluateProtections 中处理；
 * 保护⑥（不复活）在 planSync 的条目判定中处理。
 */
export function computeDeletePermit(ctx: DeleteGuardContext): DeletePermit {
  // ⑤ 思源侧可恢复性：常量开关置 false 时整体关闭推送方向的删除（架构核实结论为「可恢复」）
  if (ctx.direction === 'push' && !SIYUAN_REMOTE_DELETE_RECOVERABLE) {
    return { deleteAllowed: false, reason: '思源侧删除不可恢复，本应用不执行删除' };
  }
  if (!ctx.trustDeleteFollow) {
    return { deleteAllowed: false, reason: '删除跟随尚未开启：该方向还没有完整成功过一次同步' };
  }
  if (ctx.rebuilt) {
    return { deleteAllowed: false, reason: '同步记录由思源侧重建，身份未重新确认，本次不删除' };
  }
  if (!ctx.endpointMatches) {
    return { deleteAllowed: false, reason: '思源地址已变化，原删除映射不可信，本次不删除' };
  }
  if (!ctx.listComplete) {
    return { deleteAllowed: false, reason: '清单不完整（笔记本已关闭、未勾选或分页未取全），本次不删除' };
  }
  if (!ctx.identitiesVerified) {
    return { deleteAllowed: false, reason: '删除候选的身份复核未通过，本次不删除' };
  }
  return { deleteAllowed: true };
}

/**
 * 保护评估（②异常批量删除）：threshold = min(batchDeleteCount, 已同步篇数 × batchDeleteRatio)，
 * deleteCount ≥ threshold → batchDeleteProtected=true（达到阈值时只有 proceed-with-delete 才删除）。
 *
 * 类图签名是 (SyncPlan, SiyuanThresholds) 两参；「已同步篇数」不在 SyncPlan 里，
 * 故加第三参 syncedCount（planSync 从 record.items 数量推导传入）。
 */
export function evaluateProtections(
  plan: SyncPlan,
  thresholds: SiyuanThresholds,
  syncedCount: number
): ProtectionResult {
  const deleteCount = plan.items.filter(
    (i) => i.action === 'delete-remote' || i.action === 'trash-local'
  ).length;
  const ratioPart = Math.max(0, syncedCount) * thresholds.batchDeleteRatio;
  const threshold = Math.min(thresholds.batchDeleteCount, ratioPart);
  return {
    batchDeleteProtected: deleteCount > 0 && deleteCount >= threshold,
    threshold
  };
}

// ---- 计划主体 ----

/** confirmReasons 的固定输出顺序（与 SyncConfirmReason 声明顺序一致，保证结果确定性） */
const REASON_ORDER: SyncConfirmReason[] = [
  'first-sync',
  'conflict',
  'has-delete',
  'batch-delete',
  'large-scale',
  'target-unconfirmed',
  'inbound-refs'
];

/** 是否为删除候选动作 */
function isDeleteAction(action: SyncPlanItem['action']): boolean {
  return action === 'delete-remote' || action === 'trash-local';
}

/**
 * 生成同步计划（纯函数，无 IO）。
 *
 * 判定要点（设计 1.7 / 1.8 / 1.9）：
 * - 变更四组合：本地变过=指纹 vs syncedHash；思源变过=updated vs syncedRemoteUpdated；
 *   否/否 与 否/是（push）不进计划（无动作），冲突停下等 conflictChoice；
 * - 「查不到」两种区分：记录所在笔记本已关闭 → 「笔记本已关闭，已跳过」（不算悬挂、不触发删除）；
 *   笔记本开着但查不到 → push 为悬挂跳过、pull 为待删除候选；
 * - ⑥不复活三层：本地已删（回收站/墓碑/已清空）的笔记，拉取方向不复活；
 *   带同步标记但本地无对应笔记的文档永不自动拉取，只列入结果；
 * - 记录丢失重建（引擎先行完成认领）：items 为空的推送/拉取命中 first-sync；
 *   state=creating 的中断项按已落盘 docId 幂等续建（1.12），不算悬挂；
 * - inbound-refs 只在 push 方向、对「将更新/冲突」两类条目计数（S11）；
 * - 自动推送（mode=auto）永不删除（S10）：deleteAllowed 强制 false，删除候选仍进计划供报数。
 *
 * 计划项顺序：先按笔记/快照的处理顺序，删除候选在后；同输入同输出（pull 新建的本地笔记 ID
 * 除外——用 randomUUID 生成，幂等性由引擎「先落盘再执行」保证，1.8）。
 */
export function planSync(input: PlanInput): SyncPlan {
  const items: SyncPlanItem[] = [];
  const reasons = new Set<SyncConfirmReason>();

  const activeIds = new Set(input.notes.map((n) => n.meta.id));
  const noteById = new Map(input.notes.map((n) => [n.meta.id, n]));
  const trashIds = new Set(input.trashNoteIds);
  const remoteByDocId = new Map(input.remoteDocs.map((d) => [d.docId, d]));
  const closedNotebooks = new Set(input.notebooks.filter((nb) => nb.closed).map((nb) => nb.id));
  const selectedNotebooks = new Set(input.notebooks.filter((nb) => nb.selected).map((nb) => nb.id));
  const remoteDeletedDocIds = new Set(
    Object.values(input.record.tombstones)
      .filter((t) => t.kind === 'remote-deleted')
      .map((t) => t.docId)
  );
  const itemsByNote = input.record.items;
  const fingerprintOf = (note: Note): string => input.fingerprints[note.meta.id] ?? noteFingerprint(note);

  if (input.direction === 'push') {
    planPush(input, items, activeIds, remoteByDocId, closedNotebooks, remoteDeletedDocIds, itemsByNote, fingerprintOf);
  } else {
    planPull(input, items, activeIds, noteById, trashIds, remoteByDocId, closedNotebooks, selectedNotebooks, itemsByNote, fingerprintOf);
  }

  // ---- inbound-refs（S11）：仅 push 方向；只给「将更新/冲突」两类条目计数 ----
  if (input.direction === 'push') {
    for (const item of items) {
      if (item.docId && (item.action === 'update' || item.conflict === true)) {
        item.inboundRefCount = input.inboundRefs?.[item.docId] ?? 0;
      }
    }
    const hit = items.some(
      (i) => i.docId && (i.action === 'update' || i.conflict === true) && (i.inboundRefCount ?? 0) > 0
    );
    if (hit) reasons.add('inbound-refs');
  }

  const counts = {
    added: items.filter((i) => i.action === 'create').length,
    updated: items.filter((i) => i.action === 'update').length,
    deleted: items.filter((i) => isDeleteAction(i.action)).length,
    conflicts: items.filter((i) => i.conflict === true).length,
    skipped: items.filter((i) => i.action === 'skip').length
  };

  const plan: SyncPlan = {
    direction: input.direction,
    items,
    counts,
    confirmReasons: [],
    deleteAllowed: false,
    batchDeleteProtected: false
  };

  // 保护①：deleteCount > 0 必停（confirmReasons 含 has-delete）；管理器拒绝在没有 confirm 的情况下 resume
  if (counts.deleted > 0) reasons.add('has-delete');

  // 保护②：批量删除阈值
  const syncedCount = Object.keys(itemsByNote).length;
  const protection = evaluateProtections(plan, input.thresholds, syncedCount);
  plan.batchDeleteProtected = protection.batchDeleteProtected;
  if (protection.batchDeleteProtected) reasons.add('batch-delete');

  // 保护③④⑤：删除许可；S10 自动推送永不删除
  const permit = computeDeletePermit(input.guards);
  plan.deleteAllowed = permit.deleteAllowed && input.mode !== 'auto';

  // 大规模保护（P0-10 / OQ3）：更新或新增达到阈值即停
  if (
    counts.updated >= input.thresholds.largeUpdateCount ||
    counts.added >= input.thresholds.largeCreateCount
  ) {
    reasons.add('large-scale');
  }

  // 去向未确认（push 且 record.target 为空且确有新增；P0-07/P0-10）。
  // target 非空但指向已关闭/已删除笔记本的情形由引擎预检按裁定⑭处理（停下提示重新选择），计划器不重复判定。
  if (input.direction === 'push' && input.record.target === '' && counts.added > 0) {
    reasons.add('target-unconfirmed');
  }

  // 冲突未解决（一次选择作用于本次全部冲突篇，P0-11）
  if (counts.conflicts > 0 && input.conflictChoice === undefined) reasons.add('conflict');

  // 首次同步保护（P0-10）：记录为空或记录不可信（损坏/重建），且有实际动作时必停
  const recordEmpty = syncedCount === 0;
  if (
    (recordEmpty || input.identityUntrusted === true) &&
    counts.added + counts.updated + counts.deleted > 0
  ) {
    reasons.add('first-sync');
  }

  plan.confirmReasons = REASON_ORDER.filter((r) => reasons.has(r));
  return plan;
}

// ---- 推送方向 ----

function planPush(
  input: PlanInput,
  items: SyncPlanItem[],
  activeIds: Set<string>,
  remoteByDocId: Map<string, PlanRemoteDoc>,
  closedNotebooks: Set<string>,
  remoteDeletedDocIds: Set<string>,
  itemsByNote: SiyuanSyncRecord['items'],
  fingerprintOf: (note: Note) => string
): void {
  // C106 S4 范围外删除护栏（§5.6②）：加密笔记 ID 集（范围外豁免集——PlanInput.encryptedIds
  // 引擎聚合面；缺席 = 空集零回归）
  const encryptedIds = new Set(input.encryptedIds ?? []);
  // 活跃笔记：新增 / 更新 / 冲突 / 跳过（悬挂、笔记本已关闭、lossy；C106 加密笔记已由引擎
  // 供给面剔除——加密期零推送天然面）
  for (const note of input.notes) {
    const noteId = note.meta.id;
    const item = itemsByNote[noteId];
    const fp = fingerprintOf(note);
    if (!item) {
      // 纯新增：不进 inbound-refs 查询范围（S11），不带 docId（引擎创建前生成并先落盘，1.8 幂等）
      items.push({ noteId, action: 'create', localHash: fp });
      continue;
    }
    if (closedNotebooks.has(item.notebookId)) {
      // 记录所在笔记本已关闭：不算悬挂、不触发删除（S4），记「笔记本已关闭」
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '所在笔记本已关闭，已跳过' });
      continue;
    }
    const remote = remoteByDocId.get(item.docId);
    if (!remote) {
      if (item.state === 'creating') {
        // 中断续跑（1.12）：按已落盘 docId 幂等重做——文档可能没建成，也可能建到一半；
        // 引擎用同一 docId 再调 createDocByParent，documentIDConflict 视为「上次已创建」继续（1.8）
        items.push({ noteId, action: 'create', docId: item.docId, localHash: fp });
        continue;
      }
      // 悬挂：原文档确已被删除（笔记本开着却查不到），留给 P1-04「重新推送到指定笔记本」；
      // tombstones.remote-deleted（拉取侧删过、本地还原后再推）同样按悬挂跳过并标记，不做任何删除
      const tombstoned = remoteDeletedDocIds.has(item.docId);
      items.push({
        noteId,
        action: 'skip',
        docId: item.docId,
        reason: tombstoned
          ? '思源原文档已不存在（此前拉取侧已删除），已跳过，等待手动处理'
          : '思源原文档已不存在（悬挂），已跳过，等待手动处理'
      });
      continue;
    }
    const localChanged = fp !== item.syncedHash;
    const remoteChanged = remote.updated !== item.syncedRemoteUpdated;
    if (!localChanged && !remoteChanged) continue; // 未变化：不进计划（三连推第 2/3 次零写入，P0-04）
    // S8：含不完整内容的笔记默认不回推，用户选「仍然覆盖」才执行
    if (item.flags.lossy && input.overwriteLossy !== true) {
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '含不完整内容，默认不回推' });
      continue;
    }
    if (localChanged && !remoteChanged) {
      // 推送＝更新思源（引擎先 createDocHistory 再 updateBlock，S3 覆盖前留快照）
      items.push({ noteId, action: 'update', docId: item.docId, localHash: fp });
      continue;
    }
    if (!localChanged && remoteChanged) {
      continue; // 推送＝未变化：本地没有改动，思源侧的变化留给拉取
    }
    // 是/是 → 冲突（P0-11）：一次选择作用于本次全部冲突篇
    if (input.conflictChoice === undefined) {
      items.push({
        noteId,
        action: 'skip',
        docId: item.docId,
        conflict: true,
        reason: '本地与思源都有改动，需选择以哪侧为准'
      });
    } else if (input.conflictChoice === 'local') {
      // 以本地为准：覆盖思源（仍受 inbound-refs 保护——冲突篇计入篇数与处数）
      items.push({ noteId, action: 'update', docId: item.docId, conflict: true, localHash: fp });
    } else {
      // 以思源为准：不推送该文档；本地旧版本入回收站、内容从思源覆盖（P0-13，引擎执行）
      items.push({
        noteId,
        action: 'skip',
        docId: item.docId,
        conflict: true,
        reason: '以思源为准：该文档不推送，本地内容将从思源覆盖（旧版本入回收站）'
      });
    }
  }
  // 本地已删的笔记 → 推送删除候选（P0-12；执行仍受 deleteAllowed 与逐项 S2 复核约束）
  for (const [noteId, item] of Object.entries(itemsByNote)) {
    if (activeIds.has(noteId)) continue;
    // C106 范围外豁免（§5.6② S4 closed 先例同构承载）：加密笔记不算悬挂、不触发删除——
    // 加密期零删除触发纪律；同步记录 docId↔noteId 映射零删除完整性（§5.6③ store 零触碰——
    // 记录存续，解密恢复后下次同步指纹全等 skip 零误推送）
    if (encryptedIds.has(noteId)) {
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '笔记已加密，已排除出同步范围' });
      continue;
    }
    if (closedNotebooks.has(item.notebookId)) {
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '所在笔记本已关闭，已跳过' });
      continue;
    }
    const remote = remoteByDocId.get(item.docId);
    if (!remote) {
      // 思源侧已不存在：无需删除（悬挂/已删），不算删除候选
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '思源原文档已不存在，无需删除' });
      continue;
    }
    items.push({
      noteId,
      action: 'delete-remote',
      docId: item.docId,
      reason: '本地笔记已删除，思源文档将删除（可在思源数据历史找回）'
    });
  }
}

// ---- 拉取方向 ----

function planPull(
  input: PlanInput,
  items: SyncPlanItem[],
  activeIds: Set<string>,
  noteById: Map<string, Note>,
  trashIds: Set<string>,
  remoteByDocId: Map<string, PlanRemoteDoc>,
  closedNotebooks: Set<string>,
  selectedNotebooks: Set<string>,
  itemsByNote: SiyuanSyncRecord['items'],
  fingerprintOf: (note: Note) => string
): void {
  // C106 S4 范围外豁免（§5.6②——planPush 同款集合面；拉取方向加密笔记零触达：密文零覆盖
  // 零回收站触发）
  const encryptedIds = new Set(input.encryptedIds ?? []);
  const noteIdByDocId = new Map(
    Object.entries(itemsByNote).map(([noteId, item]) => [item.docId, noteId])
  );
  // 已打开笔记本的完整清单（含未勾选）：逐文档处理，未勾选笔记本中的「未记录文档」整体忽略
  for (const doc of input.remoteDocs) {
    if (!selectedNotebooks.has(doc.notebookId)) continue;
    const noteId = noteIdByDocId.get(doc.docId);
    const item = noteId !== undefined ? itemsByNote[noteId] : undefined;
    if (item === undefined || noteId === undefined) {
      // 未记录文档
      if (doc.noteIdMark) {
        if (encryptedIds.has(doc.noteIdMark)) {
          // C106 范围外豁免披露（§5.6②）：标记指向加密笔记——非本地不存在（skip 词族同构；
          // 记录关联丢失边缘面——身份重建认领链 engine activeIds 全面含加密 id 天然主承载）
          items.push({ noteId: doc.noteIdMark, action: 'skip', docId: doc.docId, reason: '笔记已加密，已排除出同步范围' });
        } else if (activeIds.has(doc.noteIdMark)) {
          // 标记指向本地活跃笔记但记录里没有关联（重建未认领：串库/找不回，1.8）：不认领、不拉取
          items.push({
            noteId: doc.noteIdMark,
            action: 'skip',
            docId: doc.docId,
            reason: '文档带有同步标记但记录中未恢复关联，已跳过（未认领）'
          });
        } else if (trashIds.has(doc.noteIdMark)) {
          // ⑥第二层：本地笔记在回收站 → 不复活
          items.push({
            noteId: doc.noteIdMark,
            action: 'skip',
            docId: doc.docId,
            reason: '本地已删除（回收站）、思源仍存在，未拉取'
          });
        } else {
          // ⑥第三层：带标记但本地没有对应笔记 → 永不自动拉取，只在结果中列出（留给 P1-04）
          items.push({
            noteId: doc.noteIdMark,
            action: 'skip',
            docId: doc.docId,
            reason: '思源文档带同步标记，但本地没有对应笔记，未拉取（仅列出）'
          });
        }
      } else {
        // 无标记的新文档 → 新建本地笔记（本地笔记 ID 由计划器生成；引擎先落盘记录再写入，幂等）
        items.push({ noteId: randomUUID(), action: 'create', docId: doc.docId });
      }
      continue;
    }
    // 已记录文档：位置以思源当前所在为准（doc 所在笔记本必为已打开），记录里的位置只用于关闭判定
    if (closedNotebooks.has(item.notebookId)) {
      items.push({ noteId, action: 'skip', docId: doc.docId, reason: '所在笔记本已关闭，已跳过' });
      continue;
    }
    const note = noteById.get(noteId);
    if (!note) {
      // C106 范围外豁免披露（§5.6①②）：加密笔记（引擎供给面剔除——noteById 不可见）非本地
      // 已删除（skip 理由词族「笔记已加密，已排除出同步范围」——closed 先例同构；加密期零拉取
      // 密文零覆盖）
      if (encryptedIds.has(noteId)) {
        items.push({ noteId, action: 'skip', docId: doc.docId, reason: '笔记已加密，已排除出同步范围' });
        continue;
      }
      // 本地笔记不存在（回收站或已清空）→ ⑥不复活：拉取方向不得复活本地已删除的笔记
      items.push({
        noteId,
        action: 'skip',
        docId: doc.docId,
        reason: '本地已删除、思源仍存在，未拉取'
      });
      continue;
    }
    const fp = fingerprintOf(note);
    const localChanged = fp !== item.syncedHash;
    const remoteChanged = doc.updated !== item.syncedRemoteUpdated;
    if (!localChanged) {
      if (!remoteChanged) continue; // 未变化
      // 否/是 → 更新本地（旧版本入回收站，P0-13）
      items.push({
        noteId: note.meta.id,
        action: 'update',
        docId: doc.docId,
        reason: '思源有更新，本地将更新（旧版本入回收站）'
      });
      continue;
    }
    if (!remoteChanged) continue; // 是/否 → 拉取＝未变化（本地改动留待推送）
    // 是/是 → 冲突（P0-11）
    if (input.conflictChoice === undefined) {
      items.push({
        noteId: note.meta.id,
        action: 'skip',
        docId: doc.docId,
        conflict: true,
        reason: '本地与思源都有改动，需选择以哪侧为准'
      });
    } else if (input.conflictChoice === 'siyuan') {
      items.push({
        noteId: note.meta.id,
        action: 'update',
        docId: doc.docId,
        conflict: true,
        reason: '以思源为准：本地将从思源覆盖（旧版本入回收站）'
      });
    } else {
      items.push({
        noteId: note.meta.id,
        action: 'skip',
        docId: doc.docId,
        conflict: true,
        reason: '以本地为准：保留本地版本，思源改动不拉取'
      });
    }
  }
  // 拉取删除候选：记录的 docId 不在完整清单里（=已按 ID 在全部笔记本复查确认不存在），且笔记本开着、已勾选
  for (const [noteId, item] of Object.entries(itemsByNote)) {
    if (remoteByDocId.has(item.docId)) continue; // 文档仍在某个已打开笔记本里（含未勾选）→ 不是删除候选
    if (closedNotebooks.has(item.notebookId)) {
      items.push({ noteId, action: 'skip', docId: item.docId, reason: '所在笔记本已关闭，已跳过' });
      continue;
    }
    if (!selectedNotebooks.has(item.notebookId)) continue; // 只是被移到未勾选笔记本：不算删除（S4），也不出跳过项
    if (!activeIds.has(noteId)) continue; // 本地笔记已不存在：无可移入回收站的对象
    items.push({
      noteId,
      action: 'trash-local',
      docId: item.docId,
      reason: '思源中已删除该文档，本地笔记将移入回收站（可还原）'
    });
  }
}