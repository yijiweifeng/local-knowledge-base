/**
 * CR-03 轻量更新检查（expert-team-27 it3 v0.39.0，决策 #2/D2 裁定）：GitHub Releases
 * latest API 比对——应用内检查→比对→引导下载页，零服务器零依赖（Node 全局 fetch）。
 *
 * 仓库 URL 定位（实读，勿虚构纪律）：git remote origin =
 * https://github.com/yijiweifeng/local-knowledge-base.git——owner/name 单一来源
 * shared/constants KB_REPO_OWNER/KB_REPO_NAME（package.json name/author 同源）。
 *
 * 测试纪律：本模块零 electron import（纯函数 + fetch 注入式——node 环境零网络断言，
 *  vitest 单测注入假 fetchLatestTag）；生产 fetcher fetchLatestReleaseTag 走全局 fetch
 *  + AbortController 超时（Electron 33 主进程 Node 20 全局 fetch 在位）。
 *
 * 三态语义（决策 #2 在册）：available = 有新版（引导下载页）/ up-to-date = 已最新 /
 * failed = 检查失败（优雅降级：网络不可达提示 + 仍给下载页入口——downloadUrl 恒在位）。
 * 手动触发零后台轮询（本地优先叙事——触发面登记决策 #5）。
 */
import { KB_RELEASES_API_URL, KB_RELEASES_PAGE_URL } from '../shared/constants';
import type { UpdateCheckResult } from '../shared/ipc';

/** 更新检查超时（毫秒——与 FETCH_TIMEOUT_MS 同量级；AbortController 承载） */
export const UPDATE_CHECK_TIMEOUT_MS = 10_000;

/**
 * 纯函数：semver 解析（v 前缀容忍 + 三段数字捕获；预发布/构建后缀忽略——比较仅取
 * major.minor.patch 三段数值，后缀形态 v1.2.3-beta.1 与 v1.2.3 数值等价登记）。
 * 非法（缺段/非数字）返回 null——调用侧按 failed/不新版分流。
 */
export function parseSemver(version: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  if (m === null) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** 纯函数：latest 是否严格新于 current（三段逐位比较；任一侧解析失败 = false 保守不提示新版） */
export function isNewerVersion(latest: string, current: string): boolean {
  const a = parseSemver(latest);
  const b = parseSemver(current);
  if (a === null || b === null) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false; // 相等（含预发布后缀数值等价）= 不提示新版
}

/** failed 态结果整形（优雅降级：message 网络不可达提示 + downloadUrl 引导面恒在位） */
function failedResult(currentVersion: string, message: string): UpdateCheckResult {
  return { state: 'failed', currentVersion, latestVersion: null, downloadUrl: KB_RELEASES_PAGE_URL, message };
}

/**
 * 检查入口（fetch 注入式——fetchLatestTag 返回最新 tag 字符串；null/抛错 = failed 态）。
 * 三态整形单一出口：available/up-to-date/failed——downloadUrl 恒 KB_RELEASES_PAGE_URL。
 */
export async function checkForUpdate(
  currentVersion: string,
  fetchLatestTag: () => Promise<string | null>
): Promise<UpdateCheckResult> {
  let tag: string | null;
  try {
    tag = await fetchLatestTag();
  } catch {
    return failedResult(currentVersion, '检查更新失败：网络不可达或服务暂不可用，您仍可以前往下载页手动下载。');
  }
  if (tag === null || parseSemver(tag) === null) {
    return failedResult(currentVersion, '检查更新失败：无法解析最新版本信息，您仍可以前往下载页手动下载。');
  }
  if (isNewerVersion(tag, currentVersion)) {
    return {
      state: 'available',
      currentVersion,
      latestVersion: tag,
      downloadUrl: KB_RELEASES_PAGE_URL,
      message: `发现新版本 ${tag}（当前 v${currentVersion}），请前往下载页获取。`
    };
  }
  return {
    state: 'up-to-date',
    currentVersion,
    latestVersion: tag,
    downloadUrl: KB_RELEASES_PAGE_URL,
    message: `已是最新版本（v${currentVersion}）。`
  };
}

/**
 * 生产 fetcher：GitHub Releases latest API（KB_RELEASES_API_URL 单一来源）——
 * Accept 头钉 releases media type；AbortController 超时；非 2xx/解析失败/网络错误
 * 一律返回 null（checkForUpdate 注入面 failed 态承载——零抛错穿透）。
 */
export async function fetchLatestReleaseTag(): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPDATE_CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(KB_RELEASES_API_URL, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'local-knowledge-base-update-check' },
      signal: controller.signal
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { tag_name?: unknown };
    return typeof json.tag_name === 'string' && json.tag_name.length > 0 ? json.tag_name : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}