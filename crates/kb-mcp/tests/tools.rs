//! kb-mcp 集成测试：JSON-RPC 协议面 + 18 工具行为（临时知识库目录，进程内直调 handle_message）。
#![allow(non_snake_case)] // 中文测试名（语义即文档）

use std::sync::{Arc, Mutex};

use serde_json::{Value, json};

use kb_core::history::HistoryService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::search::SearchService;
use kb_core::storage_service::StorageService;
use kb_core::srs_service::SrsService;
use kb_core::tag_governance::TagGovernanceService;
use kb_core::tag_service::TagService;
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};
use kb_mcp::server::{ToolContext, handle_message, tool_registry};

static COUNTER: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);

/// 临时知识库 + 索引目录（Drop 清理；进程内序号保证唯一）。
struct TempVault {
    parent: std::path::PathBuf,
    root: String,
}

impl TempVault {
    fn new(tag: &str) -> Self {
        let seq = COUNTER.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        let parent = std::env::temp_dir().join(format!("kb-mcp-test-{tag}-{}-{seq}", std::process::id()));
        let _ = std::fs::remove_dir_all(&parent);
        std::fs::create_dir_all(&parent).unwrap();
        let root = parent.to_string_lossy().to_string();
        TempVault { parent, root }
    }
}

impl Drop for TempVault {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.parent);
    }
}

fn make_ctx(t: &TempVault, write_enabled: bool) -> ToolContext {
    let vault = VaultService::new(&t.root, MediaLayout::Fixed).unwrap();
    vault.init().unwrap();
    let notes = Arc::new(NoteService::new(vault.clone()));
    let search = Arc::new(SearchService::new(
        notes.clone(),
        t.parent.join("index").to_string_lossy().as_ref(),
    ));
    let mut srs = SrsService::new(&t.root);
    let _ = srs.load();
    // 字段按书写序求值——共享实例先行克隆（移动序防御）
    let notes_for_tags = notes.clone();
    let notes_for_gov = notes.clone();
    let vault_for_storage = vault.clone();
    let vault_for_history = vault.clone();
    ToolContext {
        notes,
        search,
        tags: Arc::new(TagService::new(notes_for_tags)),
        vault,
        storage: StorageService::new(vault_for_storage),
        srs: Mutex::new(srs),
        tag_governance: Arc::new(TagGovernanceService::new(notes_for_gov)),
        history: HistoryService::new(vault_for_history),
        write_tools_enabled: write_enabled,
    }
}

fn call(ctx: &ToolContext, name: &str, args: Value) -> Value {
    let msg = json!({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": args}});
    let resp = handle_message(ctx, &msg).expect("应有响应");
    resp.get("result").cloned().expect("应有 result")
}

fn text_of(result: &Value) -> String {
    result["content"][0]["text"].as_str().unwrap_or_default().to_string()
}

fn data_of(result: &Value) -> Value {
    serde_json::from_str(&text_of(result)).expect("text 应为合法 JSON")
}

fn is_error(result: &Value) -> bool {
    result.get("isError").and_then(|v| v.as_bool()) == Some(true)
}

fn save(ctx: &ToolContext, title: &str, body: &str, tags: &[&str]) -> String {
    let tag_values: Vec<Value> = tags.iter().map(|t| json!(t)).collect();
    let result = call(ctx, "save_note", json!({ "title": title, "content": body, "tags": tag_values }));
    assert!(!is_error(&result), "save_note 失败: {}", text_of(&result));
    data_of(&result)["id"].as_str().unwrap().to_string()
}

#[test]
fn initialize_握手() {
    let t = TempVault::new("init");
    let ctx = make_ctx(&t, true);
    let msg = json!({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}});
    let resp = handle_message(&ctx, &msg).unwrap();
    let result = resp["result"].clone();
    assert_eq!(result["protocolVersion"], "2024-11-05");
    assert_eq!(result["serverInfo"]["name"], "local-knowledge-base");
    assert!(result["capabilities"]["tools"].is_object());
}

#[test]
fn 工具注册表_18枚名单与顺序() {
    let names: Vec<&str> = tool_registry().iter().map(|d| d.name).collect();
    assert_eq!(names.len(), 18);
    // 读前写后序（Electron 版同款）
    assert_eq!(names[0], "search_knowledge");
    assert_eq!(names[12], "list_due_cards");
    assert_eq!(names[13], "save_note");
    assert_eq!(names[17], "restore_note");
    // schema 全为 object 形态
    for def in tool_registry() {
        assert_eq!(def.input_schema["type"], "object", "{}", def.name);
    }
}

#[test]
fn 通知无响应_未知方法_32601() {
    let t = TempVault::new("notify");
    let ctx = make_ctx(&t, true);
    // 通知（无 id）→ None
    let msg = json!({"jsonrpc": "2.0", "method": "notifications/initialized"});
    assert!(handle_message(&ctx, &msg).is_none());
    // 未知方法 → -32601
    let msg = json!({"jsonrpc": "2.0", "id": 7, "method": "bogus/method"});
    let resp = handle_message(&ctx, &msg).unwrap();
    assert_eq!(resp["error"]["code"], -32601);
    assert_eq!(resp["id"], 7);
}

#[test]
fn 未知工具_iserror中文() {
    let t = TempVault::new("unknown");
    let ctx = make_ctx(&t, true);
    let result = call(&ctx, "no_such_tool", json!({}));
    assert!(is_error(&result));
    assert!(text_of(&result).contains("未知工具: no_such_tool"));
}

#[test]
fn search_knowledge_token与操作符() {
    let t = TempVault::new("search");
    let ctx = make_ctx(&t, true);
    save(&ctx, "报销流程", "公司报销流程说明文档", &["工作"]);
    save(&ctx, "生活记账", "日常记账与预算", &["生活"]);
    // token 路径
    let data = data_of(&call(&ctx, "search_knowledge", json!({ "query": "报销" })));
    assert_eq!(data["total"], 1);
    assert!(data["hits"][0]["relativePath"].is_string());
    // tag 操作符
    let data = data_of(&call(&ctx, "search_knowledge", json!({ "query": "tag:生活" })));
    assert_eq!(data["total"], 1);
    // 空值标志 → 空候选集
    let data = data_of(&call(&ctx, "search_knowledge", json!({ "query": "tag:" })));
    assert_eq!(data["total"], 0);
    // 空 query → 必填闸
    let result = call(&ctx, "search_knowledge", json!({ "query": "" }));
    assert!(is_error(&result));
    assert!(text_of(&result).contains("query 不能为空"));
}

#[test]
fn get_note_往返与siyuan_null() {
    let t = TempVault::new("getnote");
    let ctx = make_ctx(&t, true);
    let id = save(&ctx, "标题甲", "正文乙", &["标签丙"]);
    let data = data_of(&call(&ctx, "get_note", json!({ "id": id })));
    assert_eq!(data["title"], "标题甲");
    assert_eq!(data["body"], "正文乙");
    assert_eq!(data["tags"], json!(["标签丙"]));
    assert!(data["siyuan"].is_null(), "同步读取器未装配恒 null");
    assert!(data["relativePath"].is_string());
    // 不存在 → NotFound 中文
    let result = call(&ctx, "get_note", json!({ "id": "00000000-0000-0000-0000-000000000000" }));
    assert!(is_error(&result));
    assert!(text_of(&result).contains("笔记不存在"));
}

#[test]
fn 写权限闸_拒绝文案逐字() {
    let t = TempVault::new("gate");
    let ctx = make_ctx(&t, false);
    let result = call(&ctx, "save_note", json!({ "title": "甲" }));
    assert!(is_error(&result));
    assert_eq!(
        text_of(&result),
        "写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。"
    );
    // 只读工具不受影响
    let data = data_of(&call(&ctx, "list_notes", json!({})));
    assert_eq!(data["total"], 0);
}

#[test]
fn save_update_历史快照链() {
    let t = TempVault::new("history");
    let ctx = make_ctx(&t, true);
    let id = save(&ctx, "标题甲", "初版正文", &[]);
    // 正文变更 → Auto 快照（前态内容）
    call(&ctx, "update_note", json!({ "id": id, "content": "二版正文" }));
    let entries = ctx.history.list(&id).unwrap();
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].source, "auto");
    // 纯元数据变更（body 未变）→ 去重规则①跳过零快照
    call(&ctx, "update_note", json!({ "id": id, "title": "标题乙" }));
    assert_eq!(ctx.history.list(&id).unwrap().len(), 1);
    // 至少一个字段闸
    let result = call(&ctx, "update_note", json!({ "id": id }));
    assert!(is_error(&result));
    assert!(text_of(&result).contains("至少需要提供一个可更新字段"));
}

#[test]
fn 删除还原链() {
    let t = TempVault::new("trash");
    let ctx = make_ctx(&t, true);
    let id = save(&ctx, "待删笔记", "正文", &[]);
    let data = data_of(&call(&ctx, "delete_note", json!({ "id": id })));
    assert_eq!(data["deleted"], id);
    let data = data_of(&call(&ctx, "list_trash", json!({})));
    assert_eq!(data["total"], 1);
    let data = data_of(&call(&ctx, "restore_note", json!({ "id": id })));
    assert_eq!(data["id"], id);
    let data = data_of(&call(&ctx, "list_notes", json!({})));
    assert_eq!(data["total"], 1);
}

#[test]
fn rename_tag_治理结果camelcase() {
    let t = TempVault::new("rename");
    let ctx = make_ctx(&t, true);
    save(&ctx, "甲", "一", &["工作"]);
    save(&ctx, "乙", "二", &["工作", "生活"]);
    let data = data_of(&call(&ctx, "rename_tag", json!({ "from": "工作", "to": "职场" })));
    // camelCase 键形态（Electron TagGovernResult 对齐）
    assert_eq!(data["successCount"], 2);
    assert_eq!(data["failCount"], 0);
    let data = data_of(&call(&ctx, "list_tags", json!({})));
    let tags: Vec<&str> = data["tags"].as_array().unwrap().iter().map(|t| t["tag"].as_str().unwrap()).collect();
    assert!(tags.contains(&"职场"));
    assert!(!tags.contains(&"工作"));
}

#[test]
fn list_due_cards_今日队列() {
    let t = TempVault::new("srs");
    let ctx = make_ctx(&t, true);
    save(&ctx, "闪卡笔记", "前言\n```srs\n问题一\n---\n答案一\n```\n", &[]);
    let data = data_of(&call(&ctx, "list_due_cards", json!({})));
    assert_eq!(data["total"], 1);
    assert_eq!(data["due"][0]["noteTitle"], "闪卡笔记");
    assert_eq!(data["due"][0]["questionExcerpt"], "问题一");
    assert!(data["due"][0]["cardId"].is_string());
    assert!(data["generatedAt"].is_string());
}

#[test]
fn get_vault_stats_计数形状() {
    let t = TempVault::new("stats");
    let ctx = make_ctx(&t, true);
    save(&ctx, "甲", "一", &["标签"]);
    save(&ctx, "乙", "二", &[]);
    let data = data_of(&call(&ctx, "get_vault_stats", json!({})));
    assert_eq!(data["noteCount"], 2);
    assert_eq!(data["trashCount"], 0);
    assert_eq!(data["tagCount"], 1);
    assert_eq!(data["byType"]["note"], 2);
    assert_eq!(data["byType"]["link"], 0);
    assert!(data["media"]["total"].is_number());
    assert!(data.get("storage").is_none(), "includeStorage 缺省关闭");
    let data = data_of(&call(&ctx, "get_vault_stats", json!({ "includeStorage": true })));
    assert!(data["storage"]["totalBytes"].is_number());
}

#[test]
fn random_note_空池文案() {
    let t = TempVault::new("random");
    let ctx = make_ctx(&t, true);
    let result = call(&ctx, "random_note", json!({}));
    assert!(is_error(&result));
    assert_eq!(text_of(&result), "暂无可回顾的笔记");
    save(&ctx, "甲", "一", &[]);
    let data = data_of(&call(&ctx, "random_note", json!({})));
    assert_eq!(data["meta"]["title"], "甲");
}

#[test]
fn get_related_与_summaries_与_todos() {
    let t = TempVault::new("related");
    let ctx = make_ctx(&t, true);
    let a = save(&ctx, "共同主题", "- [ ] 买牛奶\n常见词内容", &["工作"]);
    let b = save(&ctx, "相关篇", "参见 [[共同主题]] 的说明", &["工作"]);
    save(&ctx, "孤立篇", "无关内容", &["生活"]);
    // get_related：b 与 a 共链共标签
    let data = data_of(&call(&ctx, "get_related", json!({ "id": b })));
    assert!(data["total"].as_u64().unwrap() >= 1);
    assert!(data["builtAt"].is_string());
    assert_eq!(data["items"][0]["id"], a);
    // get_summaries：手动优先 + 降级条目
    let data = data_of(&call(&ctx, "get_summaries", json!({ "noteIds": [a, b] })));
    assert_eq!(data["total"], 2);
    // get_backlinks：a 被 b 引用
    let data = data_of(&call(&ctx, "get_backlinks", json!({ "id": a })));
    assert_eq!(data["total"], 1);
    assert_eq!(data["backlinks"][0]["noteId"], b);
    // get_forwardlinks：b → a
    let data = data_of(&call(&ctx, "get_forwardlinks", json!({ "id": b })));
    assert_eq!(data["total"], 1);
    assert_eq!(data["links"][0]["targetId"], a);
    // list_todos：默认仅未完成
    let data = data_of(&call(&ctx, "list_todos", json!({})));
    assert_eq!(data["total"], 1);
    assert_eq!(data["todos"][0]["text"], "买牛奶");
}

#[test]
fn update_note_外部变更后仍可更新() {
    let t = TempVault::new("conflict");
    let ctx = make_ctx(&t, true);
    let id = save(&ctx, "甲", "一", &[]);
    // 直接改文件制造外部变更（MCP 读-改-写窗口内基准 = 刚读 mtime，不冲突）；
    // 真乐观锁冲突面由 NoteService 单测承载（桌面双开场景）
    let note_abs = std::path::Path::new(&t.root).join("notes").join(format!("{id}.md"));
    let raw = std::fs::read_to_string(&note_abs).unwrap();
    std::fs::write(&note_abs, format!("{raw}\n外部追加")).unwrap();
    let result = call(&ctx, "update_note", json!({ "id": id, "title": "乙" }));
    assert!(!is_error(&result), "{}", text_of(&result));
}

#[test]
fn 批处理数组与通知混合() {
    let t = TempVault::new("batch");
    let ctx = make_ctx(&t, true);
    save(&ctx, "甲", "一", &[]);
    // stdio 层批处理在 main.rs run_stdio 承载；handle_message 单条语义此钉：
    let msg = json!({"jsonrpc": "2.0", "id": 2, "method": "ping"});
    let resp = handle_message(&ctx, &msg).unwrap();
    assert_eq!(resp["result"], json!({}));
    assert_eq!(resp["id"], 2);
}

#[test]
fn list_notes_类型与标签过滤() {
    let t = TempVault::new("filter");
    let ctx = make_ctx(&t, true);
    // link 类型笔记
    let note = Note {
        meta: FrontMatter {
            id: uuid::Uuid::new_v4().to_string(),
            note_type: NoteType::Link,
            title: "链接收藏".into(),
            tags: vec!["收藏".into()],
            url: Some("https://example.com".into()),
            summary: None,
            favicon: None,
            created_at: "2027-01-01T00:00:00.000Z".into(),
            updated_at: "2027-01-01T00:00:00.000Z".into(),
            custom: None,
        },
        body: String::new(),
        relative_path: String::new(),
        absolute_path: None,
        encrypted: None,
    };
    ctx.notes.create(&note, &WriteOptions::default()).unwrap();
    save(&ctx, "普通笔记", "一", &[]);
    let data = data_of(&call(&ctx, "list_notes", json!({ "type": "link" })));
    assert_eq!(data["total"], 1);
    assert_eq!(data["notes"][0]["url"], "https://example.com");
    let data = data_of(&call(&ctx, "list_notes", json!({ "tag": "收藏" })));
    assert_eq!(data["total"], 1);
    let data = data_of(&call(&ctx, "list_notes", json!({ "limit": 1 })));
    assert_eq!(data["total"], 2, "total 为截断前口径");
    assert_eq!(data["notes"].as_array().unwrap().len(), 1);
}