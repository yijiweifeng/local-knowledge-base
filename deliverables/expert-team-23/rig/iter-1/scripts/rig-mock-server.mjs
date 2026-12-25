/**
 * expert-team-23 iter-1 rig 回环 mock 服务器（零外网纪律——承载面④ running 视频任务载体）：
 * - 一次性生成真实可播 MP4（testsrc2 测试源——复用用户引擎目录 ffmpeg.exe 只读，本机生成零外网）；
 * - GET /page.html：og:video + <video src> 双通道元数据页（yt-dlp generic extractor 解析载体）；
 * - GET /drip.mp4：video/mp4 慢速滴流（自适应速率——总时长钉 ~420s，running 态稳定窗口承载
 *   四承载面④三元组格/advisory-iter1-1/取消 stopPropagation 全序列）；
 * - 请求日志落 RIG_DIR/mock/requests.log（证据面）；
 * - 运行：node deliverables/expert-team-23/rig/iter-1/scripts/rig-mock-server.mjs [--no-generate]
 */
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RIG_DIR = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter1';
const MOCK_DIR = join(RIG_DIR, 'mock');
const MP4 = join(MOCK_DIR, 'drip.mp4');
const FFMPEG = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/engines/ffmpeg/bin/ffmpeg.exe';
const PORT = 9321;
const TOTAL_RUN_S = 420; // running 态目标窗口（秒）

mkdirSync(MOCK_DIR, { recursive: true });
const logLines = [];
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  logLines.push(line);
  writeFileSync(join(MOCK_DIR, 'requests.log'), logLines.join('\n'), 'utf8');
  console.log(line);
}

function generate() {
  return new Promise((resolve, reject) => {
    if (existsSync(MP4) && statSync(MP4).size > 10000 && process.argv.includes('--no-generate')) return resolve();
    execFile(FFMPEG, [
      '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=12:duration=900',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-an', MP4,
    ], { timeout: 120000 }, (err, _so, se) => {
      if (err) return reject(new Error(`ffmpeg 生成失败：${err.message} ${String(se).slice(-200)}`));
      resolve();
    });
  });
}

const PAGE_HTML = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>回环走查页面——iter-1 rig 载体</title>
<meta property="og:video" content="http://127.0.0.1:${PORT}/drip.mp4">
<meta property="og:video:secure_url" content="http://127.0.0.1:${PORT}/drip.mp4">
<meta property="og:title" content="回环走查视频">
</head><body>
<h1>回环走查页面</h1>
<video controls src="/drip.mp4"></video>
<p>iter-1 rig 承载面④ running 任务载体——零外网回环。</p>
</body></html>`;

async function main() {
  await generate();
  const data = readFileSync(MP4);
  const size = data.length;
  // 自适应滴流：每 400ms 一片，速率 = size/TOTAL_RUN_S（socket 永不 idle——400ms 间隔远小于任何常见超时）
  const chunkMs = 400;
  const chunkBytes = Math.max(64, Math.floor((size / TOTAL_RUN_S) * (chunkMs / 1000)));
  log(`mp4 生成完毕 size=${size}B chunk=${chunkBytes}B/${chunkMs}ms 预计滴流≈${Math.round(size / chunkBytes * chunkMs / 1000)}s`);

  const server = createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    log(`${req.method} ${req.url || '/'} (range=${req.headers.range ?? 'none'})`);
    if (url === '/page.html' || url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(PAGE_HTML) });
      res.end(PAGE_HTML);
      return;
    }
    if (url === '/drip.mp4') {
      // 忽略 Range 全量 200（simple server 口径——yt-dlp 单格式下载兼容）
      res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': String(size), 'Accept-Ranges': 'none' });
      let offset = 0;
      const timer = setInterval(() => {
        if (offset >= size) {
          clearInterval(timer);
          res.end();
          log('drip 完成——响应结束');
          return;
        }
        const end = Math.min(offset + chunkBytes, size);
        const ok = res.write(data.subarray(offset, end));
        offset = end;
        if (!ok) { /* 背压——下轮续写 */ }
      }, chunkMs);
      res.on('close', () => { clearInterval(timer); log('drip 中断——客户端断开'); });
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  });
  server.listen(PORT, '127.0.0.1', () => log(`mock server 监听 127.0.0.1:${PORT}`));
}

void main().catch((e) => { console.error(e); process.exit(1); });