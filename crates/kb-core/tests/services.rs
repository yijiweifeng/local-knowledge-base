//! 阶段 2 服务集成测试（移植 Electron 版 core/__tests__ 契约面）：
//! 首批 template / rename-refs / tag-governance / srs；
//! 第二批 summary / storage / link / media / vault-watcher（note-crypto 由模块内单测覆盖）。
//! 用例选取口径：钉死已移植逻辑的行为契约（冲突文案/清洗规则/ skip-vs-fail/隔离降级/零触碰红线）；
//! 乐观锁注入类用例（TS 侧 SafeFs 注入竞态）无对应注入口径，以 NOT_FOUND 失败面覆盖「单条不中断」。

use std::sync::atomic::AtomicBool;
use std::sync::Arc;

use kb_core::history::{HistoryService, HistorySource};
use kb_core::link_service::{FetchMeta, LinkFetcher, LinkMetaInput, LinkMetaPatch, LinkService};
use kb_core::media_service::MediaService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::rename_refs::RenameRefsService;
use kb_core::srs::SrsGrade;
use kb_core::srs_service::SrsService;
use kb_core::storage_service::StorageService;
use kb_core::summary_service::SummaryService;
use kb_core::tag_governance::{compute_next_tags, TagGovernanceService};
use kb_core::template_service::TemplateService;
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};
use kb_core::vault_watcher::{VaultChangeInfo, VaultWatcher};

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

fn setup_vault() -> (tempfile::TempDir, Arc<NoteService>) {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    (dir, Arc::new(NoteService::new(vault)))
}

// ---- TemplateService ----

#[test]
fn template_missing_dir_empty_list() {
    let dir = tempfile::tempdir().unwrap();
    let svc = TemplateService::new(dir.path().to_str().unwrap());
    assert!(svc.list().unwrap().is_empty());
}

#[test]
fn template_only_md_and_carries_body() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let tdir = root.join(".kbmeta").join("templates");
    std::fs::create_dir_all(&tdir).unwrap();
    std::fs::write(tdir.join("周报.md"), "# 周报\n").unwrap();
    std::fs::write(tdir.join("readme.txt"), "skip").unwrap();
    let svc = TemplateService::new(root.to_str().unwrap());
    let list = svc.list().unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].name, "周报");
    assert_eq!(list[0].body, "# 周报\n");
    assert_eq!(list[0].bytes, "# 周报\n".len());
}

#[test]
fn template_create_sanitizes_and_conflicts() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let svc = TemplateService::new(root.to_str().unwrap());
    let entry = svc.create("周<a报>", "body", false).unwrap();
    assert_eq!(entry.name, "周a报"); // 清洗仅去非法字符（字母保留）——TS 同口径
    assert!(root.join(".kbmeta").join("templates").join("周a报.md").exists());
    // 同名无 overwrite → CONFLICT 中文文案逐字
    let err = svc.create("周a报", "x", false).unwrap_err();
    assert_eq!(err.code(), "CONFLICT");
    assert_eq!(err.to_string(), "已存在同名模板：周a报，确认覆盖？");
    // overwrite=true 覆盖
    svc.create("周a报", "new", true).unwrap();
    assert_eq!(svc.list().unwrap()[0].body, "new");
    // 空名（清洗后无有效字符）→ VALIDATION
    assert_eq!(svc.create("***", "x", false).unwrap_err().code(), "VALIDATION");
    // 超长名截断 60 码点
    let long = svc.create(&"字".repeat(80), "x", false).unwrap();
    assert_eq!(long.name.chars().count(), 60);
}

// ---- RenameRefsService ----

#[test]
fn rename_refs_validation_and_empty() {
    let (_dir, notes) = setup_vault();
    let svc = RenameRefsService::new(notes);
    let r = svc.rewrite(&[], "旧", "新").unwrap();
    assert_eq!((r.success_count, r.fail_count, r.issues.len()), (0, 0, 0));
    assert_eq!(svc.rewrite(&["a".into()], "  ", "新").unwrap_err().code(), "VALIDATION");
    assert_eq!(svc.rewrite(&["a".into()], "旧", " 旧 ").unwrap_err().code(), "VALIDATION");
}

#[test]
fn rename_refs_rewrites_hits_and_skips_zero() {
    let (_dir, notes) = setup_vault();
    notes.create(&make_note("11111111-1111-1111-1111-111111111111", "一", "见 [[旧]] 与 [[旧|别名]] 及 [[旧#锚]]", vec![]), &WriteOptions::default()).unwrap();
    notes.create(&make_note("22222222-2222-2222-2222-222222222222", "二", "无引用正文", vec![]), &WriteOptions::default()).unwrap();
    let svc = RenameRefsService::new(notes.clone());
    let r = svc.rewrite(&["11111111-1111-1111-1111-111111111111".into(), "22222222-2222-2222-2222-222222222222".into()], "旧", "新").unwrap();
    assert_eq!(r.success_count, 1); // n2 replaced=0 计 skip 不计 fail
    assert_eq!(r.fail_count, 0);
    let fresh = notes.read("11111111-1111-1111-1111-111111111111").unwrap();
    assert_eq!(fresh.body, "见 [[新]] 与 [[新]] 及 [[新#锚]]");
    // 零侵入：非目标笔记字节不变
    assert_eq!(notes.read("22222222-2222-2222-2222-222222222222").unwrap().body, "无引用正文");
}

#[test]
fn rename_refs_missing_id_counts_fail_not_break() {
    let (_dir, notes) = setup_vault();
    notes.create(&make_note("11111111-1111-1111-1111-111111111111", "一", "[[旧]]", vec![]), &WriteOptions::default()).unwrap();
    let svc = RenameRefsService::new(notes);
    let r = svc.rewrite(&["11111111-1111-1111-1111-111111111111".into(), "ghost".into()], "旧", "新").unwrap();
    assert_eq!(r.success_count, 1);
    assert_eq!(r.fail_count, 1);
    assert_eq!(r.issues[0].id, "ghost");
    assert_eq!(r.issues[0].title, None); // 读取失败标题省略
}

// ---- TagGovernanceService ----

#[test]
fn tag_govern_compute_next_tags() {
    let t = |v: Vec<&str>| -> Vec<String> { v.into_iter().map(|s| s.to_string()).collect() };
    assert_eq!(compute_next_tags(&t(vec!["a", "b"]), "a", "c"), Some(t(vec!["c", "b"])));
    // 已含 target → 仅移除 source（去重）
    assert_eq!(compute_next_tags(&t(vec!["a", "c"]), "a", "c"), Some(t(vec!["c"])));
    // 无变化 → null
    assert_eq!(compute_next_tags(&t(vec!["x"]), "a", "c"), None);
}

#[test]
fn tag_govern_rename_replaces_affected_only() {
    let (_dir, notes) = setup_vault();
    notes.create(&make_note("11111111-1111-1111-1111-111111111111", "一", "body", vec!["工作", "灵感"]), &WriteOptions::default()).unwrap();
    notes.create(&make_note("22222222-2222-2222-2222-222222222222", "二", "body", vec!["生活"]), &WriteOptions::default()).unwrap();
    let svc = TagGovernanceService::new(notes.clone());
    let r = svc.rename("工作", "职场").unwrap();
    assert_eq!(r.success_count, 1);
    assert_eq!(notes.read("11111111-1111-1111-1111-111111111111").unwrap().meta.tags, vec!["职场".to_string(), "灵感".to_string()]);
    // body/id/type/createdAt 不变
    let n1 = notes.read("11111111-1111-1111-1111-111111111111").unwrap();
    assert_eq!(n1.body, "body");
    assert_eq!(n1.meta.created_at, "2027-01-01T00:00:00.000Z");
    assert_eq!(notes.read("22222222-2222-2222-2222-222222222222").unwrap().meta.tags, vec!["生活".to_string()]);
    // 校验：空/同名 → VALIDATION
    assert_eq!(svc.rename(" ", "x").unwrap_err().code(), "VALIDATION");
    assert_eq!(svc.merge("a", "a").unwrap_err().code(), "VALIDATION");
}

// ---- SrsService ----

fn srs_body() -> &'static str {
    "```srs\n问题\n---\n答案\n```\n"
}

#[test]
fn srs_missing_sidecar_empty_state() {
    let dir = tempfile::tempdir().unwrap();
    let mut svc = SrsService::new(dir.path().to_str().unwrap());
    svc.load().unwrap();
    assert!(svc.get_cards().is_empty());
    assert!(svc.get_card("x#0").is_none());
    assert!(svc.get_due("2027-01-02", None).is_empty());
    assert_eq!(svc.grade("x#0", SrsGrade::Good, "2027-01-02").unwrap_err().code(), "NOT_FOUND");
}

#[test]
fn srs_grade_persist_reload_and_due() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let mut svc = SrsService::new(root.to_str().unwrap());
    svc.load().unwrap();
    let n = svc.register_cards_from_mark("n1", srs_body(), "2027-01-01").unwrap();
    assert_eq!(n, 1);
    let s = svc.grade("n1#0", SrsGrade::Good, "2027-01-01").unwrap();
    assert_eq!(s.interval, 1);
    assert_eq!(s.next_due, "2027-01-02");
    // 新实例读回一致
    let mut svc2 = SrsService::new(root.to_str().unwrap());
    svc2.load().unwrap();
    assert_eq!(svc2.get_card("n1#0").unwrap().interval, 1);
    // getDue：今日队列含逾期/当日，未来排除
    let due = svc2.get_due("2027-01-02", None);
    assert_eq!(due.len(), 1);
    assert_eq!(due[0].card_id, "n1#0");
    // 原子写收尾：零 tmp 残留
    let meta = std::fs::read_dir(root.join(".kbmeta")).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().to_string()).collect::<Vec<_>>();
    assert!(meta.iter().all(|n| !n.ends_with(".tmp")));
    assert!(meta.contains(&"srs.json".to_string()));
}

#[test]
fn srs_corrupt_and_version_quarantine() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join(".kbmeta")).unwrap();
    std::fs::write(root.join(".kbmeta").join("srs.json"), "{ not json").unwrap();
    let mut svc = SrsService::new(root.to_str().unwrap());
    svc.load().unwrap();
    assert!(svc.get_cards().is_empty());
    let files: Vec<String> = std::fs::read_dir(root.join(".kbmeta")).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().to_string()).collect();
    assert!(files.iter().any(|f| f.contains(".corrupt-")));
    // 版本不符隔离
    std::fs::write(root.join(".kbmeta").join("srs.json"), r#"{"version":999,"cards":{}}"#).unwrap();
    let mut svc2 = SrsService::new(root.to_str().unwrap());
    svc2.load().unwrap();
    assert!(svc2.get_cards().is_empty());
}

#[test]
fn srs_zero_touch_notes_and_idempotent_register() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    // 笔记文件在位且围栏体在位（红线：进度写入零触碰 notes/——写期调和保留活卡）
    std::fs::create_dir_all(root.join("notes")).unwrap();
    std::fs::write(root.join("notes").join("n1.md"), srs_body()).unwrap();
    let before = std::fs::read(root.join("notes").join("n1.md")).unwrap();
    let mut svc = SrsService::new(root.to_str().unwrap());
    svc.load().unwrap();
    svc.register_cards_from_mark("n1", srs_body(), "2027-01-01").unwrap();
    svc.grade("n1#0", SrsGrade::Good, "2027-01-01").unwrap();
    assert_eq!(std::fs::read(root.join("notes").join("n1.md")).unwrap(), before);
    // 重复注册幂等：已存在 cardId 零触碰
    assert_eq!(svc.register_cards_from_mark("n1", srs_body(), "2027-01-02").unwrap(), 0);
    // 写期调和：标记删除（body 无围栏）→ stale entry 剔除
    std::fs::write(root.join("notes").join("n1.md"), "# 标题\n无卡\n").unwrap();
    svc.grade("n1#0", SrsGrade::Good, "2027-01-03").unwrap();
    assert!(svc.get_card("n1#0").is_none());
}

// ---- SummaryService ----

#[test]
fn summary_set_get_and_invalidate() {
    let dir = tempfile::tempdir().unwrap();
    let svc = SummaryService::new(dir.path().to_str().unwrap());
    assert!(svc.get("n1").is_none()); // 缺失 null 不抛错
    svc.set("n1", "摘录文本", "2027-01-01T00:00:00.000Z", 123).unwrap();
    let e = svc.get("n1").unwrap();
    assert_eq!(e.text, "摘录文本");
    assert_eq!(e.source_mtime_ms, 123);
    // 损坏隔离：坏 JSON → null 降级 + *.corrupt-* 保留现场
    std::fs::write(dir.path().join(".kbmeta").join("summaries").join("n1.json"), "{ bad").unwrap();
    assert!(svc.get("n1").is_none());
    assert!(std::fs::read_dir(dir.path().join(".kbmeta").join("summaries")).unwrap().any(|e| e.unwrap().file_name().to_string_lossy().contains(".corrupt-")));
    // invalidate：notes/<id>.md 命中删除；裸 UUID.md 命中；其余路径 no-op
    svc.set("n1", "x", "t", 1).unwrap();
    svc.invalidate_changed(&["notes/n1.md".to_string(), "README.md".to_string(), "media/images/a.png".to_string()]);
    assert!(svc.get("n1").is_none());
    let uid = "550e8400-e29b-41d4-a716-446655440000";
    svc.set(uid, "y", "t", 2).unwrap();
    svc.invalidate_changed(&[format!("{uid}.md")]);
    assert!(svc.get(uid).is_none());
    // get_many：缺失/损坏跳过不报错
    svc.set("n2", "z", "t", 3).unwrap();
    let many = svc.get_many(&["n2".to_string(), "ghost".to_string()]);
    assert_eq!(many.len(), 1);
}

// ---- StorageService ----

#[test]
fn storage_inspect_sizes_orphans_and_detail() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let id = "11111111-1111-1111-1111-111111111111";
    std::fs::write(
        root.join("notes").join(format!("{id}.md")),
        "![](media/images/a.png)\n见 ![](media/images/中文.png)，如图\n",
    )
    .unwrap();
    std::fs::create_dir_all(root.join("media").join("images")).unwrap();
    std::fs::write(root.join("media").join("images").join("a.png"), b"aa").unwrap();
    std::fs::write(root.join("media").join("images").join("中文.png"), b"bb").unwrap();
    std::fs::write(root.join("media").join("images").join("orphan.png"), b"cccc").unwrap();
    std::fs::write(root.join("media").join("images").join("junk.tmp"), b"skip-me").unwrap(); // .tmp 跳过
    let svc = StorageService::new(vault.clone());
    let report = svc.inspect().unwrap();
    assert_eq!(report.note_count, 1);
    assert_eq!(report.trash_count, 0);
    // 孤儿仅 orphan.png（a.png/中文.png 被引用——中文全捕获入集合；.tmp 不计）
    assert_eq!(report.orphans.len(), 1);
    assert_eq!(report.orphans[0].rel_path, "media/images/orphan.png");
    assert_eq!(report.orphans[0].size, 4);
    // mediaDetail：images = 2+2+4 = 8（junk.tmp 不计）；videos/audio 缺失 = 0
    assert_eq!(report.media_detail.images, 8);
    assert_eq!(report.media_detail.videos, 0);
    let notes_len = std::fs::metadata(root.join("notes").join(format!("{id}.md"))).unwrap().len();
    assert_eq!(report.dir_sizes.media, 8);
    assert_eq!(report.total_bytes, notes_len + 8);
}

#[test]
fn storage_clean_orphans_moves_with_dedup() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    std::fs::create_dir_all(root.join("media").join("images")).unwrap();
    std::fs::write(root.join("media").join("images").join("o1.png"), b"11").unwrap();
    std::fs::write(root.join("media").join("images").join("o2.png"), b"22").unwrap();
    // 回收站已有同名 o1.png → 移动落点换名 o1-1.png（不覆盖，已回收文件始终可恢复）
    std::fs::create_dir_all(root.join(".trash").join("media")).unwrap();
    std::fs::write(root.join(".trash").join("media").join("o1.png"), b"old").unwrap();
    let svc = StorageService::new(vault.clone());
    let result = svc.clean_orphans().unwrap();
    assert_eq!(result.moved, 2);
    assert!(!root.join("media").join("images").join("o1.png").exists());
    assert_eq!(std::fs::read(root.join(".trash").join("media").join("o1.png")).unwrap(), b"old"); // 原文件不动
    assert_eq!(std::fs::read(root.join(".trash").join("media").join("o1-1.png")).unwrap(), b"11");
    assert_eq!(std::fs::read(root.join(".trash").join("media").join("o2.png")).unwrap(), b"22");
}

#[test]
fn storage_empty_trash_permanent_keeps_dirs() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    std::fs::write(root.join(".trash").join("x.md"), b"x").unwrap();
    std::fs::write(root.join(".trash").join("media").join("y.png"), b"y").unwrap();
    let svc = StorageService::new(vault.clone());
    svc.empty_trash().unwrap();
    assert!(!root.join(".trash").join("x.md").exists());
    assert!(!root.join(".trash").join("media").join("y.png").exists());
    // 目录结构保留（.trash/ 与 .trash/media/ 空目录仍存在）
    assert!(root.join(".trash").is_dir());
    assert!(root.join(".trash").join("media").is_dir());
    // 缺失目录 no-op
    svc.empty_trash().unwrap();
}

// ---- LinkService ----

struct FakeFetcher;
impl LinkFetcher for FakeFetcher {
    fn fetch_meta(&self, url: &str) -> Option<FetchMeta> {
        if url.contains("ok") {
            Some(FetchMeta { title: "抓取的标题".into(), summary: Some("fs".into()), favicon: Some("f.ico".into()) })
        } else {
            None
        }
    }
}

#[test]
fn link_save_from_url_merge_chain() {
    let (_dir, notes) = setup_vault();
    let svc = LinkService::new(notes.clone(), Some(Arc::new(FakeFetcher)));
    // 用户输入优先
    let n = svc
        .save_from_url("https://a.com/ok", &LinkMetaInput { title: Some("用户标题".into()), ..Default::default() })
        .unwrap();
    assert_eq!(n.meta.title, "用户标题");
    assert_eq!(n.meta.note_type, NoteType::Link);
    assert_eq!(n.meta.url.as_deref(), Some("https://a.com/ok"));
    // 空白标题（JS falsy）→ 抓取标题兜底
    let n2 = svc
        .save_from_url("https://a.com/ok", &LinkMetaInput { title: Some("   ".into()), ..Default::default() })
        .unwrap();
    assert_eq!(n2.meta.title, "抓取的标题");
    // 抓取失败 → URL 本体兜底；favicon/summary 抓取面合并
    let n3 = svc.save_from_url("https://b.com/nope", &LinkMetaInput::default()).unwrap();
    assert_eq!(n3.meta.title, "https://b.com/nope");
    let n4 = svc
        .save_from_url("https://a.com/ok", &LinkMetaInput { summary: Some("l1\nl2".into()), ..Default::default() })
        .unwrap();
    assert_eq!(n4.body, "> l1\n> l2\n"); // 摘要引用块体
    assert_eq!(n4.meta.favicon.as_deref(), Some("f.ico"));
    // 非法 URL（文案携带原 url 未 trim 口径）
    assert_eq!(svc.save_from_url("not a url", &LinkMetaInput::default()).unwrap_err().to_string(), "非法的链接地址: not a url");
    // 两端空白 trim 后合法
    svc.save_from_url("  https://c.com/ok  ", &LinkMetaInput::default()).unwrap();
}

#[test]
fn link_fallback_manual_and_update() {
    let (_dir, notes) = setup_vault();
    let svc = LinkService::new(notes.clone(), None);
    let fm = |title: &str, url: Option<&str>| FrontMatter {
        id: String::new(),
        note_type: NoteType::Link,
        title: title.into(),
        tags: vec![],
        url: url.map(|s| s.into()),
        summary: None,
        favicon: None,
        created_at: String::new(),
        updated_at: String::new(),
        custom: None,
    };
    // url 缺失/非法 → 校验
    assert_eq!(svc.fallback_manual(&fm("t", None)).unwrap_err().to_string(), "手动收藏链接必须提供合法 URL");
    assert_eq!(svc.fallback_manual(&fm("t", Some("ftp://x"))).unwrap_err().code(), "VALIDATION");
    // 标题 trim；createdAt 缺省补 now
    let n = svc.fallback_manual(&fm("  标题  ", Some("https://x.com"))).unwrap();
    assert_eq!(n.meta.title, "标题");
    assert!(!n.meta.created_at.is_empty());
    // 空白标题 → 校验
    assert_eq!(svc.fallback_manual(&fm("   ", Some("https://x.com"))).unwrap_err().to_string(), "链接标题不能为空");
    // update_link_meta：标签/摘要补丁（mtime 基准内部自取）
    let u = svc
        .update_link_meta(&n.meta.id, &LinkMetaPatch { tags: Some(vec!["a".into()]), summary: Some("新摘要".into()), title: None })
        .unwrap();
    assert_eq!(u.meta.tags, vec!["a".to_string()]);
    assert_eq!(u.meta.summary.as_deref(), Some("新摘要"));
    assert_eq!(u.meta.title, "标题"); // 未补丁字段保持
    // 不存在 id（UUID 形态）→ NOT_FOUND 传播（非 UUID 形态被 id 校验先拦 VALIDATION——NoteService 口径）
    assert_eq!(svc.update_link_meta("99999999-9999-9999-9999-999999999999", &LinkMetaPatch::default()).unwrap_err().code(), "NOT_FOUND");
}

// ---- MediaService ----

#[test]
fn media_save_image_naming_and_validation() {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Fixed).unwrap();
    vault.init().unwrap();
    let svc = MediaService::new(vault.clone());
    let note_rel = "notes/11111111-1111-1111-1111-111111111111.md";
    let png = [0x89u8, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00];
    // 魔数探测 + 序号递增 + 显式扩展名规范化
    let rel1 = svc.save_image(note_rel, &png, None).unwrap();
    assert_eq!(rel1, "media/images/11111111-1111-1111-1111-111111111111-0.png");
    let rel2 = svc.save_image(note_rel, &png, Some("JPG")).unwrap();
    assert_eq!(rel2, "media/images/11111111-1111-1111-1111-111111111111-1.jpg");
    assert!(vault.root_dir().join(&rel2).exists());
    // 校验文案
    assert_eq!(svc.save_image(note_rel, &[], None).unwrap_err().to_string(), "图片内容为空");
    assert_eq!(svc.save_image(note_rel, &[1, 2, 3], None).unwrap_err().to_string(), "无法识别图片格式（支持 png/jpeg/gif/webp/bmp）");
    assert_eq!(svc.save_image("", &png, None).unwrap_err().to_string(), "noteRel 不能为空");
    assert_eq!(svc.save_image("notes/..evil.md", &png, None).unwrap_err().code(), "VALIDATION");
}

#[test]
fn media_video_audio_copy_bytes_and_ref() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Fixed).unwrap();
    vault.init().unwrap();
    let svc = MediaService::new(vault.clone());
    let note_rel = "notes/22222222-2222-2222-2222-222222222222.md";
    let src = root.join("src.mp4");
    std::fs::write(&src, b"video-bytes-here").unwrap();
    // 复制模式：tmp+rename 落盘 + 命名
    let rel = svc.save_video_by_copy(src.to_str().unwrap(), note_rel, None).unwrap();
    assert_eq!(rel, "media/videos/22222222-2222-2222-2222-222222222222-0.mp4");
    assert_eq!(std::fs::read(root.join(&rel)).unwrap(), b"video-bytes-here");
    // 白名单文案（Set 插入序 join）
    let bad = root.join("x.txt");
    std::fs::write(&bad, b"x").unwrap();
    assert_eq!(
        svc.save_video_by_copy(bad.to_str().unwrap(), note_rel, None).unwrap_err().to_string(),
        "不支持的视频格式: .txt，支持 .mp4, .webm, .mov, .mkv, .avi, .m4v"
    );
    // 取消旗标：先查取消不落文件，抛「已取消」（VALIDATION）
    let cancel = AtomicBool::new(true);
    let err = svc.save_video_by_copy(src.to_str().unwrap(), note_rel, Some(&cancel)).unwrap_err();
    assert_eq!(err.to_string(), "已取消");
    assert_eq!(err.code(), "VALIDATION");
    // bytes 模式（大小写不敏感扩展名）+ 音频
    let vrel = svc.save_video_bytes(note_rel, b"vv", "clip.MP4").unwrap();
    assert!(vrel.ends_with("-1.mp4"));
    let arel = svc.save_audio_bytes(note_rel, b"aa", "song.mp3").unwrap();
    assert_eq!(arel, "media/audio/22222222-2222-2222-2222-222222222222-0.mp3");
    assert_eq!(svc.save_audio_bytes(note_rel, b"", "song.mp3").unwrap_err().to_string(), "音频内容为空");
    assert_eq!(svc.save_video_bytes(note_rel, b"x", "doc.pdf").unwrap_err().code(), "VALIDATION");
    // 引用模式：file:// URI；源不存在 → 校验
    let uri = svc.save_video_by_ref(src.to_str().unwrap()).unwrap();
    assert!(uri.starts_with("file:///"));
    assert!(svc.save_video_by_ref(root.join("missing.mp4").to_str().unwrap()).is_err());
    // tmp 残渣零容忍：媒体目录无 .tmp
    let tmps: Vec<String> = std::fs::read_dir(root.join("media")).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().to_string()).collect();
    assert!(tmps.iter().all(|n| !n.ends_with(".tmp")));
}

// ---- VaultWatcher ----

#[test]
fn watcher_detects_external_note_change() {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let (tx, rx) = std::sync::mpsc::channel();
    let mut watcher = VaultWatcher::new(vault.clone(), 50, Arc::new(move |info: VaultChangeInfo| {
        let _ = tx.send(info);
    }));
    watcher.start();
    // 外部写入（非本进程回调路径）→ 防抖窗口后合并通知
    std::fs::write(vault.notes_dir().join("note1.md"), "# hi\n").unwrap();
    let info = rx.recv_timeout(std::time::Duration::from_secs(10)).expect("watcher 应通知外部变更");
    assert!(info.files.contains(&"note1.md".to_string()));
    watcher.stop();
    // stop 后再写入不再通知（监听已停）
    std::fs::write(vault.notes_dir().join("note2.md"), "# n2\n").unwrap();
    assert!(rx.recv_timeout(std::time::Duration::from_millis(300)).is_err());
}
#[test]
fn history_create_list_read_restore_roundtrip() {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let notes = Arc::new(NoteService::new(vault.clone()));
    let history = HistoryService::new(vault.clone());
    let id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    notes.create(&make_note(id, "标题", "正文一", vec![]), &WriteOptions::default()).unwrap();

    // create_from_note：文件名契约 <ts>__manual.md + 条目字段
    let entry = history.create_from_note(id, HistorySource::Manual, &notes).unwrap();
    assert!(entry.file.ends_with("__manual.md"), "文件名契约：{}", entry.file);
    assert!(parse_ts_part_ok(&entry.file));
    assert_eq!(entry.source, "manual");
    assert!(entry.bytes > 0);

    // list：倒序 + 条目数
    let list = history.list(id).unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].file, entry.file);

    // read：返回 body（codec 解析后）
    assert_eq!(history.read(id, &entry.file).unwrap(), "正文一");

    // 修改笔记后 restore：body 回到快照 + safety 快照留档（倒序 safety 在前）
    let mtime = notes.read_with_mtime(id).unwrap().mtime;
    let mut patch = notes.read(id).unwrap();
    patch.body = "正文二".into();
    notes.update(id, &patch, mtime).unwrap();
    let restored = history.restore(id, &entry.file, &notes).unwrap();
    assert_eq!(restored.body, "正文一");
    let list = history.list(id).unwrap();
    assert_eq!(list.len(), 2);
    assert_eq!(list[0].source, "safety"); // 倒序：安全快照（更晚）在前
    assert_eq!(list[1].source, "manual");
    assert!(list[0].file != entry.file);

    // 校验面：非法 id / 非法文件名 / 缺失快照
    assert_eq!(
        history.list("bad-id").unwrap_err().to_string(),
        "笔记 id 非法（须为 UUID 形态）：bad-id"
    );
    assert_eq!(
        history.read(id, "../evil.md").unwrap_err().to_string(),
        "快照文件名非法：../evil.md"
    );
    assert!(history.read(id, "20270101-000000-000__manual.md").is_err()); // NotFound 词族
}

/// ts 部词法自检（与 ENTRY_RE 同口径：\d{8}-\d{6}-\d{3}[-N]）。
fn parse_ts_part_ok(file: &str) -> bool {
    let stem = file.strip_suffix(".md").unwrap_or(file);
    let ts = stem.split("__").next().unwrap_or("");
    let parts: Vec<&str> = ts.split('-').collect();
    (parts.len() == 3 || parts.len() == 4)
        && parts[0].len() == 8
        && parts[1].len() == 6
        && parts[2].len() == 3
        && parts.iter().all(|p| p.bytes().all(|b| b.is_ascii_digit()))
}

// ---- NoteService C106 加密钩子（read 透明解密 / list 占位 / update 再加密 / 无密钥拒绝）----

#[test]
fn note_crypto_hooks_roundtrip() {
    use kb_core::note_crypto::{decrypt_note, encrypt_note, is_encrypted_file};
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let keys = Arc::new(std::sync::Mutex::new(std::collections::HashMap::new()));
    let notes = Arc::new(NoteService::with_key_store(vault.clone(), keys.clone()));
    let id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    notes
        .create(&make_note(id, "机密", "正文内容", vec![]), &WriteOptions::default())
        .unwrap();

    // 手工加密面（note:encrypt 频道编排同源）：整文件密文落盘 + 会话密钥注册
    let abs = vault.resolve_safe(&format!("notes/{id}.md")).unwrap();
    let raw = std::fs::read_to_string(&abs).unwrap();
    let enc = encrypt_note(&raw, "pw123").unwrap();
    std::fs::write(&abs, &enc.file_content).unwrap();
    keys.lock().unwrap().insert(id.into(), "pw123".into());

    // read 透明解密 + encrypted:true 携带
    let read = notes.read(id).unwrap();
    assert_eq!(read.body, "正文内容");
    assert_eq!(read.encrypted, Some(true));

    // 无密钥面：Validation「笔记已加密，密文对外部工具不可读」（MCP 进程同口径天然不可达）
    let notes_no_key = NoteService::with_key_store(vault.clone(), Arc::new(std::sync::Mutex::new(std::collections::HashMap::new())));
    assert_eq!(
        notes_no_key.read(id).unwrap_err().to_string(),
        "笔记已加密，密文对外部工具不可读"
    );

    // list_all 占位面：标题「加密笔记」/body 空/encrypted:true
    let list = notes.list_all().unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].meta.title, "加密笔记");
    assert_eq!(list[0].body, "");
    assert_eq!(list[0].encrypted, Some(true));

    // update 再加密链：解密合并再加密（落盘仍密文；标题/body 覆盖生效）
    let mtime = notes.read_with_mtime(id).unwrap().mtime;
    let patch = make_note(id, "机密改题", "改后正文", vec![]);
    let updated = notes.update(id, &patch, mtime).unwrap();
    assert_eq!(updated.meta.title, "机密改题");
    assert_eq!(updated.encrypted, Some(true));
    let raw2 = std::fs::read_to_string(&abs).unwrap();
    assert!(is_encrypted_file(&raw2));

    // 解密面（note:decrypt 编排同源）：文件级还原明文 + 密钥删除 → read 回归明文链
    let plain = decrypt_note(&raw2, "pw123").unwrap();
    std::fs::write(&abs, plain).unwrap();
    keys.lock().unwrap().remove(id);
    let read2 = notes.read(id).unwrap();
    assert_eq!(read2.body, "改后正文");
    assert_eq!(read2.encrypted, None);
}
