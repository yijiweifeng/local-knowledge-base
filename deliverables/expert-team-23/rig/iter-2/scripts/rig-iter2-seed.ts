/**
 * expert-team-23 iter-2 QA rig 门禁轮种子夹具生成器（只读产品面零触；夹具全部落
 * %TEMP%\kb-rig-et23-iter2 临时目录；真实库 E:\tool\zsk 与 data 联接绝对零触达）。
 * iter-1 rig-seed.ts 方法论承用（UUID 种子 RC1 教训：vault.assertNoteId UUID_PATTERN
 * 强校验拒自定义 id → crypto.randomUUID()）。
 * 种子设计（iter-2 口径 = test-ledger §4.3① 六组合走查 + DESIGN §2.6①）：
 * - 长文样本笔记「排印走查长文样本」：覆盖台账 17 行集全族（audit-iter2.md §二行集 =
 *   种子内容设计依据）——标题 h1-h6 / 段落 p / 列表 ul-ol-li / 代码块 pre+行内码 /
 *   表格 th-td / 引用 blockquote / 分隔 hr / 图像占位（成功面 media/ 真实 PNG +
 *   失败面 img-fallback）/ 视频（MediaPlayer 渲染面观察）/ 强调 strong-em / 链接 a；
 * - 置顶走查笔记（OBS-1 搭车复测载体）+ 常规笔记三枚（列表富度）；
 * - vault\media\et23-walk-img.png：最小 PNG 生成器手写（node zlib deflate——零外部依赖，
 *   16×16 棋盘 RGB）——img 成功面载体；
 * - userdata\config.json：kbRoot 指向 vault；engines 自真实 userData 只读复制；
 * - 幂等：先 rm 整个 rig 目录再重建。
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-23/rig/iter-2/scripts/rig-iter2-seed.ts
 */
import { rm, mkdir, writeFile, cp, readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { FrontmatterCodec } from '../../../../../src/core/frontmatter';

const RIG_DIR = join(tmpdir(), 'kb-rig-et23-iter2');
const REAL_ENGINES = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/engines';
const codec = new FrontmatterCodec();

interface SeedMeta {
  id: string;
  type: 'note';
  title: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  summary?: string;
}

function meta(id: string, title: string, tags: string[], updatedAt: string, summary?: string): SeedMeta {
  return { id, type: 'note', title, tags, createdAt: '2026-12-20T08:00:00.000Z', updatedAt, summary };
}

// ---- 最小 PNG 生成器（CRC32 表法 + IHDR/IDAT/IEND——零外部依赖）----
function crc32(buf: Buffer): number {
  let table = (crc32 as unknown as { table?: Int32Array }).table;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { table?: Int32Array }).table = table;
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

/** 16×16 棋盘 RGB PNG（img 成功面载体——加载实证用） */
function checkerPng(width = 16, height = 16): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const stride = 1 + width * 3;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const on = ((x >> 2) + (y >> 2)) % 2 === 0;
      const off = y * stride + 1 + x * 3;
      raw[off] = on ? 13 : 220;
      raw[off + 1] = on ? 148 : 224;
      raw[off + 2] = on ? 136 : 228;
    }
  }
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const PARA = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活。';
function body(paras: number, head = ''): string {
  const parts: string[] = [];
  if (head) parts.push(head);
  for (let i = 0; i < paras; i++) parts.push(`第 ${i + 1} 段落：${PARA.slice(0, 120)}`);
  return parts.join('\n\n') + '\n';
}

/** 长文样本正文——台账 17 行集全族承载（audit-iter2.md §二行集 = 设计依据） */
function longSampleBody(): string {
  return [
    '# 正文主标题（h1 族——B1 倒挂实证对象）',
    '',
    `段落一（p 族）：${PARA.slice(0, 160)}——承载 **粗体强调（strong 族）** 与 _斜体强调（em 族）_ 行内强调、\`行内代码（inline code 族）\` 与 [链接样本（a 族）](https://example.com) 行内链接。`,
    '',
    '## 第一节（h2 族）',
    '',
    '### 第一节子节（h3 族）',
    '',
    '#### 四级标题（h4 族）',
    '',
    '##### 五级标题（h5 族）',
    '',
    '###### 六级标题（h6 族）',
    '',
    '无序列表（ul 族）：',
    '',
    '- 列表项一',
    '- 列表项二',
    '',
    '有序列表（ol 族）：',
    '',
    '1. 有序项一',
    '2. 有序项二',
    '',
    '代码块（pre 族）：',
    '',
    '```js',
    'function walk(step) {',
    '  return step * 2;',
    '}',
    '```',
    '',
    '表格（table/th/td 族）：',
    '',
    '| 元素族 | 字号阶梯 | 备注 |',
    '|---|---|---|',
    '| 标题族 | 相对制 | h1-h6 |',
    '| 代码块族 | 13px | pre |',
    '',
    '> 引用样本（blockquote 族）：承载引用节奏与左侧条纹语义面。',
    '',
    '---',
    '',
    '图像成功面（img 族）：',
    '',
    '![走查图像](media/et23-walk-img.png)',
    '',
    '图像失败面（img-fallback 族）：',
    '',
    '![不存在图像](media/et23-nonexistent.png)',
    '',
    `视频族（MediaPlayer 渲染面观察）：[走查视频](media/et23-nonexistent.mp4)`,
    '',
    body(2),
  ].join('\n');
}

async function writeNote(vaultDir: string, m: SeedMeta, b: string): Promise<void> {
  await writeFile(join(vaultDir, 'notes', `${m.id}.md`), codec.serialize(m, b), 'utf8');
}

async function main(): Promise<void> {
  await rm(RIG_DIR, { recursive: true, force: true });
  const vault = join(RIG_DIR, 'vault');
  const userdata = join(RIG_DIR, 'userdata');
  await mkdir(join(vault, 'notes'), { recursive: true });
  await mkdir(join(vault, 'media'), { recursive: true });
  await mkdir(join(userdata), { recursive: true });

  // ---- 种子笔记（UUID id——assertNoteId 强校验面；updatedAt 倒序族）----
  const notes: Array<[SeedMeta, string]> = [
    [meta(randomUUID(), '排印走查长文样本', [], '2026-12-25T12:00:00.000Z', '六组合走查载体：台账 17 行集全族'),
      longSampleBody()],
    [meta(randomUUID(), '置顶走查笔记', [], '2026-12-25T11:00:00.000Z', 'OBS-1 置顶/取消置顶载体'),
      body(1, '# 置顶走查')],
    [meta(randomUUID(), '常规笔记甲', [], '2026-12-24T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记乙', [], '2026-12-23T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记丙', [], '2026-12-22T10:00:00.000Z'), body(1)],
  ];
  for (const [m, b] of notes) await writeNote(vault, m, b);

  // ---- 媒体载体（img 成功面——最小 PNG 生成器手写）----
  await writeFile(join(vault, 'media', 'et23-walk-img.png'), checkerPng());

  // ---- 金丝雀 config.json + 引擎复用拷贝 ----
  await writeFile(join(userdata, 'config.json'), JSON.stringify({ kbRoot: vault }, null, 2), 'utf8');
  const engDst = join(userdata, 'engines');
  await mkdir(join(engDst, 'yt-dlp'), { recursive: true });
  await mkdir(join(engDst, 'ffmpeg', 'bin'), { recursive: true });
  await cp(join(REAL_ENGINES, 'yt-dlp', 'yt-dlp.exe'), join(engDst, 'yt-dlp', 'yt-dlp.exe'));
  const ffmpegBin = join(REAL_ENGINES, 'ffmpeg', 'bin');
  for (const f of await readdir(ffmpegBin)) await cp(join(ffmpegBin, f), join(engDst, 'ffmpeg', 'bin', f));
  try { await cp(join(REAL_ENGINES, 'version.json'), join(engDst, 'version.json')); } catch { /* 可缺 */ }

  // ---- manifest（id→title 映射落盘——走查脚本按标题选行，映射仅作证据面）----
  const manifest = {
    rigDir: RIG_DIR, vault, userdata, noteCount: notes.length,
    longSampleTitle: '排印走查长文样本',
    pinNoteTitle: '置顶走查笔记',
    idTitleMap: notes.map(([m]) => ({ id: m.id, title: m.title })),
    generatedAt: new Date().toISOString(),
  };
  await writeFile(join(RIG_DIR, 'seed-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('种子生成完毕：', JSON.stringify({ noteCount: notes.length, generatedAt: manifest.generatedAt }));
  console.log('idTitleMap:', JSON.stringify(manifest.idTitleMap));
  console.log('config.json =', await readFile(join(userdata, 'config.json'), 'utf8'));
  console.log('yt-dlp.exe exists =', !!(await readFile(join(engDst, 'yt-dlp', 'yt-dlp.exe'))).length);
  console.log('media png bytes =', (await readFile(join(vault, 'media', 'et23-walk-img.png'))).length);
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});