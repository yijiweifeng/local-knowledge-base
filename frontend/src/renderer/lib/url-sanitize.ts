/**
 * 渲染层 URL 消毒白名单扩展纯函数（0.13.0 BugFix · C01 内链/C45 点击创建修复）：
 * react-markdown 9.1.0 的 defaultUrlTransform 默认白名单仅
 * http/https/irc/ircs/mailto/xmpp（safeProtocol 正则，大小写不敏感），
 * transformWikiLinks 合成的 `kbnote://<id>` 与 `kbunresolved://<title>`
 * 自定义协议链接会在到达 components.a 之前被剥离为空串，
 * 导致 a 组件两个 startsWith 分支永不命中、渲染为 `<a href="">`（点击无导航）。
 *
 * 修复口径（零新增依赖，组合复用官方实现）：
 * - `kbnote://` / `kbunresolved://` 前缀（大小写不敏感，与默认 safeProtocol 的 /i 口径一致）
 *   → 原样放行（保留 transformWikiLinks 合成的完整 href，含 encodeURIComponent 载荷）；
 * - 其余一切 URL → 委托 react-markdown 具名导出的 `defaultUrlTransform`
 *   （相对路径 / #fragment / http 等白名单协议原样；javascript:、data:、vbscript:
 *   等非白名单协议返回 ''——与默认行为逐字节一致，仅扩展两个站内协议）。
 *
 * 影响面：仅 ViewerEditor 的 ReactMarkdown 接线；HistoryPanel 只读预览不经
 * transformWikiLinks 合成、不接线，行为不变。
 */
import { defaultUrlTransform } from 'react-markdown';
import { KBNOTE_SCHEME, KBUNRESOLVED_SCHEME } from '../../shared/wiki-links';

/**
 * kb 安全 URL 消毒（react-markdown `urlTransform` prop 接线专用）。
 *
 * @param url - Markdown 链接目标原始串（transformWikiLinks 合成产物或用户手写）
 * @returns 白名单内原样返回；非白名单协议返回 ''（与 defaultUrlTransform 口径一致）
 */
export function kbSafeUrlTransform(url: string): string {
  // 协议判定大小写不敏感：KBNOTE:// / KbUnresolved:// 亦放行（默认 safeProtocol /i 同口径）
  const lower = url.toLowerCase();
  if (lower.startsWith(KBNOTE_SCHEME) || lower.startsWith(KBUNRESOLVED_SCHEME)) {
    return url;
  }
  // 其余一律走官方默认消毒（相对 URL/#fragment/白名单协议放行，危险协议置空）
  return defaultUrlTransform(url);
}