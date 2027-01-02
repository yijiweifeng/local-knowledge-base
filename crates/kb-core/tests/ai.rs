//! C95/C96 AI 纯函数面契约测试（移植 Electron src/shared/__tests__ ai-sse.test 12 例 +
//! ai-answer.test 12 例——ai-selection.test 12 例为渲染层纯函数，Rust 侧零消费不移植）。
//!
//! 零真实网络纪律：全部合成字符串夹具（SSE 解析面）；it7 同源 oracle 为本地 NoteService +
//! SearchService 直调（零 fetch 零端点）。夹具算术披露承用 TS 原注（帧长 22 = JSON 体 14 +
//! 'data: ' 前缀 6 + 帧尾 2；11+11 恰半切分；top-k 钳制表 0→1 / -3→1 / 25→20 / 20→20 / 8→8）。

use kb_core::ai::{
    build_ai_context, classify_ai_error, format_ai_citations, is_ai_error_retryable, resolve_ai_key_patch,
    to_ai_config_public, AiCitationSource, AiErrorInput, AiErrorKind, AiSseParser, AI_MAX_QUESTION_CHARS,
    AI_RAG_TOP_K,
};
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::search::SearchService;
use kb_core::types::{FrontMatter, Note, NoteType, SearchHit};
use kb_core::vault::{MediaLayout, VaultService};

fn fake_hits(count: usize) -> Vec<SearchHit> {
    (0..count)
        .map(|i| SearchHit {
            id: format!("hit-{}", i + 1),
            snippet: format!("片段 {} 紫水晶洞", i + 1),
            score: (count - i) as u32,
        })
        .collect()
}

// ---- ai-sse：SSE 自解析帧状态机（10 例）----

#[test]
fn sse_single_complete_frame() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: {\"delta\":\"你好\"}\n\n");
    assert_eq!(events.len(), 1, "完整单帧 → 恰 1 事件");
    assert_eq!(events[0].data.as_deref(), Some("{\"delta\":\"你好\"}"), "data 值 = JSON 体原样");
}

#[test]
fn sse_half_frame_accumulation_across_chunks() {
    let mut parser = AiSseParser::new();
    let first = parser.feed("data: {\"del");
    assert_eq!(first.len(), 0, "半帧未达帧终止 → 零事件（缓冲保持——不得发半帧）");
    let second = parser.feed("ta\":\"你好\"}\n\n");
    assert_eq!(second.len(), 1, "后半到达帧终止 → 合成单帧");
    assert_eq!(second[0].data.as_deref(), Some("{\"delta\":\"你好\"}"), "跨 chunk 合成 data 完整");
}

#[test]
fn sse_multiline_data_joined_with_newline() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: a\ndata: b\n\n");
    assert_eq!(events.len(), 1, "单帧多行 data → 1 事件");
    assert_eq!(events[0].data.as_deref(), Some("a\nb"), "多行 data 连接 = \\n（SSE 规范口径）");
}

#[test]
fn sse_event_field_passthrough() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("event: error\ndata: {\"message\":\"端点不可达\"}\n\n");
    assert_eq!(events.len(), 1, "单帧");
    assert_eq!(events[0].event.as_deref(), Some("error"), "event 字段原样透出");
    assert_eq!(events[0].data.as_deref(), Some("{\"message\":\"端点不可达\"}"), "data 原样");
}

#[test]
fn sse_done_sentinel() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: [DONE]\n\n");
    assert_eq!(events.len(), 1, "哨兵帧 → 1 事件");
    assert!(events[0].done, "done=true（消费端据此收尾流式渲染）");
}

#[test]
fn sse_crlf_frame_termination() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: x\r\n\r\n");
    assert_eq!(events.len(), 1, "CRLF 帧终止识别 → 1 事件");
    assert_eq!(events[0].data.as_deref(), Some("x"), "CRLF 下 data 值零残留（\\r 剥除口径）");
}

#[test]
fn sse_comment_line_dropped() {
    let mut parser = AiSseParser::new();
    assert_eq!(parser.feed(": ping\n\n").len(), 0, "注释帧 → 零事件");
    let events = parser.feed("data: a\n\n");
    assert_eq!(events.len(), 1, "注释后数据帧正常解析");
    assert_eq!(events[0].data.as_deref(), Some("a"), "数据值零污染");
}

#[test]
fn sse_incomplete_frame_zero_events() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: {\"partial\": tru");
    assert_eq!(events.len(), 0, "无帧终止 → 零事件（半帧抑制）");
}

#[test]
fn sse_empty_feed_idempotent() {
    let mut parser = AiSseParser::new();
    assert!(parser.feed("").is_empty(), "首次空 feed → []");
    assert!(parser.feed("").is_empty(), "重复空 feed → []（幂等）");
}

#[test]
fn sse_multi_frame_order_preserved() {
    let mut parser = AiSseParser::new();
    let events = parser.feed("data: a\n\ndata: b\n\n");
    assert_eq!(events.len(), 2, "两帧 → 2 事件");
    assert_eq!(events[0].data.as_deref(), Some("a"));
    assert_eq!(events[1].data.as_deref(), Some("b"), "保序 [a, b]");
}

// ---- ai-sse：错误三分类 + 取消语义（2 例）----

#[test]
fn classify_error_three_way_mapping() {
    assert_eq!(classify_ai_error(&AiErrorInput::Network), AiErrorKind::Unreachable, "网络层失败 → unreachable");
    assert_eq!(classify_ai_error(&AiErrorInput::HttpStatus(401)), AiErrorKind::InvalidKey, "401 → invalid-key");
    assert_eq!(classify_ai_error(&AiErrorInput::HttpStatus(403)), AiErrorKind::InvalidKey, "403 → invalid-key");
    assert_eq!(classify_ai_error(&AiErrorInput::Timeout), AiErrorKind::Timeout, "超时 → timeout");
    assert_eq!(classify_ai_error(&AiErrorInput::HttpStatus(500)), AiErrorKind::Unreachable, "500 → unreachable（服务端不可用族）");
}

#[test]
fn classify_abort_and_retryability() {
    assert_eq!(classify_ai_error(&AiErrorInput::Abort), AiErrorKind::Aborted, "abort → aborted（用户动作非错误）");
    assert!(is_ai_error_retryable(&AiErrorKind::Unreachable), "不可达可重试");
    assert!(is_ai_error_retryable(&AiErrorKind::Timeout), "超时可重试");
    assert!(!is_ai_error_retryable(&AiErrorKind::InvalidKey), "密钥错误重试无益（修键面）");
    assert!(!is_ai_error_retryable(&AiErrorKind::Aborted), "取消非错误非重试");
    assert!(!is_ai_error_retryable(&AiErrorKind::Unknown), "unknown 兜底档不可重试");
    let kinds = [
        AiErrorKind::Unreachable,
        AiErrorKind::InvalidKey,
        AiErrorKind::Timeout,
        AiErrorKind::Aborted,
        AiErrorKind::Unknown,
    ];
    let flags: Vec<bool> = kinds.iter().map(is_ai_error_retryable).collect();
    assert_eq!(flags, vec![true, false, true, false, false], "五态可重试性确定性序列");
}

// ---- ai-answer：来源引用锚定 + 禁编造（4 例）----

#[test]
fn citations_nonempty_count_equation() {
    let sources = vec![
        AiCitationSource { note_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa".into(), title: "紫水晶洞".into() },
        AiCitationSource { note_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb".into(), title: "晶体生长".into() },
    ];
    let out = format_ai_citations(&sources);
    assert_eq!(out.items.len(), 2, "计数等式：输出条目数 === 输入源数（禁编造——零额外条目）");
    assert_eq!(out.items[0].note_id, sources[0].note_id, "noteId 原样透传");
    assert_eq!(out.items[0].title, sources[0].title, "title 原样透传");
    assert_eq!(out.items[1].note_id, sources[1].note_id);
    assert_eq!(out.items[1].title, sources[1].title);
    assert!(!out.empty, "非空源 empty=false");
    assert!(out.hint.is_none(), "非空源 hint=null（无「未检索到」文案）");
}

#[test]
fn citations_empty_hint_verbatim() {
    let out = format_ai_citations(&[]);
    assert!(out.empty, "空源 empty=true（明示面开关）");
    assert_eq!(out.hint.as_deref(), Some("未检索到库内来源"), "无来源明示文案逐字（EARS C95）");
    assert!(out.items.is_empty(), "空源 items=[]（零条目——不得以空壳条目充数）");
}

#[test]
fn citations_no_fabrication_count_selfproof() {
    let sources = vec![
        AiCitationSource { note_id: "cccccccc-cccc-cccc-cccc-cccccccccccc".into(), title: "甲".into() },
        AiCitationSource { note_id: "dddddddd-dddd-dddd-dddd-dddddddddddd".into(), title: "乙".into() },
    ];
    let out = format_ai_citations(&sources);
    assert_eq!(out.items.len(), 2, "计数等式复验（独立夹具组——禁编造数据面）");
    for item in &out.items {
        assert!(
            sources.iter().any(|s| s.note_id == item.note_id),
            "输出 noteId {} 必属输入集（虚构条目即红——禁编造判别力）",
            item.note_id
        );
    }
}

#[test]
fn citations_shape_lock() {
    let out = format_ai_citations(&[AiCitationSource { note_id: "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee".into(), title: "锚定夹具".into() }]);
    assert_eq!(out.items.len(), 1, "单源单条目");
    let value = serde_json::to_value(&out.items[0]).unwrap();
    let mut keys: Vec<String> = value.as_object().unwrap().keys().cloned().collect();
    keys.sort();
    assert_eq!(keys, vec!["noteId", "title"], "条目键集 = [noteId, title]（形状锁——序列化面）");
}

// ---- ai-answer：RAG top-k 上下文构建（4 例）----

#[test]
fn rag_default_topk_5() {
    let ctx = build_ai_context("紫水晶洞", &fake_hits(8), None);
    assert_eq!(ctx.hits.len(), 5, "缺省 topK=5 → 8 条截为 5");
}

#[test]
fn rag_topk_clamp_boundaries() {
    assert_eq!(build_ai_context("q", &fake_hits(8), Some(0)).hits.len(), 1, "0 → 1（下界）");
    assert_eq!(build_ai_context("q", &fake_hits(8), Some(-3)).hits.len(), 1, "-3 → 1（下界负值钳）");
    assert_eq!(build_ai_context("q", &fake_hits(25), Some(25)).hits.len(), 20, "25 → 20（上界截断）");
    assert_eq!(build_ai_context("q", &fake_hits(25), Some(20)).hits.len(), 20, "20 → 20（恰上限零截断界值）");
    assert_eq!(build_ai_context("q", &fake_hits(8), Some(8)).hits.len(), 8, "8 → 8（池内恰足零截断）");
}

#[test]
fn rag_same_source_oracle_real_env() {
    let dir = tempfile::tempdir().unwrap();
    let vault = VaultService::new(dir.path().to_str().unwrap(), MediaLayout::Flat).unwrap();
    vault.init().unwrap();
    let notes = std::sync::Arc::new(NoteService::new(vault));
    let index_dir = dir.path().join("index");
    let search = SearchService::new(notes.clone(), index_dir.to_str().unwrap());
    let note = Note {
        meta: FrontMatter {
            id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa".into(),
            note_type: NoteType::Note,
            title: "紫水晶洞笔记".into(),
            tags: vec![],
            url: None,
            summary: None,
            favicon: None,
            created_at: "2026-01-01T00:00:00.000Z".into(),
            updated_at: "2026-01-01T00:00:00.000Z".into(),
            custom: None,
        },
        body: "紫水晶洞在高温高压下形成。".into(),
        relative_path: String::new(),
        absolute_path: None,
        encrypted: None,
    };
    notes.create(&note, &WriteOptions { preserve_updated_at: false }).unwrap();
    let hits = search.search("紫水晶洞", 10).unwrap();
    assert!(!hits.is_empty(), "种子笔记命中 ≥1（索引新鲜度——写入即刻可检索口径）");
    let ctx = build_ai_context("紫水晶洞", &hits, None);
    assert_eq!(
        serde_json::to_value(&ctx.hits).unwrap(),
        serde_json::to_value(&hits).unwrap(),
        "hits 原样（偷加重排/再过滤/二次截断该断言必红）"
    );
    assert_eq!(ctx.question, "紫水晶洞", "question 原样透传");
}

#[test]
fn rag_question_passthrough() {
    let ctx = build_ai_context("  带空白问题  ", &fake_hits(3), None);
    assert_eq!(ctx.question, "  带空白问题  ", "question 字节级透传（纯函数零改写——trim/校验面分离纪律）");
}

// ---- ai-answer/ai-key：密钥安全面（4 例）----

#[test]
fn key_public_masking() {
    let real_key = "sk-abc123";
    let pub_cfg = to_ai_config_public(true, "https://api.example.com/v1", "test-model", real_key);
    assert_eq!(pub_cfg.api_key, "", "公开面 apiKey 恒空串（渲染层永不见真实值）");
    assert!(pub_cfg.has_key, "hasKey=true（真实值非空——存在性布尔披露）");
    let json = serde_json::to_string(&pub_cfg).unwrap();
    assert!(!json.contains(real_key), "序列化扫描零命中真实值（脱敏不变量——任何携带路径即红）");
}

#[test]
fn key_empty_form() {
    let pub_cfg = to_ai_config_public(false, "", "", "");
    assert!(!pub_cfg.has_key, "空密钥 → hasKey=false");
    assert_eq!(pub_cfg.api_key, "", "空密钥公开面仍空串（形状恒定——消费端零分支）");
    assert!(!pub_cfg.enabled, "enabled 透传（默认关闭面）");
}

#[test]
fn key_patch_three_branches() {
    assert_eq!(resolve_ai_key_patch("old-key-value", Some("sk-new")), "sk-new", "非空 patch → 替换");
    assert_eq!(resolve_ai_key_patch("old-key-value", None), "old-key-value", "None patch → 保持现值（省略=保持）");
    assert_eq!(resolve_ai_key_patch("old-key-value", Some("")), "", "空串 patch → 清除（空串=清除语义）");
}

#[test]
fn key_zero_residue_chain_scan() {
    let real_key = "sk-abc123";
    let replaced = resolve_ai_key_patch(real_key, Some("sk-new"));
    let pub_cfg = to_ai_config_public(true, "https://x.example", "m", &replaced);
    let json = serde_json::to_string(&pub_cfg).unwrap();
    assert!(!json.contains("sk-abc123"), "公开面序列化零命中一代真实值");
    assert!(!json.contains("sk-new"), "公开面序列化零命中二代真实值（替换链残留扫描）");
    assert_eq!(replaced, "sk-new", "补丁产物 = 二代真实值（主进程密钥链入参语义）");
}

// ---- 常量契约（承用 TS constants.ts 值——受理闸/超时口径单一来源）----

#[test]
fn constants_match_electron() {
    assert_eq!(AI_RAG_TOP_K, 5);
    assert_eq!(AI_MAX_QUESTION_CHARS, 2000);
}