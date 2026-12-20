/**
 * 状态栏任务指示位 + 对话框任务态视图结构断言（media-download-bg T03——无 jsdom 基建，
 * tag-manage-dialog.test / item-list-search.test 先例同款源码级结构断言）：
 * ① 指示三态：仅 running 渲染（§6-1 文本经 buildDownloadStatusText + 取消按钮 + 双 title 常量），
 *    终态快照/无任务均不渲染（结束自动消失）；
 * ② 指示行为：点击重开（videoSaverOpen:true）+ 取消按钮 stopPropagation 防重开 +
 *    cancelPending 禁用 + cancelVideoDownload（双入口共用单点）；
 * ③ 落位：statusMessage 槽之后、MCP 状态项之前（设计 D3）；
 * ④ 任务态视图：running 时进度块（既有 progress-* 类零新类 + 完整 eta）+ 取消 + 关闭，
 *    表单分支为独立早退路径（现状 JSX 零改动保留——AC-8）；
 * ⑤ 文案单点：组件零内联新增文案字面量（常量/纯函数全出 lib/video-task——§8 纪律）；
 *    PHASE_TEXT 与 App.tsx 批量 PDF 同名常量隔离（设计 §5-6 禁止合并）。
 * 运行时语义（三态渲染结果/取消链/进度刷新）由 lib/__tests__/video-task.test.ts store 动作
 * 单测与隔离手工走查（提交说明清单）覆盖——本文件只钉呈现面形态。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const statusBarSrc = await readFile(join(here, '..', 'StatusBar.tsx'), 'utf8');
const videoSaverSrc = await readFile(join(here, '..', 'VideoSaver.tsx'), 'utf8');
const appSrc = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
const cssSrc = await readFile(join(here, '..', '..', 'styles', 'global.css'), 'utf8');

describe('StatusBar 视频下载任务指示位（T03 呈现面结构断言）', () => {
  it('指示三态守卫：仅 videoDownloadTask.status===running 渲染（终态快照/无任务均隐藏——结束自动消失）', () => {
    expect(statusBarSrc).toContain('useApp((s) => s.videoDownloadTask)');
    expect(statusBarSrc).toContain("videoTask !== null && videoTask.status === 'running'");
  });

  it('指示文本与双 title 全出 lib/video-task 常量与纯函数（零内联字面量——§8 文案单点）', () => {
    expect(statusBarSrc).toContain(
      "import { VIDEO_TASK_CANCEL_LABEL, VIDEO_TASK_CANCEL_TITLE, VIDEO_TASK_VIEW_TITLE, buildDownloadStatusText } from '../lib/video-task';"
    );
    expect(statusBarSrc).toContain('buildDownloadStatusText(videoTask)');
    expect(statusBarSrc).toContain('title={VIDEO_TASK_VIEW_TITLE}');
    expect(statusBarSrc).toContain('title={VIDEO_TASK_CANCEL_TITLE}');
    expect(statusBarSrc).toContain('{VIDEO_TASK_CANCEL_LABEL}');
    // §6-1/§6-2/§6-3 字面量零内联（唯一来源 = lib/video-task 常量）
    expect(statusBarSrc).not.toContain('下载中');
    expect(statusBarSrc).not.toContain('取消当前下载任务');
    expect(statusBarSrc).not.toContain('查看下载进度');
  });

  it('指示行为：status-video-task 类 + 点击重开 + 取消 stopPropagation/cancelPending 禁用/cancelVideoDownload', () => {
    expect(statusBarSrc).toContain('className="status-item status-video-task"');
    expect(statusBarSrc).toContain('onClick={() => store.set({ videoSaverOpen: true })}');
    expect(statusBarSrc).toContain('className="btn btn-sm"');
    expect(statusBarSrc).toContain('disabled={videoTask.cancelPending}');
    expect(statusBarSrc).toContain('e.stopPropagation();');
    expect(statusBarSrc).toContain('void run(() => cancelVideoDownload())');
  });

  it('指示落位：statusMessage 槽之后、MCP 状态项之前（设计 D3——spacer 右侧最显眼位）', () => {
    const iMsg = statusBarSrc.indexOf('status-msg-${statusMessage.kind}');
    const iTask = statusBarSrc.indexOf('status-video-task');
    const iMcp = statusBarSrc.indexOf('mcp-dot');
    expect(iMsg).toBeGreaterThan(-1);
    expect(iTask).toBeGreaterThan(iMsg);
    expect(iMcp).toBeGreaterThan(iTask);
  });
});

describe('VideoSaver 任务态视图（T03 呈现面结构断言）', () => {
  it('任务态守卫：running 时独立任务视图分支（早退——表单分支现状 JSX 零改动保留）', () => {
    expect(videoSaverSrc).toContain('const videoTask = useApp((s) => s.videoDownloadTask);');
    expect(videoSaverSrc).toContain("if (videoTask !== null && videoTask.status === 'running') {");
  });

  it('任务视图：进度块复用既有 progress-* 类零新类 + 完整 eta + 取消（cancelVideoDownload/cancelPending）+ 关闭', () => {
    expect(videoSaverSrc).toContain('progress-track');
    expect(videoSaverSrc).toContain('indeterminate');
    expect(videoSaverSrc).toContain('buildProgressMessage(videoTask.progress)');
    expect(videoSaverSrc).toContain('剩余 ${videoTask.progress.eta}');
    expect(videoSaverSrc).toContain('disabled={videoTask.cancelPending}');
    expect(videoSaverSrc).toContain('void run(() => cancelVideoDownload())');
    expect(videoSaverSrc).toContain('<button className="btn" onClick={close}>关闭</button>');
  });

  it('文案单点：PHASE_TEXT/appendToNote/buildProgressMessage 全 import 自 lib/video-task（组件零本地定义）', () => {
    expect(videoSaverSrc).toContain(
      "import { appendToNote, buildProgressMessage, PHASE_TEXT, type VideoTaskKind } from '../lib/video-task';"
    );
    expect(videoSaverSrc).not.toContain('const PHASE_TEXT');
    expect(videoSaverSrc).not.toContain('async function appendToNote');
  });

  it('PHASE_TEXT 隔离：App.tsx 批量 PDF 同名常量独立保留（不同域不同映射——设计 §5-6 禁止合并）', () => {
    expect(appSrc).toContain('const PHASE_TEXT: Record<string, string> = {');
    expect(appSrc).toContain("connect: '连接中'");
    // App.tsx 不 import lib/video-task 的 PHASE_TEXT（两处来源各自明确）
    expect(appSrc).not.toContain("from './lib/video-task'");
  });
});

describe('App 订阅与样式纪律（T03 收口结构断言）', () => {
  it('App 级常驻订阅：kb.onVideoProgress(handleVideoProgress) useEffect 一处（独立于对话框开合——AC-3）', () => {
    expect(appSrc).toContain('useEffect(() => kb.onVideoProgress(handleVideoProgress), []);');
    const occurrences = appSrc.match(/kb\.onVideoProgress\(/g) ?? [];
    expect(occurrences).toHaveLength(1); // App 层恰一处（VideoSaver 弹窗本地订阅另计——解析进度用）
  });

  it('overlayOpen 名单零增量：任务指示非浮层（AC-9——指示位在状态栏，零新增浮层）', () => {
    const m = /overlayOpen:\s*([\s\S]*?),\n\s*inInput:/.exec(appSrc);
    expect(m).not.toBeNull();
    expect(m?.[1]).not.toContain('videoDownloadTask'); // 新任务字段零浮层名单增量
  });

  it('.status-video-task 辅助类：cursor/ellipsis/max-width 声明在案 + 零颜色/背景新声明（零新 token 配套）', () => {
    const m = /\.status-video-task\s*\{([^}]*)\}/.exec(cssSrc);
    expect(m).not.toBeNull();
    expect(m?.[1]).toContain('cursor: pointer');
    expect(m?.[1]).toContain('text-overflow: ellipsis');
    expect(m?.[1]).toContain('max-width');
    expect(m?.[1]).not.toContain('background');
    expect(m?.[1]).not.toContain('color:');
    expect(m?.[1]).not.toContain('animation');
  });
});