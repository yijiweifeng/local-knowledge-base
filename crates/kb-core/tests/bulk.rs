//! 阶段 4 批 3 批量操作集成测试（移植 Electron core/bulk 契约面）：
//! ExportNaming 纯函数（清洗/去重/提取/改写）+ BulkService（trash/restore 往返、
//! 打标幂等与快照撤销、skip-vs-fail、取消保留已完成、回收站计数）+ ExportService
//! （导出落盘/媒体复制/引用归一/缺失媒体/同名去重）。
//! 用例选取口径：钉死已移植逻辑的行为契约（逐字文案/归一规则/skip-vs-fail/零触碰红线）。

use std::collections::HashSet;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use kb_core::bulk::{
    extract_media_refs, rewrite_media_refs, sanitize_file_stem, unique_file_name, BulkRunContext,
    BulkService, BulkTagMode, ExportOptions, ExportService, ItemStatus, SnapshotRef,
};
use kb_core::history::HistoryService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};

const ID1: &str = "11111111-1111-1111-1111-111111111111";
const ID2: &str = "22222222-2222-2222-2222-222222222222";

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
            created_at: "2027-01-01T00:00:00.000Z".into(),
            updated_at: "2027-01-01T00:00:00.000Z".into(),
            custom: None,
        },
        body: body.into(),
        relative_path: format!("notes/{id}.md"),
        absolute_path: None,
        encrypted: None,
    }
}

fn setup() -> (tempfile::TempDir, VaultService, Arc<NoteService>) {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let notes = Arc::new(NoteService::new(vault.clone()));
    (dir, vault, notes)
}

fn ctx(cancel: Arc<AtomicBool>) -> BulkRunContext {
    BulkRunContext {
        cancel,
        on_item_done: Arc::new(|_d, _t, _i, _s| {}),
    }
}

// ---- ExportNaming 纯函数 ----

#[test]
fn sanitize_file_stem_cleans_and_falls_back() {
    assert_eq!(sanitize_file_stem("a/b:c*d?e\"f<g>h|i", "id"), "a_b_c_d_e_f_g_h_i");
    assert_eq!(sanitize_file_stem("  甲  ", "id"), "甲");
    // 清洗后为空 → 回退 id
    assert_eq!(sanitize_file_stem("", "id"), "id");
    assert_eq!(sanitize_file_stem("   ", "id"), "id");
    // 非法字符替换为 _（非空则不回退）
    assert_eq!(sanitize_file_stem("***", "id"), "___");
}

#[test]
fn unique_file_name_dedups_case_insensitively() {
    let mut taken = HashSet::new();
    assert_eq!(unique_file_name("甲", &taken, ".md"), "甲.md");
    taken.insert("甲.md".to_lowercase());
    assert_eq!(unique_file_name("甲", &taken, ".md"), "甲 (2).md");
    taken.insert("甲 (2).md".to_lowercase());
    assert_eq!(unique_file_name("甲", &taken, ".md"), "甲 (3).md");
    // 大小写不敏感：taken 含大写形态仍命中
    let mut taken2 = HashSet::new();
    taken2.insert("ABC.md".to_lowercase());
    assert_eq!(unique_file_name("abc", &taken2, ".md"), "abc (2).md");
    // ext 参数（HTML 导出预留）
    assert_eq!(unique_file_name("页", &HashSet::new(), ".html"), "页.html");
}

#[test]
fn extract_media_refs_normalizes_dedups_and_skips_external() {
    // 三形态 + ./media/ 归一 + 重复去重 + 外部 URL 跳过
    let body = "![a](./media/x.png) ![b](media/x.png) [c](media/y.png) \
                <img src=\"/media/z.png\"> ![](https://ex.com/e.png) [d](https://ex.com/d.png) \
                ![](media/w.png \"title\") [e](media/non-image-link.png)";
    let refs = extract_media_refs(body);
    // 收集顺序 = 图片轮 → 链接轮 → HTML 轮（与 Electron 三遍扫描一致）；轮内按出现顺序去重
    assert_eq!(
        refs,
        vec![
            "media/x.png".to_string(),
            "media/w.png".to_string(),
            "media/y.png".to_string(),
            "media/non-image-link.png".to_string(),
            "media/z.png".to_string(),
        ]
    );
}

#[test]
fn rewrite_media_refs_respects_include_flag() {
    let body = "![a](./media/x.png) [b](media/y.png) ![](https://ex.com/e.png) <img src=\"/media/z.png\">";
    // include_media=true → 仅归一站内引用，外部原样
    let out = rewrite_media_refs(body, true);
    assert!(out.contains("![a](media/x.png)"), "归一 ./media/ → media/：{out}");
    assert!(out.contains("[b](media/y.png)"), "media/ 原样：{out}");
    assert!(out.contains("![](https://ex.com/e.png)"), "外部原样：{out}");
    assert!(out.contains("<img src=\"media/z.png\">"), "HTML src 归一：{out}");
    // include_media=false → 逐字返回（连归一也不做）
    assert_eq!(rewrite_media_refs(body, false), body);
}

// ---- BulkService ----

#[test]
fn trash_then_restore_roundtrip_with_counts() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault, notes.clone(), None);
    notes.create(&make_note(ID1, "甲", "body", vec![]), &WriteOptions::default()).unwrap();
    let c = ctx(Arc::new(AtomicBool::new(false)));

    let out = bulk.trash(&[ID1.to_string()], &c);
    assert_eq!(out.success_count, 1);
    assert!(!out.cancelled);
    assert_eq!(bulk.trash_counts().note_count, 1);

    let out2 = bulk.restore(&[ID1.to_string()], &c);
    assert_eq!(out2.success_count, 1);
    assert_eq!(bulk.trash_counts().note_count, 0);
    assert_eq!(notes.read(ID1).unwrap().meta.title, "甲");
}

#[test]
fn tag_add_is_idempotent_with_snapshot_undo() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault.clone(), notes.clone(), Some(HistoryService::new(vault.clone())));
    notes.create(&make_note(ID1, "甲", "body", vec![]), &WriteOptions::default()).unwrap();
    let c = ctx(Arc::new(AtomicBool::new(false)));
    let tags = vec!["x".to_string()];

    let out = bulk.tag(&[ID1.to_string()], &tags, BulkTagMode::Add, &c);
    assert_eq!(out.success_count, 1);
    let snaps = out.undo_snapshots.clone().expect("打标成功应带任务前快照");
    assert_eq!(snaps.len(), 1);
    assert_eq!(snaps[0].id, ID1);
    assert!(!snaps[0].file.is_empty());
    assert_eq!(notes.read(ID1).unwrap().meta.tags, vec!["x".to_string()]);

    // 再次添加 → 跳过（已有全部所选标签）
    let out2 = bulk.tag(&[ID1.to_string()], &tags, BulkTagMode::Add, &c);
    assert_eq!(out2.skip_count, 1);
    assert_eq!(out2.issues[0].message, "已有全部所选标签，跳过");

    // 撤销 → 还原到打标前（空标签）
    let out3 = bulk.undo_tag(&snaps, &c);
    assert_eq!(out3.success_count, 1);
    assert!(notes.read(ID1).unwrap().meta.tags.is_empty());
}

#[test]
fn tag_remove_skips_when_tag_absent() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault.clone(), notes.clone(), Some(HistoryService::new(vault.clone())));
    notes.create(&make_note(ID1, "甲", "body", vec!["keep"]), &WriteOptions::default()).unwrap();
    let c = ctx(Arc::new(AtomicBool::new(false)));

    // 移除不存在的标签 → 跳过（未包含所选标签）
    let out = bulk.tag(&[ID1.to_string()], &["absent".to_string()], BulkTagMode::Remove, &c);
    assert_eq!(out.skip_count, 1);
    assert_eq!(out.issues[0].message, "未包含所选标签，跳过");
    assert_eq!(notes.read(ID1).unwrap().meta.tags, vec!["keep".to_string()]);

    // 空标签 → 跳过（未提供有效标签）
    let out2 = bulk.tag(&[ID1.to_string()], &[], BulkTagMode::Remove, &c);
    assert_eq!(out2.skip_count, 1);
    assert_eq!(out2.issues[0].message, "未提供有效标签，跳过");

    // 移除存在的标签 → 成功
    let out3 = bulk.tag(&[ID1.to_string()], &["keep".to_string()], BulkTagMode::Remove, &c);
    assert_eq!(out3.success_count, 1);
    assert!(notes.read(ID1).unwrap().meta.tags.is_empty());
}

#[test]
fn restore_reports_conflict_as_skip() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault, notes.clone(), None);
    notes.create(&make_note(ID1, "甲", "body", vec![]), &WriteOptions::default()).unwrap();
    let c = ctx(Arc::new(AtomicBool::new(false)));

    // 先移入回收站，再在活跃区重建同 id 笔记 → 还原冲突跳过（不覆盖活跃区）
    bulk.trash(&[ID1.to_string()], &c);
    notes.create(&make_note(ID1, "甲新", "body2", vec![]), &WriteOptions::default()).unwrap();
    let out = bulk.restore(&[ID1.to_string()], &c);
    assert_eq!(out.skip_count, 1);
    assert_eq!(notes.read(ID1).unwrap().meta.title, "甲新");
}

#[test]
fn restore_invalid_id_counts_as_fail() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault, notes.clone(), None);
    let c = ctx(Arc::new(AtomicBool::new(false)));
    let out = bulk.restore(&["not-a-uuid".to_string()], &c);
    assert_eq!(out.fail_count, 1);
    assert!(out.issues[0].message.starts_with("非法的笔记 id:"));
}

#[test]
fn cancel_mid_run_keeps_completed_part() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault, notes.clone(), None);
    notes.create(&make_note(ID1, "甲", "b", vec![]), &WriteOptions::default()).unwrap();
    notes.create(&make_note(ID2, "乙", "b", vec![]), &WriteOptions::default()).unwrap();

    // 第一条成功后置取消标志 → 第二条不再开始
    let cancel = Arc::new(AtomicBool::new(false));
    let cancel_cb = cancel.clone();
    let ctx = BulkRunContext {
        cancel,
        on_item_done: Arc::new(move |_d, _t, _i, s| {
            if let ItemStatus::Success = s {
                cancel_cb.store(true, Ordering::SeqCst);
            }
        }),
    };
    let out = bulk.trash(&[ID1.to_string(), ID2.to_string()], &ctx);
    assert!(out.cancelled);
    assert_eq!(out.success_count, 1);
    assert_eq!(out.done_count, 1);
    // 第一条已移入回收站，第二条仍在活跃区
    assert_eq!(bulk.trash_counts().note_count, 1);
    assert!(notes.read(ID2).is_ok());
}

#[test]
fn trash_counts_skips_tmp_and_counts_recursive() {
    let (_dir, vault, notes) = setup();
    let bulk = BulkService::new(vault.clone(), notes.clone(), None);
    notes.create(&make_note(ID1, "甲", "b", vec![]), &WriteOptions::default()).unwrap();
    bulk.trash(&[ID1.to_string()], &ctx(Arc::new(AtomicBool::new(false))));

    // .trash/media/ 递归计数；.tmp 跳过
    let media = vault.trash_media_dir();
    std::fs::create_dir_all(media.join("sub")).unwrap();
    std::fs::write(media.join("a.png"), b"x").unwrap();
    std::fs::write(media.join("sub").join("b.png"), b"x").unwrap();
    std::fs::write(media.join("c.tmp"), b"x").unwrap();
    let counts = bulk.trash_counts();
    assert_eq!(counts.note_count, 1);
    assert_eq!(counts.media_count, 2);
}

// ---- ExportService ----

#[test]
fn export_writes_md_copies_media_and_rewrites_refs() {
    let (_dir, vault, notes) = setup();
    let exporter = ExportService::new(vault.clone(), notes.clone());
    notes
        .create(&make_note(ID1, "甲", "见 ![图](./media/test.png)", vec![]), &WriteOptions::default())
        .unwrap();
    // 库内放置媒体文件
    std::fs::create_dir_all(vault.media_dir()).unwrap();
    std::fs::write(vault.media_dir().join("test.png"), b"png").unwrap();

    let out_dir = tempfile::tempdir().unwrap();
    let opts = ExportOptions {
        dir: out_dir.path().to_str().unwrap().into(),
        include_media: true,
    };
    let outcome = exporter
        .export_notes(&[ID1.to_string()], &opts, &ctx(Arc::new(AtomicBool::new(false))))
        .unwrap();
    assert_eq!(outcome.base.success_count, 1);
    assert_eq!(outcome.media_copied, 1);
    assert_eq!(outcome.media_missing_notes, 0);
    // md 落导出目录根，引用归一 ./media/ → media/
    let md = std::fs::read_to_string(out_dir.path().join("甲.md")).unwrap();
    assert!(md.contains("![图](media/test.png)"), "引用应归一：{md}");
    // 媒体复制到 <导出目录>/media/test.png
    assert!(out_dir.path().join("media").join("test.png").exists());
}

#[test]
fn export_missing_media_keeps_refs_and_counts() {
    let (_dir, vault, notes) = setup();
    let exporter = ExportService::new(vault, notes.clone());
    // 引用不存在的媒体
    notes.create(&make_note(ID1, "甲", "![图](media/gone.png)", vec![]), &WriteOptions::default()).unwrap();
    let out_dir = tempfile::tempdir().unwrap();
    let opts = ExportOptions {
        dir: out_dir.path().to_str().unwrap().into(),
        include_media: true,
    };
    let outcome = exporter
        .export_notes(&[ID1.to_string()], &opts, &ctx(Arc::new(AtomicBool::new(false))))
        .unwrap();
    // 该篇仍导出成功；缺失媒体记数；引用保留（归一后）
    assert_eq!(outcome.base.success_count, 1);
    assert_eq!(outcome.media_copied, 0);
    assert_eq!(outcome.media_missing_notes, 1);
    let md = std::fs::read_to_string(out_dir.path().join("甲.md")).unwrap();
    assert!(md.contains("media/gone.png"), "缺失媒体引用应保留：{md}");
}

#[test]
fn export_appends_sequence_on_title_collision() {
    let (_dir, vault, notes) = setup();
    let exporter = ExportService::new(vault, notes.clone());
    notes.create(&make_note(ID1, "同名", "a", vec![]), &WriteOptions::default()).unwrap();
    notes.create(&make_note(ID2, "同名", "b", vec![]), &WriteOptions::default()).unwrap();
    let out_dir = tempfile::tempdir().unwrap();
    let opts = ExportOptions {
        dir: out_dir.path().to_str().unwrap().into(),
        include_media: false,
    };
    let outcome = exporter
        .export_notes(&[ID1.to_string(), ID2.to_string()], &opts, &ctx(Arc::new(AtomicBool::new(false))))
        .unwrap();
    assert_eq!(outcome.base.success_count, 2);
    assert!(out_dir.path().join("同名.md").exists());
    assert!(out_dir.path().join("同名 (2).md").exists());
}

#[test]
fn export_empty_dir_is_validation_error() {
    let (_dir, vault, notes) = setup();
    let exporter = ExportService::new(vault, notes);
    let opts = ExportOptions { dir: "   ".into(), include_media: true };
    let err = exporter
        .export_notes(&[ID1.to_string()], &opts, &ctx(Arc::new(AtomicBool::new(false))))
        .unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
}

// ---- SnapshotRef 契约（撤销记录最小面）----

#[test]
fn snapshot_ref_roundtrips_camel_case_fields() {
    let r = SnapshotRef { id: ID1.into(), file: "20270101T000000000_bulk.md".into() };
    let json = serde_json::to_string(&r).unwrap();
    assert!(json.contains("\"id\""), "{json}");
    assert!(json.contains("\"file\""), "{json}");
}