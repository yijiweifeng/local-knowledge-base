/**
 * 品牌资产生成脚本（expert-team-27 it2 v0.38.0 CR-01；零 npm 依赖——node:zlib/node:fs 内置面）。
 *
 * 产物：
 * 1. build/icon.ico —— Windows 应用图标（多尺寸 256/48/32/16，PNG 压缩 ICO 条目，
 *    Windows Vista+ 原生支持；electron-builder win.icon 接线消费面）。
 * 2. 托盘双档 PNG base64（stdout 输出 paste-ready 常量块）——16×16 标准 DPI /
 *    32×32 高密度 2× 档；tray-icon.ts 常量经本脚本输出核对同步（C102 先例族：
 *    Temp 脚本最小编码 → 落仓库可再生）。
 *
 * 图形设计（P0 双纪律：零 emoji 零紫粉；几何像素非 emoji 码位）：
 * - 应用图标 = teal 几何形「打开的书本」语义（知识库/书本）：双页自中央书槽向两侧
 *    上方展开（页顶外高内低坡折），底部实色基座承载；16×16 像素网格自绘，整数倍
 *    最近邻放大（48=3× / 256=16×）零模糊——tray-icon 双档先例同法。
 * - 色值双 token（零新增色）：页面 #0d9488 = global.css --accent；基座 #0f766e =
 *    --accent-strong（tokens.test :166-175 等值红线在册色值族）。
 * - 托盘图标 = 既有「下箭头落入托盘 U 形」图形逐像素保留（收集入收件箱语义与托盘
 *    功能绑定；应用图标才是品牌面）——网格逐字解码自现行 tray-icon.ts 常量，色值
 *    同 --accent；tray-window.ts scaleFactor≥1.5 选档消费面零触碰。
 *
 * 用法：node scripts/generate-app-icon.mjs（仓库根；幂等可重跑）。
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

// ---- CRC32（PNG chunk 校验；tray-icon Temp 脚本先例同族最小编码）----
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** RGBA 8bit PNG 编码（color type 6；扫描线 filter 0；deflate level 9 最小编码先例同族） */
function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // 10/11/12 = compression/filter/interlace 默认 0
  const stride = 1 + width * 4;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    // 落位 +1：filter 字节占每扫描线首字节（Buffer.alloc 零值即 filter 0）；
    // 首跑踩坑登记：漏 +1 致像素覆写 filter 位、全图左移一像素（透明像素 red=0
    // 恰好掩盖 filter 被覆写，解码网格左移方暴露——逐像素对账钉死）
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/** 16×16 网格 → RGBA Buffer；scale = 整数倍最近邻放大（零模糊） */
function gridToRgba(grid, scale) {
  const h = grid.length;
  const w = grid[0].length;
  const buf = Buffer.alloc(w * scale * h * scale * 4);
  for (let y = 0; y < h * scale; y++) {
    for (let x = 0; x < w * scale; x++) {
      const ch = grid[Math.floor(y / scale)][Math.floor(x / scale)];
      const i = (y * w * scale + x) * 4;
      if (ch === 'T') {
        buf[i] = 0x0d; buf[i + 1] = 0x94; buf[i + 2] = 0x88; buf[i + 3] = 0xff; // --accent
      } else if (ch === 'D') {
        buf[i] = 0x0f; buf[i + 1] = 0x76; buf[i + 2] = 0x6e; buf[i + 3] = 0xff; // --accent-strong
      } // '.' = 透明（零值）
    }
  }
  return buf;
}

// ---- 应用图标网格：打开的书本（双页 + 基座；16×16 自绘像素网格）----
const APP_ICON_GRID = [
  '................',
  '................',
  '................',
  '................',
  '..TT........TT..',
  '.TTT........TTT.',
  '.TTTT......TTTT.',
  '.TTTTT....TTTTT.',
  '.TTTTTT..TTTTTT.',
  '.TTTTTT..TTTTTT.',
  '.DDDDDDDDDDDDDD.',
  '.DDDDDDDDDDDDDD.',
  '................',
  '................',
  '................',
  '................'
];

// ---- 托盘网格：下箭头落入托盘 U 形（逐像素保留现行 tray-icon.ts 常量图形）----
const TRAY_ICON_GRID = [
  '................',
  '.......TT.......',
  '.......TT.......',
  '.......TT.......',
  '.....TTTTTT.....',
  '......TTTT......',
  '.......TT.......',
  '................',
  '................',
  '................',
  '..TT........TT..',
  '..TT........TT..',
  '..TT........TT..',
  '..TT........TT..',
  '..TTTTTTTTTTTT..',
  '................'
];

// ---- ICO 封装（ICONDIR + ICONDIRENTRY×N + PNG 数据区；Vista+ PNG 压缩条目）----
// 布局纪律：全部 16 字节条目头连续在前（6 + 16×N），PNG 数据区在后——首跑踩坑登记：
// 条目头与数据交错写入致 offset 字段指向错乱（ICO 规范禁止交错）。
function buildIco(entries) {
  // entries: [{ size, png }]——size 256 在宽高字节记 0（ICO 规范）
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = icon
  header.writeUInt16LE(entries.length, 4);
  const dirSize = 6 + 16 * entries.length;
  // 第一遍：数据区偏移（自 dirSize 起连续排布）
  let offset = dirSize;
  const offsets = entries.map((e) => {
    const o = offset;
    offset += e.png.length;
    return o;
  });
  // 第二遍：全部条目头 + 全部 PNG 数据
  const headers = entries.map((e, i) => {
    const entry = Buffer.alloc(16);
    entry[0] = e.size === 256 ? 0 : e.size; // width（0 = 256）
    entry[1] = e.size === 256 ? 0 : e.size; // height
    entry[2] = 0; // color count（>8bit 无意义）
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bit count
    entry.writeUInt32LE(e.png.length, 8);
    entry.writeUInt32LE(offsets[i], 12);
    return entry;
  });
  return Buffer.concat([header, ...headers, ...entries.map((e) => e.png)]);
}

// ---- 主流程 ----
const icoEntries = [16, 32, 48, 256].map((size) => ({
  size,
  png: encodePng(size, size, gridToRgba(APP_ICON_GRID, size / 16))
}));
const icoPath = join(repoRoot, 'build', 'icon.ico');
mkdirSync(dirname(icoPath), { recursive: true });
writeFileSync(icoPath, buildIco(icoEntries));

const trayStandard = encodePng(16, 16, gridToRgba(TRAY_ICON_GRID, 1));
const trayHighDpi = encodePng(32, 32, gridToRgba(TRAY_ICON_GRID, 2));

console.log(`build/icon.ico written: ${icoEntries.map((e) => `${e.size}px=${e.png.length}B`).join(' + ')}`);
console.log('');
console.log('// ---- paste-ready：tray-icon.ts 常量块（脚本输出核对同步）----');
console.log(`export const TRAY_ICON_DATA_URL_STANDARD = 'data:image/png;base64,${trayStandard.toString('base64')}';`);
console.log(`export const TRAY_ICON_DATA_URL_HIGH_DPI = 'data:image/png;base64,${trayHighDpi.toString('base64')}';`);