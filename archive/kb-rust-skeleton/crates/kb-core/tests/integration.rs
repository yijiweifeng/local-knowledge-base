//! kb-core 集成测试：验证笔记 CRUD、front-matter 往返、检索、乐观锁、回收站。
//! 数据格式与 Electron 版兼容——用同一套 front-matter 约定。

use std::sync::Arc;

use kb_core::frontmatter::FrontmatterCodec;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::search::SearchService;
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};

fn test_vault(dir: &tempfile::TempDir) -> VaultService {
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Fixed).unwrap();
    vault.init().unwrap();
    vault
}

fn make_note(title: &str, body: &str, tags: Vec<&str>) -> Note {
    let now = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
    Note {
        meta: FrontMatter {
            id: uuid::Uuid::new_v4().to_string(),
            note_type: NoteType::Note,
            title: title.to_string(),
            tags: tags.into_iter().map(|s| s.to_string()).collect(),
            url: None,
            summary: None,
            favicon: None,
            created_at: now.clone(),
            updated_at: now,
            custom: None,
        },
        body: body.to_string(),
        relative_path: String::new(),
        absolute_path: None,
        encrypted: None,
    }
}

#[test]
fn frontmatter_roundtrip() {
    let note = make_note("测试标题", "正文内容\n第二行", vec!["标签A", "标签B"]);
    let serialized = FrontmatterCodec::serialize(&note.meta, &note.body);
    assert!(serialized.starts_with("---\n"));
    assert!(serialized.contains("title: \"测试标题\""));
    assert!(serialized.contains("tags: [\"标签A\", \"标签B\"]"));
    let parsed = FrontmatterCodec::parse_full(&serialized).unwrap();
    assert_eq!(parsed.meta.title, "测试标题");
    assert_eq!(parsed.meta.tags, vec!["标签A", "标签B"]);
    assert_eq!(parsed.body, "正文内容\n第二行");
}

#[test]
fn frontmatter_custom_attrs() {
    let mut custom = std::collections::BTreeMap::new();
    custom.insert(
        "my-attr".to_string(),
        kb_core::types::CustomAttrValue::String("值".to_string()),
    );
    custom.insert(
        "num-attr".to_string(),
        kb_core::types::CustomAttrValue::Number(42.0),
    );
    let now = chrono::Utc::now().to_rfc3339();
    let meta = FrontmatterCodec::build_meta(
        None,
        Some(NoteType::Note),
        "标题",
        &[],
        None,
        None,
        None,
        None,
        &Some(custom),
    )
    .unwrap();
    let _ = now;
    let serialized = FrontmatterCodec::serialize(&meta, "body");
    assert!(serialized.contains("my-attr: \"值\""));
    assert!(serialized.contains("num-attr: 42"));
    let parsed = FrontmatterCodec::parse_full(&serialized).unwrap();
    assert!(parsed.meta.custom.is_some());
    let c = parsed.meta.custom.unwrap();
    match c.get("my-attr").unwrap() {
        kb_core::types::CustomAttrValue::String(s) => assert_eq!(s, "值"),
        _ => panic!("my-attr 应为 String"),
    }
    match c.get("num-attr").unwrap() {
        kb_core::types::CustomAttrValue::Number(n) => assert_eq!(*n, 42.0),
        _ => panic!("num-attr 应为 Number"),
    }
}

#[test]
fn note_crud_and_search() {
    let dir = tempfile::tempdir().unwrap();
    let vault = test_vault(&dir);
    let notes = Arc::new(NoteService::new(vault));
    let search = SearchService::new(notes.clone(), dir.path().join("index").to_str().unwrap());

    let n1 = notes.create(&make_note("Rust 重构笔记", "Rust 语言非常强大", vec!["rust"]), &WriteOptions::default()).unwrap();
    let n2 = notes.create(&make_note("Python 笔记", "Python 简洁易读", vec!["python"]), &WriteOptions::default()).unwrap();
    search.reindex_all().unwrap();

    let hits = search.search("Rust", 50).unwrap();
    assert_eq!(hits.len(), 1);
    assert_eq!(hits[0].id, n1.meta.id);

    let hits = search.search("Python", 50).unwrap();
    assert_eq!(hits.len(), 1);
    assert_eq!(hits[0].id, n2.meta.id);

    // 中文 2-gram 检索
    let hits = search.search("重构", 50).unwrap();
    assert_eq!(hits.len(), 1);
    assert_eq!(hits[0].id, n1.meta.id);
}

#[test]
fn optimistic_lock_conflict() {
    let dir = tempfile::tempdir().unwrap();
    let vault = test_vault(&dir);
    let notes = Arc::new(NoteService::new(vault));

    let n = notes.create(&make_note("标题", "正文", vec![]), &WriteOptions::default()).unwrap();
    let (note_with_mtime, mtime) = {
        let r = notes.read_with_mtime(&n.meta.id).unwrap();
        (r.note, r.mtime)
    };

    // 第一次更新成功
    let mut patch = note_with_mtime.clone();
    patch.body = "新正文".to_string();
    notes.update(&n.meta.id, &patch, mtime).unwrap();

    // 用旧 mtime 再更新 → 冲突
    let mut patch2 = note_with_mtime;
    patch2.body = "再改".to_string();
    let err = notes.update(&n.meta.id, &patch2, mtime).unwrap_err();
    assert_eq!(err.code(), "CONFLICT");
}

#[test]
fn trash_and_restore() {
    let dir = tempfile::tempdir().unwrap();
    let vault = test_vault(&dir);
    let notes = Arc::new(NoteService::new(vault));

    let n = notes.create(&make_note("待删除", "正文", vec![]), &WriteOptions::default()).unwrap();
    notes.delete(&n.meta.id).unwrap();

    // 回收站可见
    let trash = notes.list_trash().unwrap();
    assert_eq!(trash.len(), 1);
    assert_eq!(trash[0].meta.id, n.meta.id);

    // 还原
    let restored = notes.restore(&n.meta.id).unwrap();
    assert_eq!(restored.meta.id, n.meta.id);
    assert_eq!(notes.list_all().unwrap().len(), 1);
    assert_eq!(notes.list_trash().unwrap().len(), 0);
}

#[test]
fn path_traversal_rejected() {
    let dir = tempfile::tempdir().unwrap();
    let vault = test_vault(&dir);
    let err = vault.resolve_safe("../etc/passwd").unwrap_err();
    assert_eq!(err.code(), "INVALID_PATH");
    let err = vault.resolve_safe("notes/../../secret.md").unwrap_err();
    assert_eq!(err.code(), "INVALID_PATH");
}

#[test]
fn tag_filter() {
    let dir = tempfile::tempdir().unwrap();
    let vault = test_vault(&dir);
    let notes = Arc::new(NoteService::new(vault));
    notes.create(&make_note("A", "a", vec!["x"]), &WriteOptions::default()).unwrap();
    notes.create(&make_note("B", "b", vec!["y"]), &WriteOptions::default()).unwrap();
    let by_tag = notes.list_by_tag("x").unwrap();
    assert_eq!(by_tag.len(), 1);
    assert_eq!(by_tag[0].meta.title, "A");
}
