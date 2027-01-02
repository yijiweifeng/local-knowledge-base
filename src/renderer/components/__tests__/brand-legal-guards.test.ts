/**
 * CR-01/CR-04 源码级结构守护（expert-team-27 it2 v0.38.0 品牌与法务——无 jsdom 基建豁免
 * 口径沿 commercial-hardening-guards.test/bulk-action-bar.test readFile 先例）：
 * ① CR-01 品牌资产：build/icon.ico 存在 + ICO magic（type=1）+ 4 尺寸条目；
 *    electron-builder.yml win.icon 接线 + copyright 持权者对齐；生成脚本在仓可再生；
 *    托盘双档常量在位 + 再生源登记。
 * ② CR-04 法务三件套：LICENSE（MIT + yijiweifeng）/ THIRD-PARTY-NOTICES.md（依赖与
 *    运行时引擎清单）/ legal-texts vendored 文案三常量。
 * ③ CR-04 关于面锚点：about-dialog 信号源四导出 / AboutDialog 组件消费面 / App 挂载 +
 *    overlayOpen 第 25 项 / closeTopLayer 插位 / vite define __APP_VERSION__ / 设置面入口。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..', '..');

async function readRepo(relativePath: string): Promise<string> {
  return readFile(join(repoRoot, relativePath), 'utf8');
}

describe('CR-01 品牌资产（icon.ico 生成 + yml 接线 + 托盘再生源）', () => {
  it('build/icon.ico 存在 + ICO magic（type=1）+ 4 尺寸条目（16/32/48/256）', async () => {
    const ico = await readFile(join(repoRoot, 'build', 'icon.ico'));
    expect(ico.readUInt16LE(2), 'ICO reserved 后 type 字段 = 1（icon）').toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count, '条目数 = 4（16/32/48/256 多尺寸）').toBe(4);
    // 每条目 16 字节头：宽高字节（256 记 0）+ PNG 签名锚（数据区首 8 字节）
    const sizes: number[] = [];
    for (let i = 0; i < count; i++) {
      const off = 6 + i * 16;
      const w = ico[off] === 0 ? 256 : ico[off];
      sizes.push(w);
      const dataOff = ico.readUInt32LE(off + 12);
      const sig = ico.subarray(dataOff, dataOff + 8);
      expect(
        sig.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
        `条目 ${i}（${w}px）数据区 PNG 签名`
      ).toBe(true);
    }
    expect(sizes.sort((a, b) => a - b), '尺寸集合 = 16/32/48/256').toEqual([16, 32, 48, 256]);
  });

  it('electron-builder.yml：win.icon 接线 + copyright 持权者对齐 + signAndEditExecutable 实测回退登记', async () => {
    const yml = await readRepo('electron-builder.yml');
    expect(yml, 'win.icon 接线钉（build/icon.ico——default Electron icon 警告消除面）').toContain('icon: build/icon.ico');
    expect(yml, 'copyright 与 LICENSE 持权者一致（用户裁定 D5）').toContain('Copyright © 2026 yijiweifeng');
    // 实测回退 false：winCodeSign darwin 符号链接非管理员无特权解包中止（跨平台面非 macOS 特有）；
    // exe 本体图标待签名基建，NSIS 安装器图标经 NSIS 自身不受影响——登记于 test-report
    expect(yml, 'signAndEditExecutable: false（实测回退——winCodeSign darwin 符号链接特权限制）').toContain('signAndEditExecutable: false');
  });

  it('生成脚本在仓可再生 + 托盘双档常量与再生源登记', async () => {
    const script = await readRepo('scripts/generate-app-icon.mjs');
    expect(script, '脚本零 npm 依赖（node: 内置面）').toMatch(/from 'node:zlib'/);
    expect(script, '脚本承载应用图标网格（书本语义）+ 托盘网格').toContain('APP_ICON_GRID');
    const tray = await readRepo('src/main/tray-icon.ts');
    expect(tray, '托盘双档常量在位（TRAY_ICON_DATA_URL_STANDARD/HIGH_DPI）').toContain('TRAY_ICON_DATA_URL_STANDARD');
    expect(tray, '托盘常量在位（高密度档）').toContain('TRAY_ICON_DATA_URL_HIGH_DPI');
    expect(tray, '再生源登记（scripts/generate-app-icon.mjs 接管双档再生）').toContain('generate-app-icon.mjs');
  });
});

describe('CR-04 法务三件套（LICENSE / THIRD-PARTY-NOTICES / legal-texts vendored）', () => {
  it('LICENSE：MIT + 持权者 yijiweifeng（用户裁定 D5）', async () => {
    const license = await readRepo('LICENSE');
    expect(license).toContain('MIT License');
    expect(license).toContain('Copyright (c) 2026 yijiweifeng');
  });

  it('THIRD-PARTY-NOTICES.md：直接依赖 + 运行时引擎清单在位', async () => {
    const notices = await readRepo('THIRD-PARTY-NOTICES.md');
    for (const dep of ['react', 'react-dom', 'react-markdown', 'gray-matter', 'zod', '@modelcontextprotocol/sdk', 'Electron']) {
      expect(notices, `依赖 ${dep} 在列`).toContain(dep);
    }
    expect(notices, '运行时引擎 yt-dlp（The Unlicense）在列').toContain('yt-dlp');
    expect(notices, '运行时引擎 ffmpeg（LGPL）在列').toContain('ffmpeg');
    expect(notices, 'yt-dlp 下载源 URL 登记').toContain('github.com/yt-dlp/yt-dlp');
    expect(notices, 'ffmpeg 下载源 URL 登记').toContain('gyan.dev');
  });

  it('legal-texts.ts：隐私政策/第三方声明/许可摘要三常量导出（renderer vendored 面）', async () => {
    const texts = await readRepo('src/renderer/lib/legal-texts.ts');
    expect(texts).toContain('export const PRIVACY_POLICY_TEXT');
    expect(texts).toContain('export const THIRD_PARTY_NOTICES_TEXT');
    expect(texts).toContain('export const LICENSE_SUMMARY_TEXT');
    expect(texts, '隐私政策本地优先叙事（笔记存用户自选目录）').toContain('您自选的目录');
    expect(texts, '隐私政策无遥测披露').toContain('无遥测');
    expect(texts, '隐私政策更新检查披露口径').toContain('更新检查');
  });

  it('package.json：version 0.43.0 + license MIT + author 对齐 yijiweifeng（expert-team-29 iter-2 v0.43.0 分屏把手拖拽版本钉受控同步 0.42.0→0.43.0——沿历轮 bump 同轮同步体例）', async () => {
    const pkg = JSON.parse(await readRepo('package.json')) as { version: string; license: string; author: string };
    expect(pkg.version).toBe('0.43.0');
    expect(pkg.license).toBe('MIT');
    expect(pkg.author).toBe('yijiweifeng');
  });
});

describe('CR-04 关于面锚点（信号源/组件/挂载/层序/版本注入/设置入口）', () => {
  it('about-dialog 信号源四导出在位（C-19 recall-dialog 同族体例）', async () => {
    const lib = await readRepo('src/renderer/lib/about-dialog.ts');
    expect(lib).toContain('export function tryCloseAboutDialog');
    expect(lib).toContain('export function isAboutDialogOpen');
    expect(lib).toContain('export function openAboutDialog');
    expect(lib).toContain('export function useAboutDialogState');
  });

  it('AboutDialog 组件：legal-texts 三常量消费 + __APP_VERSION__ 版本注入 + modal 家族骨架', async () => {
    const comp = await readRepo('src/renderer/components/AboutDialog.tsx');
    expect(comp).toContain("from '../lib/legal-texts'");
    expect(comp, '版本号 vite define 注入消费（零新 IPC 频道）').toContain('__APP_VERSION__');
    expect(comp).toContain('PRIVACY_POLICY_TEXT');
    expect(comp).toContain('THIRD_PARTY_NOTICES_TEXT');
    expect(comp, '零自建 window keydown 监听（共享约定——Esc 经 closeTopLayer）').not.toMatch(/addEventListener\('keydown'/);
  });

  it('App.tsx：overlayOpen 第 25 项 + 条件挂载 + import 三面同源', async () => {
    const app = await readRepo('src/renderer/App.tsx');
    expect(app, 'overlayOpen 名单第 25 项（isAboutDialogOpen plain 读取）').toContain('isAboutDialogOpen()');
    expect(app, '条件挂载行（aboutDialog.open）').toMatch(/\{aboutDialog\.open && <AboutDialog \/>\}/);
    expect(app).toContain("import { AboutDialog } from './components/AboutDialog';");
  });

  it('closeTopLayer 插位（tryCloseAboutDialog 消费——settingsOpen 之前上层先关）', async () => {
    const table = await readRepo('src/renderer/lib/shortcut-table.ts');
    expect(table).toContain('tryCloseAboutDialog()');
    // 插位语义锚：aboutDialog 检查在 settingsOpen 检查之前（源码序）
    const iAbout = table.indexOf('tryCloseAboutDialog()');
    const iSettings = table.indexOf('if (s.settingsOpen)');
    expect(iAbout).toBeGreaterThan(-1);
    expect(iSettings).toBeGreaterThan(iAbout);
  });

  it('vite define __APP_VERSION__ 注入 + 设置面入口（about-entry 行 + openAboutDialog 按钮）', async () => {
    const viteCfg = await readRepo('electron.vite.config.ts');
    expect(viteCfg, 'renderer define 注入 __APP_VERSION__（package.json version 单一来源）').toContain('__APP_VERSION__');
    const settings = await readRepo('src/renderer/components/SettingsDialog.tsx');
    expect(settings, '关于分区 sectionVisible 接线').toContain("sectionVisible('关于')");
    expect(settings, 'about-entry 行 show() 接线').toContain("show('about-entry')");
    expect(settings, 'openAboutDialog 入口按钮').toContain('openAboutDialog()');
    const search = await readRepo('src/renderer/lib/settings-search.ts');
    expect(search, 'SETTINGS_ROWS about-entry 行在位').toContain("id: 'about-entry'");
  });
});