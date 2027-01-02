//! C105 闪卡与间隔重复——SM-2 简化调度 + ```srs 围栏解析纯函数（移植 Electron 版
//! src/shared/srs.ts，口径逐字对齐）。
//!
//! SM-2 简化调度：三档映射 again=q1 lapse（repetitions=0/interval=1/lapses++/EF 不变）；
//! hard=q3（EF−0.14 floor 1.3）；good=q5（EF+0.1 cap 3.0）。EF 先行序：先更新 clamp 后 EF_new，
//! 再 interval = rep===1 ? 1 : rep===2 ? 6 : round(prevInterval × EF_new)。nextDue = 今日 + interval 日。
//!
//! 围栏解析：```srs 围栏两段式（独立 --- 分隔行分界）+ 单段降级容错（answer null）+ 空围栏无效卡
//! 跳过（ordinal 不占文档序）+ 未闭合围栏至文档尾整段卡面宽容；FENCE 状态机同口径。
//! cardId 组合约定：cardId = noteId#ordinal。

use serde::{Deserialize, Serialize};

/// SRS 侧车版本（唯一合法值；版本不符 = 前向损坏防线）。
pub const SRS_VERSION: u32 = 1;
/// 今日队列缺省上限。
pub const SRS_DUE_MAX: usize = 200;

const EF_CAP: f64 = 3.0;
const EF_FLOOR: f64 = 1.3;
const EF_GOOD_DELTA: f64 = 0.1;
const EF_HARD_DELTA: f64 = 0.14;

/// 三档评分线名。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SrsGrade {
    Again,
    Hard,
    Good,
}

/// 卡片进度状态（.kbmeta/srs.json cards 值；字段序 = 持久化键序）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SrsCardState {
    pub note_id: String,
    pub ordinal: u32,
    pub repetitions: u32,
    pub ease_factor: f64,
    pub interval: u32,
    pub next_due: String,
    pub last_grade: Option<SrsGrade>,
    pub last_reviewed: Option<String>,
    pub lapses: u32,
}

/// 围栏解析卡标记（answer null = 单段降级合法形态）。
#[derive(Debug, Clone)]
pub struct SrsCardMark {
    pub ordinal: usize,
    pub question: String,
    pub answer: Option<String>,
    pub raw: String,
}

/// 今日队列卡（filter_due_cards 输出）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SrsDueCard {
    pub card_id: String,
    pub note_id: String,
    pub ordinal: u32,
    pub next_due: String,
    pub interval: u32,
    pub repetitions: u32,
    pub lapses: u32,
}

/// .kbmeta/srs.json 盘上结构。
#[derive(Debug, Serialize, Deserialize)]
pub struct SrsFile {
    pub version: u32,
    pub cards: std::collections::BTreeMap<String, SrsCardState>,
}

/// 今日 ISO 日期（本地时区——编排层注入源）。
pub fn today_iso() -> String {
    chrono::Local::now().format("%Y-%m-%d").to_string()
}

/// 日期加法（日历算术——跨年/跨月/闰年）。
fn add_days_iso(iso: &str, days: i64) -> String {
    let parts: Vec<i64> = iso.split('-').filter_map(|p| p.parse().ok()).collect();
    if parts.len() != 3 {
        return iso.to_string();
    }
    let date = chrono::NaiveDate::from_ymd_opt(parts[0] as i32, parts[1] as u32, parts[2] as u32);
    match date {
        Some(d) => (d + chrono::Duration::days(days)).format("%Y-%m-%d").to_string(),
        None => iso.to_string(),
    }
}

/// SM-2 简化调度纯函数（EF 先行序：先 clamp EF 后算 interval）。
pub fn schedule_card(prev: &SrsCardState, grade: SrsGrade, today: &str) -> SrsCardState {
    let mut ease_factor = prev.ease_factor;
    let repetitions: u32;
    let interval: u32;
    let mut lapses = prev.lapses;
    match grade {
        SrsGrade::Again => {
            // q=1 lapse：归零重学（EF 不变——经典 SM-2 q<3 纪律）
            repetitions = 0;
            interval = 1;
            lapses += 1;
        }
        g => {
            repetitions = prev.repetitions + 1;
            ease_factor = if g == SrsGrade::Good {
                (ease_factor + EF_GOOD_DELTA).min(EF_CAP)
            } else {
                (ease_factor - EF_HARD_DELTA).max(EF_FLOOR)
            };
            interval = if repetitions == 1 {
                1
            } else if repetitions == 2 {
                6
            } else {
                ((prev.interval as f64) * ease_factor).round() as u32
            };
        }
    }
    SrsCardState {
        note_id: prev.note_id.clone(),
        ordinal: prev.ordinal,
        repetitions,
        ease_factor,
        interval,
        next_due: add_days_iso(today, interval as i64),
        last_grade: Some(grade),
        last_reviewed: Some(today.to_string()),
        lapses,
    }
}

/// 今日队列过滤纯函数：nextDue ≤ 今日入队（含逾期）+ 排序 (nextDue asc, noteId asc) + limit 截断。
pub fn filter_due_cards(cards: &[SrsCardState], today: &str, limit: usize) -> Vec<SrsDueCard> {
    let mut due: Vec<&SrsCardState> = cards.iter().filter(|c| c.next_due.as_str() <= today).collect();
    due.sort_by(|a, b| {
        a.next_due
            .cmp(&b.next_due)
            .then_with(|| a.note_id.cmp(&b.note_id))
    });
    due.into_iter()
        .take(limit)
        .map(|c| SrsDueCard {
            card_id: format!("{}#{}", c.note_id, c.ordinal),
            note_id: c.note_id.clone(),
            ordinal: c.ordinal,
            next_due: c.next_due.clone(),
            interval: c.interval,
            repetitions: c.repetitions,
            lapses: c.lapses,
        })
        .collect()
}

/// 围栏闭判定：≤3 前导空格 + 同字符 ≥ fence_len + 至行尾仅空白（wiki_refs 同口径副本先例）。
fn fence_close(line: &str, fence_char: char, fence_len: usize) -> bool {
    let mut spaces = 0;
    let mut idx = 0;
    let bytes = line.as_bytes();
    while idx < bytes.len() && bytes[idx] == b' ' {
        spaces += 1;
        idx += 1;
    }
    if spaces > 3 {
        return false;
    }
    let mut count = 0;
    while idx + count < bytes.len() && bytes[idx + count] as char == fence_char {
        count += 1;
    }
    if count < fence_len {
        return false;
    }
    line[idx + count..].trim().is_empty()
}

/// 围栏内容 → 卡标记（空围栏无效卡 None；两段式 --- 分隔首现界分；单段降级 answer None）。
fn build_srs_mark(content: &[String], ordinal: usize) -> Option<SrsCardMark> {
    let raw = content.join("\n");
    if raw.trim().is_empty() {
        return None; // 空围栏 = 无效卡跳过 + ordinal 不占位
    }
    let sep_idx = content.iter().position(|l| l.trim() == "---");
    match sep_idx {
        None => Some(SrsCardMark {
            ordinal,
            question: raw.trim().to_string(),
            answer: None,
            raw,
        }),
        Some(sep) => {
            let question = content[..sep].join("\n").trim().to_string();
            let answer_raw = content[sep + 1..].join("\n").trim().to_string();
            Some(SrsCardMark {
                ordinal,
                question,
                answer: if answer_raw.is_empty() { None } else { Some(answer_raw) },
                raw,
            })
        }
    }
}

/// 正文 ```srs 围栏解析纯函数（ordinal = 有效卡文档序；未闭合围栏至文档尾宽容）。
pub fn parse_srs_cards(body: &str) -> Vec<SrsCardMark> {
    let lines: Vec<&str> = body.split('\n').collect();
    let mut result: Vec<SrsCardMark> = Vec::new();
    let mut fence: Option<(char, usize)> = None;
    let mut in_srs = false;
    let mut content: Option<Vec<String>> = None;

    for line in &lines {
        if let Some((fc, fl)) = fence {
            if fence_close(line, fc, fl) {
                if in_srs {
                    if let Some(c) = content.take() {
                        if let Some(mark) = build_srs_mark(&c, result.len()) {
                            result.push(mark);
                        }
                    }
                }
                fence = None;
                in_srs = false;
                content = None;
            } else if in_srs {
                if let Some(c) = content.as_mut() {
                    c.push((*line).to_string());
                }
            }
            continue;
        }
        // 围栏开判定 + info-string === 'srs'
        let mut spaces = 0;
        let mut idx = 0;
        let bytes = line.as_bytes();
        while idx < bytes.len() && bytes[idx] == b' ' {
            spaces += 1;
            idx += 1;
        }
        if spaces > 3 || idx >= bytes.len() {
            continue;
        }
        let c = bytes[idx];
        if c != b'`' && c != b'~' {
            continue;
        }
        let mut len = 0;
        while idx + len < bytes.len() && bytes[idx + len] == c {
            len += 1;
        }
        if len < 3 {
            continue;
        }
        let info = line[idx + len..].trim();
        in_srs = info == "srs";
        fence = Some((c as char, len));
        content = if in_srs { Some(Vec::new()) } else { None };
    }
    // 未闭合围栏容错：文档尾仍处 srs 围栏态 = 整段卡面宽容
    if let (Some(_), true) = (fence, in_srs) {
        if let Some(c) = content {
            if let Some(mark) = build_srs_mark(&c, result.len()) {
                result.push(mark);
            }
        }
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    fn card(rep: u32, interval: u32) -> SrsCardState {
        SrsCardState {
            note_id: "n1".into(),
            ordinal: 0,
            repetitions: rep,
            ease_factor: 2.5,
            interval,
            next_due: "2027-01-01".into(),
            last_grade: None,
            last_reviewed: None,
            lapses: 0,
        }
    }

    #[test]
    fn sm2_desksim_values() {
        // rep1 → 1 日；rep2 → 6 日；rep3 = round(6×2.8) = 17；rep4 = round(17×2.9) = 49
        let s1 = schedule_card(&card(0, 0), SrsGrade::Good, "2027-01-01");
        assert_eq!(s1.interval, 1);
        assert_eq!(s1.next_due, "2027-01-02");
        let s2 = schedule_card(&s1, SrsGrade::Good, "2027-01-02");
        assert_eq!(s2.interval, 6);
        let s3 = schedule_card(&s2, SrsGrade::Good, "2027-01-03");
        assert_eq!(s3.interval, 17);
        assert!((s3.ease_factor - 2.8).abs() < 1e-9); // 三次 good：2.5→2.6→2.7→2.8
        let s4 = schedule_card(&s3, SrsGrade::Good, "2027-01-04");
        assert_eq!(s4.interval, 49);
    }

    #[test]
    fn again_lapses_and_ef_unchanged() {
        let s = schedule_card(&card(3, 17), SrsGrade::Again, "2027-01-01");
        assert_eq!(s.repetitions, 0);
        assert_eq!(s.interval, 1);
        assert_eq!(s.lapses, 1);
        assert!((s.ease_factor - 2.5).abs() < 1e-9);
    }

    #[test]
    fn parse_srs_fence_marks() {
        let body = "前言\n```srs\n问题一\n---\n答案一\n```\n普通\n```srs\n单段卡\n```\n";
        let marks = parse_srs_cards(body);
        assert_eq!(marks.len(), 2);
        assert_eq!(marks[0].question, "问题一");
        assert_eq!(marks[0].answer.as_deref(), Some("答案一"));
        assert_eq!(marks[1].ordinal, 1);
        assert_eq!(marks[1].answer, None);
    }

    #[test]
    fn empty_fence_skips_ordinal() {
        let body = "```srs\n\n```\n```srs\n实卡\n```\n";
        let marks = parse_srs_cards(body);
        assert_eq!(marks.len(), 1);
        assert_eq!(marks[0].ordinal, 0);
    }

    #[test]
    fn due_filter_orders_and_limits() {
        let cards = vec![
            SrsCardState { next_due: "2027-01-05".into(), ..card(1, 1) },
            SrsCardState { next_due: "2027-01-01".into(), note_id: "b".into(), ..card(1, 1) },
            SrsCardState { next_due: "2027-01-01".into(), note_id: "a".into(), ..card(1, 1) },
            SrsCardState { next_due: "2027-02-01".into(), ..card(1, 1) },
        ];
        let due = filter_due_cards(&cards, "2027-01-06", SRS_DUE_MAX);
        assert_eq!(due.len(), 3);
        assert_eq!(due[0].note_id, "a");
        assert_eq!(due[1].note_id, "b");
        assert_eq!(due[2].next_due, "2027-01-05");
    }
}