//! CR-03 轻量更新检查（expert-team-27 it3 v0.39.0——Electron src/main/update-check.ts 移植）。
//!
//! GitHub Releases latest API 比对——应用内检查→比对→引导下载页，零服务器。仓库 owner/name
//! 单一来源 = git remote（constants.ts KB_REPO_OWNER/KB_REPO_NAME 同源逐字）。
//!
//! 三态语义（决策 #2 在册）：available = 有新版（引导下载页）/ up-to-date = 已最新 /
//! failed = 检查失败（优雅降级：message 提示 + downloadUrl 恒在位引导面零缺位）。
//! 手动触发零后台轮询（本地优先叙事——决策 #5）。
//!
//! 测试纪律：纯函数 + fetch 注入式（假 fetchLatestTag 零网络断言；生产 fetcher
//! fetch_latest_release_tag 走 ureq——测试不触达，真实网络面归发布走查）。
//! 失败词族二分（TS 同构）：fetcher 抛错（Err）→「网络不可达或服务暂不可用」；
//! None/非法 tag →「无法解析最新版本信息」——生产 fetcher 全吞错归 None 面。

use std::time::Duration;

use serde::Serialize;

/// GitHub Releases latest API（constants.ts:308 逐字——owner/name 单一来源 git remote 实读）。
pub const KB_RELEASES_API_URL: &str =
    "https://api.github.com/repos/yijiweifeng/local-knowledge-base/releases/latest";
/// 下载页 URL（constants.ts:310 逐字——downloadUrl 恒在位 = 引导面零缺位纪律）。
pub const KB_RELEASES_PAGE_URL: &str = "https://github.com/yijiweifeng/local-knowledge-base/releases";
/// 更新检查超时（毫秒——UPDATE_CHECK_TIMEOUT_MS 同值；ureq timeout 承载）。
pub const UPDATE_CHECK_TIMEOUT_MS: u64 = 10_000;
/// 生产 fetcher 请求头（Accept 钉 releases media type + UA 自识别）。
const UPDATE_FETCH_ACCEPT: &str = "application/vnd.github+json";
const UPDATE_FETCH_UA: &str = "local-knowledge-base-update-check";

/// 三态结果面（UpdateCheckResult 契约——state 三态 / latestVersion failed 态 null /
/// downloadUrl 恒在位 / message 中文三态文案）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResultRust {
    /// "available" | "up-to-date" | "failed"
    pub state: &'static str,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub download_url: String,
    pub message: String,
}

/// 纯函数：semver 解析（v 前缀容忍 + 三段数字捕获；预发布/构建后缀忽略——比较仅取
/// major.minor.patch 三段数值，后缀形态 v1.2.3-beta.1 与 v1.2.3 数值等价登记）。
/// 非法（缺段/非数字/空串）→ None——调用侧按 failed/不新版分流。
/// 实现口径 = TS 正则 `^v?(\d+)\.(\d+)\.(\d+)` 前缀捕获语义手写等价（每段取前导数字，
/// 四段取前三——GitHub tag 容错；零 regex 依赖）。
pub fn parse_semver(version: &str) -> Option<(u64, u64, u64)> {
    let s = version.trim();
    let s = s.strip_prefix('v').unwrap_or(s);
    let mut parts = s.split('.');
    let mut nums = [0u64; 3];
    for slot in nums.iter_mut() {
        let seg = parts.next()?;
        let digits: String = seg.chars().take_while(|c| c.is_ascii_digit()).collect();
        if digits.is_empty() {
            return None;
        }
        *slot = digits.parse().ok()?;
    }
    Some((nums[0], nums[1], nums[2]))
}

/// 纯函数：latest 是否严格新于 current（三段逐位比较；任一侧解析失败 = false 保守不提示新版）。
pub fn is_newer_version(latest: &str, current: &str) -> bool {
    let (Some(a), Some(b)) = (parse_semver(latest), parse_semver(current)) else {
        return false;
    };
    let (a0, a1, a2) = a;
    let (b0, b1, b2) = b;
    if a0 != b0 {
        return a0 > b0;
    }
    if a1 != b1 {
        return a1 > b1;
    }
    if a2 != b2 {
        return a2 > b2;
    }
    false // 相等（含预发布后缀数值等价）= 不提示新版
}

/// failed 态结果整形（优雅降级：message 提示 + downloadUrl 引导面恒在位）。
fn failed_result(current_version: &str, message: &str) -> UpdateCheckResultRust {
    UpdateCheckResultRust {
        state: "failed",
        current_version: current_version.to_string(),
        latest_version: None,
        download_url: KB_RELEASES_PAGE_URL.to_string(),
        message: message.to_string(),
    }
}

/// 检查入口（fetch 注入式——fetch_latest_tag: Err = 抛错面「网络不可达」词族；
/// Ok(None)/非法 tag = 「无法解析」词族）。三态整形单一出口：available/up-to-date/failed。
pub fn check_for_update(
    current_version: &str,
    fetch_latest_tag: &dyn Fn() -> Result<Option<String>, ()>,
) -> UpdateCheckResultRust {
    let tag = match fetch_latest_tag() {
        Err(()) => {
            return failed_result(
                current_version,
                "检查更新失败：网络不可达或服务暂不可用，您仍可以前往下载页手动下载。",
            )
        }
        Ok(t) => t,
    };
    let tag = match tag {
        Some(t) if parse_semver(&t).is_some() => t,
        _ => {
            return failed_result(
                current_version,
                "检查更新失败：无法解析最新版本信息，您仍可以前往下载页手动下载。",
            )
        }
    };
    if is_newer_version(&tag, current_version) {
        // 消息先绑定（结构体字段求值序：Some(tag) 移动先于 format! 消费——E0382 纪律）
        let message = format!("发现新版本 {tag}（当前 v{current_version}），请前往下载页获取。");
        return UpdateCheckResultRust {
            state: "available",
            current_version: current_version.to_string(),
            latest_version: Some(tag),
            download_url: KB_RELEASES_PAGE_URL.to_string(),
            message,
        };
    }
    UpdateCheckResultRust {
        state: "up-to-date",
        current_version: current_version.to_string(),
        latest_version: Some(tag),
        download_url: KB_RELEASES_PAGE_URL.to_string(),
        message: format!("已是最新版本（v{current_version}）。"),
    }
}

/// 生产 fetcher：GitHub Releases latest API——Accept 钉 releases media type + UA 自识别；
/// 超时/传输错误/非 2xx/解析失败/tag_name 缺失或空一律 None（check_for_update 注入面
/// failed 态承载——零抛错穿透；TS fetchLatestReleaseTag 全 catch 归 null 同构）。
pub fn fetch_latest_release_tag() -> Option<String> {
    let agent = ureq::AgentBuilder::new()
        .timeout(Duration::from_millis(UPDATE_CHECK_TIMEOUT_MS))
        .build();
    let resp = match agent
        .get(KB_RELEASES_API_URL)
        .set("Accept", UPDATE_FETCH_ACCEPT)
        .set("User-Agent", UPDATE_FETCH_UA)
        .call()
    {
        Ok(r) => r,
        Err(_) => return None, // ureq 2.x：非 2xx → Err(Status)；Transport → 超时/网络——同归 None 面
    };
    if !(200..300).contains(&resp.status()) {
        return None;
    }
    let body = resp.into_string().ok()?;
    let json: serde_json::Value = serde_json::from_str(&body).ok()?;
    let tag = json.get("tag_name").and_then(|v| v.as_str())?;
    if tag.is_empty() {
        None
    } else {
        Some(tag.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// it1 标准三段与 v 前缀（trim 容忍）。
    #[test]
    fn parse_semver_standard_and_v_prefix() {
        assert_eq!(parse_semver("1.2.3"), Some((1, 2, 3)));
        assert_eq!(parse_semver("v0.39.0"), Some((0, 39, 0)));
        assert_eq!(parse_semver(" 10.0.0 "), Some((10, 0, 0)));
    }

    /// it2 预发布/构建后缀忽略（数值三段等价——v1.0.0-beta.1 与 v1.0.0 同解析）。
    #[test]
    fn parse_semver_suffix_ignored_numeric_equivalence() {
        assert_eq!(parse_semver("1.0.0-beta.1"), Some((1, 0, 0)));
        assert_eq!(parse_semver("v2.0.0+build.5"), Some((2, 0, 0)));
    }

    /// it3 非法形态 None（缺段/非数字/空串）+ 四段取前三（GitHub tag 容错口径登记）。
    #[test]
    fn parse_semver_invalid_forms_none() {
        assert_eq!(parse_semver("1.2"), None);
        assert_eq!(parse_semver("v1"), None);
        assert_eq!(parse_semver("abc"), None);
        assert_eq!(parse_semver(""), None);
        assert_eq!(parse_semver("1.2.3.4"), Some((1, 2, 3)));
    }

    /// it4 严格新于判定（三段逐位）。
    #[test]
    fn is_newer_strict_greater() {
        assert!(is_newer_version("0.39.0", "0.38.0"));
        assert!(is_newer_version("1.0.0", "0.99.99"));
        assert!(is_newer_version("0.39.1", "0.39.0"));
        assert!(is_newer_version("v1.2.3", "1.2.2"));
    }

    /// it5 相等/更旧/解析失败 = false（保守不提示新版；后缀数值等价）。
    #[test]
    fn is_newer_equal_older_or_invalid_false() {
        assert!(!is_newer_version("0.38.0", "0.38.0"));
        assert!(!is_newer_version("0.37.0", "0.38.0"));
        assert!(!is_newer_version("1.0.0-beta.1", "1.0.0"));
        assert!(!is_newer_version("abc", "0.38.0"));
        assert!(!is_newer_version("1.0.0", "abc"));
    }

    const CUR: &str = "0.38.0";

    /// it6 available：latest 严格新 → 引导下载页文案 + downloadUrl 恒在位。
    #[test]
    fn check_available_guides_download() {
        let r = check_for_update(CUR, &|| Ok(Some("v0.39.0".to_string())));
        assert_eq!(r.state, "available");
        assert_eq!(r.latest_version.as_deref(), Some("v0.39.0"));
        assert_eq!(r.current_version, CUR);
        assert_eq!(r.download_url, KB_RELEASES_PAGE_URL);
        assert!(r.message.contains("发现新版本 v0.39.0"));
    }

    /// it7 up-to-date：latest 相等/更旧/预发布后缀等价 → 已最新（不提示下载）。
    #[test]
    fn check_up_to_date_equal_older_prerelease() {
        let equal = check_for_update(CUR, &|| Ok(Some("v0.38.0".to_string())));
        assert_eq!(equal.state, "up-to-date");
        assert!(equal.message.contains("已是最新版本"));
        let older = check_for_update(CUR, &|| Ok(Some("v0.37.0".to_string())));
        assert_eq!(older.state, "up-to-date");
        let pre = check_for_update("1.0.0", &|| Ok(Some("v1.0.0-beta.1".to_string())));
        assert_eq!(pre.state, "up-to-date"); // 预发布后缀数值等价 = up-to-date（保守口径）
    }

    /// it8 failed：fetcher 返回 None（网络不可达/非 2xx）→ 优雅降级仍给下载页入口。
    #[test]
    fn check_failed_none_degrades_with_download_entry() {
        let r = check_for_update(CUR, &|| Ok(None));
        assert_eq!(r.state, "failed");
        assert!(r.latest_version.is_none());
        assert_eq!(r.download_url, KB_RELEASES_PAGE_URL); // 决策 #2：降级仍给引导面
        assert!(r.message.contains("检查更新失败"));
        assert!(r.message.contains("下载页"));
    }

    /// it9 failed：fetcher 抛错（网络异常穿透）→ 同降级面 +「网络不可达」词族。
    #[test]
    fn check_failed_throw_same_degradation() {
        let r = check_for_update(CUR, &|| Err(()));
        assert_eq!(r.state, "failed");
        assert_eq!(r.download_url, KB_RELEASES_PAGE_URL);
        assert!(r.message.contains("网络不可达"));
    }

    /// it10 failed：tag 非法 semver（解析失败）→「无法解析」词族降级面。
    #[test]
    fn check_failed_invalid_tag_degrades() {
        let r = check_for_update(CUR, &|| Ok(Some("not-a-version".to_string())));
        assert_eq!(r.state, "failed");
        assert!(r.message.contains("无法解析最新版本信息"));
    }

    /// it11 下载页 URL 单一来源登记（KB_RELEASES_PAGE_URL = 仓库 releases 页——git remote 同源）。
    #[test]
    fn releases_urls_single_source_registration() {
        assert_eq!(
            KB_RELEASES_API_URL,
            "https://api.github.com/repos/yijiweifeng/local-knowledge-base/releases/latest"
        );
        assert_eq!(
            KB_RELEASES_PAGE_URL,
            "https://github.com/yijiweifeng/local-knowledge-base/releases"
        );
    }
}