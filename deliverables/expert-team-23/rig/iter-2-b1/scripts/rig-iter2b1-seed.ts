/**
 * expert-team-23 iter-2 B1 微迭代施工轮——改后标定种子夹具生成器（只读产品面零触；夹具全部落
 * %TEMP%\kb-rig-et23-iter2b1 临时目录；真实库 E:\tool\zsk 与 data 联接绝对零触达）。
 * rig-iter2-seed.ts 模式承用（UUID 种子 RC1 教训：vault.assertNoteId UUID_PATTERN 强校验拒
 * 自定义 id → crypto.randomUUID()；engines 自真实 userData 只读复制；幂等先 rm 再重建）。
 * 种子设计（B1 口径 = [H-1] 三步标定第三步 GUI 实测面）：
 * - 长文样本笔记「排印走查长文样本」：h1 族 = B1 改后标定主靶（1.45em 三档期望 20.3/21.75/23.2px），
 *   邻接 h2/h3 族 = 零触旁证锚，余族沿用 iter-2 长文结构（渲染上下文完整）；
 * - 置顶走查笔记 + 常规笔记三枚（列表富度——iter-2 模式全量承用）；
 * - vault\media\et23-walk-img.png：最小 PNG 生成器手写（node zlib deflate——零外部依赖）；
 * - userdata\config.json：kbRoot 指向 vault；engines 自真实 userData 只读复制；
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-23/rig/iter-2-b1/scripts/rig-iter2b1-seed.ts
 */
import { rm, mkdir, writeFile, cp, readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { FrontmatterCodec } from '../../../../../src/core/frontmatter';

const RIG_DIR = join(tmpdir(), 'kb-rig-et23-iter2b1');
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

/** 16×16 棋盘 RGB PNG（渲染上下文完整承载——B1 轮非主靶） */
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

/** 长文样本正文——h1 主靶 + 邻接零触旁证 + 渲染上下文完整（iter-2 模式承用） */
function longSampleBody(): string {
  return [
    '# 正文主标题（h1 族——B1 改后标定主靶 1.45em）',
    '',
    `段落一（p 族）：${PARA.slice(0, 160)}——承载 **粗体强调（strong 族）** 与 _斜体强调（em 族）_ 行内强调、\`行内代码（inline code 族）\` 与 [链接样本（a 族）](https://example.com) 行内链接。`,
    '',
    '## 第二节（h2 族——邻接零触旁证锚 1.35em）',
    '',
    '### 第三节（h3 族——邻接零触旁证锚 1.15em）',
    '',
    '无序列表（ul 族）：',
    '',
    '- 列表项一',
    '- 列表项二',
    '',
    '代码块（pre 族）：',
    '',
    '```js',
    'function walk(step) {',
    '  return step * 2;',
    '}',
    '```',
    '',
    '> 引用样本（blockquote 族）：承载引用节奏与左侧条纹语义面。',
    '',
    '---',
    '',
    '图像成功面（img 族）：',
    '',
    '![走查图像](media/et23-walk-img.png)',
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
    [meta(randomUUID(), '排印走查长文样本', [], '2026-12-25T14:00:00.000Z', 'B1 改后标定主靶载体：h1 1.45em 三档 + 邻接零触旁证'),
      longSampleBody()],
    [meta(randomUUID(), '置顶走查笔记', [], '2026-12-25T13:00:00.000Z', '列表富度载体'),
      body(1, '# 置顶走查')],
    [meta(randomUUID(), '常规笔记甲', [], '2026-12-24T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记乙', [], '2026-12-23T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记丙', [], '2026-12-22T10:00:00.000Z'), body(1)],
  ];
  for (const [m, b] of notes) await writeNote(vault, m, b);

  // ---- 媒体载体（最小 PNG 生成器手写）----
  await writeFile(join(vault, 'media', 'et23-walk-img.png'), checkerPng());

  // ---- 金丝雀 config.json + 引擎复用拷贝（iter-2 模式全量承用）----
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
    idTitleMap: notes.map(([m]) => ({ id: m.id, title: m.title })),
    generatedAt: new Date().toISOString(),
  };
  await writeFile(join(RIG_DIR, 'seed-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('B1 种子生成完毕：', JSON.stringify({ noteCount: notes.length, generatedAt: manifest.generatedAt }));
  console.log('idTitleMap:', JSON.stringify(manifest.idTitleMap));
  console.log('config.json =', await readFile(join(userdata, 'config.json'), 'utf8'));
  console.log('yt-dlp.exe exists =', !!(await readFile(join(engDst, 'yt-dlp', 'yt-dlp.exe'))).length);
  console.log('media png bytes =', (await readFile(join(vault, 'media', 'et23-walk-img.png'))).length);
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});