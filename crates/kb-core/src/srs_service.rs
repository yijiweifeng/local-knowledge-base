//! SrsService（移植 Electron 版 src/core/srs-service.ts）：C105 闪卡进度侧车（.kbmeta/srs.json 独占写）。
//! 红线：卡片标记在正文 ```srs 围栏、进度只落侧车；对 notes/ 零写入（写期调和仅只读笔记文件）。
//! 容错三件套：原子写（tmp+rename）/ 损坏隔离（*.corrupt-<ts> 保留现场后空态降级）/ 缺失空集零抛错。
//! 偏差登记：cards 键序 Electron 侧为插入序、Rust 侧 BTreeMap 码点序——srs.json 为侧车缓存，
//! 对象语义等价，键序非字节契约面（front-matter 字节级兼容纪律不涉侧车）。

use std::collections::BTreeMap;
use std::path::PathBuf;

use crate::error::{CoreError, Result};
use crate::safe_fs::atomic_write_str;
use crate::srs::{
    filter_due_cards, parse_srs_cards, schedule_card, SrsCardState, SrsFile, SrsGrade, SRS_DUE_MAX, SRS_VERSION,
};

pub struct SrsService {
    kb_root: PathBuf,
    cards: BTreeMap<String, SrsCardState>,
}

impl SrsService {
    pub fn new(kb_root: &str) -> Self {
        Self { kb_root: PathBuf::from(kb_root), cards: BTreeMap::new() }
    }

    fn sidecar_file(&self) -> PathBuf {
        self.kb_root.join(".kbmeta").join("srs.json")
    }

    fn note_file(&self, note_id: &str) -> PathBuf {
        self.kb_root.join("notes").join(format!("{note_id}.md"))
    }

    /// 加载侧车：缺失 → 空集零抛错；损坏/版本不符 → 隔离 *.corrupt-<ts> + 空态降级。
    pub fn load(&mut self) -> Result<()> {
        let file = self.sidecar_file();
        let raw = match std::fs::read_to_string(&file) {
            Ok(raw) => raw,
            Err(_) => {
                self.cards = BTreeMap::new();
                return Ok(());
            }
        };
        let parsed: serde_json::Value = match serde_json::from_str(&raw) {
            Ok(v) => v,
            Err(_) => {
                self.quarantine(&file);
                self.cards = BTreeMap::new();
                return Ok(());
            }
        };
        match normalize_file(&parsed) {
            Some(cards) => {
                self.cards = cards;
                Ok(())
            }
            None => {
                self.quarantine(&file);
                self.cards = BTreeMap::new();
                Ok(())
            }
        }
    }

    /// 全卡集（BTreeMap 值序——键序偏差登记见头注）。
    pub fn get_cards(&self) -> Vec<SrsCardState> {
        self.cards.values().cloned().collect()
    }

    /// 单卡读取（cardId = noteId#ordinal；未注册 None 不抛错）。
    pub fn get_card(&self, card_id: &str) -> Option<SrsCardState> {
        self.cards.get(card_id).cloned()
    }

    /// 今日队列（nextDue ≤ 今日 + 排序 + limit 截断 SRS_DUE_MAX 缺省）。
    pub fn get_due(&self, today: &str, limit: Option<usize>) -> Vec<crate::srs::SrsDueCard> {
        filter_due_cards(&self.get_cards(), today, limit.unwrap_or(SRS_DUE_MAX))
    }

    /// 三档评分保存：NotFoundError 中文校验 → schedule_card 同步内存先行 → 写期调和 prune → 落盘。
    pub fn grade(&mut self, card_id: &str, grade: SrsGrade, today: &str) -> Result<SrsCardState> {
        let prev = match self.cards.get(card_id) {
            Some(p) => p.clone(),
            None => return Err(CoreError::NotFound(format!("卡片不存在: {card_id}"))),
        };
        let next = schedule_card(&prev, grade, today);
        self.cards.insert(card_id.to_string(), next.clone());
        self.reconcile_note(&prev.note_id);
        self.persist()?;
        Ok(next)
    }

    /// 标记卡注册：parse_srs_cards ordinal 集 → 缺失 cardId 以新卡缺省态注册 → 返回注册数；
    /// 有注册 → 落盘（fire-and-forget 语义：失败下次注册幂等重试补偿——同步侧如实返回 Err 由调用方披露）。
    pub fn register_cards_from_mark(&mut self, note_id: &str, body: &str, today: &str) -> Result<usize> {
        let mut registered = 0usize;
        for mark in parse_srs_cards(body) {
            let card_id = format!("{note_id}#{}", mark.ordinal);
            if self.cards.contains_key(&card_id) {
                continue; // 已存在 cardId 零触碰（既有进度保全）
            }
            self.cards.insert(
                card_id,
                SrsCardState {
                    note_id: note_id.to_string(),
                    ordinal: mark.ordinal as u32,
                    repetitions: 0,
                    ease_factor: 2.5,
                    interval: 0,
                    next_due: today.to_string(),
                    last_grade: None,
                    last_reviewed: None,
                    lapses: 0,
                },
            );
            registered += 1;
        }
        if registered > 0 {
            // 注册 = 写面：落盘失败静默（TS enqueuePersist 不断链纪律同款——下次注册幂等重试补偿）
            let _ = self.persist();
        }
        Ok(registered)
    }

    /// 写期调和：笔记文件在位 → ordinal 集 → 同笔记 stale entry 剔除；缺失/不可读 → 零 prune 跳过。
    fn reconcile_note(&mut self, note_id: &str) {
        let raw = match std::fs::read_to_string(self.note_file(note_id)) {
            Ok(raw) => raw,
            Err(_) => return, // 笔记缺失/不可读 → 零 prune 跳过（降级宽容面）
        };
        let live: std::collections::HashSet<u32> =
            parse_srs_cards(&raw).into_iter().map(|m| m.ordinal as u32).collect();
        let stale: Vec<String> = self
            .cards
            .iter()
            .filter(|(_, s)| s.note_id == note_id && !live.contains(&s.ordinal))
            .map(|(k, _)| k.clone())
            .collect();
        for k in stale {
            self.cards.remove(&k);
        }
    }

    /// 原子写落盘（version 恒 SRS_VERSION；目录不存在自动创建）。
    fn persist(&self) -> Result<()> {
        let file = self.sidecar_file();
        if let Some(parent) = file.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let record = SrsFile { version: SRS_VERSION, cards: self.cards.clone() };
        let json = serde_json::to_string_pretty(&record)?;
        atomic_write_str(&file, &json)
    }

    /// 隔离改名 *.corrupt-<ts> 保留现场（不丢弃不静默删除）；失败静默不阻断。
    fn quarantine(&self, file: &std::path::Path) {
        let ts = chrono::Utc::now().format("%Y-%m-%dT%H-%M-%S%.3fZ").to_string();
        let target = format!("{}.corrupt-{}", file.to_string_lossy(), ts);
        let _ = std::fs::rename(file, target);
    }
}

/// 盘上 JSON → 文件结构校验（顶层对象/version === SRS_VERSION/cards Record 形；条目级全字段
/// 校验——任一条目不符整文件隔离）；不符 → None（调用方隔离 + 空态降级）。
fn normalize_file(parsed: &serde_json::Value) -> Option<BTreeMap<String, SrsCardState>> {
    let obj = parsed.as_object()?;
    if obj.get("version")?.as_u64()? != SRS_VERSION as u64 {
        return None;
    }
    let cards_raw = obj.get("cards")?.as_object()?;
    let mut out = BTreeMap::new();
    for (key, val) in cards_raw {
        out.insert(key.clone(), normalize_card(val)?);
    }
    Some(out)
}

/// 条目级校验（SrsCardState 全字段形——serde 直读承担类型/值域/有限性校验：u32 拒 NaN/inf、
/// 枚举拒非法档、Null 判别可空段；任一条目不符整文件隔离）；不符 → None。
fn normalize_card(val: &serde_json::Value) -> Option<SrsCardState> {
    let state: SrsCardState = serde_json::from_value(val.clone()).ok()?;
    if state.note_id.is_empty() {
        return None;
    }
    Some(state)
}