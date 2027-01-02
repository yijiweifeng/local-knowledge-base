/**
 * expert-team-27 it3 v0.39.0 基建守护（CR-05 可观测 / CR-03 更新检查 / CR-06 CI / D4 官网
 * ——源码级结构断言，brand-legal-guards/commercial-hardening-guards readFile 先例；无 jsdom
 * 基建豁免口径沿历批）：
 * ① 频道钉更新自证：kb:reportError/update:check 线名 + 总数 97（batch3/batch4 同源钉互证）
 *    + preload 白名单/handlers 注册/kb 包装三接线面；
 * ② CR-05 接线：main/index 日志实例化 + 崩溃钩子四面 / main.tsx window 监听 / ErrorBoundary
 *    reportError / app-logger 模块在位；
 * ③ CR-03 接线：ipc-handlers checkForUpdate 消费 / legal-texts 更新检查披露 / AboutDialog
 *    检查区（零新模态——overlayOpen 钉零触自证）；
 * ④ CR-06 CI workflow 在位（npm ci + typecheck + vitest）；
 * ⑤ D4 docs/index.html 锚点守护（下载/FAQ/隐私/系统要求/六要素/仓库 URL 同源；v0.39.1 补钉同步——site/→docs/ 迁移决策 #12）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IPC } from '../ipc';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..');

async function readRepo(relativePath: string): Promise<string> {
  return readFile(join(repoRoot, relativePath), 'utf8');
}

describe('it3 频道钉更新自证（受控新频道两枚 + 三接线面）', () => {
  it('线名固定：kb:reportError / update:check（<域>:<动作> 规范；kb 域 KbChanged 同族）', () => {
    expect(IPC.ReportError, '渲染层报错通道（CR-05）').toBe('kb:reportError');
    expect(IPC.UpdateCheck, '更新检查（CR-03）').toBe('update:check');
    expect(Object.keys(IPC).length, '频道总数 95→97 受控登记（batch3/batch4 同源钉互证）').toBe(97);
  });

  it('preload 白名单转发两枚（白名单模式不暴露 ipcRenderer 本体——ipc-contract 纪律）', async () => {
    const preload = await readRepo('src/preload/index.ts');
    expect(preload).toMatch(/reportError[\s\S]{0,120}IPC\.ReportError/);
    expect(preload).toMatch(/checkUpdate[\s\S]{0,120}IPC\.UpdateCheck/);
  });

  it('ipc-handlers 注册两枚（handle 信封既有——toError 链零特设）', async () => {
    const handlers = await readRepo('src/main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.ReportError');
    expect(handlers).toContain('IPC.UpdateCheck');
  });

  it('kb 包装两枚（reportError fire-and-forget 零抛错 + checkUpdate 拆信封）', async () => {
    const kb = await readRepo('src/renderer/api/kb.ts');
    expect(kb).toMatch(/reportError\(payload: ReportErrorPayload\): void/);
    expect(kb).toMatch(/checkUpdate\(\): Promise<UpdateCheckResult>/);
  });

  it('KbApi 契约两方法声明（ipc.ts 源码守护——noteRelated 先例同族）', async () => {
    const src = await readRepo('src/shared/ipc.ts');
    expect(src).toMatch(/reportError\(payload: ReportErrorPayload\): Promise<IpcResult<void>>/);
    expect(src).toMatch(/checkUpdate\(\): Promise<IpcResult<UpdateCheckResult>>/);
    expect(src).toContain('export interface ReportErrorPayload');
    expect(src).toContain('export interface UpdateCheckResult');
  });
});

describe('CR-05 可观测接线（日志模块 + 崩溃钩子四面 + 渲染报错三捕获面）', () => {
  it('app-logger 模块在位：零 electron import + 轮转常量（node:fs 自建——DECISION-LOG #1）', async () => {
    const mod = await readRepo('src/main/app-logger.ts');
    expect(mod, '零依赖纪律——不 import electron').not.toMatch(/from 'electron'/);
    expect(mod).toContain("from 'node:fs'");
    expect(mod).toContain('LOG_MAX_BYTES');
    expect(mod).toContain('LOG_KEEP_GENERATIONS');
    expect(mod).toContain('export function needsRotation');
    expect(mod).toContain('export function rotationPlan');
  });

  it('main/index.ts：日志实例化 + uncaughtException/unhandledRejection + 崩溃事件钩子（render-process-gone webContents 级 / child-process-gone app 级——Electron 33 类型实证）', async () => {
    const main = await readRepo('src/main/index.ts');
    expect(main).toContain('createAppLogger(app.getPath');
    expect(main).toContain("process.on('uncaughtException'");
    expect(main).toContain("process.on('unhandledRejection'");
    expect(main).toContain("webContents.on('render-process-gone'");
    expect(main).toContain("app.on('child-process-gone'");
    expect(main, 'AppContext.logger 注入面').toContain('logger');
  });

  it('main.tsx：window error/unhandledrejection 监听接线（ErrorBoundary 包裹钉零回归——commercial-hardening 既有）', async () => {
    const src = await readRepo('src/renderer/main.tsx');
    expect(src).toContain("window.addEventListener('error'");
    expect(src).toContain("window.addEventListener('unhandledrejection'");
    expect(src).toContain('kb.reportError');
    expect(src).toContain('window-error');
    expect(src).toContain('unhandled-rejection');
  });

  it('ErrorBoundary：componentDidCatch reportError 上报（it1 登记兑现——render-error-boundary 面）', async () => {
    const src = await readRepo('src/renderer/components/ErrorBoundary.tsx');
    expect(src).toContain('render-error-boundary');
    expect(src).toContain('kb.reportError');
  });

  it('ipc-handlers：reportError 落盘消费面（ctx.logger.error + 截断防御）', async () => {
    const handlers = await readRepo('src/main/ipc-handlers.ts');
    expect(handlers).toContain("ctx.logger.error('renderer'");
    expect(handlers, 'AppContext.logger 必选面').toMatch(/logger: AppLogger;/);
  });
});

describe('CR-03 更新检查接线（纯函数消费 + 隐私披露 + 关于面检查区零新模态）', () => {
  it('update-check 模块在位：零 electron import + fetch 注入面（node 环境可测纪律）', async () => {
    const mod = await readRepo('src/main/update-check.ts');
    expect(mod, '零 electron import——vitest node 环境直接消费').not.toMatch(/from 'electron'/);
    expect(mod).toContain('export function parseSemver');
    expect(mod).toContain('export function isNewerVersion');
    expect(mod).toContain('export async function checkForUpdate');
    expect(mod).toContain('export async function fetchLatestReleaseTag');
  });

  it('ipc-handlers：checkForUpdate 消费 + app.getVersion 版本单一来源', async () => {
    const handlers = await readRepo('src/main/ipc-handlers.ts');
    expect(handlers).toContain('checkForUpdate(app.getVersion(), fetchLatestReleaseTag)');
  });

  it('legal-texts：隐私政策更新检查披露（api.github.com + 手动触发 + 零后台轮询——brand-legal 更新检查钉增强）', async () => {
    const texts = await readRepo('src/renderer/lib/legal-texts.ts');
    expect(texts).toContain('api.github.com');
    expect(texts).toContain('零后台轮询');
    expect(texts).toContain('零自动升级');
    expect(texts, '崩溃日志本地落盘披露（CR-05 同步）').toContain('logs 文件夹');
  });

  it('AboutDialog：检查更新区在位 + 零新模态自证（overlayOpen 钉零触——about-dialog.ts 零改动面）', async () => {
    const comp = await readRepo('src/renderer/components/AboutDialog.tsx');
    expect(comp).toContain('检查更新');
    expect(comp).toContain('kb.checkUpdate');
    expect(comp).toContain('前往下载页');
    // 下载页引导经既有外链链（window.open → setWindowOpenHandler shell.openExternal）
    expect(comp).toContain('window.open(updateResult.downloadUrl');
    const signal = await readRepo('src/renderer/lib/about-dialog.ts');
    expect(signal, '信号源零改动——检查区为组件本地瞬态（store/信号源零触碰纪律）').toContain('INITIAL_STATE');
  });

  it('仓库 URL 定位同源（constants 单一事实源——git remote origin 实读登记）', async () => {
    const constants = await readRepo('src/shared/constants.ts');
    expect(constants).toContain("KB_REPO_OWNER = 'yijiweifeng'");
    expect(constants).toContain("KB_REPO_NAME = 'local-knowledge-base'");
    expect(constants).toContain('api.github.com/repos/');
  });
});

describe('CR-06 CI workflow（.github/workflows/ci.yml 在位）', () => {
  it('三步门禁：npm ci + typecheck + vitest（npm test）；pack 不上 CI 登记（重+签名基建缺位）', async () => {
    const ci = await readRepo('.github/workflows/ci.yml');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm run typecheck');
    expect(ci).toContain('npm test');
    expect(ci, 'electron 二进制跳过下载（vitest 纯 node 面——CI 轻量决策登记）').toContain('ELECTRON_SKIP_BINARY_DOWNLOAD');
    expect(ci, '零 pack 步骤（决策登记——重且签名基建缺位）').not.toContain('electron-builder');
  });
});

describe('D4 官网静态页 docs/index.html（锚点守护——commercial-hardening-guards 先例；v0.39.1 补钉同步 site/→docs/ 迁移路径）', () => {
  it('四区锚点在位：下载/FAQ/隐私政策/系统要求', async () => {
    const site = await readRepo('docs/index.html');
    expect(site).toContain('id="download"');
    expect(site).toContain('id="faq"');
    expect(site).toContain('id="privacy"');
    expect(site).toContain('id="requirements"');
  });

  it('下载区仓库 URL 与 CR-03 同源（github.com/yijiweifeng/local-knowledge-base/releases）', async () => {
    const site = await readRepo('docs/index.html');
    expect(site).toContain('https://github.com/yijiweifeng/local-knowledge-base/releases');
  });

  it('D3 剪藏合规声明六要素原文预置（用户主动/本地/个人学习/留出处/禁批量/版权提示）', async () => {
    const site = await readRepo('docs/index.html');
    for (const element of ['用户主动', '本地', '个人学习', '留出处', '禁批量', '版权提示']) {
      expect(site, `六要素「${element}」在位`).toContain(element);
    }
    expect(site).toContain('id="clipping"');
  });

  it('隐私政策全文与 legal-texts 同源（更新检查披露段在位——静态页同步纪律）', async () => {
    const site = await readRepo('docs/index.html');
    expect(site).toContain('api.github.com');
    expect(site).toContain('更新检查');
    expect(site).toContain('无遥测');
  });

  it('零构建零依赖自证：内联 style/script 零外链资源（favicon 仓内派生件）', async () => {
    const site = await readRepo('docs/index.html');
    expect(site).toContain('favicon.png');
    expect(site).toMatch(/<style>/);
    // 零 CDN/外链脚本（下载区链接属导航 href 非资源加载——script/link[rel=stylesheet] 零命中）
    expect(site).not.toMatch(/<script[^>]+src=/);
    expect(site).not.toMatch(/<link[^>]+stylesheet/);
  });
});