//! 思源同步记录存储（设计 1.5）：<kbRoot>/.kbmeta/siyuan-sync.json。
//! - 原子写：safe_fs::atomic_write_str（tmp + rename），进程被强杀不留半截 JSON；
//! - 损坏容错：解析失败或版本不符时把现场隔离为 *.corrupt-<时间戳>（不丢弃），
//!   重置为空记录并标记「身份不可信」——引擎须按设计 1.8 从思源侧
//!   custom-kb-vault-id 恢复归属后才能继续，绝不用新造的 vaultId 直接认领；
//! - 记录随知识库走（不含 Token、不含思源地址明文，只有地址指纹）。
//!
//! 登记偏差：lastRuns 逐项无 TS 版校验（直接断言转型），Rust 版按容错纪律
//! 丢弃无法反序列化的条目（其余条目原样往返）；数字字段按 u64 取整（写入方恒为整数）。

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use regex::Regex;
use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::safe_fs;
use crate::vault::is_uuid;
use super::{SyncDirection, SyncMode, SyncRunState, LAST_RUNS_MAX, RECORD_VERSION, SYNC_RECORD_FILE};

/// 单篇笔记的同步状态项（设计 1.5 items[noteId]）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncItemRecord {
    /// 思源文档 ID（引擎在创建前生成，形态恒为 14 位时间戳-7 位随机）
    pub doc_id: String,
    pub notebook_id: String,
    /// 思源文档路径（hpath，界面徽标与来源展示用）
    pub h_path: String,
    /// 关联来源：push=推送建立；pull=拉取建立
    pub origin: SyncOrigin,
    /// 单项生命周期状态（中断续跑按状态收敛，设计 1.4）
    pub state: SyncItemState,
    /// 上次同步时的本地内容指纹（SHA-256，字段顺序固定见设计 8）
    pub synced_hash: String,
    /// 上次同步时思源侧的 updated（冲突判定基准）
    pub synced_remote_updated: String,
    /// 上次同步完成时间（ISO 8601 UTC）
    pub synced_at: String,
    /// 是否经 vault-id 恢复重建的关联（1.8）
    pub rebuilt: bool,
    pub flags: SyncItemFlags,
}

/// 关联来源
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SyncOrigin {
    Push,
    Pull,
}

/// 单项生命周期状态
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SyncItemState {
    Synced,
    Creating,
    Updating,
    DeletingRemote,
    TrashingLocal,
}

/// 单项标记
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncItemFlags {
    /// 含不完整内容（降级转换，P0-14）
    pub lossy: bool,
    /// 媒体不完整（P0-19）
    pub media_incomplete: bool,
}

/// 已推送媒体（assets[本地相对路径]）：下次同步据此判断是否需要重传
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRecordAsset {
    pub sha256: String,
    pub size: u64,
    pub mtime_ms: u64,
    /// 思源侧资源路径（上传返回，可能因重名被内核调整）
    pub remote_path: String,
}

/// 已拉取媒体（mediaLocal[思源资源路径]）：拉取方向的去重与复用依据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRecordMediaLocal {
    pub local_rel: String,
    pub sha256: String,
    pub size: u64,
}

/// 墓碑（tombstones[noteId]）：删除意图留痕，删除跟随确认与批量阈值判定用（设计 1.7）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRecordTombstone {
    pub kind: TombstoneKind,
    pub at: String,
    /// 关联的思源文档 ID（local-deleted：待推送删除；remote-deleted：拉取侧已删）
    pub doc_id: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum TombstoneKind {
    LocalDeleted,
    RemoteDeleted,
}

/// 一次同步的结果计数（预览与结果都展示）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRunCounts {
    pub added: u64,
    pub updated: u64,
    pub deleted: u64,
    pub conflicts: u64,
    pub skipped: u64,
    /// 媒体文件数与总字节数（预览与结果都展示）
    pub media_count: u64,
    pub media_bytes: u64,
}

/// 单次同步运行汇总（持久化在同步记录 lastRuns，最近 20 次，含中断的那次）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRunSummary {
    pub run_id: String,
    pub direction: SyncDirection,
    pub mode: SyncMode,
    pub state: SyncRunState,
    pub started_at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub finished_at: Option<String>,
    pub counts: SyncRunCounts,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

/// 删除跟随信任开关（S3 初始为 false，用户确认过才置 true）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncTrust {
    pub push_delete_follow: bool,
    pub pull_delete_follow: bool,
}

/// 拉取范围：勾选的笔记本 ID（P0-15）
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PullScope {
    pub notebook_ids: Vec<String>,
}

/// 同步记录整体结构（version=RECORD_VERSION；字段序 = 持久化键序，与 Electron 版一致）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SiyuanSyncRecord {
    pub version: u32,
    /// 本知识库在思源侧的身份 ID（首次同步时生成；记录丢失后须按 1.8 恢复）
    pub vault_id: String,
    /// 思源地址指纹（SHA-256，不含 Token）：换了实例即指纹不符
    pub endpoint_fp: String,
    pub trust: SyncTrust,
    /// 推送去向笔记本 ID（空串=尚未确认，命中 target-unconfirmed）
    pub target: String,
    pub pull_scope: PullScope,
    pub items: BTreeMap<String, SyncItemRecord>,
    pub assets: BTreeMap<String, SyncRecordAsset>,
    pub media_local: BTreeMap<String, SyncRecordMediaLocal>,
    pub tombstones: BTreeMap<String, SyncRecordTombstone>,
    /// 最近运行汇总（最多 LAST_RUNS_MAX 条，含被中断的那次）
    pub last_runs: Vec<SyncRunSummary>,
}

/// 笔记 → 思源关联（界面徽标与 MCP 只读返回用；无关联返回 None）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncAssociation {
    pub doc_id: String,
    pub notebook_id: String,
    /// 来源路径（思源 hpath，如「工作笔记/项目/某文档」）
    pub h_path: String,
    /// 关联来源：push=推送建立；pull=拉取建立
    pub origin: SyncOrigin,
    /// 上次同步时间（ISO 8601 UTC）
    pub synced_at: String,
    /// 含不完整内容（降级转换，P0-14 徽标）
    pub lossy: bool,
    /// 媒体不完整（P0-19 徽标）
    pub media_incomplete: bool,
}

/// load() 结果
#[derive(Debug)]
pub struct SyncLoadResult {
    pub record: SiyuanSyncRecord,
    /// 身份不可信（记录损坏被重置）：引擎须先按 1.8 恢复 vaultId 归属
    pub identity_untrusted: bool,
    /// 损坏记录的隔离文件路径（未损坏为 None）
    pub quarantined_path: Option<String>,
}

/// 空记录（首次使用或损坏重置后的落点）
pub fn empty_record() -> SiyuanSyncRecord {
    SiyuanSyncRecord {
        version: RECORD_VERSION,
        vault_id: String::new(),
        endpoint_fp: String::new(),
        trust: SyncTrust { push_delete_follow: false, pull_delete_follow: false },
        target: String::new(),
        pull_scope: PullScope::default(),
        items: BTreeMap::new(),
        assets: BTreeMap::new(),
        media_local: BTreeMap::new(),
        tombstones: BTreeMap::new(),
        last_runs: Vec::new(),
    }
}

fn re_doc_id() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(super::DOC_ID_PATTERN).expect("doc-id pattern"))
}

fn jstr(v: &serde_json::Value, key: &str) -> String {
    v.get(key).and_then(|x| x.as_str()).unwrap_or("").to_string()
}

fn jnum(v: &serde_json::Value, key: &str) -> u64 {
    v.get(key).and_then(|x| x.as_u64()).unwrap_or(0)
}

fn jbool(v: &serde_json::Value, key: &str) -> bool {
    v.get(key).and_then(|x| x.as_bool()) == Some(true)
}

/// 规范化单项：docId 形态不合法即丢弃该篇（下次同步会重建关联，宁可重扫不可错删）
fn normalize_item(raw: &serde_json::Value) -> Option<SyncItemRecord> {
    let doc_id = jstr(raw, "docId");
    if !re_doc_id().is_match(&doc_id) {
        return None;
    }
    let state = match raw.get("state").and_then(|v| v.as_str()) {
        Some("creating") => SyncItemState::Creating,
        Some("updating") => SyncItemState::Updating,
        Some("deleting-remote") => SyncItemState::DeletingRemote,
        Some("trashing-local") => SyncItemState::TrashingLocal,
        _ => SyncItemState::Synced,
    };
    let flags_val = raw
        .get("flags")
        .filter(|v| v.is_object())
        .cloned()
        .unwrap_or(serde_json::Value::Null);
    Some(SyncItemRecord {
        doc_id,
        notebook_id: jstr(raw, "notebookId"),
        h_path: jstr(raw, "hPath"),
        origin: if raw.get("origin").and_then(|v| v.as_str()) == Some("pull") {
            SyncOrigin::Pull
        } else {
            SyncOrigin::Push
        },
        state,
        synced_hash: jstr(raw, "syncedHash"),
        synced_remote_updated: jstr(raw, "syncedRemoteUpdated"),
        synced_at: jstr(raw, "syncedAt"),
        rebuilt: jbool(raw, "rebuilt"),
        flags: SyncItemFlags {
            lossy: jbool(&flags_val, "lossy"),
            media_incomplete: jbool(&flags_val, "mediaIncomplete"),
        },
    })
}

/// 规范化整份记录：逐段校验，非法条目丢弃、缺失键补默认（容错不抛错）
fn normalize_record(raw: &serde_json::Value) -> SiyuanSyncRecord {
    let mut items = BTreeMap::new();
    if let Some(obj) = raw.get("items").and_then(|v| v.as_object()) {
        for (note_id, value) in obj {
            if !is_uuid(note_id) || !value.is_object() {
                continue;
            }
            if let Some(item) = normalize_item(value) {
                items.insert(note_id.clone(), item);
            }
        }
    }
    let mut assets = BTreeMap::new();
    if let Some(obj) = raw.get("assets").and_then(|v| v.as_object()) {
        for (rel_path, value) in obj {
            if rel_path.is_empty() || rel_path.contains("..") || !value.is_object() {
                continue;
            }
            let remote_path = jstr(value, "remotePath");
            if remote_path.is_empty() {
                continue;
            }
            assets.insert(
                rel_path.clone(),
                SyncRecordAsset {
                    sha256: jstr(value, "sha256"),
                    size: jnum(value, "size"),
                    mtime_ms: jnum(value, "mtimeMs"),
                    remote_path,
                },
            );
        }
    }
    let mut media_local = BTreeMap::new();
    if let Some(obj) = raw.get("mediaLocal").and_then(|v| v.as_object()) {
        for (remote_path, value) in obj {
            if remote_path.is_empty() || !value.is_object() {
                continue;
            }
            let local_rel = jstr(value, "localRel");
            if local_rel.is_empty() {
                continue;
            }
            media_local.insert(
                remote_path.clone(),
                SyncRecordMediaLocal { local_rel, sha256: jstr(value, "sha256"), size: jnum(value, "size") },
            );
        }
    }
    let mut tombstones = BTreeMap::new();
    if let Some(obj) = raw.get("tombstones").and_then(|v| v.as_object()) {
        for (note_id, value) in obj {
            if !is_uuid(note_id) || !value.is_object() {
                continue;
            }
            let kind = match value.get("kind").and_then(|v| v.as_str()) {
                Some("remote-deleted") => TombstoneKind::RemoteDeleted,
                Some("local-deleted") => TombstoneKind::LocalDeleted,
                _ => continue,
            };
            tombstones.insert(
                note_id.clone(),
                SyncRecordTombstone { kind, at: jstr(value, "at"), doc_id: jstr(value, "docId") },
            );
        }
    }
    let pull_scope_raw = raw
        .get("pullScope")
        .filter(|v| v.is_object())
        .cloned()
        .unwrap_or(serde_json::Value::Null);
    let trust_raw = raw
        .get("trust")
        .filter(|v| v.is_object())
        .cloned()
        .unwrap_or(serde_json::Value::Null);
    let notebook_ids = pull_scope_raw
        .get("notebookIds")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.as_str())
                .filter(|s| !s.is_empty())
                .map(str::to_string)
                .collect()
        })
        .unwrap_or_default();
    // lastRuns：对象条目取最近 LAST_RUNS_MAX 条；无法反序列化的条目丢弃（登记偏差，见模块头）
    let mut last_runs: Vec<SyncRunSummary> = Vec::new();
    if let Some(arr) = raw.get("lastRuns").and_then(|v| v.as_array()) {
        let objs: Vec<&serde_json::Value> = arr.iter().filter(|v| v.is_object()).collect();
        let start = objs.len().saturating_sub(LAST_RUNS_MAX);
        for v in &objs[start..] {
            if let Ok(s) = serde_json::from_value::<SyncRunSummary>((*v).clone()) {
                last_runs.push(s);
            }
        }
    }
    SiyuanSyncRecord {
        version: RECORD_VERSION,
        vault_id: jstr(raw, "vaultId"),
        endpoint_fp: jstr(raw, "endpointFp"),
        trust: SyncTrust {
            push_delete_follow: jbool(&trust_raw, "pushDeleteFollow"),
            pull_delete_follow: jbool(&trust_raw, "pullDeleteFollow"),
        },
        target: jstr(raw, "target"),
        pull_scope: PullScope { notebook_ids },
        items,
        assets,
        media_local,
        tombstones,
        last_runs,
    }
}

/// 同步记录存储
pub struct SiyuanSyncStore {
    file_path: PathBuf,
    record: SiyuanSyncRecord,
    untrusted: bool,
}

impl SiyuanSyncStore {
    pub fn new(kb_root: &Path) -> Self {
        Self {
            file_path: kb_root.join(".kbmeta").join(SYNC_RECORD_FILE),
            record: empty_record(),
            untrusted: false,
        }
    }

    /// 记录文件路径（.kbmeta/siyuan-sync.json）
    pub fn file_path(&self) -> &Path {
        &self.file_path
    }

    /// 加载同步记录：
    /// - 文件不存在 → 空记录（全新知识库，身份正常，首次同步生成 vaultId）；
    /// - 解析失败 / 版本不符 → 隔离现场为 *.corrupt-<时间戳>（不丢弃），
    ///   重置空记录并标记身份不可信；
    /// - 其余文件错误（占用/权限）→ 抛错，不猜测内容。
    pub fn load(&mut self) -> Result<SyncLoadResult> {
        let text = match std::fs::read_to_string(&self.file_path) {
            Ok(t) => t,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                self.record = empty_record();
                self.untrusted = false;
                return Ok(SyncLoadResult {
                    record: self.record.clone(),
                    identity_untrusted: false,
                    quarantined_path: None,
                });
            }
            Err(e) => {
                return Err(CoreError::Io(format!("读取同步记录失败：{e}")));
            }
        };
        let parsed: serde_json::Value = serde_json::from_str(&text).unwrap_or(serde_json::Value::Null);
        let version_ok = parsed.is_object()
            && parsed.get("version").and_then(|v| v.as_u64()) == Some(u64::from(RECORD_VERSION));
        if !version_ok {
            let moved = self.quarantine();
            self.record = empty_record();
            self.untrusted = true;
            return Ok(SyncLoadResult {
                record: self.record.clone(),
                identity_untrusted: true,
                quarantined_path: moved,
            });
        }
        self.record = normalize_record(&parsed);
        self.untrusted = false;
        Ok(SyncLoadResult {
            record: self.record.clone(),
            identity_untrusted: false,
            quarantined_path: None,
        })
    }

    /// 把损坏/版本不符的记录移到 *.corrupt-<时间戳>（保留现场）；失败返回 None
    fn quarantine(&self) -> Option<String> {
        let iso = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
        let stamp = iso.replace(':', "-").replace('.', "-");
        let target = format!("{}.corrupt-{stamp}", self.file_path.display());
        match std::fs::rename(&self.file_path, &target) {
            Ok(()) => Some(target),
            Err(_) => None,
        }
    }

    /// 原子写盘（tmp + rename）；version 恒为当前结构版本
    pub fn save(&mut self) -> Result<()> {
        self.record.version = RECORD_VERSION;
        let json = serde_json::to_string_pretty(&self.record)
            .map_err(|e| CoreError::Io(format!("序列化同步记录失败：{e}")))?;
        safe_fs::atomic_write_str(&self.file_path, &json)?;
        Ok(())
    }

    /// 当前记录（只读）：需要修改用 record_mut，改完必须 save() 落盘
    pub fn record(&self) -> &SiyuanSyncRecord {
        &self.record
    }

    /// 当前记录（可变）：调用方可直接修改，改完必须 save() 落盘
    pub fn record_mut(&mut self) -> &mut SiyuanSyncRecord {
        &mut self.record
    }

    /// 笔记 → 思源关联（界面徽标与 MCP 只读返回用；无关联返回 None）
    pub fn get_association(&self, note_id: &str) -> Option<SyncAssociation> {
        let item = self.record.items.get(note_id)?;
        if item.doc_id.is_empty() {
            return None;
        }
        Some(SyncAssociation {
            doc_id: item.doc_id.clone(),
            notebook_id: item.notebook_id.clone(),
            h_path: item.h_path.clone(),
            origin: item.origin,
            synced_at: item.synced_at.clone(),
            lossy: item.flags.lossy,
            media_incomplete: item.flags.media_incomplete,
        })
    }

    /// 身份是否不可信（记录损坏重置后为 true，引擎恢复 vaultId 归属后调 mark_identity_trusted）
    pub fn is_identity_untrusted(&self) -> bool {
        self.untrusted
    }

    /// 引擎完成 vaultId 恢复（1.8）后标记身份可信
    pub fn mark_identity_trusted(&mut self) {
        self.untrusted = false;
    }
}