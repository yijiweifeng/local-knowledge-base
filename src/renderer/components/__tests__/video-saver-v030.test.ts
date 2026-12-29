/**
 * VideoSaver placeholder 文案 + video-task 文案回归守护（链接下载多平台扩展 v0.30.0，test-first 先写）。
 * 写测试角色 ≠ 写代码角色：本文件只钉契约，实现由 Phase 3 工程师按本文件转绿。
 *
 * 依据（契约回溯，唯一验收依据 = spec.md §9 EARS + uiux.md §1/§2.4 中文文案定稿）：
 * - AC-11 UI 面收敛：唯一界面改动 = placeholder 文案 + 错误提示文案；placeholder 两分支定稿
 *   （uiux §1）：视频「粘贴 B 站 / 抖音 / 小红书 等视频链接」、音乐「粘贴 B 站 / 抖音 / 小红书 等音乐、MV 链接」。
 * - 回归守护（零回归）：PHASE_TEXT 五阶段（AC-8）与 DOWNLOAD_BUSY_MESSAGE（AC-9）既有定稿逐字不回归
 *   （uiux §2.4 / video-task.ts 单点）。
 *
 * 手法：无 jsdom（仓内组件测试＝源码级扫描先例，icon-governance/batch-contract-guards 同款）——
 * readFileSync VideoSaver.tsx 断言定稿字面量在位 + 旧 YouTube 文案退役；video-task 常量直接 import 逐字钉。
 * 断言值全部取自 uiux.md 定稿，绝不取自实现返回值（反作弊第 4 类）。
 *
 * 红绿预期：placeholder 两用例红相位预期红（文案尚未替换）；回归守护两条当前即绿（前向守护）。
 * 禁止删测试/弱化断言/加 skip 转绿（测试完整性反作弊门第 1/2/3 类）。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DOWNLOAD_BUSY_MESSAGE, PHASE_TEXT } from '../../lib/video-task';

const src = readFileSync(join(__dirname, '..', 'VideoSaver.tsx'), 'utf8');

describe('VideoSaver placeholder 文案（AC-11 / uiux §1 定稿逐字）', () => {
  it('视频分支 placeholder 为定稿文案（含抖音/小红书）', () => {
    expect(src).toContain('粘贴 B 站 / 抖音 / 小红书 等视频链接');
    expect(src).not.toContain('粘贴 B 站 / YouTube 等视频链接');
  });

  it('音乐分支 placeholder 为定稿文案（含抖音/小红书，MV 口径保留）', () => {
    expect(src).toContain('粘贴 B 站 / 抖音 / 小红书 等音乐、MV 链接');
    expect(src).not.toContain('粘贴 B 站 / YouTube 等音乐、MV 链接');
  });
});

describe('video-task 文案回归守护（零回归：AC-8 / AC-9 既有定稿逐字）', () => {
  it('PHASE_TEXT 五阶段映射逐字不回归', () => {
    expect(PHASE_TEXT).toEqual({
      engine: '准备下载引擎',
      parse: '解析视频信息',
      download: '下载视频',
      merge: '合并转 MP4',
      copy: '保存到知识库'
    });
  });

  it('DOWNLOAD_BUSY_MESSAGE 并发锁文案逐字不回归', () => {
    expect(DOWNLOAD_BUSY_MESSAGE).toBe('已有下载任务进行中，请等待完成或先取消。');
  });
});