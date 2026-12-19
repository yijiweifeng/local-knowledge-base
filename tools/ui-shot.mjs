/**
 * 无头 Edge 截图工具（设计走查用）：--headless --screenshot 视口截图。
 * 用法：node ui-shot.mjs <html路径> <输出png> [宽] [高]
 * 独立临时 profile，退出即销毁，不触碰用户应用实例。
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const [htmlPath, outPath, w = '1280', h = '840'] = process.argv.slice(2);
const profile = mkdtempSync(join(tmpdir(), 'ui-shot-'));

const url = `file:///${resolve(htmlPath).replace(/\\/g, '/')}`;
const result = spawnSync(EDGE, [
  '--headless=new',
  `--user-data-dir=${profile}`,
  `--window-size=${w},${h}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--virtual-time-budget=4000',
  `--screenshot=${resolve(outPath)}`,
  url
], { stdio: 'ignore', timeout: 60000 });

if (!existsSync(outPath)) {
  console.error('截图失败', result.error ?? result.status);
  process.exitCode = 1;
} else {
  console.log(`saved ${outPath}`);
}

// 清理临时 profile（无头实例已随 spawnSync 退出，无需按进程名清理，避免误伤用户浏览器）
rmSync(profile, { recursive: true, force: true });