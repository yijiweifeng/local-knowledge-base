//! PrefsService：置顶/最近/颜色/查询历史/媒体态/视图态/智能文件夹存储
//! （.kbmeta/prefs.json，与 Electron 版 src/core/prefs-service.ts 对齐）。
//! 写权限归 PrefsService 独占；笔记 .md / front-matter 零接触。
//!
//! 校验与 normalize 口径（TS 同构）：
//! - togglePin/recordRecent/setLock：assertValidId——UUID 形态校验，非法抛
//!   「笔记 id 非法（须为 UUID 形态）：{id}」（prefs 专属文案，与 vault assert_note_id 不同源）；
//! - recent 剪枝：notes/<id>.md 不存在即剔除（get/togglePin/recordRecent 都剪；
//!   pins 不剪——UNCLEAR-2 裁定）；
//! - 颜色键白名单 TAG_COLOR_KEYS（constants 单一来源）；setTagColor/setNoteColor：
//!   colorKey null/空串 → 删除键（清除无色）；非空且 ∉ 白名单 → 「无效的颜色键」；
//! - setMediaState/setViewState：部分合并语义——提供字段 normalize 写入 / 省略字段保持现值 /
//!   皆缺（或皆非法）→ 原样返回零 IO；非法值字段级回落默认（宽松静默零 VALIDATION 面）；
//! - setSmartFolders：全量替换 + normalizeSmartFolders 宽松 normalize（非法项剔除/name trim）。
//!
//! 偏差登记：TS 进程内 promise 链串行化——Rust 单命令同步执行天然串行，无需队列；
//! TS 版本迁移分支（v1/v2/v3 → v4）——Rust 读取仅认 v4（老版本文件回落空态——简化口径）；
//! SmartFolder.type 域外值经枚举反序列化在命令层报错（TS 静默回落 null——渲染层恒发
//! 合法域，偏差可接受）。

use std::collections::BTreeMap;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::safe_fs::atomic_write_str;
use crate::types::NoteType;
use crate::vault::{is_uuid, VaultService};

const PREFS_VERSION: u32 = 4;
const RECENT_MAX: usize = 20;
const QUERY_HISTORY_MAX: usize = 10;

/// 颜色键白名单（shared/constants TAG_COLOR_KEYS 单一来源）。
const TAG_COLOR_KEYS: [&str; 8] = ["red", "orange", "amber", "green", "sky", "indigo", "violet", "pink"];

/// 视图模式域（shared/types ListViewMode 六值——expert-team-25 it1 值域五→六同谱）。
const VIEW_MODES: [&str; 6] = ["list", "calendar", "database", "weekly", "review", "graph"];

/// 数据库子视图域（table|board——C84 缺省表格）。
const DB_SUB_VIEWS: [&str; 2] = ["table", "board"];

/// split ratio 界值（§2.3 拖拽 0.2-0.8 clamp + §2.4 缺省/非法 0.5）。
const SPLIT_RATIO_MIN: f64 = 0.2;
const SPLIT_RATIO_MAX: f64 = 0.8;
const SPLIT_RATIO_DEFAULT: f64 = 0.5;

/// 分屏布局态（viewState.split 子键；enabled 缺省 false / ratio 缺省 0.5 clamp [0.2,0.8]）。
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SplitState {
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub enabled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub ratio: Option<f64>,
}

/// 视图态（viewState；字段级宽容——缺键回落 list/table，与 Electron normalize 同口径）。
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ViewState {
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub view_mode: Option<String>,
    #[serde(rename = "dbSubView", skip_serializing_if = "Option::is_none", default)]
    pub db_sub_view: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub split: Option<SplitState>,
}

/// setViewState 载荷（部分合并语义：None = 省略字段保持现值）。
#[derive(Debug, Clone, Default)]
pub struct ViewStatePatch {
    pub view_mode: Option<String>,
    pub db_sub_view: Option<String>,
    pub split: Option<SplitPatch>,
}

/// setViewState split 子载荷（enabled/ratio 各自 None = 省略保持）。
#[derive(Debug, Clone, Default)]
pub struct SplitPatch {
    pub enabled: Option<bool>,
    pub ratio: Option<f64>,
}

/// 智能文件夹（命名过滤快照；type/tag null = 不限，query 空串 = 不限）。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SmartFolder {
    pub id: String,
    pub name: String,
    pub r#type: Option<NoteType>,
    pub tag: Option<String>,
    pub query: String,
}

/// 置顶与最近存储结构（JSON 键 camelCase——TS PrefsData 契约同构；显式 rename 键不受影响）。
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrefsData {
    pub version: u32,
    #[serde(default)]
    pub pins: Vec<String>,
    #[serde(default)]
    pub recent: Vec<String>,
    #[serde(default)]
    pub tag_colors: BTreeMap<String, String>,
    #[serde(default)]
    pub note_colors: BTreeMap<String, String>,
    #[serde(default)]
    pub queries: Vec<String>,
    #[serde(rename = "lastBackupAt", default)]
    pub last_backup_at: Option<String>,
    #[serde(default)]
    pub locks: Vec<String>,
    #[serde(rename = "mediaPositions", default)]
    pub media_positions: BTreeMap<String, f64>,
    #[serde(rename = "mediaVolume", default = "default_volume")]
    pub media_volume: f64,
    /// 视图态（可选段——键缺失 = 默认 list/table 天然成立，零键增量惯例）。
    #[serde(rename = "viewState", skip_serializing_if = "Option::is_none", default)]
    pub view_state: Option<ViewState>,
    /// 智能文件夹（必选段——老文件缺字段补默认 []）。
    #[serde(rename = "smartFolders", default)]
    pub smart_folders: Vec<SmartFolder>,
}

fn default_volume() -> f64 {
    1.0
}

impl Default for PrefsData {
    fn default() -> Self {
        Self {
            version: PREFS_VERSION,
            pins: Vec::new(),
            recent: Vec::new(),
            tag_colors: BTreeMap::new(),
            note_colors: BTreeMap::new(),
            queries: Vec::new(),
            last_backup_at: None,
            locks: Vec::new(),
            media_positions: BTreeMap::new(),
            media_volume: 1.0,
            view_state: None,
            smart_folders: Vec::new(),
        }
    }
}

/// assertValidId（prefs 专属文案——togglePin/recordRecent/setLock 入口校验）。
fn assert_valid_id(id: &str) -> Result<()> {
    if !is_uuid(id) {
        return Err(CoreError::Validation(format!("笔记 id 非法（须为 UUID 形态）：{id}")));
    }
    Ok(())
}

/// viewMode 字段级 normalize：∉ 六值域 → 回落 list（宽松静默零 VALIDATION 面）。
fn normalize_view_mode(value: &str) -> String {
    if VIEW_MODES.contains(&value) {
        value.to_string()
    } else {
        "list".to_string()
    }
}

/// dbSubView 字段级 normalize：∉ {table,board} → 回落 table。
fn normalize_db_sub_view(value: &str) -> String {
    if DB_SUB_VIEWS.contains(&value) {
        value.to_string()
    } else {
        "table".to_string()
    }
}

/// ratio 有限数钳制 [0.2, 0.8]（越界钳制非拒绝——§2.3 分隔条拖拽界）；非有限 → 0.5。
fn normalize_split_ratio(ratio: f64) -> f64 {
    if ratio.is_finite() {
        ratio.clamp(SPLIT_RATIO_MIN, SPLIT_RATIO_MAX)
    } else {
        SPLIT_RATIO_DEFAULT
    }
}

/// split 写合并面 normalize（部分合并语义：提供字段规范化写入 / 省略字段保持现值；
/// 提供非法值回落默认非保持——enabled Some(bool) 恒合法 / ratio 非有限 → 0.5）。
fn normalize_split_patch(patch: Option<&SplitPatch>, current: Option<&SplitState>) -> SplitState {
    let base_enabled = current.map(|s| s.enabled == Some(true)).unwrap_or(false);
    let base_ratio = current
        .and_then(|s| s.ratio)
        .filter(|r| r.is_finite())
        .map(|r| normalize_split_ratio(r))
        .unwrap_or(SPLIT_RATIO_DEFAULT);
    match patch {
        None => SplitState {
            enabled: Some(base_enabled),
            ratio: Some(base_ratio),
        },
        Some(p) => SplitState {
            enabled: Some(p.enabled.unwrap_or(base_enabled)),
            ratio: Some(p.ratio.map(normalize_split_ratio).unwrap_or(base_ratio)),
        },
    }
}

/// 智能文件夹项 normalize（宽松口径：id 空剔除（不 trim——TS 同构）、name trim 空剔除、
/// tag 非空串否则 None、query 原样（不 trim）；type 域外不可达——枚举反序列化闸前置）。
fn normalize_smart_folder(folder: &SmartFolder) -> Option<SmartFolder> {
    if folder.id.is_empty() {
        return None;
    }
    let name = folder.name.trim();
    if name.is_empty() {
        return None;
    }
    Some(SmartFolder {
        id: folder.id.clone(),
        name: name.to_string(),
        r#type: folder.r#type.clone(),
        tag: folder.tag.as_deref().filter(|t| !t.is_empty()).map(|t| t.to_string()),
        query: folder.query.clone(),
    })
}

pub struct PrefsService {
    vault: VaultService,
}

impl PrefsService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault }
    }

    fn prefs_path(&self) -> PathBuf {
        self.vault.meta_dir().join("prefs.json")
    }

    /// 读取 prefs（缺失/损坏时回落默认空态；recent 剪枝后返回）。
    pub fn get(&self) -> Result<PrefsData> {
        let path = self.prefs_path();
        if !path.exists() {
            return Ok(PrefsData::default());
        }
        let raw = std::fs::read_to_string(&path)?;
        match serde_json::from_str::<PrefsData>(&raw) {
            Ok(mut data) => {
                data.version = PREFS_VERSION;
                data.recent = self.prune_recent(&data.recent);
                Ok(data)
            }
            Err(_) => Ok(PrefsData::default()),
        }
    }

    fn save(&self, data: &PrefsData) -> Result<()> {
        let json = serde_json::to_string_pretty(data)?;
        atomic_write_str(&self.prefs_path(), &json)
    }

    /// recent 剪枝：notes/<id>.md 不存在即剔除（≤RECENT_MAX 次 stat，廉价；不解析 front-matter）。
    fn prune_recent(&self, ids: &[String]) -> Vec<String> {
        ids.iter()
            .filter(|id| self.vault.notes_dir().join(format!("{id}.md")).exists())
            .cloned()
            .collect()
    }

    /// 置顶切换：UUID 校验 → 增删 → recent 剪枝 → 落盘 → 返回更新数据。
    pub fn toggle_pin(&self, id: &str) -> Result<PrefsData> {
        assert_valid_id(id)?;
        let mut data = self.get()?;
        if let Some(pos) = data.pins.iter().position(|p| p == id) {
            data.pins.remove(pos);
        } else {
            data.pins.push(id.to_string());
        }
        data.recent = self.prune_recent(&data.recent);
        self.save(&data)?;
        Ok(data)
    }

    /// 记录最近访问：UUID 校验 → MRU 去重前置 → 截断 RECENT_MAX → 剪枝 → 落盘。
    pub fn record_recent(&self, id: &str) -> Result<PrefsData> {
        assert_valid_id(id)?;
        let mut data = self.get()?;
        data.recent.retain(|r| r != id);
        data.recent.insert(0, id.to_string());
        data.recent.truncate(RECENT_MAX);
        data.recent = self.prune_recent(&data.recent);
        self.save(&data)?;
        Ok(data)
    }

    /// 设置标签颜色：tag trim 空 → 「标签不能为空」；color null/空串 → 删除键；
    /// 非空且 ∉ TAG_COLOR_KEYS → 「无效的颜色键」。
    pub fn set_tag_color(&self, tag: &str, color: Option<&str>) -> Result<PrefsData> {
        let name = tag.trim();
        if name.is_empty() {
            return Err(CoreError::Validation("标签不能为空".into()));
        }
        if let Some(c) = color.filter(|c| !c.is_empty()) {
            if !TAG_COLOR_KEYS.contains(&c) {
                return Err(CoreError::Validation("无效的颜色键".into()));
            }
        }
        let mut data = self.get()?;
        match color.filter(|c| !c.is_empty()) {
            Some(c) => {
                data.tag_colors.insert(name.to_string(), c.to_string());
            }
            None => {
                data.tag_colors.remove(name);
            }
        }
        self.save(&data)?;
        Ok(data)
    }

    /// 设置笔记颜色（setTagColor 镜像）：id trim 空 → 「笔记 id 不能为空」；
    /// color null/空串 → 删除键；非空且 ∉ TAG_COLOR_KEYS → 「无效的颜色键」。
    pub fn set_note_color(&self, id: &str, color: Option<&str>) -> Result<PrefsData> {
        let note_id = id.trim();
        if note_id.is_empty() {
            return Err(CoreError::Validation("笔记 id 不能为空".into()));
        }
        if let Some(c) = color.filter(|c| !c.is_empty()) {
            if !TAG_COLOR_KEYS.contains(&c) {
                return Err(CoreError::Validation("无效的颜色键".into()));
            }
        }
        let mut data = self.get()?;
        match color.filter(|c| !c.is_empty()) {
            Some(c) => {
                data.note_colors.insert(note_id.to_string(), c.to_string());
            }
            None => {
                data.note_colors.remove(note_id);
            }
        }
        self.save(&data)?;
        Ok(data)
    }

    /// 记录搜索词 / 清除历史（一频道两态）：clear=true → queries 置空落盘；
    /// 否则 q trim 空 → 原样返回不落盘；非空 → MRU 置顶 + 截断 QUERY_HISTORY_MAX。
    pub fn record_query(&self, q: &str, clear: bool) -> Result<PrefsData> {
        if clear {
            let mut data = self.get()?;
            data.queries = Vec::new();
            self.save(&data)?;
            return Ok(data);
        }
        let q = q.trim();
        if q.is_empty() {
            return self.get(); // 空查询不写入（原样返回，不落盘）
        }
        let mut data = self.get()?;
        data.queries.retain(|item| item != q);
        data.queries.insert(0, q.to_string());
        data.queries.truncate(QUERY_HISTORY_MAX);
        self.save(&data)?;
        Ok(data)
    }

    /// 删除单条搜索历史：trim 空 / 不存在项 → 原样返回不落盘（零 IO）；命中 → 剔除 + 落盘。
    pub fn remove_query(&self, q: &str) -> Result<PrefsData> {
        let q = q.trim();
        if q.is_empty() {
            return self.get();
        }
        let mut data = self.get()?;
        if !data.queries.iter().any(|item| item == q) {
            return Ok(data); // 不存在项：原样返回不落盘
        }
        data.queries.retain(|item| item != q);
        self.save(&data)?;
        Ok(data)
    }

    /// 设置媒体播放状态（部分合并语义）：positions 提供 → normalize 后整体替换；
    /// volume 提供且 [0,1] 有限 → 置 mediaVolume；两者皆缺/皆非法 → 原样返回零 IO。
    pub fn set_media_state(&self, positions: Option<&BTreeMap<String, f64>>, volume: Option<f64>) -> Result<PrefsData> {
        let norm_positions = positions.map(|p| {
            p.iter()
                .filter(|(k, v)| !k.is_empty() && v.is_finite() && **v >= 0.0)
                .map(|(k, v)| (k.clone(), *v))
                .collect::<BTreeMap<String, f64>>()
        });
        let norm_volume = volume.filter(|v| v.is_finite() && *v >= 0.0 && *v <= 1.0);
        if norm_positions.is_none() && norm_volume.is_none() {
            return self.get(); // 两字段皆缺/皆非法：原样返回不落盘（零 IO）
        }
        let mut data = self.get()?;
        if let Some(p) = norm_positions {
            data.media_positions = p;
        }
        if let Some(v) = norm_volume {
            data.media_volume = v;
        }
        self.save(&data)?;
        Ok(data)
    }

    /// 设置视图态（部分合并语义）：viewMode/dbSubView/split 提供 → normalize 写入；
    /// 省略保持现值；三字段皆缺 → 原样返回零 IO；split 提供或有现值 → 合并写键
    /// （皆无 → 不写键——零键增量惯例，getData 读齐回落默认）。
    pub fn set_view_state(&self, patch: &ViewStatePatch) -> Result<PrefsData> {
        let split_provided = patch.split.is_some();
        if patch.view_mode.is_none() && patch.db_sub_view.is_none() && !split_provided {
            return self.get(); // 三字段皆缺：原样返回不落盘（零 IO）
        }
        let mut data = self.get()?;
        let current = data.view_state.clone().unwrap_or_default();
        // 现值读齐（老文件缺键回落默认——TS normalizeViewState 读齐语义同构）
        let cur_mode = current
            .view_mode
            .as_deref()
            .map(normalize_view_mode)
            .unwrap_or_else(|| "list".to_string());
        let cur_sub = current
            .db_sub_view
            .as_deref()
            .map(normalize_db_sub_view)
            .unwrap_or_else(|| "table".to_string());
        let cur_split = current.split.clone();
        let view_mode = patch
            .view_mode
            .as_deref()
            .map(normalize_view_mode)
            .unwrap_or(cur_mode);
        let db_sub_view = patch
            .db_sub_view
            .as_deref()
            .map(normalize_db_sub_view)
            .unwrap_or(cur_sub);
        let split = if split_provided || cur_split.is_some() {
            Some(normalize_split_patch(patch.split.as_ref(), cur_split.as_ref()))
        } else {
            None
        };
        data.view_state = Some(ViewState {
            view_mode: Some(view_mode),
            db_sub_view: Some(db_sub_view),
            split,
        });
        self.save(&data)?;
        Ok(data)
    }

    /// 设置智能文件夹（全量替换语义）：normalizeSmartFolders 宽松 normalize
    /// （非法项剔除/name trim）；空数组合法（= 清空全部）。
    pub fn set_smart_folders(&self, folders: &[SmartFolder]) -> Result<PrefsData> {
        let mut data = self.get()?;
        data.smart_folders = folders.iter().filter_map(normalize_smart_folder).collect();
        self.save(&data)?;
        Ok(data)
    }

    /// 设置笔记锁定：UUID 校验 → 幂等增删 → 落盘。
    pub fn set_lock(&self, id: &str, locked: bool) -> Result<PrefsData> {
        assert_valid_id(id)?;
        let mut data = self.get()?;
        if locked {
            if !data.locks.iter().any(|l| l == id) {
                data.locks.push(id.to_string());
            }
        } else {
            data.locks.retain(|l| l != id);
        }
        self.save(&data)?;
        Ok(data)
    }

    /// 记录最近一次备份成功时刻（ISO 8601；BackupService 成功终态 best-effort 调用，
    /// BackupScheduler 到期判定锚点——单一事实源 lastBackupAt）。
    pub fn set_last_backup_at(&self, iso: &str) -> Result<()> {
        let mut data = self.get()?;
        data.last_backup_at = Some(iso.to_string());
        self.save(&data)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn service() -> (tempfile::TempDir, PrefsService) {
        let dir = tempfile::tempdir().unwrap();
        let vault = VaultService::new(dir.path().to_str().unwrap(), crate::vault::MediaLayout::default()).unwrap();
        vault.init().unwrap();
        (dir, PrefsService::new(vault))
    }

    const ID_A: &str = "11111111-1111-1111-1111-111111111111";
    const ID_B: &str = "22222222-2222-2222-2222-222222222222";

    #[test]
    fn pin_and_recent_uuid_validation_and_prune() {
        let (_dir, prefs) = service();
        // 非 UUID → prefs 专属文案
        let err = prefs.toggle_pin("not-a-uuid").unwrap_err();
        assert_eq!(err.code(), "VALIDATION");
        assert_eq!(err.to_string(), "笔记 id 非法（须为 UUID 形态）：not-a-uuid");
        assert!(prefs.record_recent(ID_A).is_ok());
        // notes/<id>.md 不存在 → 剪枝剔除
        let data = prefs.get().unwrap();
        assert!(data.recent.is_empty());
        // 建笔记文件后重新记录 → 保留
        let notes_dir = prefs.vault.notes_dir();
        std::fs::write(notes_dir.join(format!("{ID_A}.md")), "---\ntitle: a\n---\nbody").unwrap();
        let data = prefs.record_recent(ID_A).unwrap();
        assert_eq!(data.recent, vec![ID_A.to_string()]);
        // toggle_pin 增删幂等
        let data = prefs.toggle_pin(ID_A).unwrap();
        assert_eq!(data.pins, vec![ID_A.to_string()]);
        let data = prefs.toggle_pin(ID_A).unwrap();
        assert!(data.pins.is_empty());
    }

    #[test]
    fn tag_and_note_color_validation() {
        let (_dir, prefs) = service();
        assert_eq!(prefs.set_tag_color("  ", Some("red")).unwrap_err().to_string(), "标签不能为空");
        assert_eq!(prefs.set_tag_color("工作", Some("puce")).unwrap_err().to_string(), "无效的颜色键");
        let data = prefs.set_tag_color("工作", Some("red")).unwrap();
        assert_eq!(data.tag_colors.get("工作").map(|s| s.as_str()), Some("red"));
        // 空串/None → 删除键
        let data = prefs.set_tag_color("工作", Some("")).unwrap();
        assert!(data.tag_colors.is_empty());
        // setNoteColor 镜像
        assert_eq!(prefs.set_note_color(" ", Some("red")).unwrap_err().to_string(), "笔记 id 不能为空");
        let data = prefs.set_note_color(ID_A, Some("sky")).unwrap();
        assert_eq!(data.note_colors.get(ID_A).map(|s| s.as_str()), Some("sky"));
        let data = prefs.set_note_color(ID_A, None).unwrap();
        assert!(data.note_colors.is_empty());
    }

    #[test]
    fn query_history_mru_and_clear_and_remove() {
        let (_dir, prefs) = service();
        let data = prefs.record_query(" rust ", false).unwrap();
        assert_eq!(data.queries, vec!["rust".to_string()]);
        // trim 空 → 原样返回不落盘
        let data = prefs.record_query("  ", false).unwrap();
        assert_eq!(data.queries, vec!["rust".to_string()]);
        let data = prefs.record_query("tauri", false).unwrap();
        assert_eq!(data.queries, vec!["tauri".to_string(), "rust".to_string()]);
        // 去重置顶
        let data = prefs.record_query("rust", false).unwrap();
        assert_eq!(data.queries, vec!["rust".to_string(), "tauri".to_string()]);
        // remove：不存在项零 IO / 命中剔除
        let data = prefs.remove_query("ghost").unwrap();
        assert_eq!(data.queries.len(), 2);
        let data = prefs.remove_query("rust").unwrap();
        assert_eq!(data.queries, vec!["tauri".to_string()]);
        // clear 一频道两态
        let data = prefs.record_query("tauri", true).unwrap();
        assert!(data.queries.is_empty());
    }

    #[test]
    fn media_state_partial_merge_and_zero_io() {
        let (_dir, prefs) = service();
        // 皆缺 → 零 IO 原样返回（mediaVolume 默认 1）
        let data = prefs.set_media_state(None, None).unwrap();
        assert_eq!(data.media_volume, 1.0);
        // 皆非法（volume 越界）→ 同样零 IO
        let data = prefs.set_media_state(None, Some(1.5)).unwrap();
        assert_eq!(data.media_volume, 1.0);
        // volume 合法 [0,1]
        let data = prefs.set_media_state(None, Some(0.3)).unwrap();
        assert_eq!(data.media_volume, 0.3);
        // positions normalize：脏键值剔除（空键/负值）
        let mut positions = BTreeMap::new();
        positions.insert("a.mp4".to_string(), 12.5);
        positions.insert(String::new(), 3.0);
        positions.insert("b.mp4".to_string(), -1.0);
        let data = prefs.set_media_state(Some(&positions), None).unwrap();
        assert_eq!(data.media_positions.len(), 1);
        assert_eq!(data.media_positions.get("a.mp4"), Some(&12.5));
    }

    #[test]
    fn view_state_normalize_and_split_merge() {
        let (_dir, prefs) = service();
        // 三字段皆缺 → 零 IO（view_state 不写键）
        let data = prefs.set_view_state(&ViewStatePatch::default()).unwrap();
        assert!(data.view_state.is_none());
        // 非法 viewMode → 回落 list；dbSubView board 合法
        let data = prefs
            .set_view_state(&ViewStatePatch {
                view_mode: Some("bogus".into()),
                db_sub_view: Some("board".into()),
                split: None,
            })
            .unwrap();
        let vs = data.view_state.unwrap();
        assert_eq!(vs.view_mode.as_deref(), Some("list"));
        assert_eq!(vs.db_sub_view.as_deref(), Some("board"));
        assert!(vs.split.is_none()); // split 省略且无现值 → 零键增量
        // split 提供 → 合并写（enabled true + ratio 越界钳制 0.8）
        let data = prefs
            .set_view_state(&ViewStatePatch {
                view_mode: None,
                db_sub_view: None,
                split: Some(SplitPatch {
                    enabled: Some(true),
                    ratio: Some(0.95),
                }),
            })
            .unwrap();
        let vs = data.view_state.unwrap();
        let split = vs.split.unwrap();
        assert_eq!(split.enabled, Some(true));
        assert_eq!(split.ratio, Some(0.8));
        // split 省略但有现值 → 保持现值
        let data = prefs.set_view_state(&ViewStatePatch::default()).unwrap();
        let vs = data.view_state.unwrap();
        let split = vs.split.unwrap();
        assert_eq!(split.enabled, Some(true));
        assert_eq!(split.ratio, Some(0.8));
        // ratio 非有限 → 回落 0.5；enabled 省略保持
        let data = prefs
            .set_view_state(&ViewStatePatch {
                split: Some(SplitPatch {
                    enabled: None,
                    ratio: Some(f64::NAN),
                }),
                ..Default::default()
            })
            .unwrap();
        let split = data.view_state.unwrap().split.unwrap();
        assert_eq!(split.ratio, Some(0.5));
        assert_eq!(split.enabled, Some(true));
    }

    #[test]
    fn smart_folders_full_replace_and_normalize() {
        let (_dir, prefs) = service();
        let folders = vec![
            SmartFolder {
                id: "f1".into(),
                name: " 待整理 ".into(),
                r#type: Some(NoteType::Note),
                tag: Some(String::new()), // 空串 → null
                query: " q ".into(),      // 不 trim（TS 同构）
            },
            SmartFolder {
                id: String::new(), // id 空 → 剔除
                name: "x".into(),
                r#type: None,
                tag: None,
                query: String::new(),
            },
            SmartFolder {
                id: "f3".into(),
                name: "   ".into(), // name trim 空 → 剔除
                r#type: None,
                tag: None,
                query: String::new(),
            },
        ];
        let data = prefs.set_smart_folders(&folders).unwrap();
        assert_eq!(data.smart_folders.len(), 1);
        let f = &data.smart_folders[0];
        assert_eq!(f.id, "f1");
        assert_eq!(f.name, "待整理");
        assert_eq!(f.tag, None);
        assert_eq!(f.query, " q ");
        // 空数组合法（清空）
        let data = prefs.set_smart_folders(&[]).unwrap();
        assert!(data.smart_folders.is_empty());
    }

    #[test]
    fn lock_validation_and_idempotence() {
        let (_dir, prefs) = service();
        assert!(prefs.set_lock("bad", true).is_err());
        let data = prefs.set_lock(ID_B, true).unwrap();
        assert_eq!(data.locks, vec![ID_B.to_string()]);
        let data = prefs.set_lock(ID_B, true).unwrap(); // 幂等
        assert_eq!(data.locks.len(), 1);
        let data = prefs.set_lock(ID_B, false).unwrap();
        assert!(data.locks.is_empty());
    }
}