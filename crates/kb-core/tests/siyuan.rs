//! 思源同步 批 6a：记录存储（store）与内容转换（convert）契约测试。
//! 对照 Electron 版 src/core/siyuan/siyuan-sync-store.ts 与 siyuan-convert.ts 的语义。

use serde_json::json;
use tempfile::TempDir;

use kb_core::siyuan::convert::{
    self, compose_siyuan_body, extract_local_media_refs, extract_remote_asset_refs, from_siyuan_markdown,
    new_doc_id, sanitize_doc_title, sanitize_tags, MediaKind, MediaMapping,
};
use kb_core::siyuan::store::{
    empty_record, SiyuanSyncStore, SyncItemFlags, SyncItemRecord, SyncOrigin, PullScope, SyncRunCounts,
    SyncRunSummary, SyncTrust, TombstoneKind, SyncRecordAsset, SyncRecordMediaLocal, SyncRecordTombstone,
};
use kb_core::siyuan::{SyncDirection, SyncMode, SyncRunState};

const NOTE_ID: &str = "11111111-2222-3333-4444-555555555555";
const DOC_ID: &str = "20270102123456-abc1234";

fn counts() -> SyncRunCounts {
    SyncRunCounts { added: 1, updated: 2, deleted: 3, conflicts: 4, skipped: 5, media_count: 6, media_bytes: 7 }
}

// ---- store ----

#[test]
fn store_load_missing_file_is_empty_and_trusted() {
    let dir = TempDir::new().unwrap();
    let mut store = SiyuanSyncStore::new(dir.path());
    let result = store.load().unwrap();
    assert!(!result.identity_untrusted);
    assert!(result.quarantined_path.is_none());
    assert_eq!(result.record.version, 1);
    assert_eq!(result.record.vault_id, "");
    assert!(result.record.items.is_empty());
    assert!(!store.is_identity_untrusted());
    assert!(store.file_path().ends_with(".kbmeta/siyuan-sync.json") || store.file_path().ends_with(".kbmeta\\siyuan-sync.json"));
}

#[test]
fn store_roundtrip_preserves_fields() {
    let dir = TempDir::new().unwrap();
    let mut store = SiyuanSyncStore::new(dir.path());
    store.load().unwrap();
    {
        let r = store.record_mut();
        r.vault_id = "vault-1".into();
        r.endpoint_fp = "fp-abc".into();
        r.trust = SyncTrust { push_delete_follow: true, pull_delete_follow: false };
        r.target = "nb-9".into();
        r.pull_scope = PullScope { notebook_ids: vec!["nb-1".into(), "nb-2".into()] };
        r.items.insert(
            NOTE_ID.into(),
            SyncItemRecord {
                doc_id: DOC_ID.into(),
                notebook_id: "nb-1".into(),
                h_path: "工作/某文档".into(),
                origin: SyncOrigin::Pull,
                state: kb_core::siyuan::store::SyncItemState::Synced,
                synced_hash: "h1".into(),
                synced_remote_updated: "2027-01-01".into(),
                synced_at: "2027-01-02T00:00:00.000Z".into(),
                rebuilt: false,
                flags: SyncItemFlags { lossy: true, media_incomplete: false },
            },
        );
        r.assets.insert(
            "media/images/a.png".into(),
            SyncRecordAsset { sha256: "s".into(), size: 10, mtime_ms: 20, remote_path: "/assets/a.png".into() },
        );
        r.media_local.insert(
            "/assets/b.mp4".into(),
            SyncRecordMediaLocal { local_rel: "media/videos/b.mp4".into(), sha256: "s2".into(), size: 30 },
        );
        r.tombstones.insert(
            NOTE_ID.into(),
            SyncRecordTombstone { kind: TombstoneKind::LocalDeleted, at: "2027-01-02".into(), doc_id: DOC_ID.into() },
        );
        r.last_runs.push(SyncRunSummary {
            run_id: "run-1".into(),
            direction: SyncDirection::Push,
            mode: SyncMode::Manual,
            state: SyncRunState::Completed,
            started_at: "2027-01-02T00:00:00.000Z".into(),
            finished_at: Some("2027-01-02T00:00:01.000Z".into()),
            counts: counts(),
            message: Some("完成".into()),
        });
    }
    store.save().unwrap();

    let mut store2 = SiyuanSyncStore::new(dir.path());
    let result = store2.load().unwrap();
    assert!(!result.identity_untrusted);
    let r = &result.record;
    assert_eq!(r.vault_id, "vault-1");
    assert_eq!(r.endpoint_fp, "fp-abc");
    assert!(r.trust.push_delete_follow && !r.trust.pull_delete_follow);
    assert_eq!(r.target, "nb-9");
    assert_eq!(r.pull_scope.notebook_ids, vec!["nb-1".to_string(), "nb-2".to_string()]);
    let item = &r.items[NOTE_ID];
    assert_eq!(item.doc_id, DOC_ID);
    assert_eq!(item.origin, SyncOrigin::Pull);
    assert!(item.flags.lossy);
    assert_eq!(r.assets["media/images/a.png"].remote_path, "/assets/a.png");
    assert_eq!(r.media_local["/assets/b.mp4"].local_rel, "media/videos/b.mp4");
    assert_eq!(r.tombstones[NOTE_ID].kind, TombstoneKind::LocalDeleted);
    assert_eq!(r.last_runs.len(), 1);
    assert_eq!(r.last_runs[0].run_id, "run-1");
    assert_eq!(r.last_runs[0].finished_at.as_deref(), Some("2027-01-02T00:00:01.000Z"));
    assert_eq!(r.last_runs[0].counts.media_bytes, 7);
}

#[test]
fn store_corrupt_json_quarantined_and_untrusted() {
    let dir = TempDir::new().unwrap();
    let meta = dir.path().join(".kbmeta");
    std::fs::create_dir_all(&meta).unwrap();
    let file = meta.join("siyuan-sync.json");
    std::fs::write(&file, "{not valid json").unwrap();

    let mut store = SiyuanSyncStore::new(dir.path());
    let result = store.load().unwrap();
    assert!(result.identity_untrusted);
    assert!(store.is_identity_untrusted());
    let quarantined = result.quarantined_path.expect("quarantined path");
    assert!(quarantined.contains(".corrupt-"));
    assert!(std::path::Path::new(&quarantined).is_file());
    assert!(!file.exists());
    assert_eq!(result.record.version, 1);
    assert!(result.record.items.is_empty());
}

#[test]
fn store_version_mismatch_quarantined() {
    let dir = TempDir::new().unwrap();
    let meta = dir.path().join(".kbmeta");
    std::fs::create_dir_all(&meta).unwrap();
    std::fs::write(
        meta.join("siyuan-sync.json"),
        json!({"version": 2, "vaultId": "x"}).to_string(),
    )
    .unwrap();

    let mut store = SiyuanSyncStore::new(dir.path());
    let result = store.load().unwrap();
    assert!(result.identity_untrusted);
    assert!(result.quarantined_path.is_some());
    assert_eq!(result.record.vault_id, "");
}

#[test]
fn store_normalize_drops_invalid_entries() {
    let dir = TempDir::new().unwrap();
    let meta = dir.path().join(".kbmeta");
    std::fs::create_dir_all(&meta).unwrap();
    let raw = json!({
        "version": 1,
        "vaultId": "v",
        "items": {
            "not-a-uuid": { "docId": DOC_ID },
            NOTE_ID: { "docId": "bad-doc-id" },
            "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee": { "docId": DOC_ID, "state": "bogus", "origin": "pull" }
        },
        "assets": {
            "../escape.png": { "remotePath": "/x" },
            "media/images/no-remote.png": { "remotePath": "" },
            "media/images/ok.png": { "remotePath": "/assets/ok.png", "size": 3 }
        },
        "mediaLocal": {
            "/assets/no-local.png": { "localRel": "" },
            "/assets/ok.png": { "localRel": "media/images/ok.png", "size": 3 }
        },
        "tombstones": {
            NOTE_ID: { "kind": "weird", "at": "t", "docId": DOC_ID },
            "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee": { "kind": "local-deleted", "at": "t", "docId": DOC_ID }
        },
        "pullScope": { "notebookIds": ["nb-1", "", 42] },
        "trust": { "pushDeleteFollow": true }
    });
    std::fs::write(meta.join("siyuan-sync.json"), raw.to_string()).unwrap();

    let mut store = SiyuanSyncStore::new(dir.path());
    let result = store.load().unwrap();
    let r = &result.record;
    assert_eq!(r.items.len(), 1);
    let item = &r.items["aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"];
    assert_eq!(item.state, kb_core::siyuan::store::SyncItemState::Synced);
    assert_eq!(item.origin, SyncOrigin::Pull);
    assert_eq!(r.assets.len(), 1);
    assert!(r.assets.contains_key("media/images/ok.png"));
    assert_eq!(r.media_local.len(), 1);
    assert_eq!(r.tombstones.len(), 1);
    assert_eq!(r.pull_scope.notebook_ids, vec!["nb-1".to_string()]);
    assert!(r.trust.push_delete_follow && !r.trust.pull_delete_follow);
}

#[test]
fn store_last_runs_keeps_latest_20() {
    let dir = TempDir::new().unwrap();
    let meta = dir.path().join(".kbmeta");
    std::fs::create_dir_all(&meta).unwrap();
    let runs: Vec<serde_json::Value> = (0..25)
        .map(|i| {
            json!({
                "runId": format!("run-{i}"),
                "direction": "push",
                "mode": "manual",
                "state": "completed",
                "startedAt": "2027-01-02T00:00:00.000Z",
                "counts": { "added": 0, "updated": 0, "deleted": 0, "conflicts": 0, "skipped": 0, "mediaCount": 0, "mediaBytes": 0 }
            })
        })
        .collect();
    let mut raw = json!({ "version": 1 });
    raw["lastRuns"] = json!(runs);
    std::fs::write(meta.join("siyuan-sync.json"), raw.to_string()).unwrap();

    let mut store = SiyuanSyncStore::new(dir.path());
    let result = store.load().unwrap();
    assert_eq!(result.record.last_runs.len(), 20);
    assert_eq!(result.record.last_runs[0].run_id, "run-5");
    assert_eq!(result.record.last_runs[19].run_id, "run-24");
}

#[test]
fn store_save_forces_current_version_and_association_maps() {
    let dir = TempDir::new().unwrap();
    let mut store = SiyuanSyncStore::new(dir.path());
    store.load().unwrap();
    store.record_mut().version = 99;
    store.save().unwrap();
    let text = std::fs::read_to_string(store.file_path()).unwrap();
    let parsed: serde_json::Value = serde_json::from_str(&text).unwrap();
    assert_eq!(parsed["version"], 1);

    store.record_mut().items.insert(
        NOTE_ID.into(),
        SyncItemRecord {
            doc_id: DOC_ID.into(),
            notebook_id: "nb-1".into(),
            h_path: "路径".into(),
            origin: SyncOrigin::Push,
            state: kb_core::siyuan::store::SyncItemState::Creating,
            synced_hash: String::new(),
            synced_remote_updated: String::new(),
            synced_at: "2027-01-02".into(),
            rebuilt: true,
            flags: SyncItemFlags { lossy: false, media_incomplete: true },
        },
    );
    let assoc = store.get_association(NOTE_ID).expect("association");
    assert_eq!(assoc.doc_id, DOC_ID);
    assert_eq!(assoc.h_path, "路径");
    assert_eq!(assoc.origin, SyncOrigin::Push);
    assert!(assoc.media_incomplete && !assoc.lossy);
    assert!(store.get_association("99999999-9999-9999-9999-999999999999").is_none());

    store.mark_identity_trusted();
    assert!(!store.is_identity_untrusted());
    assert_eq!(empty_record().version, 1);
}

// ---- convert：标题与标签清洗 ----

#[test]
fn sanitize_title_contract() {
    // 不可见字符清除
    let r = sanitize_doc_title("笔记\u{200B}标题");
    assert_eq!(r.title, "笔记标题");
    assert!(r.adjusted);
    assert!(r.issue.as_deref().unwrap().contains("不可见字符"));
    // 点号标题
    let r = sanitize_doc_title("..");
    assert_eq!(r.title, "未命名");
    assert!(r.adjusted);
    // 空白标题
    let r = sanitize_doc_title("   ");
    assert_eq!(r.title, "未命名");
    assert!(r.adjusted);
    // 截断到 512 码点
    let long = "字".repeat(600);
    let r = sanitize_doc_title(&long);
    assert_eq!(r.title.chars().count(), 512);
    assert!(r.issue.as_deref().unwrap().contains("截断"));
    // 兜底标题：去标点、压空白
    let r = sanitize_doc_title("Hello, World!");
    assert_eq!(r.fallback_title.as_deref(), Some("Hello World"));
    // 干净标题：无调整、无兜底
    let r = sanitize_doc_title("正常标题");
    assert!(!r.adjusted);
    assert!(r.issue.is_none());
    assert!(r.fallback_title.is_none());
    // 首尾空白被 trim（不算实质调整）
    let r = sanitize_doc_title("  标题  ");
    assert_eq!(r.title, "标题");
    assert!(!r.adjusted);
}

#[test]
fn sanitize_tags_contract() {
    let tags = vec![
        "A,B".to_string(),
        " C ".to_string(),
        String::new(),
        "D、E".to_string(),
        "F，G".to_string(),
    ];
    let r = sanitize_tags(&tags);
    assert_eq!(r.tags, vec!["A、B".to_string(), "C".to_string(), "D、E".to_string(), "F、G".to_string()]);
    assert_eq!(r.issues.len(), 2);
    assert!(r.issues[0].contains("A,B"));
    assert!(r.issues[1].contains("F，G"));
}

// ---- convert：引用提取 ----

#[test]
fn extract_local_refs_dedup_and_kinds() {
    let md = "![a](media/images/x.png)\n[b](media/videos/y.mp4)\n<img src=\"media/images/z.gif\">\n\
              ![c](https://x.com/a.png)\n[d](siyuan://blocks/abc)\n[e](clip.mp3)\n![f](media/files/f.xyz)\n\
              ![a2](./media/images/x.png)\n";
    let refs = extract_local_media_refs(md);
    let keys: Vec<(&str, MediaKind)> = refs.iter().map(|r| (r.raw.as_str(), r.kind)).collect();
    // 顺序 = 图片遍 → 链接遍 → HTML 遍（与 TS 版 matchAll 顺序一致）
    assert_eq!(
        keys,
        vec![
            ("media/images/x.png", MediaKind::Image),
            ("media/files/f.xyz", MediaKind::Image), // 未知扩展名兜底为图片
            ("media/videos/y.mp4", MediaKind::Video),
            ("clip.mp3", MediaKind::Audio),
            ("media/images/z.gif", MediaKind::Image),
        ]
    );
    // ./media/images/x.png 与 media/images/x.png 归一后同键 → 去重（首见形态保留）
    assert_eq!(refs.len(), 5);
}

#[test]
fn extract_remote_refs_assets_only_and_dedup() {
    let md = "![a](assets/20210101/abc123.png)\n[b](/assets/y.mp4)\n<video src=\"./assets/z.mov\"></video>\n\
              [c](media/local.png)\n![a2](assets/20210101/abc123.png)\n";
    let refs = extract_remote_asset_refs(md);
    assert_eq!(refs.len(), 3);
    assert_eq!(refs[0].remote_path, "assets/20210101/abc123.png");
    assert_eq!(refs[0].kind, MediaKind::Image);
    assert_eq!(refs[1].remote_path, "/assets/y.mp4");
    assert_eq!(refs[1].kind, MediaKind::Video);
    assert_eq!(refs[2].remote_path, "./assets/z.mov");
    assert_eq!(refs[2].kind, MediaKind::Video);
}

// ---- convert：本地 → 思源 ----

#[test]
fn to_siyuan_image_video_audio_and_failures() {
    let media = vec![
        MediaMapping { local_rel: "media/images/a.png".into(), remote_path: Some("/assets/a.png".into()), error: None },
        MediaMapping { local_rel: "media/videos/b.mp4".into(), remote_path: None, error: Some("上传失败".into()) },
        MediaMapping { local_rel: "media/audios/c.mp3".into(), remote_path: Some("/assets/c.mp3".into()), error: None },
    ];
    let md = "![alt](media/images/a.png)\n![v](media/videos/b.mp4)\n[s](media/audios/c.mp3)\n\
              ![ext](file:///D:/Videos/x.mp4)\n[l](media/images/a.png)\n";
    let r = convert::to_siyuan_markdown(md, &media);
    assert!(r.markdown.contains("![alt](/assets/a.png)"));
    assert!(r.markdown.contains("> 视频缺失：media/videos/b.mp4（上传失败）"));
    assert!(r.markdown.contains(r#"<audio src="/assets/c.mp3"></audio>"#));
    assert!(r.markdown.contains("> 该视频为外部引用，未同步"));
    assert!(r.markdown.contains("[l](/assets/a.png)"));
    assert!(r.media_incomplete);
    assert!(r.issues.iter().any(|i| i.contains("视频缺失：media/videos/b.mp4（上传失败）")));
    assert!(r.issues.iter().any(|i| i.contains("视频为外部引用，未同步")));
    // 图片语法不产生 lossy
    assert!(!r.lossy);
}

#[test]
fn to_siyuan_wraps_raw_html() {
    let md = "<span>hi</span>\n<more>\n正文\n<div>ok</div>\n";
    let r = convert::to_siyuan_markdown(md, &[]);
    assert!(r.markdown.starts_with("<div>\n<span>hi</span>\n<more>\n</div>"));
    assert!(r.markdown.contains("<div>ok</div>"));
    assert!(r.issues.iter().any(|i| i.contains("已包进 <div>")));
    // 无原始 HTML 块时不产生条目
    let r2 = convert::to_siyuan_markdown("<div>x</div>\n\n<video src=\"a\"></video>\n", &[]);
    assert!(r2.issues.is_empty());
}

// ---- convert：思源 → 本地 ----

#[test]
fn from_siyuan_strips_and_maps() {
    let media = vec![
        MediaMapping { local_rel: "media/images/x.png".into(), remote_path: Some("/assets/x.png".into()), error: None },
        MediaMapping { local_rel: "media/videos/v.mp4".into(), remote_path: Some("/assets/v.mp4".into()), error: None },
        MediaMapping { local_rel: String::new(), remote_path: Some("/assets/bad.png".into()), error: Some("下载失败".into()) },
    ];
    let md = "---\ntitle: 思源导出\n---\n\n![a](assets/x.png)\n<video src=\"assets/v.mp4\"></video>\n\
              ![bad](assets/bad.png)\n![zip](assets/f.zip)\n![miss](assets/missing.png)\n\
              [锚文本](siyuan://blocks/20210101-abc1234)\n";
    let r = from_siyuan_markdown(md, &media);
    assert!(!r.markdown.contains("---"));
    assert!(r.markdown.contains("![](media/images/x.png)"));
    assert!(r.markdown.contains("![](media/videos/v.mp4)"));
    assert!(r.markdown.contains("> 媒体缺失：assets/bad.png（下载失败）"));
    assert!(r.markdown.contains("> 附件未同步：f.zip（本地知识库仅同步图片、视频、音频）"));
    assert!(r.markdown.contains("> 图片缺失：assets/missing.png（未下载）"));
    assert!(r.markdown.contains("锚文本"));
    assert!(!r.markdown.contains("siyuan://"));
    assert!(r.media_incomplete);
    assert!(r.lossy);
    assert!(r.issues[0].contains("含思源专有形态"));
}

// ---- convert：link 正文组装 / docId / 相邻链接 ----

#[test]
fn compose_siyuan_body_link_and_other() {
    let body = "正文内容";
    assert_eq!(compose_siyuan_body("note", body, Some("https://x"), Some("摘要")), body);
    let r = compose_siyuan_body("link", body, Some("https://x"), Some("第一行\n第二行"));
    assert_eq!(r, "[原文链接](https://x)\n> 第一行\n> 第二行\n\n正文内容");
    let r = compose_siyuan_body("link", "  ", Some("https://x"), None);
    assert_eq!(r, "[原文链接](https://x)");
    let r = compose_siyuan_body("link", body, None, None);
    assert_eq!(r, body);
}

#[test]
fn new_doc_id_pattern_and_entropy() {
    let now = chrono::Local::now();
    let id = new_doc_id(&now, Some("test-entropy"));
    let re = regex::Regex::new(r"^\d{14}-[0-9a-z]{7}$").unwrap();
    assert!(re.is_match(&id), "docId 形态不符：{id}");
    // 同 entropy 确定性
    assert_eq!(id, new_doc_id(&now, Some("test-entropy")));
    // 不同 entropy 不同（36^7 空间，固定样本）
    assert_ne!(id, new_doc_id(&now, Some("other-entropy")));
    // 无 entropy：形态合法即可
    let id2 = new_doc_id(&now, None);
    assert!(re.is_match(&id2));
}

#[test]
fn adjacent_links_both_processed() {
    // 相邻两个链接语法（无空格分隔）：lookbehind 模拟不得漏处理第二个
    let media = vec![
        MediaMapping { local_rel: "media/images/a.png".into(), remote_path: Some("/assets/a.png".into()), error: None },
        MediaMapping { local_rel: "media/images/b.png".into(), remote_path: Some("/assets/b.png".into()), error: None },
    ];
    let md = "[a](media/images/a.png)[b](media/images/b.png)";
    let r = convert::to_siyuan_markdown(md, &media);
    assert_eq!(r.markdown, "[a](/assets/a.png)[b](/assets/b.png)");
    // 图片形态紧跟链接形态：图片遍处理图片，链接遍不得把图片里的链接段当独立链接二次处理
    let md2 = "![i](media/images/a.png)[b](media/images/b.png)";
    let r2 = convert::to_siyuan_markdown(md2, &media);
    assert_eq!(r2.markdown, "![i](/assets/a.png)[b](/assets/b.png)");
    assert!(r2.media_incomplete == false);
}