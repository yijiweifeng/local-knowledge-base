//! 阶段 4 批 5 导入生态集成测试（移植 Electron core/__tests__/import-service.test.ts 契约面）：
//! 扫描枚举/insideVault/警示与计数/校验、宽限解析与标题四级回退链、extractFirstH1 单测、
//! 字段级采纳、媒体本地化（三形态/相对解析/缺失/魔数不符/外部 URL 不动/视频音频白名单）、
//! 纯新增零合并、单文件模式、二选一校验、读取失败计 issue、取消保留已完成部分。

use std::fs;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

use kb_core::import::{extract_first_h1, ImportRunContext, ImportRunResult, ImportService};
use kb_core::media_service::MediaService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};

const ID1: &str = "11111111-1111-1111-1111-111111111111";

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

/// 库 + 源目录夹具
fn setup() -> (tempfile::TempDir, tempfile::TempDir, VaultService, Arc<NoteService>, Arc<MediaService>) {
    let vault_dir = tempfile::tempdir().unwrap();
    let source_dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(vault_dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let notes = Arc::new(NoteService::new(vault.clone()));
    let media = Arc::new(MediaService::new(vault.clone()));
    (vault_dir, source_dir, vault, notes, media)
}

fn svc(vault: VaultService, notes: Arc<NoteService>, media: Arc<MediaService>) -> ImportService {
    ImportService::new(vault, notes, media)
}

fn ctx() -> ImportRunContext {
    ImportRunContext { on_progress: Arc::new(|_d, _t, _ti| {}) }
}

fn run_dir(service: &ImportService, dir: &str) -> ImportRunResult {
    service.run(dir, "", &ctx()).unwrap()
}

fn titles_of(notes: &NoteService) -> Vec<String> {
    notes.list_all().unwrap().into_iter().map(|n| n.meta.title).collect()
}

// ---- 扫描 ----

#[test]
fn scan_enum_contract() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    fs::write(src.join("B.md"), b"# b").unwrap();
    fs::write(src.join("a.md"), b"# a").unwrap();
    fs::write(src.join("c.MARKDOWN"), b"# c").unwrap();
    fs::create_dir(src.join("sub")).unwrap();
    fs::write(src.join("sub").join("d.md"), b"# d").unwrap();
    fs::create_dir(src.join(".hidden")).unwrap();
    fs::write(src.join(".hidden").join("e.md"), b"# e").unwrap();
    fs::write(src.join("skip.txt"), b"x").unwrap();
    let service = svc(vault, notes, media);
    let result = service.scan(src.to_str().unwrap()).unwrap();
    assert_eq!(result.file_count, 4);
    // 相对路径字典序（大写在前）；标题走 H1 回退链
    let rels: Vec<&str> = result.samples.iter().map(|s| s.rel_path.as_str()).collect();
    assert_eq!(rels, vec!["B.md", "a.md", "c.MARKDOWN", "sub/d.md"]);
    let sample_titles: Vec<&str> = result.samples.iter().map(|s| s.title.as_str()).collect();
    assert_eq!(sample_titles, vec!["b", "a", "c", "d"]);
}

#[test]
fn scan_inside_vault_flag() {
    let (vd, sd, vault, notes, media) = setup();
    let service = svc(vault, notes, media);
    // 库内目录 → true；库外源目录 → false
    assert!(service.scan(vd.path().to_str().unwrap()).unwrap().inside_vault);
    assert!(!service.scan(sd.path().to_str().unwrap()).unwrap().inside_vault);
}

#[test]
fn scan_counts_and_warn() {
    let (_vd, sd, vault, notes, media) = setup();
    // 库内既有标题「甲」→ 同名计数 1
    notes.create(&make_note(ID1, "甲", "x"), &WriteOptions::default()).unwrap();
    let src = sd.path();
    fs::create_dir(src.join("img")).unwrap();
    fs::write(src.join("img").join("a.png"), b"\x89PNG\r\n\x1a\nfake").unwrap();
    // 12 个文件：1 个带 frontmatter title 甲 + 1 个图片引用 + 10 个普通
    fs::write(src.join("dup.md"), "---\ntitle: 甲\n---\nbody").unwrap();
    fs::write(src.join("ref.md"), "![i](img/a.png)").unwrap();
    for i in 0..10 {
        fs::write(src.join(format!("n{i:02}.md")), format!("# h{i}")).unwrap();
    }
    let service = svc(vault, notes, media);
    let result = service.scan(src.to_str().unwrap()).unwrap();
    assert_eq!(result.file_count, 12);
    assert_eq!(result.samples.len(), 10); // 样本前 10
    assert_eq!(result.duplicate_title_count, 1);
    assert_eq!(result.media_ref_count, 1);
    assert!(!result.too_many_files);
    // >500 警示
    for i in 100..600 {
        fs::write(src.join(format!("m{i}.md")), format!("# m{i}")).unwrap();
    }
    let result2 = service.scan(src.to_str().unwrap()).unwrap();
    assert!(result2.too_many_files);
}

#[test]
fn scan_empty_dir() {
    let (_vd, sd, vault, notes, media) = setup();
    let service = svc(vault, notes, media);
    let result = service.scan(sd.path().to_str().unwrap()).unwrap();
    assert_eq!(result.file_count, 0);
    assert!(result.samples.is_empty());
    assert!(!result.too_many_files);
}

#[test]
fn scan_dir_validation() {
    let (_vd, _sd, vault, notes, media) = setup();
    let service = svc(vault, notes, media);
    let err = service.scan("   ").unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "请选择要导入的文件夹");
    let gone = tempfile::tempdir().unwrap();
    let err = service.scan(gone.path().join("nope").to_str().unwrap()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "文件夹不存在");
}

// ---- 解析（宽限解析 + 标题回退链）----

#[test]
fn title_fallback_chain() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    // ① frontmatter.title
    fs::write(src.join("t1.md"), "---\ntitle:  甲  \n---\nbody").unwrap();
    // ② 正文首个 H1
    fs::write(src.join("t2.md"), "# 标题乙").unwrap();
    // ③ 文件名主干
    fs::write(src.join("丙文件.md"), "no heading").unwrap();
    // ④ 纯空白主干 →「未命名笔记」
    fs::write(src.join("   .md"), "no heading").unwrap();
    let service = svc(vault, notes.clone(), media);
    let result = run_dir(&service, src.to_str().unwrap());
    assert_eq!(result.created_count, 4);
    let mut titles = titles_of(&notes);
    titles.sort();
    assert!(titles.contains(&"甲".to_string()), "① frontmatter title：{titles:?}");
    assert!(titles.contains(&"标题乙".to_string()), "② H1：{titles:?}");
    assert!(titles.contains(&"丙文件".to_string()), "③ 文件名主干：{titles:?}");
    assert!(titles.contains(&"未命名笔记".to_string()), "④ 兜底：{titles:?}");
}

#[test]
fn extract_first_h1_unit() {
    // 围栏内 H1 排除
    assert_eq!(extract_first_h1("```\n# x\n```\n# y").as_deref(), Some("y"));
    // Setext H1（段落行 + 全 =）
    assert_eq!(extract_first_h1("para\n=====").as_deref(), Some("para"));
    // 多行 Setext 合并
    assert_eq!(extract_first_h1("line1\nline2\n===").as_deref(), Some("line1 line2"));
    // 收尾 # 串剥离
    assert_eq!(extract_first_h1("# title ###").as_deref(), Some("title"));
    // 非 H1 层级不取；无 H1 返回 None
    assert_eq!(extract_first_h1("## sub\n### deep"), None);
    assert_eq!(extract_first_h1("plain text"), None);
}

#[test]
fn lenient_parse_bad_block_never_loses_content() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    // 块内垃圾行（无冒号/畸形）→ 字段忽略，正文保留（偏差登记：块级切分而非全量 YAML）
    fs::write(src.join("x.md"), "---\n: : bad\n- item\n---\n正文保留").unwrap();
    let service = svc(vault, notes.clone(), media);
    let result = run_dir(&service, src.to_str().unwrap());
    assert_eq!(result.created_count, 1);
    let note = notes.list_all().unwrap().remove(0);
    assert_eq!(note.body, "正文保留");
}

#[test]
fn field_adoption_contract() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    fs::write(
        src.join("f.md"),
        "---\ntitle: 甲\ntype: bogus\ntags: [ \" A \", \"\", \"A\", \"B\" ]\nurl: https://x\nsummary: s\nfavicon: f\nbogus: 1\n---\nbody",
    )
    .unwrap();
    let service = svc(vault, notes.clone(), media);
    run_dir(&service, src.to_str().unwrap());
    let note = notes.list_all().unwrap().remove(0);
    // type 非法回落 note；tags 清洗（trim/去空/去重）；url/summary/favicon 采纳；非法字段忽略
    assert_eq!(note.meta.note_type, NoteType::Note);
    assert_eq!(note.meta.tags, vec!["A".to_string(), "B".to_string()]);
    assert_eq!(note.meta.url.as_deref(), Some("https://x"));
    assert_eq!(note.meta.summary.as_deref(), Some("s"));
    assert_eq!(note.meta.favicon.as_deref(), Some("f"));
    assert!(note.meta.custom.is_none());
}

#[test]
fn run_timestamp_is_import_time_and_id_fresh() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    // 外部 id 不采纳（build_meta 恒新 UUID）；时间戳 = 导入时间
    fs::write(
        src.join("x.md"),
        format!("---\nid: {ID1}\ntitle: 甲\ncreatedAt: 2020-01-01T00:00:00.000Z\n---\nbody"),
    )
    .unwrap();
    let service = svc(vault, notes.clone(), media);
    run_dir(&service, src.to_str().unwrap());
    let note = notes.list_all().unwrap().remove(0);
    assert_ne!(note.meta.id, ID1, "id 恒新 UUID，外部 id 不采纳");
    assert!(note.meta.created_at.as_str() > "2027-01-01", "时间戳 = 导入时间：{}", note.meta.created_at);
}

// ---- 媒体本地化 ----

#[test]
fn run_media_localization_full() {
    let (_vd, _sd, vault, notes, media) = setup();
    // 专属根：src/ 与 shared/ 同级——../shared/c.png 引用按源目录解析命中
    let root = tempfile::tempdir().unwrap();
    let src = root.path().join("src");
    fs::create_dir(&src).unwrap();
    let shared = root.path().join("shared");
    fs::create_dir(&shared).unwrap();
    fs::create_dir(src.join("img")).unwrap();
    // 真图片（魔数 PNG 头）×2：图片语法 ./ 前缀 + HTML src ../ 上级目录
    fs::write(src.join("img").join("a.png"), b"\x89PNG\r\n\x1a\naaaa").unwrap();
    fs::write(shared.join("c.png"), b"\x89PNG\r\n\x1a\ncccc").unwrap();
    // 缺失引用 + 扩展名是图片但内容非图片（魔数不符 → 保留不计数）+ 外部 URL 不动
    fs::write(
        src.join("doc.md"),
        "![i](./img/a.png)\n<img src=\"../shared/c.png\">\n![m](img/gone.png)\n![f](img/fake.png)\n![](https://x/e.png)\n",
    )
    .unwrap();
    fs::write(src.join("img").join("fake.png"), b"not an image").unwrap();
    let service = svc(vault.clone(), notes.clone(), media);
    let result = run_dir(&service, src.to_str().unwrap());
    assert_eq!(result.created_count, 1);
    assert_eq!(result.media_copied, 2); // a.png + c.png（../ 上级同样本地化）
    assert_eq!(result.media_missing, 1); // gone.png
    let note = notes.list_all().unwrap().remove(0);
    // 命中引用改写为 media/ 相对路径；缺失/魔数不符/外部 URL 引用原样保留
    assert!(note.body.contains("](media/"), "改写命中：{}", note.body);
    assert!(!note.body.contains("img/a.png"), "a.png 已改写：{}", note.body);
    assert!(!note.body.contains("../shared/c.png"), "c.png 已改写：{}", note.body);
    assert!(note.body.contains("img/gone.png"), "缺失保留：{}", note.body);
    assert!(note.body.contains("img/fake.png"), "魔数不符保留：{}", note.body);
    assert!(note.body.contains("https://x/e.png"), "外部 URL 不动：{}", note.body);
    // 落盘：媒体目录有 2 个文件
    let media_files: Vec<_> = fs::read_dir(vault.media_dir()).unwrap().flatten().collect();
    assert_eq!(media_files.len(), 2);
}

#[test]
fn run_video_audio_whitelist_copy() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    fs::write(src.join("v.mp4"), b"fakevideo").unwrap();
    fs::write(src.join("a.mp3"), b"fakeaudio").unwrap();
    fs::write(src.join("doc.md"), "<video src=\"v.mp4\"></video>\n[a](a.mp3)\n").unwrap();
    let service = svc(vault.clone(), notes.clone(), media);
    let result = run_dir(&service, src.to_str().unwrap());
    assert_eq!(result.created_count, 1);
    assert_eq!(result.media_copied, 2);
    let note = notes.list_all().unwrap().remove(0);
    assert!(note.body.contains("media/"), "视频/音频引用改写：{}", note.body);
    assert!(!note.body.contains("\"v.mp4\""), "v.mp4 已改写：{}", note.body);
}

// ---- 执行语义 ----

#[test]
fn run_pure_add_zero_merge() {
    let (_vd, sd, vault, notes, media) = setup();
    // 既有笔记：标题/正文/修改时间不变
    notes.create(&make_note(ID1, "既有", "orig"), &WriteOptions::default()).unwrap();
    let src = sd.path();
    // 源文件与既有笔记同名同内容 → 纯新增产生新副本（id 不同）
    fs::write(src.join("dup.md"), "---\ntitle: 既有\n---\norig").unwrap();
    let service = svc(vault, notes.clone(), media);
    let r1 = run_dir(&service, src.to_str().unwrap());
    assert_eq!(r1.created_count, 1);
    let r2 = run_dir(&service, src.to_str().unwrap());
    assert_eq!(r2.created_count, 1); // 重复导入产生新副本
    let all = notes.list_all().unwrap();
    assert_eq!(all.len(), 3);
    // 既有笔记零触碰
    let orig = all.iter().find(|n| n.meta.id == ID1).unwrap();
    assert_eq!(orig.body, "orig");
    assert_eq!(orig.meta.title, "既有");
    // 三个 id 互异
    let mut ids: Vec<&str> = all.iter().map(|n| n.meta.id.as_str()).collect();
    ids.sort();
    ids.dedup();
    assert_eq!(ids.len(), 3);
}

#[test]
fn run_single_file_mode() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    let file = src.join("solo.md");
    fs::write(&file, "# 单篇").unwrap();
    let service = svc(vault, notes.clone(), media);
    let result = service.run("", file.to_str().unwrap(), &ctx()).unwrap();
    assert_eq!(result.created_count, 1);
    assert_eq!(titles_of(&notes), vec!["单篇".to_string()]);
    // 文件不存在 → 中文拒绝
    let err = service.run("", src.join("gone.md").to_str().unwrap(), &ctx()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "文件不存在");
}

#[test]
fn run_either_or_validation() {
    let (_vd, sd, vault, notes, media) = setup();
    let service = svc(vault, notes, media);
    let err = service.run("", "", &ctx()).unwrap_err();
    assert_eq!(err.code(), "VALIDATION");
    assert_eq!(err.to_string(), "请选择导入来源（文件夹或单个文件，二选一）");
    // dir 与 file 同传 → 同拒
    let err = service.run(sd.path().to_str().unwrap(), sd.path().join("x.md").to_str().unwrap(), &ctx()).unwrap_err();
    assert_eq!(err.to_string(), "请选择导入来源（文件夹或单个文件，二选一）");
    assert!(!service.is_busy());
}

#[test]
fn run_read_failure_issue_not_interrupt() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    fs::write(src.join("f1.md"), "# 一").unwrap();
    let f2 = src.join("f2.md");
    fs::write(&f2, "# 二").unwrap();
    let service = Arc::new(svc(vault, notes, media));
    // 首条进度回调后删除 f2（枚举序 f1 → f2；f2 读取失败计 issue 不中断）
    let f2_clone = f2.clone();
    let done_counter = Arc::new(AtomicUsize::new(0));
    let dc = done_counter.clone();
    let f2b = f2_clone.clone();
    let ctx = ImportRunContext {
        on_progress: Arc::new(move |_d, _t, _ti| {
            if dc.fetch_add(1, Ordering::SeqCst) == 0 {
                let _ = fs::remove_file(&f2b);
            }
        }),
    };
    let result = service.run(src.to_str().unwrap(), "", &ctx).unwrap();
    assert_eq!(result.created_count, 1);
    assert_eq!(result.failed_count, 1);
    assert_eq!(result.issues.len(), 1);
    assert!(result.issues[0].message.starts_with("读取失败"), "{}", result.issues[0].message);
    assert_eq!(result.issues[0].source, "f2.md");
}

#[test]
fn run_cancel_partial_and_idle_reset() {
    let (_vd, sd, vault, notes, media) = setup();
    let src = sd.path();
    for i in 0..3 {
        fs::write(src.join(format!("n{i}.md")), format!("# h{i}")).unwrap();
    }
    let service = Arc::new(svc(vault, notes, media));
    assert!(!service.is_busy());
    // 首条进度后置取消（on_progress 逐条回调——确定性取消路径，与 backup 测试同款）
    let svc_cb = service.clone();
    let ctx = ImportRunContext {
        on_progress: Arc::new(move |d, _t, _ti| {
            if d == 1 {
                svc_cb.cancel();
            }
        }),
    };
    let result = service.run(src.to_str().unwrap(), "", &ctx).unwrap();
    assert!(result.cancelled);
    assert_eq!(result.created_count, 1); // 已完成部分保留
    assert!(!service.is_busy()); // 终态复位
    // cancel() 幂等（无运行时为空操作）
    service.cancel();
    service.cancel();
}