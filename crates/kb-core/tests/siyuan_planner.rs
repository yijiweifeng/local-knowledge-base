//! 思源同步 批 6c：计划器契约测试（对照 Electron 版 siyuan-sync-planner.test.ts 的
//! 判定要点：变更四组合 / 六条删除保护 / ⑥不复活三层 / inbound-refs / auto 永不删除）。

use std::collections::BTreeMap;

use kb_core::siyuan::planner::{
    build_id_in_clause, compute_delete_permit, evaluate_protections, note_fingerprint, plan_sync,
    ConflictChoice, DeleteGuardContext, PlanInput, PlanNotebook, PlanRecord, PlanRemoteDoc,
    SyncConfirmReason, SyncPlanAction,
};
use kb_core::siyuan::store::{
    SyncItemFlags, SyncItemRecord, SyncItemState, SyncOrigin, SyncRecordTombstone, TombstoneKind,
};
use kb_core::siyuan::{SiyuanThresholds, SyncDirection, SyncMode};
use kb_core::types::{FrontMatter, Note, NoteType};

const TS: &str = "2027-01-01T00:00:00.000Z";

fn make_note(id: &str, title: &str, body: &str, tags: Vec<&str>) -> Note {
    Note {
        meta: FrontMatter {
            id: id.into(),
            note_type: NoteType::Note,
            title: title.into(),
            tags: tags.into_iter().map(|t| t.into()).collect(),
            url: None,
            summary: None,
            favicon: None,
            created_at: TS.into(),
            updated_at: TS.into(),
            custom: None,
        },
        body: body.into(),
        relative_path: format!("notes/{id}.md"),
        absolute_path: None,
        encrypted: None,
    }
}

fn doc_id(i: usize) -> String {
    format!("20270102123456-{i:07}")
}

fn make_item(doc_id: &str, notebook_id: &str, synced_hash: &str, synced_remote_updated: &str) -> SyncItemRecord {
    SyncItemRecord {
        doc_id: doc_id.into(),
        notebook_id: notebook_id.into(),
        h_path: format!("/{}", doc_id),
        origin: SyncOrigin::Push,
        state: SyncItemState::Synced,
        synced_hash: synced_hash.into(),
        synced_remote_updated: synced_remote_updated.into(),
        synced_at: TS.into(),
        rebuilt: false,
        flags: SyncItemFlags { lossy: false, media_incomplete: false },
    }
}

/// 测试上下文：PlanInput 各字段的默认装配 + 逐用例覆盖
struct Ctx {
    direction: SyncDirection,
    mode: SyncMode,
    notes: Vec<Note>,
    fingerprints: BTreeMap<String, String>,
    trash: Vec<String>,
    target: String,
    items: BTreeMap<String, SyncItemRecord>,
    tombstones: BTreeMap<String, SyncRecordTombstone>,
    remote: Vec<PlanRemoteDoc>,
    notebooks: Vec<PlanNotebook>,
    thresholds: SiyuanThresholds,
    guards: DeleteGuardContext,
    inbound: Option<BTreeMap<String, u64>>,
    untrusted: bool,
    choice: Option<ConflictChoice>,
    overwrite_lossy: bool,
    encrypted: Vec<String>,
}

impl Ctx {
    fn push() -> Self {
        Self {
            direction: SyncDirection::Push,
            mode: SyncMode::Manual,
            notes: Vec::new(),
            fingerprints: BTreeMap::new(),
            trash: Vec::new(),
            target: "nb1".into(),
            items: BTreeMap::new(),
            tombstones: BTreeMap::new(),
            remote: Vec::new(),
            notebooks: vec![PlanNotebook { id: "nb1".into(), closed: false, encrypted: false, selected: false }],
            thresholds: SiyuanThresholds::default(),
            guards: DeleteGuardContext {
                direction: SyncDirection::Push,
                trust_delete_follow: true,
                rebuilt: false,
                endpoint_matches: true,
                list_complete: true,
                identities_verified: true,
            },
            inbound: None,
            untrusted: false,
            choice: None,
            overwrite_lossy: false,
            encrypted: Vec::new(),
        }
    }

    fn pull(mut self) -> Self {
        self.direction = SyncDirection::Pull;
        self.guards.direction = SyncDirection::Pull;
        for nb in &mut self.notebooks {
            nb.selected = true;
        }
        self
    }

    fn run(&self) -> kb_core::siyuan::planner::SyncPlan {
        let input = PlanInput {
            direction: self.direction,
            mode: self.mode,
            notes: &self.notes,
            encrypted_ids: &self.encrypted,
            fingerprints: &self.fingerprints,
            trash_note_ids: &self.trash,
            record: PlanRecord {
                target: &self.target,
                items: &self.items,
                tombstones: &self.tombstones,
            },
            remote_docs: &self.remote,
            notebooks: &self.notebooks,
            thresholds: &self.thresholds,
            guards: self.guards,
            inbound_refs: self.inbound.as_ref(),
            identity_untrusted: self.untrusted,
            conflict_choice: self.choice,
            overwrite_lossy: self.overwrite_lossy,
        };
        plan_sync(&input)
    }
}

fn remote_doc(doc_id: &str, notebook_id: &str, updated: &str) -> PlanRemoteDoc {
    PlanRemoteDoc {
        doc_id: doc_id.into(),
        notebook_id: notebook_id.into(),
        h_path: format!("/{}", doc_id),
        updated: updated.into(),
        note_id_mark: None,
    }
}

// ---- SQL 拼接（S9） ----

#[test]
fn build_id_in_clause_contract() {
    let err = build_id_in_clause(&[]).unwrap_err();
    assert!(err.to_string().contains("文档 ID 列表为空"));
    let many: Vec<String> = (0..401).map(|i| doc_id(i as usize)).collect();
    let err = build_id_in_clause(&many).unwrap_err();
    assert!(err.to_string().contains("请分批"));
    let err = build_id_in_clause(&["bad-id".to_string()]).unwrap_err();
    assert!(err.to_string().contains("思源文档 ID 不合法"));
    let ids = vec![doc_id(1), doc_id(2)];
    assert_eq!(build_id_in_clause(&ids).unwrap(), "'20270102123456-0000001', '20270102123456-0000002'");
    // 恰 400 个合法 ID 不抛错
    let ok400: Vec<String> = (0..400).map(|i| doc_id(i as usize)).collect();
    assert!(build_id_in_clause(&ok400).is_ok());
}

// ---- 内容指纹 ----

#[test]
fn note_fingerprint_contract() {
    let a = make_note("n1", "标题", "正文", vec!["b", "a"]);
    let mut b = a.clone();
    b.meta.updated_at = "2027-06-01T00:00:00.000Z".into();
    assert_eq!(note_fingerprint(&a), note_fingerprint(&b), "updatedAt 不参与指纹");
    let mut c = a.clone();
    c.meta.tags = vec!["a".into(), "b".into()];
    assert_eq!(note_fingerprint(&a), note_fingerprint(&c), "标签排序后同值");
    let mut d = a.clone();
    d.body = "正文\r\n第二行".into();
    let e = make_note("n1", "标题", "正文\n第二行", vec!["a", "b"]);
    assert_eq!(note_fingerprint(&d), note_fingerprint(&e), "CRLF 规范化");
    let mut f = a.clone();
    f.body = "别的正文".into();
    assert_ne!(note_fingerprint(&a), note_fingerprint(&f));
    // 64 位十六进制
    assert_eq!(note_fingerprint(&a).len(), 64);
}

// ---- 删除许可与批量保护 ----

#[test]
fn delete_permit_and_protection_branches() {
    let base = DeleteGuardContext {
        direction: SyncDirection::Push,
        trust_delete_follow: true,
        rebuilt: false,
        endpoint_matches: true,
        list_complete: true,
        identities_verified: true,
    };
    assert!(compute_delete_permit(&base).delete_allowed);
    let mut g = base;
    g.trust_delete_follow = false;
    assert!(!compute_delete_permit(&g).delete_allowed);
    assert!(compute_delete_permit(&g).reason.unwrap().contains("删除跟随尚未开启"));
    g = base;
    g.rebuilt = true;
    assert!(compute_delete_permit(&g).reason.unwrap().contains("重建"));
    g = base;
    g.endpoint_matches = false;
    assert!(compute_delete_permit(&g).reason.unwrap().contains("地址已变化"));
    g = base;
    g.list_complete = false;
    assert!(compute_delete_permit(&g).reason.unwrap().contains("清单不完整"));
    g = base;
    g.identities_verified = false;
    assert!(compute_delete_permit(&g).reason.unwrap().contains("身份复核未通过"));

    // 阈值 = min(batchDeleteCount, synced × ratio)：synced=4、ratio=0.5 → 2
    let th = SiyuanThresholds::default();
    let mut ctx = Ctx::push();
    let plan_empty = ctx.run();
    let p = evaluate_protections(&plan_empty, &th, 4);
    assert!(!p.batch_delete_protected, "无删除候选不保护");
    assert_eq!(p.threshold, 2.0);
    // 2 个删除候选 ≥ 阈值 → 保护
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", "h", TS));
    ctx.items.insert("n2".into(), make_item(&doc_id(2), "nb1", "h", TS));
    ctx.notes = vec![make_note("n3", "t", "b", vec![])]; // n1/n2 已本地删除 → 删除候选
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS), remote_doc(&doc_id(2), "nb1", TS)];
    let plan = ctx.run();
    assert_eq!(plan.counts.deleted, 2);
    assert!(plan.batch_delete_protected);
    // 1 个删除候选 < 阈值（synced=4 → min(10, 2)=2）→ 不保护
    let mut ctx4 = Ctx::push();
    for i in 1..=4 {
        ctx4.items.insert(format!("n{i}"), make_item(&doc_id(i), "nb1", "h", TS));
        ctx4.remote.push(remote_doc(&doc_id(i), "nb1", TS));
    }
    ctx4.notes = vec![
        make_note("n1", "t", "b", vec![]),
        make_note("n2", "t", "b", vec![]),
        make_note("n3", "t", "b", vec![]),
    ]; // 仅 n4 已本地删除 → 1 个候选
    let plan = ctx4.run();
    assert_eq!(plan.counts.deleted, 1);
    assert!(!plan.batch_delete_protected);
}

// ---- 推送方向 ----

#[test]
fn push_create_update_and_noop() {
    let mut ctx = Ctx::push();
    // 纯新增：不带 docId、带 localHash
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    let plan = ctx.run();
    assert_eq!(plan.items.len(), 1);
    assert_eq!(plan.items[0].action, SyncPlanAction::Create);
    assert!(plan.items[0].doc_id.is_none());
    assert_eq!(plan.items[0].local_hash.as_deref(), Some(note_fingerprint(&ctx.notes[0]).as_str()));

    // 已同步未变化：不进计划
    let fp = note_fingerprint(&ctx.notes[0]);
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", &fp, TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    ctx.target = "nb1".into();
    let plan = ctx.run();
    assert!(plan.items.is_empty(), "否/否 零动作");

    // 仅本地变过 → update
    ctx.notes[0].body = "改过了".into();
    let plan = ctx.run();
    assert_eq!(plan.items.len(), 1);
    assert_eq!(plan.items[0].action, SyncPlanAction::Update);
    assert_eq!(plan.items[0].doc_id.as_deref(), Some(doc_id(1).as_str()));

    // 仅思源变过（push）→ 不进计划
    let fp2 = note_fingerprint(&ctx.notes[0]);
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", &fp2, "2020-01-01T00:00:00.000Z"));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    let plan = ctx.run();
    assert!(plan.items.is_empty(), "否/是（push）零动作");
}

#[test]
fn push_conflict_three_ways() {
    let mut ctx = Ctx::push();
    ctx.notes = vec![make_note("n1", "t", "本地改过", vec![])];
    let fp_changed = "old-hash";
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", fp_changed, "2020-01-01T00:00:00.000Z"));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    // 未取舍 → 冲突跳过
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Skip);
    assert!(plan.items[0].conflict);
    assert_eq!(plan.counts.conflicts, 1);
    // 以本地为准 → update+conflict
    ctx.choice = Some(ConflictChoice::Local);
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Update);
    assert!(plan.items[0].conflict);
    // 以思源为准 → skip+conflict（引擎执行本地覆盖）
    ctx.choice = Some(ConflictChoice::Siyuan);
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Skip);
    assert!(plan.items[0].reason.as_ref().unwrap().starts_with("以思源为准"));
}

#[test]
fn push_skip_families_and_delete_candidates() {
    let mut ctx = Ctx::push();
    let fp = "h";
    // 所在笔记本已关闭
    ctx.notebooks[0].closed = true;
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", fp, TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    let plan = ctx.run();
    assert_eq!(plan.items[0].reason.as_deref(), Some("所在笔记本已关闭，已跳过"));
    assert_eq!(plan.counts.deleted, 0, "关闭不产生删除候选");
    ctx.notebooks[0].closed = false;

    // 悬挂（笔记本开着查不到）
    ctx.remote = Vec::new();
    let plan = ctx.run();
    assert!(plan.items[0].reason.as_deref().unwrap().contains("悬挂"));

    // 拉取侧已删过的墓碑 → 专用措辞
    ctx.tombstones.insert(
        "n1".into(),
        SyncRecordTombstone { kind: TombstoneKind::RemoteDeleted, at: TS.into(), doc_id: doc_id(1) },
    );
    let plan = ctx.run();
    assert!(plan.items[0].reason.as_deref().unwrap().contains("此前拉取侧已删除"));
    ctx.tombstones.clear();

    // creating 中断续跑：按已落盘 docId 幂等重建
    ctx.items.get_mut("n1").unwrap().state = SyncItemState::Creating;
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Create);
    assert_eq!(plan.items[0].doc_id.as_deref(), Some(doc_id(1).as_str()));

    // lossy 默认不回推；overwrite_lossy 才更新
    ctx.items.get_mut("n1").unwrap().state = SyncItemState::Synced;
    ctx.items.get_mut("n1").unwrap().flags.lossy = true;
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    ctx.notes[0].body = "改过".into();
    let plan = ctx.run();
    assert_eq!(plan.items[0].reason.as_deref(), Some("含不完整内容，默认不回推"));
    ctx.overwrite_lossy = true;
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Update);

    // 本地已删 + 思源仍在 → delete-remote 候选；加密笔记豁免；思源已不存在 → 无需删除
    ctx.notes = Vec::new();
    ctx.items.insert("n2".into(), make_item(&doc_id(2), "nb1", fp, TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS), remote_doc(&doc_id(2), "nb1", TS)];
    ctx.encrypted = vec!["n3".into()];
    ctx.items.insert("n3".into(), make_item(&doc_id(3), "nb1", fp, TS));
    ctx.items.insert("n4".into(), make_item(&doc_id(4), "nb1", fp, TS)); // 思源无此文档
    let plan = ctx.run();
    let by_note: std::collections::HashMap<&str, &kb_core::siyuan::planner::SyncPlanItem> =
        plan.items.iter().map(|i| (i.note_id.as_str(), i)).collect();
    assert_eq!(by_note["n1"].action, SyncPlanAction::DeleteRemote);
    assert_eq!(by_note["n2"].action, SyncPlanAction::DeleteRemote);
    assert_eq!(by_note["n3"].reason.as_deref(), Some("笔记已加密，已排除出同步范围"));
    assert_eq!(by_note["n4"].reason.as_deref(), Some("思源原文档已不存在，无需删除"));
}

// ---- 拉取方向 ----

#[test]
fn pull_new_marked_and_recorded() {
    let mut ctx = Ctx::push().pull();
    // 无标记新文档 → create（新 UUID 本地 ID）
    let mut d = remote_doc(&doc_id(1), "nb1", TS);
    ctx.remote = vec![d.clone()];
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Create);
    assert_eq!(plan.items[0].doc_id.as_deref(), Some(doc_id(1).as_str()));
    assert_ne!(plan.items[0].note_id, "n1");
    assert!(kb_core::vault::is_uuid(&plan.items[0].note_id));

    // 带标记四族：加密 / 活跃未认领 / 回收站 / 本地无笔记
    d.note_id_mark = Some("n-mark".into());
    ctx.remote = vec![d.clone()];
    ctx.notes = vec![];
    let plan = ctx.run();
    assert_eq!(plan.items[0].reason.as_deref(), Some("思源文档带同步标记，但本地没有对应笔记，未拉取（仅列出）"));
    ctx.notes = vec![make_note("n-mark", "t", "b", vec![])];
    let plan = ctx.run();
    assert!(plan.items[0].reason.as_deref().unwrap().contains("未认领"));
    ctx.notes = Vec::new();
    ctx.trash = vec!["n-mark".into()];
    let plan = ctx.run();
    assert!(plan.items[0].reason.as_deref().unwrap().contains("回收站"));
    ctx.encrypted = vec!["n-mark".into()];
    let plan = ctx.run();
    assert_eq!(plan.items[0].reason.as_deref(), Some("笔记已加密，已排除出同步范围"));
    ctx.encrypted.clear();
    ctx.trash.clear();

    // 已记录文档：否/是 → update 本地
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", &note_fingerprint(&ctx.notes[0]), "2020-01-01T00:00:00.000Z"));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::Update);
    assert!(plan.items[0].reason.as_deref().unwrap().contains("旧版本入回收站"));
}

#[test]
fn pull_trash_local_and_unselected() {
    let mut ctx = Ctx::push().pull();
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    let fp = note_fingerprint(&ctx.notes[0]);
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", &fp, TS));
    // 文档不在清单（=已按 ID 复查确认不存在）→ trash-local 候选
    ctx.remote = Vec::new();
    let plan = ctx.run();
    assert_eq!(plan.items[0].action, SyncPlanAction::TrashLocal);
    assert!(plan.items[0].reason.as_deref().unwrap().contains("可还原"));

    // 被移到未勾选笔记本：不算删除、也不出跳过项
    ctx.notebooks[0].selected = false;
    let plan = ctx.run();
    assert!(plan.items.is_empty());
    // 本地笔记已不存在：无可移入回收站的对象
    ctx.notebooks[0].selected = true;
    ctx.notes = Vec::new();
    let plan = ctx.run();
    assert!(plan.items.is_empty());
}

// ---- 保护与确认原因 ----

#[test]
fn confirm_reasons_order_and_protections() {
    let mut ctx = Ctx::push();
    // 制造：has-delete + batch-delete + first-sync（空记录）+ target-unconfirmed（target 空）
    ctx.target = String::new();
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", "h", TS));
    ctx.items.insert("n2".into(), make_item(&doc_id(2), "nb1", "h", TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS), remote_doc(&doc_id(2), "nb1", TS)];
    // n1 更新（本地变过）+ n2 删除候选 + 新增 n3
    ctx.notes.push(make_note("n3", "t3", "b3", vec![]));
    ctx.fingerprints.insert("n1".into(), "changed".into());
    let plan = ctx.run();
    assert_eq!(plan.counts.added, 1);
    assert_eq!(plan.counts.updated, 1);
    assert_eq!(plan.counts.deleted, 1);
    // 固定顺序：has-delete → batch-delete → target-unconfirmed（记录非空 → 不命中 first-sync）
    assert_eq!(
        plan.confirm_reasons,
        vec![
            SyncConfirmReason::HasDelete,
            SyncConfirmReason::BatchDelete,
            SyncConfirmReason::TargetUnconfirmed,
        ]
    );
    // 护栏全过 + manual → delete_allowed；auto 永不删除（S10）
    assert!(plan.delete_allowed);
    ctx.mode = SyncMode::Auto;
    let plan = ctx.run();
    assert!(!plan.delete_allowed);
    assert!(plan.confirm_reasons.contains(&SyncConfirmReason::HasDelete), "auto 仍报数删除候选");
    // guards 不过 → delete_allowed=false
    ctx.mode = SyncMode::Manual;
    ctx.guards.trust_delete_follow = false;
    let plan = ctx.run();
    assert!(!plan.delete_allowed);
}

#[test]
fn large_scale_and_inbound_refs() {
    let mut ctx = Ctx::push();
    let mut th = SiyuanThresholds::default();
    th.large_update_count = 1;
    ctx.thresholds = th;
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", "h", TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS)];
    ctx.fingerprints.insert("n1".into(), "changed".into());
    let plan = ctx.run();
    assert!(plan.confirm_reasons.contains(&SyncConfirmReason::LargeScale));

    // inbound-refs：仅 update/conflict 条目计数，命中 → 原因 + 明细
    let mut ctx = Ctx::push();
    ctx.notes = vec![make_note("n1", "t", "b", vec![])];
    ctx.items.insert("n1".into(), make_item(&doc_id(1), "nb1", "h", TS));
    ctx.items.insert("n2".into(), make_item(&doc_id(2), "nb1", "h", TS));
    ctx.remote = vec![remote_doc(&doc_id(1), "nb1", TS), remote_doc(&doc_id(2), "nb1", TS)];
    ctx.fingerprints.insert("n1".into(), "changed".into());
    let mut inbound = BTreeMap::new();
    inbound.insert(doc_id(1), 3u64);
    ctx.inbound = Some(inbound);
    let plan = ctx.run();
    let n1 = plan.items.iter().find(|i| i.note_id == "n1").unwrap();
    assert_eq!(n1.inbound_ref_count, Some(3));
    assert!(plan.confirm_reasons.contains(&SyncConfirmReason::InboundRefs));
    // create 条目不带计数（n3 纯新增，本例无新增则跳过断言）
    let mut ctx = Ctx::push();
    ctx.notes = vec![make_note("n9", "t", "b", vec![])];
    let plan = ctx.run();
    assert!(plan.items[0].inbound_ref_count.is_none());
}