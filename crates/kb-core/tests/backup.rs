//! 阶段 4 批 4 一键备份集成测试（移植 Electron core/backup-service 契约面）：
//! is_backup_dir_valid 库外判定 + BackupService（白名单枚举/manifest/取消/单任务锁/还原预览/
//! 保守还原往返/safety 快照/坏文件跳过/媒体同名跳过）。
//! 用例选取口径：钉死已移植逻辑的行为契约（逐字文案/白名单/manifest 门禁/还原兜底）。

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use kb_core::backup::{
    is_backup_dir_valid, BackupRunContext, BackupService,
};
use kb_core::history::HistoryService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};

const ID1: &str = "11111111-1111-1111-1111-111111111111";
const ID2: &str = "22222222-2222-2222-2222-222222222222";

fn make_note(id: &str, title: &str, body: &str) -> Note {
    Note {
        meta: FrontMatter {
            id: id.into(),
            note_type: NoteType::Note,
            title: title.into(),
            tags: vec![],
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

/// 库 + 备份目标目录夹具
fn setup() -> (tempfile::TempDir, tempfile::TempDir, VaultService, Arc<NoteService>) {
    let vault_dir = tempfile::tempdir().unwrap();
    let backup_dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(vault_dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let notes = Arc::new(NoteService::new(vault.clone()));
    (vault_dir, backup_dir, vault, notes)
}

fn ctx() -> BackupRunContext {
    BackupRunContext { on_progress: Arc::new(|_d, _t, _b, _ti| {}) }
}

fn svc(vault: VaultService, notes: Arc<NoteService>) -> BackupService {
    let history = Some(HistoryService::new(vault.clone()));
    BackupService::new(vault, notes, history, None, "0.0.0-test")
}

/// 备份目标目录下唯一产物目录
fn sole_target(backup_dir: &Path) -> PathBuf {
    let entries: Vec<PathBuf> = fs::read_dir(backup_dir).unwrap().flatten().map(|e| e.path()).collect();
    assert_eq!(entries.len(), 1, "应恰好一个备份产物目录");
    entries.into_iter().next().unwrap()
}

fn read_manifest(target: &Path) -> serde_json::Value {
    serde_json::from_str(&fs::read_to_string(target.join("backup-manifest.json")).unwrap()).unwrap()
}

// ---- is_backup_dir_valid ----

#[test]
fn backup_dir_valid_gate() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().to_str().unwrap().to_string();
    // dir === kbRoot → 库内（false）
    assert!(!is_backup_dir_valid(&root, &root));
    // 库内子目录 → false
    let sep = std::path::MAIN_SEPARATOR;
    assert!(!is_backup_dir_valid(&root, &format!("{root}{sep}sub")));
    // 父目录（向上穿越）→ 库外 true
    let parent = dir.path().parent().unwrap().to_str().unwrap().to_string();
    assert!(is_backup_dir_valid(&root, &parent));
    // 相对路径 → 非绝对 → false
    assert!(!is_backup_dir_valid(&root, "relative/dir"));
    // 空串 → false
    assert!(!is_backup_dir_valid(&root, ""));
}

// ---- 备份主链路 ----

#[test]
fn backup_copies_whitelist_and_writes_manifest() {
    let (_vd, bd, vault, notes) = setup();
    notes.create(&make_note(ID1, "甲", "b1"), &WriteOptions::default()).unwrap();
    notes.create(&make_note(ID2, "乙", "b2"), &WriteOptions::default()).unwrap();
    // 媒体 + .kbmeta 白名单资产
    fs::create_dir_all(vault.media_dir()).unwrap();
    fs::write(vault.media_dir().join("x.png"), b"pngdata").unwrap();
    fs::write(vault.meta_dir().join("siyuan-sync.json"), b"{}").unwrap();
    fs::write(vault.meta_dir().join("prefs.json"), b"{}").unwrap();
    fs::create_dir_all(vault.meta_dir().join("templates")).unwrap();
    fs::write(vault.meta_dir().join("templates").join("t.md"), b"tpl").unwrap();
    // .corrupt- 隔离现场滤除
    fs::write(vault.notes_dir().join("bad.corrupt-123.md"), b"x").unwrap();

    let service = svc(vault.clone(), notes.clone());
    let out = service.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    assert!(!out.cancelled);
    assert_eq!(out.total_count, 6); // 2 note + 1 media + 2 meta(sync/prefs) + 1 meta(template)
    let manifest = read_manifest(&sole_target(bd.path()));
    assert_eq!(manifest["noteCount"], 2);
    assert_eq!(manifest["mediaCount"], 1);
    assert_eq!(manifest["failCount"], 0);
    assert_eq!(manifest["version"], 1);
    // 产物镜像相对结构
    let target = sole_target(bd.path());
    assert!(target.join("notes").join(format!("{ID1}.md")).exists());
    assert!(target.join("media").join("x.png").exists());
    assert!(target.join(".kbmeta").join("templates").join("t.md").exists());
    assert!(out.self_check.as_ref().unwrap().ok);
}

#[test]
fn backup_empty_dir_is_validation() {
    let (_vd, _bd, vault, notes) = setup();
    let service = svc(vault, notes);
    let err = service.start("   ", &ctx()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "备份目录不能为空");
}

#[test]
fn backup_missing_dir_is_validation() {
    let (_vd, _bd, vault, notes) = setup();
    let service = svc(vault, notes);
    let missing = tempfile::tempdir().unwrap();
    let gone = missing.path().join("nonexistent");
    let err = service.start(gone.to_str().unwrap(), &ctx()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "备份目录不存在，请重新选择");
}

#[test]
fn backup_cancel_writes_no_manifest() {
    let (_vd, bd, vault, notes) = setup();
    notes.create(&make_note(ID1, "甲", "b1"), &WriteOptions::default()).unwrap();
    notes.create(&make_note(ID2, "乙", "b2"), &WriteOptions::default()).unwrap();
    notes.create(&make_note("33333333-3333-3333-3333-333333333333", "丙", "b3"), &WriteOptions::default()).unwrap();
    let service = Arc::new(svc(vault, notes));
    // 确定性取消路径：on_progress 在每条成功步后调用——首条后调 cancel()，
    // 循环下一轮即 break（cancelled），manifest 不写（不完整产物无身份）
    let svc_for_cb = service.clone();
    let cancel_ctx = BackupRunContext {
        on_progress: Arc::new(move |_d, _t, _b, _ti| svc_for_cb.cancel()),
    };
    let out = service.start(bd.path().to_str().unwrap(), &cancel_ctx).unwrap();
    assert!(out.cancelled);
    assert_eq!(out.done_count, 1); // 首条完成后取消生效
    assert!(out.manifest.is_none());
    assert!(!sole_target(bd.path()).join("backup-manifest.json").exists());
    assert!(!service.is_busy()); // 终态复位
}

#[test]
fn backup_is_idle_and_serial() {
    let (_vd, bd, vault, notes) = setup();
    let service = svc(vault, notes);
    assert!(!service.is_busy());
    service.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    assert!(!service.is_busy()); // 同步执行完毕即复位
}

// ---- 还原预览 ----

#[test]
fn restore_preview_valid_counts() {
    let (_vd, bd, vault, notes) = setup();
    notes.create(&make_note(ID1, "甲", "b"), &WriteOptions::default()).unwrap();
    fs::create_dir_all(vault.media_dir()).unwrap();
    fs::write(vault.media_dir().join("m.png"), b"x").unwrap();
    let service = svc(vault.clone(), notes);
    service.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    let target = sole_target(bd.path());

    let preview = service.restore_preview(target.to_str().unwrap()).unwrap();
    assert!(preview.valid);
    assert_eq!(preview.overwrite_count, 1); // ID1 当前库已存在
    assert_eq!(preview.new_count, 0);
    assert_eq!(preview.media_total, 1);
    assert_eq!(preview.media_to_copy, 0); // m.png 当前库已存在
    assert!(preview.backup_created_at.is_some());
}

#[test]
fn restore_preview_invalid_dir() {
    let (_vd, _bd, vault, notes) = setup();
    let service = svc(vault, notes);
    let empty = tempfile::tempdir().unwrap();
    let preview = service.restore_preview(empty.path().to_str().unwrap()).unwrap();
    assert!(!preview.valid);
    assert_eq!(preview.reason.as_deref(), Some("该目录不是有效的备份"));
}

#[test]
fn restore_preview_empty_dir_is_validation() {
    let (_vd, _bd, vault, notes) = setup();
    let service = svc(vault, notes);
    let err = service.restore_preview("  ").unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
}

// ---- 还原保守合并 ----

#[test]
fn restore_creates_missing_notes_and_media() {
    let (_vd, bd, vault_a, notes_a) = setup();
    notes_a.create(&make_note(ID1, "甲", "body1"), &WriteOptions::default()).unwrap();
    notes_a.create(&make_note(ID2, "乙", "body2"), &WriteOptions::default()).unwrap();
    fs::create_dir_all(vault_a.media_dir()).unwrap();
    fs::write(vault_a.media_dir().join("m.png"), b"png").unwrap();
    let svc_a = svc(vault_a, notes_a);
    svc_a.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    let target = sole_target(bd.path());

    // 全新空库还原
    let vd_b = tempfile::tempdir().unwrap();
    let vault_b = VaultService::new(vd_b.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault_b.init().unwrap();
    let notes_b = Arc::new(NoteService::new(vault_b.clone()));
    let svc_b = svc(vault_b.clone(), notes_b.clone());
    let result = svc_b.restore(target.to_str().unwrap(), &ctx()).unwrap();
    assert!(!result.cancelled);
    assert_eq!(result.created_count, 2);
    assert_eq!(result.updated_count, 0);
    assert_eq!(result.media_copied, 1);
    // 还原后库内容
    assert_eq!(notes_b.read(ID1).unwrap().meta.title, "甲");
    assert_eq!(notes_b.read(ID2).unwrap().meta.title, "乙");
    assert!(vault_b.media_dir().join("m.png").exists());
}

#[test]
fn restore_existing_updates_with_safety_snapshot() {
    let (_vd, bd, vault, notes) = setup();
    notes.create(&make_note(ID1, "甲", "orig"), &WriteOptions::default()).unwrap();
    let service = svc(vault.clone(), notes.clone());
    service.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    let target = sole_target(bd.path());

    // 当前库改标题 → 还原应回退到备份的「甲」并留 safety 快照
    let cur = notes.read_with_mtime(ID1).unwrap();
    let mut changed = notes.read(ID1).unwrap();
    changed.meta.title = "乙".into();
    notes.update(ID1, &changed, cur.mtime).unwrap();

    let result = service.restore(target.to_str().unwrap(), &ctx()).unwrap();
    assert_eq!(result.updated_count, 1);
    assert_eq!(notes.read(ID1).unwrap().meta.title, "甲");
    // safety 快照存在（history 来源）
    let snaps = HistoryService::new(vault.clone()).list(ID1).unwrap();
    assert!(snaps.iter().any(|s| s.source == "safety"), "应有 safety 快照：{snaps:?}");
}

#[test]
fn restore_skips_corrupt_note() {
    let (_vd, bd, vault, notes) = setup();
    notes.create(&make_note(ID1, "甲", "b"), &WriteOptions::default()).unwrap();
    let service = svc(vault.clone(), notes);
    service.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    let target = sole_target(bd.path());
    // 注入坏文件到备份 notes/
    fs::write(target.join("notes").join("broken.md"), b"not a note {{{").unwrap();

    let result = service.restore(target.to_str().unwrap(), &ctx()).unwrap();
    assert!(result.issues.iter().any(|i| i.message == "文件损坏，已跳过"));
    assert_eq!(result.updated_count, 1); // 好文件仍还原
}

#[test]
fn restore_media_skips_existing() {
    let (_vd, bd, vault_a, notes_a) = setup();
    // 还原门禁要求产物含 notes/ 目录（Electron 同款 dirExists(backupNotesDir) 闸）——须有笔记
    notes_a.create(&make_note(ID1, "甲", "b"), &WriteOptions::default()).unwrap();
    fs::create_dir_all(vault_a.media_dir()).unwrap();
    fs::write(vault_a.media_dir().join("m.png"), b"png").unwrap();
    let svc_a = svc(vault_a, notes_a);
    svc_a.start(bd.path().to_str().unwrap(), &ctx()).unwrap();
    let target = sole_target(bd.path());

    let vd_b = tempfile::tempdir().unwrap();
    let vault_b = VaultService::new(vd_b.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault_b.init().unwrap();
    let notes_b = Arc::new(NoteService::new(vault_b.clone()));
    // 目标库已有同名媒体 → 跳过不覆盖
    fs::create_dir_all(vault_b.media_dir()).unwrap();
    fs::write(vault_b.media_dir().join("m.png"), b"existing").unwrap();
    let svc_b = svc(vault_b.clone(), notes_b);
    let result = svc_b.restore(target.to_str().unwrap(), &ctx()).unwrap();
    assert_eq!(result.created_count, 1); // ID1 目标库不存在 → 新增
    assert_eq!(result.media_skipped, 1);
    assert_eq!(result.media_copied, 0);
    assert_eq!(fs::read(vault_b.media_dir().join("m.png")).unwrap(), b"existing");
}

#[test]
fn restore_invalid_dir_is_validation() {
    let (_vd, _bd, vault, notes) = setup();
    let service = svc(vault, notes);
    let empty = tempfile::tempdir().unwrap();
    let err = service.restore(empty.path().to_str().unwrap(), &ctx()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "该目录不是有效的备份");
}