//! 思源同步引擎集成测试（批 6c-iii）：假思源（127.0.0.1 纯内存 HTTP）+ 真实 SiyuanClient
//! + 真实本地服务装配；移植 Electron 版 siyuan-sync-engine.test.ts 用例子集
//! （设计 1.16 用例 + S1–S11 各 ≥1 + P0 验收）。绝不连接真实思源实例。
//!
//! 登记偏差（对照 TS 版测试设施）：
//! 1. 故障注入增加 stmt_contains 过滤（TS 版仅按路径前缀匹配）——精确命中指定 SQL 语句。
//! 2. 引擎侧 save 全部同步（? 上抛），无 TS 版 fire-and-forget 延迟写 → 无需 drainSaves
//!    （C72 并行抖动问题在 Rust 版不存在）。
//! 3. 记录种子/断言经记录文件 JSON（.kbmeta/siyuan-sync.json）：引擎持有 store 实例，
//!    TS 版用 Proxy 缝共享；引擎 scan() 每次全量 load()，文件改动下次预检即生效。
//! 4. 时区探测行的 now_utc 为 JSON 数字（Rust client 以 as_f64 解析；TS 版为文本）。

use std::collections::BTreeMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use chrono::DateTime;
use regex::Regex;
use serde_json::{json, Value};

use kb_core::media_service::MediaService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::siyuan::client::SiyuanClient;
use kb_core::siyuan::engine::{
    ConfirmDecision, EngineDeps, SiyuanSyncEngine, SyncEngineDecision, SyncEngineOptions, SyncProgress,
    SyncRunSnapshot,
};
use kb_core::siyuan::planner::{ConflictChoice, SyncConfirmReason};
use kb_core::siyuan::store::{
    SyncItemFlags, SyncItemRecord, SyncItemState, SyncOrigin, SiyuanSyncRecord, SiyuanSyncStore,
    TombstoneKind,
};
use kb_core::siyuan::{
    SyncDirection, SyncMode, SyncRunState, SiyuanThresholds, ATTR_NOTE_ID, ATTR_SYNCED_HASH,
    ATTR_VAULT_ID, DOC_ID_PATTERN,
};
use kb_core::types::{FrontMatter, Note, NoteType};
use kb_core::vault::{MediaLayout, VaultService};

// ---- 固定夹具（与 TS 版一致）----

/// 笔记本 ID 也必须是思源形态（14 位戳-7 位小写字母数字）：pull 快照按 box 拼 SQL，形态不合法会被拒绝
const NB1_ID: &str = "20240101000000-boxone1";
const NB2_ID: &str = "20240101000001-boxtwo2";
const NB_CLOSED_ID: &str = "20240101000002-boxcls3";
/// 测试用固定地址指纹（守卫 endpointMatches 的输入）
const TEST_FP: &str = "fp-under-test";
/// 假思源时区固定为东八区，P0-17 的时间戳换算按此时区断言
const TZ_OFFSET: i64 = 480;
/// touch_doc 模拟思源侧改动时显式指定的 updated（14 位戳）：避免与创建轮同秒撞戳
const TOUCHED_STAMP: &str = "20250102030405";
const FAKE_TOKEN: &str = "fake-token";
const READONLY_MSG: &str = "只读模式下不支持该操作";
/// 内核 search.limit 默认值（无自带 LIMIT 的语句按此截断）
const KERNEL_SEARCH_LIMIT: usize = 64;

// ---- 假思源内存模型 ----

#[derive(Clone, serde::Serialize)]
struct FakeNotebook {
    id: String,
    name: String,
    icon: String,
    closed: bool,
    encrypted: bool,
    unlocked: bool,
}

#[derive(Clone)]
struct FakeDoc {
    id: String,
    notebook: String,
    parent_id: Option<String>,
    hpath: String,
    title: String,
    content: String,
    /// 14 位本地时间戳（思源时间形态）
    updated: String,
    /// 块属性（custom-kb-* 与 tags）
    attrs: BTreeMap<String, String>,
    /// 子块类型清单（P0-14 降级检测仿真用）
    block_types: Vec<String>,
}

#[derive(Clone)]
struct FakeRefRow {
    block_id: String,
    root_id: String,
    def_block_id: String,
    def_block_root_id: String,
}

#[derive(Clone)]
#[allow(dead_code)] // at：假思源历史时间戳（构造即写，测试只按 doc/op 过滤）
struct FakeHistoryEntry {
    id: String,
    doc_id: String,
    op: String,
    at: String,
}

#[derive(Clone)]
#[allow(dead_code)] // Status/Delay：故障注入扩展位（本批用例只用 Disconnect/ApiError）
enum FakeFaultAction {
    /// 直接返回指定 HTTP 状态码
    Status(u16),
    /// 延迟响应（睡后仍按正常流程处理）
    Delay(u64),
    /// 直接断开连接（测「无法连接」分类）
    Disconnect,
    /// HTTP 200 但信封 code!=0
    ApiError(i64, Option<String>),
}

#[derive(Clone)]
struct FakeFault {
    /// 只对以该前缀开头的路径生效；省略 = 所有路径
    path: Option<String>,
    /// 只对请求体含该片段的请求生效（登记偏差 1；省略 = 不滤）
    stmt_contains: Option<String>,
    /// 作用于第 n 个匹配请求（从 1 计数）；默认 1 = 下一个匹配请求
    call_index: usize,
    action: FakeFaultAction,
}

struct FakeState {
    token: String,
    version: String,
    readonly: bool,
    tz_offset: i64,
    notebooks: Vec<FakeNotebook>,
    docs: BTreeMap<String, FakeDoc>,
    ref_rows: Vec<FakeRefRow>,
    history: Vec<FakeHistoryEntry>,
    assets: BTreeMap<String, Vec<u8>>,
    faults: Vec<FakeFault>,
    /// 请求计数（故障 call_index 与零写入断言用）；键 = 路径 + stmt 过滤片段
    counters: BTreeMap<String, usize>,
    /// 记录全部 SQL 语句（RecordingClient 等价物：预检查询范围断言用）
    sql_calls: Vec<String>,
    /// 注册语句片段 → 返回行集（分页/截断语义测试用）；按注册顺序首个匹配生效
    query_rows: Vec<(String, Vec<Value>)>,
}

pub struct FakeSiyuan {
    state: Arc<Mutex<FakeState>>,
    shutdown: Arc<AtomicBool>,
    base_url: String,
}

impl Drop for FakeSiyuan {
    fn drop(&mut self) {
        self.shutdown.store(true, Ordering::Relaxed);
    }
}

fn now_utc_sec() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64
}

fn stamp_fmt(secs: i64, fmt: &str) -> String {
    DateTime::from_timestamp(secs, 0).expect("valid timestamp").naive_utc().format(fmt).to_string()
}

/// 生成 14 位时间戳-7 位随机的思源形态 ID
fn gen_fake_id() -> String {
    let ts = stamp_fmt(now_utc_sec(), "%Y%m%d%H%M%S");
    use rand::Rng;
    let chars: Vec<char> = "0123456789abcdefghijklmnopqrstuvwxyz".chars().collect();
    let mut rng = rand::thread_rng();
    let rand: String = (0..7).map(|_| chars[rng.gen_range(0..chars.len())]).collect();
    format!("{ts}-{rand}")
}

// ---- HTTP 底座（单线程 accept 循环，非阻塞轮询 + 短睡；Connection: close）----

enum Resp {
    Bytes(u16, Vec<u8>),
    Disconnect,
}

struct ReqHeaders {
    authorization: String,
    content_type: String,
}

fn ok_json(data: Value) -> Vec<u8> {
    serde_json::to_vec(&json!({ "code": 0, "msg": "", "data": data })).unwrap()
}

fn err_json(msg: &str, data: Value) -> Vec<u8> {
    serde_json::to_vec(&json!({ "code": -1, "msg": msg, "data": data })).unwrap()
}

fn spawn_fake(state: Arc<Mutex<FakeState>>) -> (String, Arc<AtomicBool>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let shutdown = Arc::new(AtomicBool::new(false));
    let sd = shutdown.clone();
    std::thread::spawn(move || {
        listener.set_nonblocking(true).unwrap();
        while !sd.load(Ordering::Relaxed) {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    // Windows 下 accept 出的套接字可能继承非阻塞模式：读请求未齐时
                    // read_line/read_exact 立即返回 WSAEWOULDBLOCK(10035) → 连接被弃 →
                    // 客户端「无法连接」。强制阻塞模式，读满请求再响应。
                    let _ = stream.set_nonblocking(false);
                    let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| handle_conn(&mut stream, &state)));
                    match r {
                        Ok(Ok(())) => {}
                        Ok(Err(e)) => eprintln!("[fake] handle_conn error: {e:?}"),
                        Err(_) => eprintln!("[fake] handle_conn PANIC"),
                    }
                }
                Err(_) => std::thread::sleep(Duration::from_millis(5)),
            }
        }
    });
    (format!("http://127.0.0.1:{port}"), shutdown)
}

fn handle_conn(stream: &mut TcpStream, state: &Arc<Mutex<FakeState>>) -> std::io::Result<()> {
    let conn = stream.try_clone()?;
    let _ = conn.set_nonblocking(false);
    let mut reader = BufReader::new(conn);
    let mut line = String::new();
    if reader.read_line(&mut line)? == 0 {
        eprintln!("[fake] EOF before request line");
        return Ok(());
    }
    let mut parts = line.split_whitespace();
    let _method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("").to_string();
    let mut content_length = 0usize;
    let mut headers = ReqHeaders { authorization: String::new(), content_type: String::new() };
    loop {
        let mut h = String::new();
        if reader.read_line(&mut h)? == 0 {
            break;
        }
        let h = h.trim_end().to_string();
        if h.is_empty() {
            break;
        }
        if let Some((k, v)) = h.split_once(':') {
            let k = k.trim().to_ascii_lowercase();
            let v = v.trim().to_string();
            match k.as_str() {
                "content-length" => content_length = v.parse().unwrap_or(0),
                "authorization" => headers.authorization = v,
                "content-type" => headers.content_type = v,
                _ => {}
            }
        }
    }
    let mut body = vec![0u8; content_length];
    if content_length > 0 {
        reader.read_exact(&mut body)?;
    }
    let resp = {
        let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| dispatch(&mut st, &path, &headers, body))) {
            Ok(r) => r,
            Err(_) => {
                eprintln!("[fake] dispatch PANIC on path={path}");
                Resp::Bytes(500, Vec::new())
            }
        }
    };
    match resp {
        Resp::Disconnect => Ok(()),
        Resp::Bytes(status, resp_body) => {
            let head = format!(
                "HTTP/1.1 {} X\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                status,
                resp_body.len()
            );
            stream.write_all(head.as_bytes())?;
            stream.write_all(&resp_body)?;
            stream.flush()?;
            Ok(())
        }
    }
}// ---- FakeSiyuan 测试夹具 API ----

#[allow(dead_code)] // now_stamp/list_docs/sql_calls/set_query_rows：夹具扩展位（部分用例未消费）
impl FakeSiyuan {
    fn new(
        notebooks: Vec<FakeNotebook>,
        readonly: bool,
        tz_offset: i64,
        version: &str,
        token: &str,
    ) -> Self {
        let state = Arc::new(Mutex::new(FakeState {
            token: token.to_string(),
            version: version.to_string(),
            readonly,
            tz_offset,
            notebooks,
            docs: BTreeMap::new(),
            ref_rows: Vec::new(),
            history: Vec::new(),
            assets: BTreeMap::new(),
            faults: Vec::new(),
            counters: BTreeMap::new(),
            sql_calls: Vec::new(),
            query_rows: Vec::new(),
        }));
        let (base_url, shutdown) = spawn_fake(state.clone());
        Self { state, shutdown, base_url }
    }

    fn base_url(&self) -> &str {
        &self.base_url
    }

    /// 14 位本地时间戳（按假思源时区）
    fn now_stamp(&self) -> String {
        let st = self.state.lock().unwrap();
        stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S")
    }

    /// 预置一篇文档（模拟思源侧已有内容）；updated 省略时取当前时间
    #[allow(clippy::too_many_arguments)]
    fn seed_doc(
        &self,
        id: Option<&str>,
        notebook: &str,
        parent_id: Option<&str>,
        title: &str,
        content: &str,
        updated: Option<&str>,
        attrs: BTreeMap<String, String>,
        block_types: Vec<&str>,
    ) -> FakeDoc {
        let mut st = self.state.lock().unwrap();
        let id = id.map(str::to_string).unwrap_or_else(gen_fake_id);
        let updated = updated.map(str::to_string).unwrap_or_else(|| {
            stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S")
        });
        let doc = FakeDoc {
            id: id.clone(),
            notebook: notebook.to_string(),
            parent_id: parent_id.map(str::to_string),
            hpath: format!("/{title}"),
            title: title.to_string(),
            content: content.to_string(),
            updated,
            attrs,
            block_types: block_types.into_iter().map(str::to_string).collect(),
        };
        st.docs.insert(id.clone(), doc.clone());
        doc
    }

    /// 模拟思源侧改动：改标题/移动笔记本/改正文/改子块类型清单；updated 缺省刷新
    fn touch_doc(&self, id: &str, title: Option<&str>, notebook: Option<&str>, content: Option<&str>, updated: Option<&str>, block_types: Option<Vec<&str>>) {
        let mut st = self.state.lock().unwrap();
        let default_updated = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        let Some(doc) = st.docs.get_mut(id) else { return };
        if let Some(t) = title {
            doc.title = t.to_string();
        }
        if let Some(nb) = notebook {
            doc.notebook = nb.to_string();
        }
        if let Some(c) = content {
            doc.content = c.to_string();
        }
        if let Some(bt) = block_types {
            doc.block_types = bt.into_iter().map(str::to_string).collect();
        }
        doc.updated = updated.map(str::to_string).unwrap_or(default_updated);
    }

    /// 模拟思源侧删除文档（级联子文档），并写入删除历史
    fn remove_doc_on_siyuan_side(&self, id: &str) {
        let mut st = self.state.lock().unwrap();
        let Some(_) = st.docs.get(id) else { return };
        let targets: Vec<String> = {
            let mut v = vec![id.to_string()];
            v.extend(st.docs.values().filter(|d| d.parent_id.as_deref() == Some(id)).map(|d| d.id.clone()));
            v
        };
        for t in &targets {
            st.docs.remove(t);
            let at = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
            st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: t.clone(), op: "delete".into(), at });
        }
    }

    fn seed_ref(&self, row: FakeRefRow) {
        self.state.lock().unwrap().ref_rows.push(row);
    }

    fn seed_asset(&self, remote_path: &str, data: Vec<u8>) {
        self.state.lock().unwrap().assets.insert(remote_path.to_string(), data);
    }

    fn get_doc(&self, id: &str) -> Option<FakeDoc> {
        self.state.lock().unwrap().docs.get(id).cloned()
    }

    fn list_docs(&self) -> Vec<FakeDoc> {
        self.state.lock().unwrap().docs.values().cloned().collect()
    }

    fn get_history(&self, doc_id: Option<&str>, op: Option<&str>) -> Vec<FakeHistoryEntry> {
        self.state.lock().unwrap().history.iter()
            .filter(|h| doc_id.is_none_or(|d| h.doc_id == d))
            .filter(|h| op.is_none_or(|o| h.op == o))
            .cloned()
            .collect()
    }

    fn get_asset(&self, remote_path: &str) -> Option<Vec<u8>> {
        self.state.lock().unwrap().assets.get(remote_path).cloned()
    }

    /// 某路径的请求次数（零写入断言用）
    fn get_call_count(&self, path: &str) -> usize {
        let st = self.state.lock().unwrap();
        st.counters.iter()
            .filter(|(k, _)| k.starts_with(path))
            .map(|(_, v)| *v)
            .sum()
    }

    /// 记录的全部 SQL 语句（查询范围断言用）
    fn sql_calls(&self) -> Vec<String> {
        self.state.lock().unwrap().sql_calls.clone()
    }

    fn add_fault(&self, fault: FakeFault) {
        self.state.lock().unwrap().faults.push(fault);
    }

    fn set_query_rows(&self, pattern: &str, rows: Vec<Value>) {
        self.state.lock().unwrap().query_rows.push((pattern.to_string(), rows));
    }
}

// ---- 故障注入 ----

impl FakeState {
    /// 取故障：按路径前缀 + stmt 片段匹配 + 请求序号（call_index 从 1 计数），命中即消费
    fn take_fault(&mut self, path: &str, body_str: &str) -> Option<FakeFaultAction> {
        let key = {
            // 计数键 = 路径 + stmt 过滤片段：带 stmt 过滤的故障只数命中该片段的请求
            let frag = self.faults.iter()
                .find(|f| f.path.as_ref().map_or(true, |p| path.starts_with(p.as_str())) && f.stmt_contains.is_some())
                .and_then(|f| f.stmt_contains.clone());
            match frag {
                Some(f) if body_str.contains(&f) => format!("{path}|{f}"),
                _ => path.to_string(),
            }
        };
        let seen = (self.counters.get(&key).copied().unwrap_or(0)) + 1;
        self.counters.insert(key, seen);
        for i in 0..self.faults.len() {
            let f = &self.faults[i];
            if let Some(p) = &f.path {
                if !path.starts_with(p.as_str()) {
                    continue;
                }
            }
            if let Some(frag) = &f.stmt_contains {
                if !body_str.contains(frag.as_str()) {
                    continue;
                }
            }
            if seen == f.call_index.max(1) {
                let fault = self.faults.remove(i);
                return Some(fault.action);
            }
        }
        None
    }
}

// ---- SQL 仿真（引擎语句模板 → 内存库行集；语句形态与 tpl 模块一一对应）----

fn extract_in_list(stmt: &str, keyword: &str) -> Option<Vec<String>> {
    let re = Regex::new(&format!(r"(?i){keyword}\s+IN\s*\(([^)]*)\)")).unwrap();
    let m = re.captures(stmt)?;
    let inner = &m[1];
    let vals: Vec<String> = Regex::new(r"'([^']*)'").unwrap().captures_iter(inner).map(|c| c[1].to_string()).collect();
    Some(vals)
}

fn extract_offset(stmt: &str) -> usize {
    Regex::new(r"(?i)\bOFFSET\s+(\d+)").unwrap().captures(stmt)
        .map(|c| c[1].parse().unwrap_or(0))
        .unwrap_or(0)
}

fn doc_row(doc: &FakeDoc) -> Value {
    json!({
        "id": doc.id,
        "updated": doc.updated,
        "title": doc.title,
        "box": doc.notebook,
        "hpath": doc.hpath,
        "parent_id": doc.parent_id,
    })
}

/// 引擎 SQL 模板仿真：按语句形态识别并投影内存库；null = 非已知模板（交注册表/空结果）。
/// 已知模板一律自带 LIMIT：按 limit:0 / truncated:false 返回（内核语义）。
fn sim_sql(st: &FakeState, stmt: &str) -> Option<Vec<Value>> {
    // ① 无法完整转换的块类型计数（FakeDoc.block_types 仿真）
    let re_lossy = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+cnt\s+FROM\s+blocks\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+type\s+IN\s*\(([^)]+)\)\s+GROUP\s+BY\s+type").unwrap();
    if let Some(c) = re_lossy.captures(stmt) {
        let root_id = &c[1];
        let wanted: Vec<String> = Regex::new(r"'([^']*)'").unwrap().captures_iter(&c[2]).map(|m| m[1].to_string()).collect();
        let doc = st.docs.get(root_id);
        let mut counts: BTreeMap<String, usize> = BTreeMap::new();
        if let Some(doc) = doc {
            for t in &doc.block_types {
                if wanted.iter().any(|w| w == t) {
                    *counts.entry(t.clone()).or_insert(0) += 1;
                }
            }
        }
        return Some(counts.into_iter().map(|(t, n)| json!({ "block_type": t, "cnt": n })).collect());
    }
    // ② 指向文档外的块引用计数
    let re_out = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+outbound_ref_count\s+FROM\s+refs\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+def_block_root_id\s*<>\s*'([^']+)'").unwrap();
    if let Some(c) = re_out.captures(stmt) {
        let doc_id = &c[1];
        let n = st.ref_rows.iter().filter(|r| r.root_id == *doc_id && r.def_block_root_id != *doc_id).count();
        return Some(vec![json!({ "outbound_ref_count": n })]);
    }
    // ③ 闪卡属性计数（文档属性行仿真：命中记 1 处）
    let re_riff = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+riff_deck_count\s+FROM\s+attributes\s+WHERE\s+name\s*=\s*'([^']+)'\s+AND\s+root_id\s*=\s*'([^']+)'").unwrap();
    if let Some(c) = re_riff.captures(stmt) {
        let n = st.docs.get(&c[2]).map(|d| d.attrs.contains_key(&c[1].to_string())).unwrap_or(false);
        return Some(vec![json!({ "riff_deck_count": if n { 1 } else { 0 } })]);
    }
    // ④ 子文档计数（删除护栏）
    let re_child = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+child_count\s+FROM\s+blocks\s+WHERE\s+parent_id\s*=\s*'([^']+)'").unwrap();
    if let Some(c) = re_child.captures(stmt) {
        let n = st.docs.values().filter(|d| d.parent_id.as_deref() == Some(&c[1])).count();
        return Some(vec![json!({ "child_count": n })]);
    }
    // ⑤ refs 引用聚合（S11 inbound-refs；过滤口径与内核一致：排除自引用与同文档自引）
    if let Some(ref_ids) = extract_in_list(stmt, "def_block_root_id") {
        if Regex::new(r"(?i)FROM\s+refs").unwrap().is_match(stmt) {
            let id_set: Vec<String> = ref_ids.clone();
            let mut counts: BTreeMap<String, std::collections::HashSet<String>> = BTreeMap::new();
            for row in &st.ref_rows {
                if !id_set.contains(&row.def_block_root_id) {
                    continue;
                }
                if row.def_block_id == row.def_block_root_id {
                    continue;
                }
                if row.root_id == row.def_block_root_id {
                    continue;
                }
                counts.entry(row.def_block_root_id.clone()).or_default().insert(row.block_id.clone());
            }
            return Some(counts.into_iter()
                .map(|(doc_id, set)| json!({ "doc_id": doc_id, "ref_count": set.len() }))
                .collect());
        }
    }
    // ⑥ attributes 查询（重建认领 / 身份属性 / 按名取标记）
    if Regex::new(r"(?i)FROM\s+attributes").unwrap().is_match(stmt) {
        let name_match = Regex::new(r"(?i)name\s*=\s*'([^']+)'").unwrap().captures(stmt).map(|c| c[1].to_string());
        let block_ids = extract_in_list(stmt, "block_id");
        let mut rows: Vec<Value> = Vec::new();
        for doc in st.docs.values() {
            for (name, value) in &doc.attrs {
                if let Some(nm) = &name_match {
                    if name != nm {
                        continue;
                    }
                }
                if let Some(ids) = &block_ids {
                    if !ids.contains(&doc.id) {
                        continue;
                    }
                }
                rows.push(json!({ "block_id": doc.id, "name": name, "value": value }));
            }
        }
        rows.sort_by(|a, b| {
            let ka = (a["block_id"].as_str().unwrap_or(""), a["name"].as_str().unwrap_or(""));
            let kb = (b["block_id"].as_str().unwrap_or(""), b["name"].as_str().unwrap_or(""));
            ka.cmp(&kb)
        });
        let offset = extract_offset(stmt);
        return Some(rows.into_iter().skip(offset).collect());
    }
    // ⑦ 按文档 ID 取文档行（push 快照 / 删除前复查）
    if let Some(by_id) = extract_in_list(stmt, "id") {
        let is_blocks = Regex::new(r"(?i)FROM\s+blocks").unwrap().is_match(stmt);
        let is_doc_type = Regex::new(r"(?i)type\s*=\s*'d'").unwrap().is_match(stmt);
        if is_blocks && is_doc_type {
            let mut rows: Vec<Value> = by_id.iter()
                .filter_map(|id| st.docs.get(id))
                .map(doc_row)
                .collect();
            rows.sort_by(|a, b| a["id"].as_str().unwrap_or("").cmp(b["id"].as_str().unwrap_or("")));
            return Some(rows);
        }
    }
    // ⑧ 按笔记本取文档行（pull 全量清单，分页）
    if let Some(by_box) = extract_in_list(stmt, "box") {
        let is_blocks = Regex::new(r"(?i)FROM\s+blocks").unwrap().is_match(stmt);
        let is_doc_type = Regex::new(r"(?i)type\s*=\s*'d'").unwrap().is_match(stmt);
        if is_blocks && is_doc_type {
            let offset = extract_offset(stmt);
            let rows: Vec<Value> = st.docs.values()
                .filter(|d| by_box.contains(&d.notebook))
                .map(doc_row)
                .collect::<Vec<_>>()
                .into_iter()
                .skip(offset)
                .collect();
            // ⑦ 已按 id 排序（BTreeMap 遍历序），分页语义一致
            return Some(rows);
        }
    }
    None
}

// ---- 端点分发 ----

fn dispatch(st: &mut FakeState, path: &str, headers: &ReqHeaders, body: Vec<u8>) -> Resp {
    let body_str = String::from_utf8_lossy(&body).to_string();
    // 故障注入对所有接口生效（delay 睡后仍按正常流程处理）
    if let Some(fault) = st.take_fault(path, &body_str) {
        match fault {
            FakeFaultAction::Delay(ms) => std::thread::sleep(Duration::from_millis(ms)),
            FakeFaultAction::Disconnect => return Resp::Disconnect,
            FakeFaultAction::Status(status) => {
                return Resp::Bytes(status, serde_json::to_vec(&json!({ "code": status, "msg": "假思源故障注入", "data": Value::Null })).unwrap());
            }
            FakeFaultAction::ApiError(code, msg) => {
                return Resp::Bytes(200, serde_json::to_vec(&json!({ "code": code, "msg": msg.unwrap_or_default(), "data": Value::Null })).unwrap());
            }
        }
    }

    // version 为公开接口（无需 Token）
    if path == "/api/system/version" {
        let version = st.version.clone();
        return Resp::Bytes(200, ok_json(json!(version)));
    }

    // Token 校验：^(token|bearer)\s+(.+)$（大小写不敏感）
    let auth_ok = {
        let m = Regex::new(r"(?i)^(?:token|bearer)\s+(.+)$").unwrap().captures(headers.authorization.trim());
        m.map(|c| c[1].to_string())
    };
    if auth_ok.as_deref() != Some(st.token.as_str()) {
        return Resp::Bytes(401, serde_json::to_vec(&json!({ "code": 401, "msg": "Token 无效", "data": Value::Null })).unwrap());
    }

    // 资源上传是 multipart 二进制体，不能走 JSON 读取器
    if path == "/api/asset/upload" {
        return handle_upload_asset(st, &headers.content_type, &body);
    }

    let parsed: Value = serde_json::from_str(body_str.trim()).unwrap_or(json!({}));
    let body_obj = if parsed.is_object() { parsed } else { json!({}) };

    match path {
        "/api/notebook/lsNotebooks" => {
            Resp::Bytes(200, ok_json(json!({ "notebooks": st.notebooks, "boxDocEnabled": false })))
        }
        "/api/notebook/createNotebook" => {
            if st.readonly {
                return send_readonly();
            }
            let name = body_obj["name"].as_str().unwrap_or("").trim().to_string();
            if name.is_empty() {
                Resp::Bytes(200, err_json("笔记本名称不能为空", Value::Null))
            } else if name.chars().count() > 512 {
                Resp::Bytes(200, err_json("笔记本名称过长", Value::Null))
            } else if st.notebooks.iter().any(|nb| nb.name == name) {
                Resp::Bytes(200, err_json("已存在同名笔记本", Value::Null))
            } else {
                let nb = FakeNotebook { id: gen_fake_id(), name, icon: String::new(), closed: false, encrypted: false, unlocked: true };
                st.notebooks.push(nb.clone());
                Resp::Bytes(200, ok_json(json!({ "notebook": nb })))
            }
        }
        "/api/query/sql" => handle_sql(st, &body_obj),
        "/api/sqlite/flushTransaction" => {
            if st.readonly {
                return send_readonly();
            }
            Resp::Bytes(200, ok_json(Value::Null))
        }
        "/api/filetree/createDocByParent" => {
            if st.readonly {
                return send_readonly();
            }
            handle_create_doc(st, &body_obj)
        }
        "/api/block/updateBlock" => {
            if st.readonly {
                return send_readonly();
            }
            handle_update_block(st, &body_obj)
        }
        "/api/filetree/renameDocByID" => {
            if st.readonly {
                return send_readonly();
            }
            handle_rename_doc(st, &body_obj)
        }
        "/api/filetree/removeDocByID" => {
            if st.readonly {
                return send_readonly();
            }
            handle_remove_doc(st, &body_obj)
        }
        "/api/attr/setBlockAttrs" => {
            if st.readonly {
                return send_readonly();
            }
            handle_set_block_attrs(st, &body_obj)
        }
        "/api/attr/getBlockAttrs" => handle_get_block_attrs(st, &body_obj),
        "/api/export/exportMdContent" => handle_export_md(st, &body_obj),
        "/api/history/createDocHistory" => {
            if st.readonly {
                return send_readonly();
            }
            handle_create_doc_history(st, &body_obj)
        }
        "/api/history/searchHistory" => handle_search_history(st, &body_obj),
        "/api/file/getFile" => handle_get_file(st, &body_obj),
        _ => Resp::Bytes(404, serde_json::to_vec(&json!({ "code": 404, "msg": "not found", "data": Value::Null })).unwrap()),
    }
}

fn send_readonly() -> Resp {
    // 内核 CheckReadonly：HTTP 200 + code -1 + 只读提示
    Resp::Bytes(200, serde_json::to_vec(&json!({ "code": -1, "msg": READONLY_MSG, "data": { "closeTimeout": 5000 } })).unwrap())
}

fn handle_sql(st: &mut FakeState, body: &Value) -> Resp {
    if st.readonly {
        return send_readonly();
    }
    let stmt = body["stmt"].as_str().unwrap_or("").to_string();
    if stmt.trim().is_empty() {
        return Resp::Bytes(200, err_json("SQL 语句不能为空", Value::Null));
    }
    // readonly 模式只允许单条语句（内核 mode 校验，code -1）
    if body["mode"].as_str() == Some("readonly") {
        let stripped = stmt.trim_end_matches(';');
        if Regex::new(r";\s*\S").unwrap().is_match(stripped) {
            return Resp::Bytes(200, err_json("只读模式不支持多条语句", Value::Null));
        }
    }
    st.sql_calls.push(stmt.clone());
    // 时区探测语句仿真：now_utc 为数字（Rust client as_f64 解析）、now_local 为墙钟文本
    if stmt.contains("strftime") {
        let utc = now_utc_sec();
        let local = stamp_fmt(utc + st.tz_offset * 60, "%Y-%m-%d %H:%M:%S");
        return Resp::Bytes(200, ok_json(json!([{ "now_utc": utc, "now_local": local }])));
    }
    // 引擎语句模板仿真优先；未命中再走注册表
    let rows = match sim_sql(st, &stmt) {
        Some(rows) => rows,
        None => {
            let mut rows: Vec<Value> = Vec::new();
            for (pattern, set) in &st.query_rows {
                if stmt.contains(pattern.as_str()) {
                    rows = set.clone();
                    break;
                }
            }
            rows
        }
    };
    // 内核截断语义：自带 LIMIT 不截断（limit:0）；无 LIMIT 按 search.limit=64 截断
    if Regex::new(r"(?i)\bLIMIT\b").unwrap().is_match(&stmt) {
        Resp::Bytes(200, sql_env(rows, 0, false))
    } else {
        let truncated = rows.len() > KERNEL_SEARCH_LIMIT;
        let rows = rows.into_iter().take(KERNEL_SEARCH_LIMIT).collect();
        Resp::Bytes(200, sql_env(rows, KERNEL_SEARCH_LIMIT as u64, truncated))
    }
}

fn sql_env(rows: Vec<Value>, limit: u64, truncated: bool) -> Vec<u8> {
    serde_json::to_vec(&json!({ "code": 0, "msg": "", "data": rows, "limit": limit, "truncated": truncated })).unwrap()
}// ---- 端点实现（移植 fake-siyuan-server.ts T03 段）----

use kb_core::note_service::NoteWithMtime;
use kb_core::siyuan::engine::{map_error_message, stamp_to_iso};

fn find_bytes(hay: &[u8], needle: &[u8], from: usize) -> Option<usize> {
    if needle.is_empty() || from + needle.len() > hay.len() {
        return None;
    }
    (from..=hay.len() - needle.len()).find(|&i| &hay[i..i + needle.len()] == needle)
}

/// 资源上传：解析 multipart（字段 file[]），按 assets/<日期>/<名> 落内存库（无开头斜杠，内核形态）
fn handle_upload_asset(st: &mut FakeState, content_type: &str, body: &[u8]) -> Resp {
    if st.readonly {
        return send_readonly();
    }
    let empty = || {
        Resp::Bytes(
            200,
            ok_json(json!({
                "succFiles": null,
                "failedFiles": [{ "index": 0, "name": "", "error": "empty" }],
                "errFiles": null,
                "succMap": null
            })),
        )
    };
    let Some(c) = Regex::new(r"boundary=([^;]+)").unwrap().captures(content_type) else {
        return empty();
    };
    if body.is_empty() {
        return empty();
    }
    let marker = format!("--{}", c[1].trim().trim_matches('"')).into_bytes();
    // part 切分：两个 `--boundary` 标记之间；part 体以 \r\n 起、头体以 \r\n\r\n 分界、尾部 \r\n 属分隔符
    let mut parts: Vec<(String, Vec<u8>)> = Vec::new();
    let mut start = find_bytes(body, &marker, 0);
    while let Some(s) = start {
        let part_start = s + marker.len();
        let Some(next) = find_bytes(body, &marker, part_start) else { break };
        let chunk = &body[part_start..next];
        if let Some(header_end) = find_bytes(chunk, b"\r\n\r\n", 0) {
            let headers = String::from_utf8_lossy(&chunk[..header_end]).to_string();
            let body_start = header_end + 4;
            if chunk.len() > body_start + 2 {
                if let Some(m) = Regex::new(r#"filename="([^"]*)""#).unwrap().captures(&headers) {
                    parts.push((m[1].to_string(), chunk[body_start..chunk.len() - 2].to_vec()));
                }
            }
        }
        start = find_bytes(body, &marker, next);
    }
    if parts.is_empty() {
        return empty();
    }
    let day = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d");
    let succ: Vec<Value> = parts
        .iter()
        .enumerate()
        .map(|(i, (name, data))| {
            let path = format!("assets/{day}/{name}");
            st.assets.insert(path.clone(), data.clone());
            json!({ "index": i, "name": name, "path": path, "size": data.len() })
        })
        .collect();
    Resp::Bytes(
        200,
        ok_json(json!({ "succFiles": succ, "failedFiles": null, "errFiles": null, "succMap": null })),
    )
}

fn handle_create_doc(st: &mut FakeState, body: &Value) -> Resp {
    let notebook = body["notebook"].as_str().unwrap_or("").to_string();
    let id = body["id"].as_str().unwrap_or("").to_string();
    let title_raw = &body["title"];
    let title = match title_raw.as_str() {
        Some(s) => s.to_string(),
        None => title_raw.get("text").and_then(|v| v.as_str()).unwrap_or("").to_string(),
    };
    let markdown = body["markdown"].as_str().unwrap_or("").to_string();
    let parent_id = body["parentID"].as_str().map(str::to_string);
    if !st.notebooks.iter().any(|n| n.id == notebook && !n.closed) {
        return Resp::Bytes(200, err_json("笔记本不存在或已关闭", Value::Null));
    }
    if !Regex::new(DOC_ID_PATTERN).unwrap().is_match(&id) {
        return Resp::Bytes(200, err_json("文档 ID 不合法", Value::Null));
    }
    if st.docs.contains_key(&id) {
        // 幂等续跑契约（1.8）：reason/commitState 供引擎判定「上次已创建」
        return Resp::Bytes(
            200,
            err_json("文档已存在", json!({ "reason": "documentIDConflict", "commitState": "documentIDConflict" })),
        );
    }
    if title.trim().is_empty() {
        return Resp::Bytes(200, err_json("文档标题不能为空", Value::Null));
    }
    let stamp = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
    let doc = FakeDoc {
        id: id.clone(),
        notebook: notebook.clone(),
        parent_id: parent_id.clone(),
        hpath: format!("/{title}"),
        title: title.clone(),
        content: markdown,
        updated: stamp.clone(),
        attrs: BTreeMap::new(),
        block_types: Vec::new(),
    };
    st.docs.insert(id.clone(), doc.clone());
    st.history
        .push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id.clone(), op: "create".into(), at: stamp });
    Resp::Bytes(
        200,
        ok_json(json!({
            "id": id,
            "document": {
                "notebook": notebook,
                "id": id,
                "parentID": parent_id,
                "path": format!("/{id}.sy"),
                "displayPath": doc.hpath,
                "rootID": notebook
            }
        })),
    )
}

fn handle_update_block(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    if !st.docs.contains_key(&id) {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    }
    let doc = st.docs.get_mut(&id).unwrap();
    doc.content = body["data"].as_str().unwrap_or("").to_string();
    doc.updated = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
    let at = doc.updated.clone();
    st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "update".into(), at });
    Resp::Bytes(200, ok_json(Value::Null))
}

fn handle_rename_doc(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    let title = body["title"].as_str().unwrap_or("").to_string();
    if !st.docs.contains_key(&id) {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    }
    if st.docs[&id].notebook == id {
        // 内核把「重命名笔记本文档」当作重命名整个笔记本（file.go:2589-2600），引擎不得调用
        return Resp::Bytes(200, err_json("笔记本文档不能重命名", Value::Null));
    }
    if title.trim().is_empty() {
        return Resp::Bytes(200, err_json("文档标题不能为空", Value::Null));
    }
    let doc = st.docs.get_mut(&id).unwrap();
    doc.title = title;
    doc.hpath = format!("/{}", doc.title);
    doc.updated = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S"); // 改名刷新 updated（1.2 1b）
    let at = doc.updated.clone();
    st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "rename".into(), at });
    Resp::Bytes(200, ok_json(Value::Null))
}

fn handle_remove_doc(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    if !st.docs.contains_key(&id) {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    }
    if st.docs[&id].notebook == id {
        // 内核拒绝删除笔记本文档（file.go:2337-2339）
        return Resp::Bytes(200, err_json("笔记本文档不能删除", Value::Null));
    }
    // 级联删除子文档（file.go:2455-2475），每篇都进删除历史（内核先备份再删，1.2 2a）
    let targets: Vec<String> = {
        let mut v = vec![id.clone()];
        v.extend(
            st.docs
                .values()
                .filter(|d| d.parent_id.as_deref() == Some(id.as_str()))
                .map(|d| d.id.clone()),
        );
        v
    };
    let at = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
    for t in &targets {
        st.docs.remove(t);
        st.history
            .push(FakeHistoryEntry { id: gen_fake_id(), doc_id: t.clone(), op: "delete".into(), at: at.clone() });
    }
    Resp::Bytes(200, ok_json(Value::Null))
}

fn handle_set_block_attrs(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    if !st.docs.contains_key(&id) {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    }
    if let Some(attrs) = body["attrs"].as_object() {
        let doc = st.docs.get_mut(&id).unwrap();
        for (k, v) in attrs {
            if let Some(s) = v.as_str() {
                doc.attrs.insert(k.clone(), s.to_string());
            }
        }
    }
    // setBlockAttrs 不刷新 updated（1.2 5e）
    Resp::Bytes(200, ok_json(Value::Null))
}

fn handle_get_block_attrs(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    let Some(doc) = st.docs.get(&id) else {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    };
    let mut data: BTreeMap<String, String> = doc.attrs.clone();
    data.insert("id".to_string(), id);
    Resp::Bytes(200, ok_json(json!(data)))
}

fn handle_export_md(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    let Some(doc) = st.docs.get(&id) else {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    };
    Resp::Bytes(200, ok_json(json!({ "hPath": doc.hpath, "content": doc.content })))
}

fn handle_create_doc_history(st: &mut FakeState, body: &Value) -> Resp {
    let id = body["id"].as_str().unwrap_or("").to_string();
    if !st.docs.contains_key(&id) {
        return Resp::Bytes(200, err_json("文档不存在", Value::Null));
    }
    let at = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
    st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "update".into(), at });
    Resp::Bytes(200, ok_json(Value::Null))
}

fn handle_search_history(st: &mut FakeState, body: &Value) -> Resp {
    let query = body["query"].as_str().unwrap_or("").to_string();
    let op = body["op"].as_str().unwrap_or("all").to_string();
    let ids: Vec<String> = st
        .history
        .iter()
        .filter(|h| query.is_empty() || h.doc_id.contains(&query))
        .filter(|h| op == "all" || h.op == op)
        .map(|h| h.id.clone())
        .collect();
    let total = ids.len();
    Resp::Bytes(
        200,
        ok_json(json!({ "itemCounts": total, "histories": ids, "pageCount": 1, "totalCount": total })),
    )
}

/// 资源下载：按路径返回原始字节（未找到 → 404，客户端归类为网络错误）
fn handle_get_file(st: &mut FakeState, body: &Value) -> Resp {
    let p = body["path"].as_str().unwrap_or("").to_string();
    match st.assets.get(&p) {
        Some(data) => Resp::Bytes(200, data.clone()),
        None => Resp::Bytes(
            404,
            serde_json::to_vec(&json!({ "code": 404, "msg": "not found", "data": Value::Null })).unwrap(),
        ),
    }
}

// ---- 测试装配 ----

fn default_notebooks() -> Vec<FakeNotebook> {
    vec![
        FakeNotebook { id: NB1_ID.to_string(), name: "工作笔记".to_string(), icon: String::new(), closed: false, encrypted: false, unlocked: true },
        FakeNotebook { id: NB2_ID.to_string(), name: "生活笔记".to_string(), icon: String::new(), closed: false, encrypted: false, unlocked: true },
        FakeNotebook { id: NB_CLOSED_ID.to_string(), name: "已关闭笔记".to_string(), icon: String::new(), closed: true, encrypted: false, unlocked: false },
    ]
}

fn make_note(title: &str, body: &str) -> Note {
    let now = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
    Note {
        meta: FrontMatter {
            id: uuid::Uuid::new_v4().to_string(),
            note_type: NoteType::Note,
            title: title.to_string(),
            tags: Vec::new(),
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

/// 状态断言（失败时带 message，偶发排障用）
fn expect_state(snap: &SyncRunSnapshot, expected: SyncRunState) {
    if snap.state != expected {
        panic!("expect state {expected:?}, got {:?}, message={:?}", snap.state, snap.message);
    }
}

fn confirm_decision() -> SyncEngineDecision {
    SyncEngineDecision {
        decision: ConfirmDecision::Confirm,
        conflict_choice: None,
        overwrite_lossy: None,
        target_notebook_id: None,
        overwrite_with_refs: None,
    }
}

/// PNG 魔数 + 任意载荷（假思源不校验图片内容；save_image 用传入扩展名）
fn fake_png_bytes() -> Vec<u8> {
    let mut v = b"\x89PNG\r\n\x1a\n".to_vec();
    v.extend_from_slice(b"fake-png-payload-for-engine-tests");
    v
}

#[allow(dead_code)] // dir：TempDir 守护字段（保活即可，从不读取）
struct Harness {
    dir: tempfile::TempDir,
    fake: FakeSiyuan,
    root: PathBuf,
    vault: VaultService,
    progress_log: Arc<Mutex<Vec<SyncProgress>>>,
}

impl Harness {
    fn new() -> Self {
        Self::with_notebooks(default_notebooks(), false)
    }

    fn with_notebooks(notebooks: Vec<FakeNotebook>, readonly: bool) -> Self {
        let fake = FakeSiyuan::new(notebooks, readonly, TZ_OFFSET, "3.9.0", FAKE_TOKEN);
        let dir = tempfile::TempDir::new().unwrap();
        let root = dir.path().to_path_buf();
        let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Fixed).unwrap();
        vault.init().unwrap();
        Self { dir, fake, root, vault, progress_log: Arc::new(Mutex::new(Vec::new())) }
    }

    fn engine(&self) -> SiyuanSyncEngine {
        SiyuanSyncEngine::new(self.deps())
    }

    /// 固定文档 ID 注入（幂等续跑 / 冲突注入用）
    fn engine_fixed_doc_id(&self, doc_id: &'static str) -> SiyuanSyncEngine {
        let mut deps = self.deps();
        deps.new_doc_id = Some(Arc::new(move |_, _| doc_id.to_string()));
        SiyuanSyncEngine::new(deps)
    }

    fn deps(&self) -> EngineDeps {
        let progress_log = self.progress_log.clone();
        let mut store = SiyuanSyncStore::new(&self.root);
        store.load().unwrap();
        EngineDeps {
            store,
            client: SiyuanClient::new(self.fake.base_url(), Arc::new(|| FAKE_TOKEN.to_string()), Some(3000)).unwrap(),
            notes: NoteService::new(self.vault.clone()),
            media: MediaService::new(self.vault.clone()),
            vault: self.vault.clone(),
            temp_dir: Some(self.root.join(".qa-download-tmp")),
            progress_throttle_ms: 0,
            on_progress: Arc::new(move |p: SyncProgress| {
                progress_log.lock().unwrap().push(p);
            }),
            now: None,
            new_doc_id: None,
            sleep: Some(Arc::new(|_ms: u64| {})),
        }
    }

    /// 读当前记录（引擎持有 store 实例，断言一律经记录文件；引擎 scan() 每次全量 load）
    fn record(&self) -> SiyuanSyncRecord {
        let mut store = SiyuanSyncStore::new(&self.root);
        store.load().unwrap().record
    }

    fn edit_record(&self, f: impl FnOnce(&mut SiyuanSyncRecord)) {
        let mut store = SiyuanSyncStore::new(&self.root);
        store.load().unwrap();
        f(store.record_mut());
        store.save().unwrap();
    }

    /// 种子一条关联（已推送同步态）：synced_hash/remote_updated 由调用方给旧值制造「双侧有改动」
    fn seed_item(&self, note_id: &str, doc_id: &str, notebook: &str, synced_hash: &str, remote_updated: &str) {
        self.edit_record(|rec| {
            rec.items.insert(
                note_id.to_string(),
                SyncItemRecord {
                    doc_id: doc_id.to_string(),
                    notebook_id: notebook.to_string(),
                    h_path: format!("/{note_id}"),
                    origin: SyncOrigin::Push,
                    state: SyncItemState::Synced,
                    synced_hash: synced_hash.to_string(),
                    synced_remote_updated: remote_updated.to_string(),
                    synced_at: "2025-01-01T00:00:00.000Z".to_string(),
                    rebuilt: false,
                    flags: SyncItemFlags { lossy: false, media_incomplete: false },
                },
            );
        });
    }

    fn opts(&self, direction: SyncDirection, notebook_ids: Option<Vec<String>>) -> SyncEngineOptions {
        SyncEngineOptions {
            direction,
            mode: SyncMode::Manual,
            notebook_ids,
            thresholds: SiyuanThresholds::default(),
            endpoint_fp: TEST_FP.to_string(),
        }
    }

    fn pull_opts(&self, notebook_ids: Vec<&str>) -> SyncEngineOptions {
        self.opts(SyncDirection::Pull, Some(notebook_ids.into_iter().map(str::to_string).collect()))
    }

    fn create_note(&self, title: &str, body: &str) -> Note {
        let notes = NoteService::new(self.vault.clone());
        notes.create(&make_note(title, body), &WriteOptions { preserve_updated_at: false }).unwrap()
    }

    fn read_note(&self, id: &str) -> Note {
        NoteService::new(self.vault.clone()).read(id).unwrap()
    }

    fn update_note(&self, id: &str, body: &str) {
        let notes = NoteService::new(self.vault.clone());
        let NoteWithMtime { note: mut existing, mtime } = notes.read_with_mtime(id).unwrap();
        existing.body = body.to_string();
        notes
            .update_with_options(id, &existing, mtime, &WriteOptions { preserve_updated_at: true })
            .unwrap();
    }

    fn trash_note(&self, id: &str) {
        NoteService::new(self.vault.clone()).delete(id).unwrap();
    }

    fn note_exists(&self, id: &str) -> bool {
        self.root.join("notes").join(format!("{id}.md")).exists()
    }

    fn trash_count(&self) -> usize {
        std::fs::read_dir(self.root.join(".trash")).map(|rd| rd.count()).unwrap_or(0)
    }

    fn record_file_text(&self) -> String {
        let store = SiyuanSyncStore::new(&self.root);
        std::fs::read_to_string(store.file_path()).unwrap()
    }

    fn progress(&self) -> Vec<SyncProgress> {
        self.progress_log.lock().unwrap().clone()
    }
}// ---- 推送方向 ----

#[test]
fn push_first_run_creates_docs_and_persists_record() {
    let h = Harness::new();
    let a = h.create_note("笔记甲", "内容甲");
    let b = h.create_note("笔记乙", "内容乙");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::FirstSync));
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed));
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.added, 2);
    // 进度推送有收集（throttle=0）
    assert!(!h.progress().is_empty());
    // 记录落盘：关联 + 去向 + 身份
    let rec = h.record();
    assert_eq!(rec.items.len(), 2);
    assert_eq!(rec.target, NB1_ID);
    assert!(!rec.vault_id.is_empty());
    assert_eq!(rec.endpoint_fp, TEST_FP);
    // 思源侧：两篇落在 NB1，身份属性已写
    for note in [&a, &b] {
        let item = rec.items.get(&note.meta.id).expect("item for note");
        assert!(Regex::new(DOC_ID_PATTERN).unwrap().is_match(&item.doc_id));
        let doc = h.fake.get_doc(&item.doc_id).expect("doc on siyuan");
        assert_eq!(doc.notebook, NB1_ID);
        assert_eq!(doc.title, note.meta.title);
        assert_eq!(doc.attrs.get(ATTR_NOTE_ID).map(String::as_str), Some(note.meta.id.as_str()));
        assert_eq!(doc.attrs.get(ATTR_VAULT_ID).map(String::as_str), Some(rec.vault_id.as_str()));
    }
    // 历史：每篇一条 create
    for item in rec.items.values() {
        assert!(!h.fake.get_history(Some(&item.doc_id), Some("create")).is_empty());
    }
}

#[test]
fn push_second_run_is_noop() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let creates_before = h.fake.get_call_count("/api/filetree/createDocByParent");
    // 第二推：无变化 → 无确认原因 → 自动执行零写入（P0-04 三连推）
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.added, 0);
    assert_eq!(snap.counts.updated, 0);
    assert_eq!(h.fake.get_call_count("/api/filetree/createDocByParent"), creates_before);
}

#[test]
fn push_target_unconfirmed_requires_valid_notebook() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    // 未指定去向 → 拒绝并停留 waiting-confirm
    let err = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap_err();
    assert!(map_error_message(&err).contains("请选择去向笔记本"));
    // 去向为已关闭笔记本 → 拒绝
    let err = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: Some(NB_CLOSED_ID.to_string()), overwrite_with_refs: None })
        .unwrap_err();
    assert!(map_error_message(&err).contains("去向笔记本不存在或已关闭"));
    // 有效去向 → 执行
    let snap = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: Some(NB1_ID.to_string()), overwrite_with_refs: None })
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
}

#[test]
fn push_unreachable_instance_marks_failed() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    h.fake.add_fault(FakeFault {
        path: Some("/api/system/version".to_string()),
        stmt_contains: None,
        call_index: 1,
        action: FakeFaultAction::Disconnect,
    });
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Failed);
    assert!(snap.message.unwrap_or_default().contains("无法连接"));
}

#[test]
fn push_readonly_instance_fails() {
    let h = Harness::with_notebooks(default_notebooks(), true);
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Failed);
    assert!(snap.message.unwrap_or_default().contains("只读"));
    // 零写入
    assert_eq!(h.fake.get_call_count("/api/filetree/createDocByParent"), 0);
}

#[test]
fn push_cancel_at_waiting_confirm() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    engine.cancel(&snap.run_id);
    let snap = engine.get_run(&snap.run_id).unwrap();
    expect_state(&snap, SyncRunState::Cancelled);
    assert!(!engine.has_active_run());
}

#[test]
fn push_document_id_conflict_is_idempotent_adopt() {
    let fixed = "20250102030405-abc1234";
    let h = Harness::new();
    // 思源侧已有同 ID 文档（模拟「上次已创建」）
    h.fake.seed_doc(
        Some(fixed),
        NB1_ID,
        None,
        "既有文档",
        "既有内容",
        Some(TOUCHED_STAMP),
        BTreeMap::new(),
        vec![],
    );
    let note = h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine_fixed_doc_id(fixed);
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    // 冲突视为上次已创建：认领既有文档、写身份属性、记录关联（1.8 幂等续跑）
    let rec = h.record();
    let item = rec.items.get(&note.meta.id).expect("item");
    assert_eq!(item.doc_id, fixed);
    let doc = h.fake.get_doc(fixed).unwrap();
    assert_eq!(doc.attrs.get(ATTR_NOTE_ID).map(String::as_str), Some(note.meta.id.as_str()));
    assert_eq!(doc.attrs.get(ATTR_VAULT_ID).map(String::as_str), Some(rec.vault_id.as_str()));
}

#[test]
fn push_record_lost_rebuilds_claim_from_attrs() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    let doc_id = rec.items[&note.meta.id].doc_id.clone();
    let creates_before = h.fake.get_call_count("/api/filetree/createDocByParent");
    // 记录条目丢失（vault-id/endpoint 保留）→ 重启后按思源侧标记重建认领（1.8）
    h.edit_record(|rec| {
        rec.items.clear();
    });
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    // 不重复创建：认领既有文档
    assert_eq!(h.fake.get_call_count("/api/filetree/createDocByParent"), creates_before);
    let item = rec.items.get(&note.meta.id).expect("claimed item");
    assert_eq!(item.doc_id, doc_id);
    assert!(item.rebuilt);
}

#[test]
fn push_conflict_local_wins_overwrites_siyuan() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "本地初版");
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "笔记甲",
        "思源初版",
        Some("20250101000000"),
        BTreeMap::new(),
        vec![],
    );
    // 关联种子：本地指纹旧（本地有改动）、思源 updated 旧（思源也有改动）→ 双侧改 → 冲突
    h.seed_item(&note.meta.id, &doc.id, NB1_ID, "stale-hash", &stamp_to_iso("20250101000000", TZ_OFFSET));
    h.fake.touch_doc(&doc.id, None, None, Some("思源改了"), Some(TOUCHED_STAMP), None);
    h.update_note(&note.meta.id, "本地改了");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::Conflict));
    // 未取舍 → 拒绝
    let err = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap_err();
    assert!(map_error_message(&err).contains("请选择冲突处理方向"));
    // 以本地为准 → 覆盖思源
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: Some(ConflictChoice::Local), overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert!(doc.content.contains("本地改了"));
}

#[test]
fn push_conflict_siyuan_wins_pulls_over_local() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "本地初版");
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "笔记甲",
        "思源初版",
        Some("20250101000000"),
        BTreeMap::new(),
        vec![],
    );
    h.seed_item(&note.meta.id, &doc.id, NB1_ID, "stale-hash", &stamp_to_iso("20250101000000", TZ_OFFSET));
    h.fake.touch_doc(&doc.id, None, None, Some("思源改了"), Some(TOUCHED_STAMP), None);
    h.update_note(&note.meta.id, "本地改了");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: Some(ConflictChoice::Siyuan), overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    // 以思源为准：本地内容被思源覆盖（P0-13），旧版本入回收站
    let local = h.read_note(&note.meta.id);
    assert!(local.body.contains("思源改了"));
    assert!(h.trash_count() >= 1);
    // 思源侧未动
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert!(doc.content.contains("思源改了"));
}

#[test]
fn push_delete_follow_two_confirmations() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "内容甲");
    let mut attrs = BTreeMap::new();
    attrs.insert(ATTR_NOTE_ID.to_string(), note.meta.id.clone());
    attrs.insert(ATTR_VAULT_ID.to_string(), "vault-fixed-1".to_string());
    let doc = h.fake.seed_doc(None, NB1_ID, None, "笔记甲", "内容甲", Some(TOUCHED_STAMP), attrs, vec![]);
    h.edit_record(|rec| {
        rec.vault_id = "vault-fixed-1".to_string();
    });
    h.seed_item(&note.meta.id, &doc.id, NB1_ID, "stale-hash", &stamp_to_iso(TOUCHED_STAMP, TZ_OFFSET));
    h.trash_note(&note.meta.id);
    // 第一推：删除候选 → 跳过删除（信任未建立，本次不删）
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::HasDelete));
    let snap = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::SkipDeletes, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert!(h.fake.get_doc(&doc.id).is_some());
    // 第二推：信任已建立 → 继续删除
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    let snap = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::ProceedWithDelete, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert!(h.fake.get_doc(&doc.id).is_none());
    assert!(!h.fake.get_history(Some(&doc.id), Some("delete")).is_empty());
}

#[test]
fn push_update_creates_history_snapshot_before_overwrite() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "初版");
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "笔记甲",
        "初版",
        Some("20250101000000"),
        BTreeMap::new(),
        vec![],
    );
    h.seed_item(&note.meta.id, &doc.id, NB1_ID, "stale-hash", &stamp_to_iso("20250101000000", TZ_OFFSET));
    h.update_note(&note.meta.id, "二版");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    // 仅本地改动 → 更新，无确认原因 → 自动执行
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.updated, 1);
    // S1：覆盖前历史快照（createDocHistory）+ updateBlock 各一条 update 历史
    assert!(h.fake.get_history(Some(&doc.id), Some("update")).len() >= 2);
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert!(doc.content.contains("二版"));
}

#[test]
fn push_media_upload_then_reuse() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "开头");
    let png = fake_png_bytes();
    let rel = MediaService::new(h.vault.clone())
        .save_image(&format!("notes/{}.md", note.meta.id), &png, Some("png"))
        .unwrap();
    h.update_note(&note.meta.id, &format!("![图]({rel})"));
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    // 上传一次：记录 assets 映射，假思源收到字节
    assert_eq!(h.fake.get_call_count("/api/asset/upload"), 1);
    let rec = h.record();
    let asset = rec.assets.get(&rel).expect("asset record");
    assert!(asset.remote_path.starts_with("assets/"));
    assert_eq!(h.fake.get_asset(&asset.remote_path), Some(png));
    // 本地改动 + 媒体复用（sha/size/mtime 未变 → 不重传）
    h.update_note(&note.meta.id, &format!("![图]({rel})\n追加文字"));
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.updated, 1);
    assert_eq!(h.fake.get_call_count("/api/asset/upload"), 1);
    let doc = h.fake.get_doc(&rec.items[&note.meta.id].doc_id).unwrap();
    assert!(doc.content.contains("追加文字"));
    assert!(doc.content.contains("assets/"));
}// ---- 拉取方向 ----

#[test]
fn pull_requires_selected_notebook() {
    let h = Harness::new();
    let mut engine = h.engine();
    let err = engine.precheck(h.opts(SyncDirection::Pull, None)).unwrap_err();
    assert!(map_error_message(&err).contains("请至少勾选一个笔记本"));
    let err = engine.precheck(h.opts(SyncDirection::Pull, Some(vec![]))).unwrap_err();
    assert!(map_error_message(&err).contains("请至少勾选一个笔记本"));
}

#[test]
fn pull_new_doc_creates_local_note_with_tz_converted_updated() {
    let h = Harness::new();
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "远端文档",
        "远端正文",
        Some(TOUCHED_STAMP),
        BTreeMap::new(),
        vec![],
    );
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    // 首次同步保护：记录为空且有新增 → 必停
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::FirstSync));
    let snap = engine.resume(&snap.run_id, confirm_decision()).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.added, 1);
    let rec = h.record();
    let (note_id, item) = rec.items.iter().next().expect("one item");
    assert_eq!(item.doc_id, doc.id);
    assert!(matches!(item.origin, SyncOrigin::Pull));
    // 本地笔记：标题/正文/updated_at（思源戳按东八区换算为 ISO，P0-17）
    let note = h.read_note(note_id);
    assert_eq!(note.meta.title, "远端文档");
    assert!(note.body.contains("远端正文"));
    assert_eq!(note.meta.updated_at, stamp_to_iso(TOUCHED_STAMP, TZ_OFFSET));
    // 镜像身份属性已写（note-id/vault-id/指纹/updated）
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert_eq!(doc.attrs.get(ATTR_NOTE_ID).map(String::as_str), Some(note_id.as_str()));
    assert_eq!(doc.attrs.get(ATTR_VAULT_ID).map(String::as_str), Some(rec.vault_id.as_str()));
    assert!(doc.attrs.contains_key(ATTR_SYNCED_HASH));
    // 拉取范围落盘
    assert_eq!(rec.pull_scope.notebook_ids, vec![NB1_ID.to_string()]);
}

#[test]
fn pull_update_overwrites_local_and_trashes_old_version() {
    let h = Harness::new();
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "远端文档",
        "远端初版",
        Some("20250101000000"),
        BTreeMap::new(),
        vec![],
    );
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    let snap = engine.resume(&snap.run_id, confirm_decision()).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    let (note_id, item) = rec.items.iter().next().expect("one item");
    assert_eq!(item.synced_remote_updated, stamp_to_iso("20250101000000", TZ_OFFSET));
    // 思源侧更新（新内容 + 新戳）；本地未动 → 无确认原因，自动执行
    h.fake.touch_doc(&doc.id, None, None, Some("远端新版"), Some(TOUCHED_STAMP), None);
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.updated, 1);
    let note = h.read_note(&note_id);
    assert!(note.body.contains("远端新版"));
    // 旧版本入回收站（P0-13）
    assert!(h.trash_count() >= 1);
    // 记录刷新
    let rec = h.record();
    let item = rec.items.get(note_id).expect("item");
    assert_eq!(item.synced_remote_updated, stamp_to_iso(TOUCHED_STAMP, TZ_OFFSET));
}

#[test]
fn pull_delete_follow_trashes_local_after_confirm() {
    let h = Harness::new();
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "远端文档",
        "正文",
        Some(TOUCHED_STAMP),
        BTreeMap::new(),
        vec![],
    );
    // 第一拉：建立关联 + 信任
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    let snap = engine.resume(&snap.run_id, confirm_decision()).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    let note_id = rec.items.keys().next().expect("one item").clone();
    // 思源侧删除
    h.fake.remove_doc_on_siyuan_side(&doc.id);
    // 第二拉：删除候选 → 继续删除 → 本地入回收站
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::HasDelete));
    let snap = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::ProceedWithDelete, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert!(!h.note_exists(&note_id));
    assert!(h.trash_count() >= 1);
    let rec = h.record();
    assert!(!rec.items.contains_key(&note_id));
    let tomb = rec.tombstones.get(&note_id).expect("tombstone");
    assert!(matches!(tomb.kind, TombstoneKind::RemoteDeleted));
}

#[test]
fn pull_ignores_docs_in_unselected_notebooks() {
    let h = Harness::new();
    h.fake.seed_doc(None, NB2_ID, None, "生活文档", "内容", Some(TOUCHED_STAMP), BTreeMap::new(), vec![]);
    let mut engine = h.engine();
    // 只勾选 NB1：NB2 文档不进快照（S4 范围）
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.added, 0);
    let rec = h.record();
    assert!(rec.items.is_empty());
    assert_eq!(h.fake.get_call_count("/api/filetree/createDocByParent"), 0);
}

#[test]
fn pull_lossy_doc_marked_and_push_skips() {
    let h = Harness::new();
    // widget 块 → 降级检测命中（P0-14）
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "组件文档",
        "正文",
        Some(TOUCHED_STAMP),
        BTreeMap::new(),
        vec!["widget"],
    );
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    let snap = engine.resume(&snap.run_id, confirm_decision()).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    let (note_id, item) = rec.items.iter().next().expect("one item");
    assert!(item.flags.lossy);
    let note_id = note_id.clone();
    // 本地改动 → 推送：lossy 默认不回推（S8）
    h.update_note(&note_id, "本地也改了");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.skipped, 1);
    // 思源与本地都未动
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert_eq!(doc.content, "正文");
    let note = h.read_note(&note_id);
    assert_eq!(note.body, "本地也改了");
}

#[test]
fn pull_media_download_and_record() {
    let h = Harness::new();
    let png = fake_png_bytes();
    let remote = "assets/20250102/img.png";
    h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "图文文档",
        &format!("![图]({remote})"),
        Some(TOUCHED_STAMP),
        BTreeMap::new(),
        vec![],
    );
    h.fake.seed_asset(remote, png.clone());
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    let snap = engine.resume(&snap.run_id, confirm_decision()).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    let note_id = rec.items.keys().next().expect("one item").clone();
    // 下载落盘：媒体路径本地化，字节一致
    let note = h.read_note(&note_id);
    assert!(note.body.contains("media/"));
    assert!(!note.body.contains(remote));
    let ml = rec.media_local.values().next().expect("media_local record");
    assert!(h.root.join(&ml.local_rel).exists());
    assert_eq!(h.fake.get_asset(remote).as_deref(), Some(png.as_slice()));
    // 再次拉取同一文档（思源更新触发）：媒体映射稳定复用（media_local 命中，本地路径不变）
    h.fake.touch_doc(&rec.items[&note_id].doc_id.as_str(), None, None, Some(&format!("![图]({remote})\n新文字")), Some("20250103040506"), None);
    let mut engine = h.engine();
    let snap = engine.precheck(h.pull_opts(vec![NB1_ID])).unwrap();
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.updated, 1);
    let note = h.read_note(&note_id);
    assert!(note.body.contains("新文字"));
    assert!(note.body.contains("media/"));
    let rec = h.record();
    let ml = rec.media_local.values().next().expect("media_local stable");
    assert!(h.root.join(&ml.local_rel).exists());
}// ---- 护栏与安全（S2 / S7 / S10 / S11 / 裁定⑭）----

#[test]
fn s2_identity_mismatch_blocks_remote_delete() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "内容甲");
    // 文档身份属性指向他人（note-id 不符）
    let mut attrs = BTreeMap::new();
    attrs.insert(ATTR_NOTE_ID.to_string(), "someone-else".to_string());
    attrs.insert(ATTR_VAULT_ID.to_string(), "vault-fixed-1".to_string());
    let doc = h.fake.seed_doc(None, NB1_ID, None, "笔记甲", "内容甲", Some(TOUCHED_STAMP), attrs, vec![]);
    h.edit_record(|rec| {
        rec.vault_id = "vault-fixed-1".to_string();
        rec.trust.push_delete_follow = true;
        rec.items.insert(
            note.meta.id.clone(),
            SyncItemRecord {
                doc_id: doc.id.clone(),
                notebook_id: NB1_ID.to_string(),
                h_path: String::new(),
                origin: SyncOrigin::Push,
                state: SyncItemState::Synced,
                synced_hash: "stale-hash".to_string(),
                synced_remote_updated: stamp_to_iso(TOUCHED_STAMP, TZ_OFFSET),
                synced_at: String::new(),
                rebuilt: false,
                flags: SyncItemFlags { lossy: false, media_incomplete: false },
            },
        );
    });
    h.trash_note(&note.meta.id);
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    // S2 复核不过 → 删除候选存在但不执行（removeDocByID 零调用、文档仍在）
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(h.fake.get_doc(&doc.id).is_some());
    assert_eq!(h.fake.get_call_count("/api/filetree/removeDocByID"), 0);
    let rec = h.record();
    assert!(rec.items.contains_key(&note.meta.id));
}

#[test]
fn s7_token_never_persisted() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB1_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    // 记录文件不含 Token（S7：身份属性与记录均不落任何凭据）
    let text = h.record_file_text();
    assert!(!text.contains(FAKE_TOKEN));
    // 失败消息也不含 Token
    h.fake.add_fault(FakeFault {
        path: Some("/api/query/sql".to_string()),
        stmt_contains: None,
        call_index: 1,
        action: FakeFaultAction::ApiError(-1, None),
    });
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    let msg = snap.message.unwrap_or_default();
    assert!(!msg.contains(FAKE_TOKEN));
}

#[test]
fn s10_auto_push_hits_guard_zero_write_with_pending() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    let mut engine = h.engine();
    let opts = SyncEngineOptions { mode: SyncMode::Auto, ..h.opts(SyncDirection::Push, None) };
    let snap = engine.precheck(opts).unwrap();
    // 自动推送命中保护 → 零写入 + 常驻提示（不进入 waiting-confirm）
    expect_state(&snap, SyncRunState::Completed);
    assert_eq!(snap.counts.added, 0);
    let pending = snap.pending.unwrap_or_default();
    assert!(pending.iter().any(|p| p.contains("首次同步")));
    assert!(pending.iter().any(|p| p.contains("去向笔记本")));
    assert_eq!(h.fake.get_call_count("/api/filetree/createDocByParent"), 0);
}

#[test]
fn s11_inbound_refs_requires_overwrite_flag() {
    let h = Harness::new();
    let note = h.create_note("笔记甲", "本地初版");
    let doc = h.fake.seed_doc(
        None,
        NB1_ID,
        None,
        "笔记甲",
        "思源初版",
        Some("20250101000000"),
        BTreeMap::new(),
        vec![],
    );
    h.seed_item(&note.meta.id, &doc.id, NB1_ID, "stale-hash", &stamp_to_iso("20250101000000", TZ_OFFSET));
    h.update_note(&note.meta.id, "本地改了");
    // 该文档的内部块被另一文档引用
    h.fake.seed_ref(FakeRefRow {
        block_id: format!("{}-b1", doc.id),
        root_id: "20240101000009-otherdoc".to_string(),
        def_block_id: format!("{}-b1", doc.id),
        def_block_root_id: doc.id.clone(),
    });
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::InboundRefs));
    assert!(snap.docs_with_inbound_refs >= 1);
    assert!(snap.inbound_ref_count >= 1);
    // 未带「继续覆盖」→ 拒绝并停留
    let err = engine
        .resume(&snap.run_id, SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: None })
        .unwrap_err();
    assert!(map_error_message(&err).contains("继续覆盖"));
    // 带「继续覆盖」→ 执行
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision { decision: ConfirmDecision::Confirm, conflict_choice: None, overwrite_lossy: None, target_notebook_id: None, overwrite_with_refs: Some(true) },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let doc = h.fake.get_doc(&doc.id).unwrap();
    assert!(doc.content.contains("本地改了"));
}

#[test]
fn push_target_notebook_closed_reruns_confirm() {
    let h = Harness::new();
    h.create_note("笔记甲", "内容甲");
    // 去向指向已关闭笔记本（裁定⑭：引擎级 target-unconfirmed）
    h.edit_record(|rec| {
        rec.target = NB_CLOSED_ID.to_string();
    });
    let mut engine = h.engine();
    let snap = engine.precheck(h.opts(SyncDirection::Push, None)).unwrap();
    expect_state(&snap, SyncRunState::WaitingConfirm);
    assert!(snap.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed));
    let snap = engine
        .resume(
            &snap.run_id,
            SyncEngineDecision {
                decision: ConfirmDecision::Confirm,
                conflict_choice: None,
                overwrite_lossy: None,
                target_notebook_id: Some(NB2_ID.to_string()),
                overwrite_with_refs: None,
            },
        )
        .unwrap();
    expect_state(&snap, SyncRunState::Completed);
    let rec = h.record();
    assert_eq!(rec.target, NB2_ID);
    let item = rec.items.values().next().expect("one item");
    let doc = h.fake.get_doc(&item.doc_id).unwrap();
    assert_eq!(doc.notebook, NB2_ID);
}

