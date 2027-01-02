//! PrefsService：置顶与最近存储（.kbmeta/prefs.json，与 Electron 版 src/core/prefs-service.ts 对齐）。
//! 写权限归 PrefsService 独占；笔记 .md / front-matter 零接触。

use std::collections::BTreeMap;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::error::Result;
use crate::safe_fs::atomic_write_str;
use crate::vault::VaultService;

const PREFS_VERSION: u32 = 4;
const RECENT_MAX: usize = 20;
const QUERY_HISTORY_MAX: usize = 10;

/// 置顶与最近存储结构。
#[derive(Debug, Clone, Serialize, Deserialize)]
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
        }
    }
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

    /// 读取 prefs（缺失/损坏时回落默认空态）。
    pub fn get(&self) -> Result<PrefsData> {
        let path = self.prefs_path();
        if !path.exists() {
            return Ok(PrefsData::default());
        }
        let raw = std::fs::read_to_string(&path)?;
        match serde_json::from_str::<PrefsData>(&raw) {
            Ok(mut data) => {
                data.version = PREFS_VERSION;
                Ok(data)
            }
            Err(_) => Ok(PrefsData::default()),
        }
    }

    fn save(&self, data: &PrefsData) -> Result<()> {
        let json = serde_json::to_string_pretty(data)?;
        atomic_write_str(&self.prefs_path(), &json)
    }

    /// 置顶切换。
    pub fn toggle_pin(&self, id: &str) -> Result<PrefsData> {
        let mut data = self.get()?;
        if let Some(pos) = data.pins.iter().position(|p| p == id) {
            data.pins.remove(pos);
        } else {
            data.pins.push(id.to_string());
        }
        self.save(&data)?;
        Ok(data)
    }

    /// 记录最近访问（MRU，上限 RECENT_MAX）。
    pub fn record_recent(&self, id: &str) -> Result<PrefsData> {
        let mut data = self.get()?;
        data.recent.retain(|r| r != id);
        data.recent.insert(0, id.to_string());
        data.recent.truncate(RECENT_MAX);
        self.save(&data)?;
        Ok(data)
    }

    /// 设置标签颜色。
    pub fn set_tag_color(&self, tag: &str, color: &str) -> Result<PrefsData> {
        let mut data = self.get()?;
        data.tag_colors.insert(tag.to_string(), color.to_string());
        self.save(&data)?;
        Ok(data)
    }

    /// 记录搜索词（MRU，上限 QUERY_HISTORY_MAX）。
    pub fn record_query(&self, q: &str) -> Result<PrefsData> {
        let q = q.trim();
        if q.is_empty() {
            return self.get();
        }
        let mut data = self.get()?;
        data.queries.retain(|item| item != q);
        data.queries.insert(0, q.to_string());
        data.queries.truncate(QUERY_HISTORY_MAX);
        self.save(&data)?;
        Ok(data)
    }

    /// 设置笔记锁定。
    pub fn set_lock(&self, id: &str, locked: bool) -> Result<PrefsData> {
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
}
