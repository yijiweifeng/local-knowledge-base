//! 同步计划器（设计 1.7 / 1.8 / 1.9，纯函数）——从 Electron 版 siyuan-sync-planner.ts 移植。
//!
//! 硬约束：
//! - 不做任何 IO；对 store 与 types 只做类型引用；
//! - SQL 拼接（build_id_in_clause）对不符合 DOC_ID_PATTERN 的 ID 一律拒绝（S9），
//!   违规抛 Validation（简体中文），不依赖 IO 层错误；
//! - 计划器只做判定与枚举，不做任何写操作；执行与落盘全部在引擎（T03）。
//!
//! 登记偏差：标签排序 JS 按 UTF-16 码元序、Rust 按 UTF-8 字节序——BMP 内码点两序一致，
//! 仅非 BMP 字符（emoji 等）存在理论差异；指纹只要求「同输入同输出 + 跨端一致可比」，
//! 同一 Rust 进程内自洽即可，不跨端比对字节。

use std::collections::{BTreeMap, HashMap, HashSet};
use std::sync::OnceLock;

use regex::Regex;
use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::siyuan::client::sha256_hex;
use crate::siyuan::store::{SyncItemRecord, SyncRecordTombstone, TombstoneKind};
use crate::siyuan::{SiyuanThresholds, SyncDirection, SyncMode, REMOTE_DELETE_RECOVERABLE, SQL_IN_BATCH};
use crate::types::Note;

// ---- 输入类型 ----

/// 思源快照文档行（引擎分页 SQL 取全后传入；已关闭笔记本中的文档不在索引里，查不到）
#[derive(Debug, Clone)]
pub struct PlanRemoteDoc {
    pub doc_id: String,
    /// 当前所在笔记本（位置以思源为准，P0-06）
    pub notebook_id: String,
    /// 思源文档路径 hpath
    pub h_path: String,
    /// 思源的 updated（ISO 8601 UTC，引擎按思源时区换算）
    pub updated: String,
    /// 文档属性 custom-kb-note-id（None=无同步标记；重建认领与⑥不复活判定用）
    pub note_id_mark: Option<String>,
}

/// 笔记本状态与勾选（引擎从 lsNotebooks 与本次拉取范围汇总）
#[derive(Debug, Clone)]
pub struct PlanNotebook {
    pub id: String,
    /// 已关闭：不在索引中，其中文档查不到——不算悬挂、不触发删除（S4）
    pub closed: bool,
    /// 已加密：本期不支持（界面置灰），计划器不读取其中文档
    pub encrypted: bool,
    /// 本次拉取范围是否勾选（push 方向由 record.target 决定去向，与此无关）
    pub selected: bool,
}

/// 删除护栏上下文（设计 1.7③④⑤ + S2；引擎在预检时汇总）
#[derive(Debug, Clone, Copy)]
pub struct DeleteGuardContext {
    pub direction: SyncDirection,
    /// record.trust.<方向>DeleteFollow：一次该方向完整成功同步后才置 true；取消/失败/中断不恢复（S3）
    pub trust_delete_follow: bool,
    /// 本次记录是否由思源侧重建（1.8：重建后 trust 两方向均 false、不删除）
    pub rebuilt: bool,
    /// 记录的 endpointFp 与当前思源地址是否一致（false=换了实例，原映射不可信）
    pub endpoint_matches: bool,
    /// 清单是否完整（S4：笔记本关闭/未勾选、分页未取全或 truncated → false）
    pub list_complete: bool,
    /// 每个删除候选的身份是否已复核（S2：custom-kb-note-id/vault-id 与本地笔记及本库一致；任一不符 → false）
    pub identities_verified: bool,
}

/// 删除许可（compute_delete_permit 产物）
#[derive(Debug, Clone)]
pub struct DeletePermit {
    pub delete_allowed: bool,
    /// 不允许删除的原因（简体中文，引擎写入结果说明「本次未执行删除：…」）
    pub reason: Option<String>,
}

/// 保护评估结果（evaluate_protections 产物）
#[derive(Debug, Clone, Copy)]
pub struct ProtectionResult {
    /// 是否达到批量删除阈值：deleteCount ≥ min(batchDeleteCount, 已同步篇数 × batchDeleteRatio)
    pub batch_delete_protected: bool,
    /// 实际使用的阈值（预览文案与测试用）
    pub threshold: f64,
}

/// 冲突取舍（用户确认后引擎可带选择重规划；None=冲突未解决）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ConflictChoice {
    Local,
    Siyuan,
}

/// 计划器要读的记录切片（与 TS `Pick<SiyuanSyncRecord, 'target'|'items'|'tombstones'>` 同构）
pub struct PlanRecord<'a> {
    pub target: &'a str,
    pub items: &'a BTreeMap<String, SyncItemRecord>,
    pub tombstones: &'a BTreeMap<String, SyncRecordTombstone>,
}

/// plan_sync 输入。
/// remote_docs 的口径（两方向共用同一形状，引擎按需填充）：
/// - push：引擎按记录的 docId 批量查询所得的文档行（含更新/标题/标记列）；
/// - pull：全部「已打开」笔记本的完整文档清单（已选与未选都取，分页取全）——
///   这样「记录的 docId 不在清单里」即等价于「按 ID 在全部笔记本复查确认不存在」（1.7 拉取判据），
///   排除「只是被移到未勾选笔记本」的情形。
pub struct PlanInput<'a> {
    pub direction: SyncDirection,
    pub mode: SyncMode,
    /// 本地活跃笔记（列目录成功；引擎供给面已剔除加密笔记——范围排除 §5.6①）
    pub notes: &'a [Note],
    /// C106 加密笔记 ID 集（范围外集合；空集零回归）
    pub encrypted_ids: &'a [String],
    /// 每篇本地笔记的内容指纹（引擎预计算；缺失时计划器自算兜底）
    pub fingerprints: &'a BTreeMap<String, String>,
    /// 本地回收站中的笔记 ID（⑥不复活判定）
    pub trash_note_ids: &'a [String],
    /// 同步记录中计划器要读的部分
    pub record: PlanRecord<'a>,
    /// 思源快照文档（口径见上）
    pub remote_docs: &'a [PlanRemoteDoc],
    /// 笔记本状态（closed 判定优先于悬挂判定，1.9）
    pub notebooks: &'a [PlanNotebook],
    pub thresholds: &'a SiyuanThresholds,
    /// 删除护栏上下文（S2–S5）
    pub guards: DeleteGuardContext,
    /// 内部块引用数（docId → 处数；仅 push 预检查询，未命中不进表=0；S11）
    pub inbound_refs: Option<&'a BTreeMap<String, u64>>,
    /// 记录是否不可信（损坏隔离或本次由思源侧重建；首次同步保护同时生效，1.8④/P0-10）
    pub identity_untrusted: bool,
    /// 冲突取舍（用户确认后引擎可带选择重规划）
    pub conflict_choice: Option<ConflictChoice>,
    /// 含不完整内容的笔记是否仍然覆盖（S8，默认不覆盖）
    pub overwrite_lossy: bool,
}

// ---- 计划输出类型（快照/预览共用） ----

/// 预览确认原因（设计 1.4）：命中任一项都必须停在 waiting-confirm
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SyncConfirmReason {
    FirstSync,
    Conflict,
    HasDelete,
    BatchDelete,
    LargeScale,
    TargetUnconfirmed,
    InboundRefs,
}

/// 同步计划的单项动作
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SyncPlanAction {
    Create,
    Update,
    DeleteRemote,
    TrashLocal,
    Skip,
}

fn skip_if_false(b: &bool) -> bool {
    !*b
}

/// 计划项（T02 计划器产出；字段以设计 1.7/1.9 为准）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncPlanItem {
    pub note_id: String,
    pub action: SyncPlanAction,
    /// 文档 ID（更新/删除时给出）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub doc_id: Option<String>,
    /// 是否冲突项（本地与思源都改过）
    #[serde(default, skip_serializing_if = "skip_if_false")]
    pub conflict: bool,
    /// 内部块被其他文档引用的处数（inbound-refs，未命中为 0）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inbound_ref_count: Option<u64>,
    /// 跳过/待处理原因（简体中文，进结果列表）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
    /// 本地内容指纹（执行成功后写回记录）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub local_hash: Option<String>,
}

/// 计划计数（预览展示：新增/更新/删除/冲突/跳过）
#[derive(Debug, Clone, Copy, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncPlanCounts {
    pub added: u64,
    pub updated: u64,
    pub deleted: u64,
    pub conflicts: u64,
    pub skipped: u64,
}

/// 同步计划（T02 纯函数产出）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncPlan {
    pub direction: SyncDirection,
    pub items: Vec<SyncPlanItem>,
    pub counts: SyncPlanCounts,
    pub confirm_reasons: Vec<SyncConfirmReason>,
    /// 是否允许执行删除（六条保护全过才为 true，S2–S6）
    pub delete_allowed: bool,
    /// 是否达到批量删除阈值（达到时只有 proceed-with-delete 才删除）
    pub batch_delete_protected: bool,
}

// ---- 内容指纹 ----

/// 正文规范化：统一行尾（跨平台编辑不改判「变过」）
fn normalize_body(body: &str) -> String {
    body.replace("\r\n", "\n")
}

/// 笔记内容指纹（设计 1.9 / 8）：规范化字符串的 SHA-256。
/// 字段顺序固定：标题、标签(排序)、类型、链接、摘要、创建时间、正文。
/// updatedAt 不参与——只改 updatedAt 而内容没变 → 指纹不变（P0-04 第 3 次推送零写入）。
pub fn note_fingerprint(note: &Note) -> String {
    let mut tags: Vec<String> = note.meta.tags.clone();
    tags.sort();
    let parts = serde_json::json!([
        note.meta.title,
        tags,
        note.meta.note_type.as_str(),
        note.meta.url.clone().unwrap_or_default(),
        note.meta.summary.clone().unwrap_or_default(),
        note.meta.created_at,
        normalize_body(&note.body),
    ]);
    sha256_hex(&parts.to_string())
}

// ---- SQL 拼接（S9） ----

fn re_doc_id() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(crate::siyuan::DOC_ID_PATTERN).expect("doc-id pattern"))
}

/// 拼 SQL `IN (...)` 的 ID 列表：每个 ID 必须匹配 DOC_ID_PATTERN，否则拒绝（S9）；
/// 空列表与超过单批上限（SQL_IN_BATCH=400）同样拒绝——调用方必须自行分批。
/// 返回形如 `'id1', 'id2'`（ID 已通过形态校验，只含数字/小写字母/连字符，无需转义）。
pub fn build_id_in_clause(ids: &[String]) -> Result<String> {
    if ids.is_empty() {
        return Err(CoreError::Validation("文档 ID 列表为空，无法拼接 SQL IN 子句".into()));
    }
    if ids.len() > SQL_IN_BATCH {
        return Err(CoreError::Validation(format!(
            "单批文档 ID 过多：最多 {SQL_IN_BATCH} 个，本次 {} 个，请分批",
            ids.len()
        )));
    }
    for id in ids {
        if !re_doc_id().is_match(id) {
            return Err(CoreError::Validation(format!("思源文档 ID 不合法，拒绝拼接 SQL：{id}")));
        }
    }
    Ok(ids.iter().map(|id| format!("'{id}'")).collect::<Vec<_>>().join(", "))
}

// ---- 删除保护（1.7 六条中的②③④⑤） ----

/// 删除许可（保护③身份不可信 + ④清单不完整 + ⑤思源侧可恢复性）。
/// 任一不满足 → delete_allowed=false，并给出中文原因（引擎写入结果说明）。
/// 保护①（has-delete 必停）与②（批量阈值）在 plan_sync/evaluate_protections 中处理；
/// 保护⑥（不复活）在 plan_sync 的条目判定中处理。
pub fn compute_delete_permit(ctx: &DeleteGuardContext) -> DeletePermit {
    // ⑤ 思源侧可恢复性：常量开关置 false 时整体关闭推送方向的删除（架构核实结论为「可恢复」）
    if ctx.direction == SyncDirection::Push && !REMOTE_DELETE_RECOVERABLE {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("思源侧删除不可恢复，本应用不执行删除".into()),
        };
    }
    if !ctx.trust_delete_follow {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("删除跟随尚未开启：该方向还没有完整成功过一次同步".into()),
        };
    }
    if ctx.rebuilt {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("同步记录由思源侧重建，身份未重新确认，本次不删除".into()),
        };
    }
    if !ctx.endpoint_matches {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("思源地址已变化，原删除映射不可信，本次不删除".into()),
        };
    }
    if !ctx.list_complete {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("清单不完整（笔记本已关闭、未勾选或分页未取全），本次不删除".into()),
        };
    }
    if !ctx.identities_verified {
        return DeletePermit {
            delete_allowed: false,
            reason: Some("删除候选的身份复核未通过，本次不删除".into()),
        };
    }
    DeletePermit { delete_allowed: true, reason: None }
}

/// 保护评估（②异常批量删除）：threshold = min(batchDeleteCount, 已同步篇数 × batchDeleteRatio)，
/// deleteCount ≥ threshold → batch_delete_protected=true（达到阈值时只有 proceed-with-delete 才删除）。
///
/// 类图签名是 (SyncPlan, SiyuanThresholds) 两参；「已同步篇数」不在 SyncPlan 里，
/// 故加第三参 synced_count（plan_sync 从 record.items 数量推导传入）。
pub fn evaluate_protections(plan: &SyncPlan, thresholds: &SiyuanThresholds, synced_count: usize) -> ProtectionResult {
    let delete_count = plan
        .items
        .iter()
        .filter(|i| i.action == SyncPlanAction::DeleteRemote || i.action == SyncPlanAction::TrashLocal)
        .count();
    let ratio_part = (synced_count.max(0) as f64) * thresholds.batch_delete_ratio;
    let threshold = (thresholds.batch_delete_count as f64).min(ratio_part);
    ProtectionResult {
        batch_delete_protected: delete_count > 0 && (delete_count as f64) >= threshold,
        threshold,
    }
}

// ---- 计划主体 ----

/// confirmReasons 的固定输出顺序（与 SyncConfirmReason 声明顺序一致，保证结果确定性）
pub const REASON_ORDER: [SyncConfirmReason; 7] = [
    SyncConfirmReason::FirstSync,
    SyncConfirmReason::Conflict,
    SyncConfirmReason::HasDelete,
    SyncConfirmReason::BatchDelete,
    SyncConfirmReason::LargeScale,
    SyncConfirmReason::TargetUnconfirmed,
    SyncConfirmReason::InboundRefs,
];

/// 是否为删除候选动作
fn is_delete_action(action: SyncPlanAction) -> bool {
    action == SyncPlanAction::DeleteRemote || action == SyncPlanAction::TrashLocal
}

/// 生成同步计划（纯函数，无 IO）。
///
/// 判定要点（设计 1.7 / 1.8 / 1.9）：
/// - 变更四组合：本地变过=指纹 vs syncedHash；思源变过=updated vs syncedRemoteUpdated；
///   否/否 与 否/是（push）不进计划（无动作），冲突停下等 conflict_choice；
/// - 「查不到」两种区分：记录所在笔记本已关闭 → 「笔记本已关闭，已跳过」（不算悬挂、不触发删除）；
///   笔记本开着但查不到 → push 为悬挂跳过、pull 为待删除候选；
/// - ⑥不复活三层：本地已删（回收站/墓碑/已清空）的笔记，拉取方向不复活；
///   带同步标记但本地无对应笔记的文档永不自动拉取，只列入结果；
/// - 记录丢失重建（引擎先行完成认领）：items 为空的推送/拉取命中 first-sync；
///   state=creating 的中断项按已落盘 docId 幂等续建（1.12），不算悬挂；
/// - inbound-refs 只在 push 方向、对「将更新/冲突」两类条目计数（S11）；
/// - 自动推送（mode=auto）永不删除（S10）：delete_allowed 强制 false，删除候选仍进计划供报数。
///
/// 计划项顺序：先按笔记/快照的处理顺序，删除候选在后；同输入同输出（pull 新建的本地笔记 ID
/// 除外——用 UUID 生成，幂等性由引擎「先落盘再执行」保证，1.8）。
pub fn plan_sync(input: &PlanInput<'_>) -> SyncPlan {
    let mut items: Vec<SyncPlanItem> = Vec::new();
    let mut reasons: HashSet<SyncConfirmReason> = HashSet::new();

    let active_ids: HashSet<&str> = input.notes.iter().map(|n| n.meta.id.as_str()).collect();
    let note_by_id: HashMap<&str, &Note> = input.notes.iter().map(|n| (n.meta.id.as_str(), n)).collect();
    let trash_ids: HashSet<&str> = input.trash_note_ids.iter().map(|s| s.as_str()).collect();
    let remote_by_doc: HashMap<&str, &PlanRemoteDoc> = input.remote_docs.iter().map(|d| (d.doc_id.as_str(), d)).collect();
    let closed_notebooks: HashSet<&str> = input.notebooks.iter().filter(|nb| nb.closed).map(|nb| nb.id.as_str()).collect();
    let selected_notebooks: HashSet<&str> =
        input.notebooks.iter().filter(|nb| nb.selected).map(|nb| nb.id.as_str()).collect();
    let remote_deleted_doc_ids: HashSet<&str> = input
        .record
        .tombstones
        .values()
        .filter(|t| t.kind == TombstoneKind::RemoteDeleted)
        .map(|t| t.doc_id.as_str())
        .collect();
    let items_by_note = input.record.items;
    let fingerprint_of = |note: &Note| -> String {
        input.fingerprints.get(&note.meta.id).cloned().unwrap_or_else(|| note_fingerprint(note))
    };

    if input.direction == SyncDirection::Push {
        plan_push(input, &mut items, &active_ids, &remote_by_doc, &closed_notebooks, &remote_deleted_doc_ids, items_by_note, &fingerprint_of);
    } else {
        plan_pull(input, &mut items, &active_ids, &note_by_id, &trash_ids, &remote_by_doc, &closed_notebooks, &selected_notebooks, items_by_note, &fingerprint_of);
    }

    // ---- inbound-refs（S11）：仅 push 方向；只给「将更新/冲突」两类条目计数 ----
    if input.direction == SyncDirection::Push {
        for item in items.iter_mut() {
            if item.doc_id.is_some() && (item.action == SyncPlanAction::Update || item.conflict) {
                let count = input
                    .inbound_refs
                    .and_then(|m| item.doc_id.as_ref().and_then(|id| m.get(id)))
                    .copied()
                    .unwrap_or(0);
                item.inbound_ref_count = Some(count);
            }
        }
        let hit = items.iter().any(|i| {
            i.doc_id.is_some()
                && (i.action == SyncPlanAction::Update || i.conflict)
                && i.inbound_ref_count.unwrap_or(0) > 0
        });
        if hit {
            reasons.insert(SyncConfirmReason::InboundRefs);
        }
    }

    let counts = SyncPlanCounts {
        added: items.iter().filter(|i| i.action == SyncPlanAction::Create).count() as u64,
        updated: items.iter().filter(|i| i.action == SyncPlanAction::Update).count() as u64,
        deleted: items.iter().filter(|i| is_delete_action(i.action)).count() as u64,
        conflicts: items.iter().filter(|i| i.conflict).count() as u64,
        skipped: items.iter().filter(|i| i.action == SyncPlanAction::Skip).count() as u64,
    };

    let mut plan = SyncPlan {
        direction: input.direction,
        items,
        counts,
        confirm_reasons: Vec::new(),
        delete_allowed: false,
        batch_delete_protected: false,
    };

    // 保护①：deleteCount > 0 必停（confirm_reasons 含 has-delete）；管理器拒绝在没有 confirm 的情况下 resume
    if counts.deleted > 0 {
        reasons.insert(SyncConfirmReason::HasDelete);
    }

    // 保护②：批量删除阈值
    let synced_count = items_by_note.len();
    let protection = evaluate_protections(&plan, input.thresholds, synced_count);
    plan.batch_delete_protected = protection.batch_delete_protected;
    if protection.batch_delete_protected {
        reasons.insert(SyncConfirmReason::BatchDelete);
    }

    // 保护③④⑤：删除许可；S10 自动推送永不删除
    let permit = compute_delete_permit(&input.guards);
    plan.delete_allowed = permit.delete_allowed && input.mode != SyncMode::Auto;

    // 大规模保护（P0-10 / OQ3）：更新或新增达到阈值即停
    if counts.updated >= u64::from(input.thresholds.large_update_count)
        || counts.added >= u64::from(input.thresholds.large_create_count)
    {
        reasons.insert(SyncConfirmReason::LargeScale);
    }

    // 去向未确认（push 且 record.target 为空且确有新增；P0-07/P0-10）。
    // target 非空但指向已关闭/已删除笔记本的情形由引擎预检按裁定⑭处理（停下提示重新选择），计划器不重复判定。
    if input.direction == SyncDirection::Push && input.record.target.is_empty() && counts.added > 0 {
        reasons.insert(SyncConfirmReason::TargetUnconfirmed);
    }

    // 冲突未解决（一次选择作用于本次全部冲突篇，P0-11）
    if counts.conflicts > 0 && input.conflict_choice.is_none() {
        reasons.insert(SyncConfirmReason::Conflict);
    }

    // 首次同步保护（P0-10）：记录为空或记录不可信（损坏/重建），且有实际动作时必停
    let record_empty = synced_count == 0;
    if (record_empty || input.identity_untrusted) && counts.added + counts.updated + counts.deleted > 0 {
        reasons.insert(SyncConfirmReason::FirstSync);
    }

    plan.confirm_reasons = REASON_ORDER.iter().copied().filter(|r| reasons.contains(r)).collect();
    plan
}

// ---- 推送方向 ----

#[allow(clippy::type_complexity)]
fn plan_push<'a>(
    input: &PlanInput<'a>,
    items: &mut Vec<SyncPlanItem>,
    active_ids: &HashSet<&'a str>,
    remote_by_doc: &HashMap<&'a str, &'a PlanRemoteDoc>,
    closed_notebooks: &HashSet<&'a str>,
    remote_deleted_doc_ids: &HashSet<&'a str>,
    items_by_note: &'a BTreeMap<String, SyncItemRecord>,
    fingerprint_of: &dyn Fn(&Note) -> String,
) {
    // C106 S4 范围外删除护栏（§5.6②）：加密笔记 ID 集（范围外豁免集；空集零回归）
    let encrypted_ids: HashSet<&str> = input.encrypted_ids.iter().map(|s| s.as_str()).collect();
    // 活跃笔记：新增 / 更新 / 冲突 / 跳过（悬挂、笔记本已关闭、lossy）
    for note in input.notes {
        let note_id = note.meta.id.as_str();
        let item = items_by_note.get(note_id);
        let fp = fingerprint_of(note);
        let Some(item) = item else {
            // 纯新增：不进 inbound-refs 查询范围（S11），不带 docId（引擎创建前生成并先落盘，1.8 幂等）
            items.push(SyncPlanItem {
                note_id: note_id.to_string(),
                action: SyncPlanAction::Create,
                doc_id: None,
                conflict: false,
                inbound_ref_count: None,
                reason: None,
                local_hash: Some(fp),
            });
            continue;
        };
        if closed_notebooks.contains(item.notebook_id.as_str()) {
            // 记录所在笔记本已关闭：不算悬挂、不触发删除（S4），记「笔记本已关闭」
            items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("所在笔记本已关闭，已跳过".into()), None));
            continue;
        }
        match remote_by_doc.get(item.doc_id.as_str()) {
            None => {
                if item.state == crate::siyuan::store::SyncItemState::Creating {
                    // 中断续跑（1.12）：按已落盘 docId 幂等重做——文档可能没建成，也可能建到一半；
                    // 引擎用同一 docId 再调 createDocByParent，documentIDConflict 视为「上次已创建」继续（1.8）
                    items.push(SyncPlanItem {
                        note_id: note_id.to_string(),
                        action: SyncPlanAction::Create,
                        doc_id: Some(item.doc_id.clone()),
                        conflict: false,
                        inbound_ref_count: None,
                        reason: None,
                        local_hash: Some(fp),
                    });
                    continue;
                }
                // 悬挂：原文档确已被删除（笔记本开着却查不到），留给 P1-04「重新推送到指定笔记本」；
                // tombstones.remote-deleted（拉取侧删过、本地还原后再推）同样按悬挂跳过并标记，不做任何删除
                let tombstoned = remote_deleted_doc_ids.contains(item.doc_id.as_str());
                let reason = if tombstoned {
                    "思源原文档已不存在（此前拉取侧已删除），已跳过，等待手动处理"
                } else {
                    "思源原文档已不存在（悬挂），已跳过，等待手动处理"
                };
                items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some(reason.to_string()), None));
            }
            Some(remote) => {
                let local_changed = fp != item.synced_hash;
                let remote_changed = remote.updated != item.synced_remote_updated;
                if !local_changed && !remote_changed {
                    continue; // 未变化：不进计划（三连推第 2/3 次零写入，P0-04）
                }
                // S8：含不完整内容的笔记默认不回推，用户选「仍然覆盖」才执行
                if item.flags.lossy && !input.overwrite_lossy {
                    items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("含不完整内容，默认不回推".into()), None));
                    continue;
                }
                if local_changed && !remote_changed {
                    // 推送＝更新思源（引擎先 createDocHistory 再 updateBlock，S3 覆盖前留快照）
                    items.push(SyncPlanItem {
                        note_id: note_id.to_string(),
                        action: SyncPlanAction::Update,
                        doc_id: Some(item.doc_id.clone()),
                        conflict: false,
                        inbound_ref_count: None,
                        reason: None,
                        local_hash: Some(fp),
                    });
                    continue;
                }
                if !local_changed && remote_changed {
                    continue; // 推送＝未变化：本地没有改动，思源侧的变化留给拉取
                }
                // 是/是 → 冲突（P0-11）：一次选择作用于本次全部冲突篇
                match input.conflict_choice {
                    None => items.push(skip_item(
                        note_id,
                        Some(item.doc_id.clone()),
                        true,
                        Some("本地与思源都有改动，需选择以哪侧为准".into()),
                        None,
                    )),
                    Some(ConflictChoice::Local) => {
                        // 以本地为准：覆盖思源（仍受 inbound-refs 保护——冲突篇计入篇数与处数）
                        items.push(SyncPlanItem {
                            note_id: note_id.to_string(),
                            action: SyncPlanAction::Update,
                            doc_id: Some(item.doc_id.clone()),
                            conflict: true,
                            inbound_ref_count: None,
                            reason: None,
                            local_hash: Some(fp),
                        });
                    }
                    Some(ConflictChoice::Siyuan) => {
                        // 以思源为准：不推送该文档；本地旧版本入回收站、内容从思源覆盖（P0-13，引擎执行）
                        items.push(skip_item(
                            note_id,
                            Some(item.doc_id.clone()),
                            true,
                            Some("以思源为准：该文档不推送，本地内容将从思源覆盖（旧版本入回收站）".into()),
                            None,
                        ));
                    }
                }
            }
        }
    }
    // 本地已删的笔记 → 推送删除候选（P0-12；执行仍受 delete_allowed 与逐项 S2 复核约束）
    for (note_id, item) in items_by_note {
        if active_ids.contains(note_id.as_str()) {
            continue;
        }
        // C106 范围外豁免（§5.6② S4 closed 先例同构承载）：加密笔记不算悬挂、不触发删除
        if encrypted_ids.contains(note_id.as_str()) {
            items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("笔记已加密，已排除出同步范围".into()), None));
            continue;
        }
        if closed_notebooks.contains(item.notebook_id.as_str()) {
            items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("所在笔记本已关闭，已跳过".into()), None));
            continue;
        }
        if !remote_by_doc.contains_key(item.doc_id.as_str()) {
            // 思源侧已不存在：无需删除（悬挂/已删），不算删除候选
            items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("思源原文档已不存在，无需删除".into()), None));
            continue;
        }
        items.push(SyncPlanItem {
            note_id: note_id.clone(),
            action: SyncPlanAction::DeleteRemote,
            doc_id: Some(item.doc_id.clone()),
            conflict: false,
            inbound_ref_count: None,
            reason: Some("本地笔记已删除，思源文档将删除（可在思源数据历史找回）".into()),
            local_hash: None,
        });
    }
}

// ---- 拉取方向 ----

#[allow(clippy::type_complexity)]
fn plan_pull<'a>(
    input: &PlanInput<'a>,
    items: &mut Vec<SyncPlanItem>,
    active_ids: &HashSet<&'a str>,
    note_by_id: &HashMap<&'a str, &'a Note>,
    trash_ids: &HashSet<&'a str>,
    remote_by_doc: &HashMap<&'a str, &'a PlanRemoteDoc>,
    closed_notebooks: &HashSet<&'a str>,
    selected_notebooks: &HashSet<&str>,
    items_by_note: &'a BTreeMap<String, SyncItemRecord>,
    fingerprint_of: &dyn Fn(&Note) -> String,
) {
    // C106 S4 范围外豁免（§5.6②——plan_push 同款集合面；拉取方向加密笔记零触达）
    let encrypted_ids: HashSet<&str> = input.encrypted_ids.iter().map(|s| s.as_str()).collect();
    let note_id_by_doc: HashMap<&str, &str> =
        items_by_note.iter().map(|(note_id, item)| (item.doc_id.as_str(), note_id.as_str())).collect();
    // 已打开笔记本的完整清单（含未勾选）：逐文档处理，未勾选笔记本中的「未记录文档」整体忽略
    for doc in input.remote_docs {
        if !selected_notebooks.contains(doc.notebook_id.as_str()) {
            continue;
        }
        let note_id = note_id_by_doc.get(doc.doc_id.as_str()).copied();
        let item = note_id.and_then(|id| items_by_note.get(id));
        let (Some(note_id), Some(item)) = (note_id, item) else {
            // 未记录文档
            match doc.note_id_mark.as_deref().filter(|m| !m.is_empty()) {
                Some(mark) => {
                    if encrypted_ids.contains(mark) {
                        // C106 范围外豁免披露（§5.6②）：标记指向加密笔记
                        items.push(skip_item(mark, Some(doc.doc_id.clone()), false, Some("笔记已加密，已排除出同步范围".into()), None));
                    } else if active_ids.contains(mark) {
                        // 标记指向本地活跃笔记但记录里没有关联（重建未认领：串库/找不回，1.8）：不认领、不拉取
                        items.push(skip_item(
                            mark,
                            Some(doc.doc_id.clone()),
                            false,
                            Some("文档带有同步标记但记录中未恢复关联，已跳过（未认领）".into()),
                            None,
                        ));
                    } else if trash_ids.contains(mark) {
                        // ⑥第二层：本地笔记在回收站 → 不复活
                        items.push(skip_item(
                            mark,
                            Some(doc.doc_id.clone()),
                            false,
                            Some("本地已删除（回收站）、思源仍存在，未拉取".into()),
                            None,
                        ));
                    } else {
                        // ⑥第三层：带标记但本地没有对应笔记 → 永不自动拉取，只在结果中列出（留给 P1-04）
                        items.push(skip_item(
                            mark,
                            Some(doc.doc_id.clone()),
                            false,
                            Some("思源文档带同步标记，但本地没有对应笔记，未拉取（仅列出）".into()),
                            None,
                        ));
                    }
                }
                None => {
                    // 无标记的新文档 → 新建本地笔记（本地笔记 ID 由计划器生成；引擎先落盘记录再写入，幂等）
                    items.push(SyncPlanItem {
                        note_id: uuid::Uuid::new_v4().to_string(),
                        action: SyncPlanAction::Create,
                        doc_id: Some(doc.doc_id.clone()),
                        conflict: false,
                        inbound_ref_count: None,
                        reason: None,
                        local_hash: None,
                    });
                }
            }
            continue;
        };
        // 已记录文档：位置以思源当前所在为准（doc 所在笔记本必为已打开），记录里的位置只用于关闭判定
        if closed_notebooks.contains(item.notebook_id.as_str()) {
            items.push(skip_item(note_id, Some(doc.doc_id.clone()), false, Some("所在笔记本已关闭，已跳过".into()), None));
            continue;
        }
        let Some(note) = note_by_id.get(note_id) else {
            // C106 范围外豁免披露（§5.6①②）：加密笔记（引擎供给面剔除）非本地已删除
            if encrypted_ids.contains(note_id) {
                items.push(skip_item(note_id, Some(doc.doc_id.clone()), false, Some("笔记已加密，已排除出同步范围".into()), None));
                continue;
            }
            // 本地笔记不存在（回收站或已清空）→ ⑥不复活：拉取方向不得复活本地已删除的笔记
            items.push(skip_item(note_id, Some(doc.doc_id.clone()), false, Some("本地已删除、思源仍存在，未拉取".into()), None));
            continue;
        };
        let fp = fingerprint_of(note);
        let local_changed = fp != item.synced_hash;
        let remote_changed = doc.updated != item.synced_remote_updated;
        if !local_changed {
            if !remote_changed {
                continue; // 未变化
            }
            // 否/是 → 更新本地（旧版本入回收站，P0-13）
            items.push(SyncPlanItem {
                note_id: note.meta.id.clone(),
                action: SyncPlanAction::Update,
                doc_id: Some(doc.doc_id.clone()),
                conflict: false,
                inbound_ref_count: None,
                reason: Some("思源有更新，本地将更新（旧版本入回收站）".into()),
                local_hash: None,
            });
            continue;
        }
        if !remote_changed {
            continue; // 是/否 → 拉取＝未变化（本地改动留待推送）
        }
        // 是/是 → 冲突（P0-11）
        match input.conflict_choice {
            None => items.push(skip_item(
                note_id,
                Some(doc.doc_id.clone()),
                true,
                Some("本地与思源都有改动，需选择以哪侧为准".into()),
                None,
            )),
            Some(ConflictChoice::Siyuan) => items.push(SyncPlanItem {
                note_id: note.meta.id.clone(),
                action: SyncPlanAction::Update,
                doc_id: Some(doc.doc_id.clone()),
                conflict: true,
                inbound_ref_count: None,
                reason: Some("以思源为准：本地将从思源覆盖（旧版本入回收站）".into()),
                local_hash: None,
            }),
            Some(ConflictChoice::Local) => items.push(skip_item(
                note_id,
                Some(doc.doc_id.clone()),
                true,
                Some("以本地为准：保留本地版本，思源改动不拉取".into()),
                None,
            )),
        }
    }
    // 拉取删除候选：记录的 docId 不在完整清单里（=已按 ID 在全部笔记本复查确认不存在），且笔记本开着、已勾选
    for (note_id, item) in items_by_note {
        if remote_by_doc.contains_key(item.doc_id.as_str()) {
            continue; // 文档仍在某个已打开笔记本里（含未勾选）→ 不是删除候选
        }
        if closed_notebooks.contains(item.notebook_id.as_str()) {
            items.push(skip_item(note_id, Some(item.doc_id.clone()), false, Some("所在笔记本已关闭，已跳过".into()), None));
            continue;
        }
        if !selected_notebooks.contains(item.notebook_id.as_str()) {
            continue; // 只是被移到未勾选笔记本：不算删除（S4），也不出跳过项
        }
        if !active_ids.contains(note_id.as_str()) {
            continue; // 本地笔记已不存在：无可移入回收站的对象
        }
        items.push(SyncPlanItem {
            note_id: note_id.clone(),
            action: SyncPlanAction::TrashLocal,
            doc_id: Some(item.doc_id.clone()),
            conflict: false,
            inbound_ref_count: None,
            reason: Some("思源中已删除该文档，本地笔记将移入回收站（可还原）".into()),
            local_hash: None,
        });
    }
}

fn skip_item(note_id: &str, doc_id: Option<String>, conflict: bool, reason: Option<String>, local_hash: Option<String>) -> SyncPlanItem {
    SyncPlanItem {
        note_id: note_id.to_string(),
        action: SyncPlanAction::Skip,
        doc_id,
        conflict,
        inbound_ref_count: None,
        reason,
        local_hash,
    }
}