/**
 * CR-03 轻量更新检查单测（expert-team-27 it3 v0.39.0）：semver 纯函数 + 三态结果
 * fetch 注入式——node 环境零网络断言（注入假 fetchLatestTag；生产 fetcher
 * fetchLatestReleaseTag 不在本测试触达——真实网络面归发布走查）。
 */
import { describe, expect, it } from 'vitest';
import { KB_RELEASES_API_URL, KB_RELEASES_PAGE_URL } from '../../shared/constants';
import { checkForUpdate, isNewerVersion, parseSemver } from '../update-check';

describe('parseSemver 纯函数（v 前缀容忍 + 三段捕获 + 后缀忽略）', () => {
  it('标准三段与 v 前缀', () => {
    expect(parseSemver('1.2.3')).toEqual([1, 2, 3]);
    expect(parseSemver('v0.39.0')).toEqual([0, 39, 0]);
    expect(parseSemver(' 10.0.0 ')).toEqual([10, 0, 0]);
  });

  it('预发布/构建后缀忽略（数值三段等价——v1.0.0-beta.1 与 v1.0.0 同解析）', () => {
    expect(parseSemver('1.0.0-beta.1')).toEqual([1, 0, 0]);
    expect(parseSemver('v2.0.0+build.5')).toEqual([2, 0, 0]);
  });

  it('非法形态 null（缺段/非数字/空串）', () => {
    expect(parseSemver('1.2')).toBeNull();
    expect(parseSemver('v1')).toBeNull();
    expect(parseSemver('abc')).toBeNull();
    expect(parseSemver('')).toBeNull();
    expect(parseSemver('1.2.3.4')).toEqual([1, 2, 3]); // 四段取前三（GitHub tag 容错口径登记）
  });
});

describe('isNewerVersion 纯函数（三段逐位比较 + 保守面）', () => {
  it('严格新于判定', () => {
    expect(isNewerVersion('0.39.0', '0.38.0')).toBe(true);
    expect(isNewerVersion('1.0.0', '0.99.99')).toBe(true);
    expect(isNewerVersion('0.39.1', '0.39.0')).toBe(true);
    expect(isNewerVersion('v1.2.3', '1.2.2')).toBe(true);
  });

  it('相等/更旧/解析失败 = false（保守不提示新版）', () => {
    expect(isNewerVersion('0.38.0', '0.38.0')).toBe(false);
    expect(isNewerVersion('0.37.0', '0.38.0')).toBe(false);
    expect(isNewerVersion('1.0.0-beta.1', '1.0.0')).toBe(false); // 后缀数值等价
    expect(isNewerVersion('abc', '0.38.0')).toBe(false);
    expect(isNewerVersion('1.0.0', 'abc')).toBe(false);
  });
});

describe('checkForUpdate 三态（fetch 注入式——零网络断言）', () => {
  const CUR = '0.38.0';

  it('available：latest 严格新 → 引导下载页文案 + downloadUrl 恒在位', async () => {
    const r = await checkForUpdate(CUR, async () => 'v0.39.0');
    expect(r.state).toBe('available');
    expect(r.latestVersion).toBe('v0.39.0');
    expect(r.currentVersion).toBe(CUR);
    expect(r.downloadUrl).toBe(KB_RELEASES_PAGE_URL);
    expect(r.message).toContain('发现新版本 v0.39.0');
  });

  it('up-to-date：latest 相等/更旧 → 已最新（不提示下载）', async () => {
    const equal = await checkForUpdate(CUR, async () => 'v0.38.0');
    expect(equal.state).toBe('up-to-date');
    expect(equal.message).toContain('已是最新版本');
    const older = await checkForUpdate(CUR, async () => 'v0.37.0');
    expect(older.state).toBe('up-to-date');
    // 预发布后缀数值等价 = up-to-date（保守口径）
    const pre = await checkForUpdate('1.0.0', async () => 'v1.0.0-beta.1');
    expect(pre.state).toBe('up-to-date');
  });

  it('failed：fetcher 返回 null（网络不可达/非 2xx）→ 优雅降级仍给下载页入口', async () => {
    const r = await checkForUpdate(CUR, async () => null);
    expect(r.state).toBe('failed');
    expect(r.latestVersion).toBeNull();
    expect(r.downloadUrl).toBe(KB_RELEASES_PAGE_URL); // 决策 #2：降级仍给引导面
    expect(r.message).toContain('检查更新失败');
    expect(r.message).toContain('下载页');
  });

  it('failed：fetcher 抛错（网络异常穿透）→ 同降级面', async () => {
    const r = await checkForUpdate(CUR, async () => {
      throw new Error('ENOTFOUND');
    });
    expect(r.state).toBe('failed');
    expect(r.downloadUrl).toBe(KB_RELEASES_PAGE_URL);
  });

  it('failed：tag 非法 semver（解析失败）→ 降级面', async () => {
    const r = await checkForUpdate(CUR, async () => 'not-a-version');
    expect(r.state).toBe('failed');
    expect(r.message).toContain('无法解析最新版本信息');
  });

  it('downloadUrl 单一来源登记（KB_RELEASES_PAGE_URL = 仓库 releases 页——git remote 同源）', () => {
    expect(KB_RELEASES_API_URL).toBe('https://api.github.com/repos/yijiweifeng/local-knowledge-base/releases/latest');
    expect(KB_RELEASES_PAGE_URL).toBe('https://github.com/yijiweifeng/local-knowledge-base/releases');
  });
});