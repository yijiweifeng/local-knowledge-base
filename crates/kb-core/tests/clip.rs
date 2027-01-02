//! C109 网页剪藏快照纯函数面契约测试（移植 Electron src/shared/__tests__ clip-snapshot.test.ts
//! 10 例——buildClipNote 契约全集；ClipBlock/serializeClipBlocks 为渲染层消费面零移植）。
//!
//! 零网络零 IO 纪律：纯构造夹具（正常族 degraded=false + markdown 非空 vs 降级族
//! degraded=true + markdown 空串 + degradeReason 互斥 disjoint——承用 TS 夹具互检披露）。
//! 扫描/重写补充例为 Rust 侧新增（TS 测试面零覆盖——编排面支撑，注释标记）。

use std::collections::HashMap;

use kb_core::clip::{build_clip_note, rewrite_remote_images, scan_remote_image_urls, ClipSnapshot};
use kb_core::types::NoteType;

/// 正常快照夹具（degraded=false——markdown 非空形态；TS normalSnapshot 同构）。
fn normal_snapshot() -> ClipSnapshot {
    ClipSnapshot {
        url: "https://example.com/article/amethyst".into(),
        title: "紫水晶洞的形成条件".into(),
        fetched_at: "2026-12-24T02:00:00.000Z".into(),
        markdown: "# 紫水晶洞\n\n高温高压环境下结晶。\n".into(),
        media_refs: vec![],
        degraded: false,
        degrade_reason: None,
    }
}

/// 降级快照夹具（degraded=true——提取失败形态；markdown 空串 + degradeReason；TS degradedSnapshot 同构）。
fn degraded_snapshot() -> ClipSnapshot {
    ClipSnapshot {
        url: "https://example.com/broken/page".into(),
        title: "降级剪藏页".into(),
        fetched_at: "2026-12-24T02:10:00.000Z".into(),
        markdown: String::new(),
        media_refs: vec![],
        degraded: true,
        degrade_reason: Some("正文提取失败".into()),
    }
}

/// UUID 形态正则（constants.ts UUID_PATTERN 既有正则——合法性闸前置，/i 口径）。
fn uuid_pattern() -> regex::Regex {
    regex::Regex::new(r"(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$").unwrap()
}

/// it1 快照夹具七键模型面：必备六键键集钉死（degradeReason 仅降级形态可选——形状锁 lite；
/// Rust struct 键集编译期保证，移植判别面 = 正常/降级形态 degrade_reason 携带互斥）。
#[test]
fn snapshot_fixture_seven_key_shape() {
    let snap = normal_snapshot();
    assert!(!snap.degraded, "正常形态 degraded=false");
    assert!(snap.degrade_reason.is_none(), "正常形态 degradeReason 缺省不携（六键形态）");
    let deg = degraded_snapshot();
    assert!(deg.degraded, "降级形态 degraded=true");
    assert!(deg.degrade_reason.is_some(), "降级形态增携 degradeReason（七键全集）");
}

/// it2 正常构造：type=note + meta.url 来源链接 + title 透传 + body=markdown 字节级。
#[test]
fn normal_build_note_type_url_title_body() {
    let snap = normal_snapshot();
    let note = build_clip_note(&snap, &snap.fetched_at).unwrap();
    assert_eq!(note.meta.note_type, NoteType::Note, "正常剪藏 = note 型（link 型为 C02 元数据降级面）");
    assert_eq!(note.meta.url.as_deref(), Some(snap.url.as_str()), "来源链接携带（EARS「含来源链接」）");
    assert_eq!(note.meta.title, snap.title, "标题透传");
    assert_eq!(note.body, snap.markdown, "body = markdown 字节级（渲染输入契约）");
}

/// it3 Note 模型合规：id UUID 形态 + createdAt/updatedAt = now 注入 ISO（固定时钟纪律）
/// + relativePath 空草稿。
#[test]
fn note_model_uuid_and_injected_clock() {
    let now = "2026-12-24T02:00:00.000Z"; // TS new Date(2026,11,24,10,0).toISOString() 固定时钟对等
    let note = build_clip_note(&normal_snapshot(), now).unwrap();
    let re = uuid_pattern();
    assert!(re.is_match(&note.meta.id), "id UUID 形态（合法性闸——{}", note.meta.id);
    assert_eq!(note.meta.created_at, now, "createdAt = now 注入（双侧同表达式）");
    assert_eq!(note.meta.updated_at, now, "updatedAt 同基准（草稿零历史差）");
    assert_eq!(note.relative_path, "", "relativePath 空串草稿形态（落盘时补全）");
}

/// it4 重复剪藏独立草稿：同 url 两次构造 → 两 id 互异（UUID 唯一面——零去重）。
#[test]
fn duplicate_clip_independent_ids() {
    let snap = normal_snapshot();
    let first = build_clip_note(&snap, &snap.fetched_at).unwrap();
    let second = build_clip_note(&snap, &snap.fetched_at).unwrap();
    let re = uuid_pattern();
    assert!(re.is_match(&first.meta.id), "首次构造 UUID 形态");
    assert_ne!(first.meta.id, second.meta.id, "两草稿 id 互异（纯函数零去重——重复剪藏 = 两篇独立笔记）");
}

/// it5 渲染输入契约：body === snapshot.markdown 字节级透传零改写（含链接/图片/列表形态）。
#[test]
fn render_input_byte_transparency() {
    let markdown = "# 标题\n\n正文含 [链接](https://example.com/a) 与 ![图](media/x.png)\n\n- 列表项\n";
    let mut snap = normal_snapshot();
    snap.markdown = markdown.into();
    let note = build_clip_note(&snap, &snap.fetched_at).unwrap();
    assert_eq!(note.body, markdown, "markdown 字节级透传（提取产物零改写）");
}

/// it6 降级 C02 元数据行为：type=link + url/title 保留 + body 披露标记非空
/// （Rust 侧强化：披露四行要素齐备逐字——TS 仅钉 length>0）。
#[test]
fn degraded_link_c02_metadata() {
    let snap = degraded_snapshot();
    let note = build_clip_note(&snap, &snap.fetched_at).unwrap();
    assert_eq!(note.meta.note_type, NoteType::Link, "降级 = link 型（C02 链接收集元数据行为同族）");
    assert_eq!(note.meta.url.as_deref(), Some(snap.url.as_str()), "来源链接降级保留（内容不丢判别面）");
    assert_eq!(note.meta.title, snap.title, "标题降级保留");
    assert!(!note.body.is_empty(), "披露 body 非空（失败事实披露载体）");
    // Rust 侧强化（TS 未钉字面——clip-snapshot.ts 披露文案 verbatim 要素）：
    assert!(note.body.starts_with("> 网页剪藏降级笔记：正文提取失败，已保留元数据——可手动编辑补充。"), "披露首行逐字");
    assert!(note.body.contains(&format!("> 标题：{}", snap.title)), "标题要素行");
    assert!(note.body.contains(&format!("> 来源：{}", snap.url)), "来源要素行");
    assert!(note.body.contains(&format!("> 抓取时间：{}", snap.fetched_at)), "抓取时间要素行");
}

/// it7 降级零抛错：degraded 输入 → 返回草稿不异常（EARS「不得报错崩溃」数据面——异常安全）。
#[test]
fn degraded_build_zero_throw() {
    let note = build_clip_note(&degraded_snapshot(), "2026-12-24T02:10:00.000Z")
        .expect("降级构造零抛错（崩溃免疫——guard 面归编排层）");
    assert_eq!(note.meta.url.as_deref(), Some("https://example.com/broken/page"), "降级草稿 url 保留（构造完整性）");
}

/// it8 url trim 空 → 拒绝（剪藏无来源 = 无效输入——校验面前置；空白与空串同拒）。
#[test]
fn empty_url_rejected() {
    let mut snap = normal_snapshot();
    snap.url = "   ".into();
    assert!(build_clip_note(&snap, &snap.fetched_at).is_err(), "空白 url 拒绝");
    snap.url = String::new();
    assert!(build_clip_note(&snap, &snap.fetched_at).is_err(), "空串 url 同拒");
}

/// it9 title 空 fallback：title 空串 → note 标题非空（url 回退词族）+ url 携带不受影响。
#[test]
fn empty_title_url_fallback() {
    let mut snap = normal_snapshot();
    snap.title = String::new();
    let note = build_clip_note(&snap, &snap.fetched_at).unwrap();
    assert!(!note.meta.title.is_empty(), "fallback 标题非空（消费端零空标题分支）");
    assert_eq!(note.meta.title, "https://example.com/article/amethyst", "fallback = url 词族");
    assert_eq!(note.meta.url.as_deref(), Some("https://example.com/article/amethyst"), "title fallback 不影响 url 携带");
}

/// it10 fetchedAt ISO 形态判别：快照 fetchedAt ISO 8601（日期时间 T 分隔）+ 构造时间戳
/// 与 fetchedAt 解耦（now 注入面）。
#[test]
fn fetched_at_iso_shape() {
    let iso_re = regex::Regex::new(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}").unwrap();
    let mut snap = normal_snapshot();
    snap.fetched_at = "2026-12-24T02:05:00.000Z".into();
    assert!(iso_re.is_match(&snap.fetched_at), "fetchedAt ISO 8601 形态（T 分隔判别）");
    let note = build_clip_note(&snap, "2026-12-24T03:00:00.000Z").unwrap();
    assert!(regex::Regex::new(r"^\d{4}-\d{2}-\d{2}T").unwrap().is_match(&note.meta.created_at), "构造时间戳与 fetchedAt 解耦（now 注入面）");
    assert_eq!(note.meta.created_at, "2026-12-24T03:00:00.000Z", "now 注入原样");
}

// ---- scan/rewrite 补充例（Rust 侧新增——TS 测试面零覆盖；编排面支撑）----

/// 扫描去重保序 + 非图片语法零触达（data:/相对路径/普通链接——桌面推演 scan 族口径）。
#[test]
fn scan_dedup_ordered_and_non_image_zero_touch() {
    let md = "![a](https://x.example/1.png)\n\n[普通链接](https://x.example/1.png)\n\n\
              ![b](https://x.example/2.png)\n\n![c](https://x.example/1.png)\n\n\
              ![d](data:image/png;base64,AAA)\n\n![e](media/relative.png)\n";
    let urls = scan_remote_image_urls(md);
    assert_eq!(urls, vec!["https://x.example/1.png", "https://x.example/2.png"], "去重保序（首次出现序）");
}

/// 重写仅映射图替换：未映射保留远程 + 同 URL 普通链接不误伤 + alt 原样保留。
#[test]
fn rewrite_mapped_only_preserves_rest() {
    let mut mapping = HashMap::new();
    mapping.insert("https://x.example/1.png".to_string(), "media/images/note-0.png".to_string());
    let md = "![alt文](https://x.example/1.png) 与 ![另图](https://x.example/2.png) 及 [链接](https://x.example/1.png)";
    let out = rewrite_remote_images(md, &mapping);
    assert_eq!(
        out,
        "![alt文](media/images/note-0.png) 与 ![另图](https://x.example/2.png) 及 [链接](https://x.example/1.png)",
        "映射图替换/未映射保留/普通链接零误伤/alt 保留"
    );
}

/// 空映射零改写（幂等——零本地图 skip update 前置语义的数据面支撑）。
#[test]
fn rewrite_empty_mapping_identity() {
    let md = "![a](https://x.example/1.png)\n";
    assert_eq!(rewrite_remote_images(md, &HashMap::new()), md, "空映射字节级恒等");
}