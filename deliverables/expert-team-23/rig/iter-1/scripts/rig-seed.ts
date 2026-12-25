/**
 * expert-team-23 iter-1 QA rig 轮种子夹具生成器 v2（只读产品面零触；夹具全部落
 * %TEMP%\kb-rig-et23-iter1 临时目录；真实库 E:\tool\zsk 与 data 联接绝对零触达）。
 * v2 变更（walk 全量轮根因修复）：
 * - 笔记 id 改用 crypto.randomUUID()——vault.assertNoteId 以 UUID_PATTERN 强校验，
 *   v1 的 'et23out…' 自定义 id 全量被 toNote 链拒 → listAll 静默归零（「0 条笔记」根因）；
 * - 新增 --vault-only 模式：仅重建 vault\notes 与 vault\.kbmeta\history（清旧注旧史），
 *   userdata（config/engines/index）与 mock（drip.mp4）零触达——免整目录 rm 的重建代价。
 * 种子设计（覆盖走查面所需内容——派单口径：大纲标题/历史版本/搜索记录/chip 等）：
 * - vault\notes：8 篇——大纲走查笔记（6 标题族+长正文滚动载体）/历史走查笔记（快照载体）/
 *   标签批量走查笔记（tags 三枚——chip 与批量打标载体）/架构索引走查笔记（搜索词族载体）/
 *   置顶走查笔记（OBS-1 载体）/常规笔记甲乙丙（列表富度+批量勾选载体）；
 * - vault\.kbmeta\history\<历史笔记 uuid>\：3 枚快照（auto/manual/bulk 三源——ENTRY_RE 严格形态
 *   yyyyMMdd-HHmmss-SSS__source.md；内容三版差异——预览/diff 语义载体）；
 * - userdata\config.json：kbRoot 指向 vault（仅全量模式写；vault-only 模式保留现值）；
 * - userdata\engines：自真实 userData 引擎目录只读复制（仅全量模式）；
 * - 幂等：全量模式先 rm 整个 rig 目录再重建；vault-only 仅清 notes/history 两 subtree。
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-23/rig/iter-1/scripts/rig-seed.ts [--vault-only]
 */
import { rm, mkdir, writeFile, cp, readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FrontmatterCodec } from '../../../../../src/core/frontmatter';

const RIG_DIR = join(tmpdir(), 'kb-rig-et23-iter1');
const REAL_ENGINES = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/engines';
const VAULT_ONLY = process.argv.includes('--vault-only');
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

const PARA = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活。';
function body(paras: number, head = ''): string {
  const parts: string[] = [];
  if (head) parts.push(head);
  for (let i = 0; i < paras; i++) parts.push(`第 ${i + 1} 段落：${PARA.slice(0, 120)}`);
  return parts.join('\n\n') + '\n';
}

async function writeNote(vaultDir: string, m: SeedMeta, b: string): Promise<void> {
  await writeFile(join(vaultDir, 'notes', `${m.id}.md`), codec.serialize(m, b), 'utf8');
}

async function main(): Promise<void> {
  if (!VAULT_ONLY) await rm(RIG_DIR, { recursive: true, force: true });
  const vault = join(RIG_DIR, 'vault');
  const userdata = join(RIG_DIR, 'userdata');
  await mkdir(join(vault, 'notes'), { recursive: true });
  // vault-only：清旧注与旧史两 subtree（其余零触达）
  if (VAULT_ONLY) {
    await rm(join(vault, 'notes'), { recursive: true, force: true });
    await rm(join(vault, '.kbmeta', 'history'), { recursive: true, force: true });
    await mkdir(join(vault, 'notes'), { recursive: true });
  }
  await mkdir(join(userdata), { recursive: true });

  // ---- 8 篇种子笔记（UUID id——assertNoteId 强校验面；updatedAt 倒序族）----
  const notes: Array<[SeedMeta, string]> = [
    [meta(randomUUID(), '大纲走查笔记', [], '2026-12-25T12:00:00.000Z', '大纲面板走查载体：六标题族'),
      `# 大纲走查主标题\n\n${body(3)}\n## 第一节 架构总览\n\n${body(3)}\n## 第二节 数据流程\n\n${body(3)}\n### 第二节子节 索引结构\n\n${body(2)}\n## 第三节 性能规范\n\n${body(3)}\n## 第四节 案例工具\n\n${body(4)}`],
    [meta(randomUUID(), '历史走查笔记', [], '2026-12-25T11:00:00.000Z', '历史面板走查载体'),
      '# 历史走查\n\n快照载体笔记正文（当前版本）。走查段：历史面板条目与预览语义承载笔记。'],
    [meta(randomUUID(), '标签批量走查笔记', ['工作', '学习', '项目'], '2026-12-25T10:00:00.000Z', 'chip 与批量打标载体'),
      body(2, '# 标签批量走查')],
    [meta(randomUUID(), '架构索引走查笔记', ['参考'], '2026-12-25T09:00:00.000Z', '搜索词族载体'),
      body(2, '# 架构索引走查\n\n架构与索引词族正文——搜索记录与命中载体笔记。')],
    [meta(randomUUID(), '置顶走查笔记', [], '2026-12-25T08:00:00.000Z', 'OBS-1 置顶/取消置顶载体'),
      body(1, '# 置顶走查')],
    [meta(randomUUID(), '常规笔记甲', [], '2026-12-24T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记乙', [], '2026-12-23T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记丙', [], '2026-12-22T10:00:00.000Z'), body(1)],
  ];
  for (const [m, b] of notes) await writeNote(vault, m, b);

  // ---- 历史快照 3 枚（auto/manual/bulk 三源——HistoryPanel 条目族载体）----
  const histId = notes[1][0].id;
  const histDir = join(vault, '.kbmeta', 'history', histId);
  await mkdir(histDir, { recursive: true });
  const histMeta = notes[1][0];
  const snaps: Array<[string, string]> = [
    ['20261223-101500-100__auto.md', '# 历史走查\n\n版本一：初始正文，快照载体。'],
    ['20261224-113000-200__manual.md', '# 历史走查\n\n版本二：新增走查段落。\n\n第二段内容。'],
    ['20261225-093000-300__bulk.md', '# 历史走查\n\n版本三：批量快照。\n\n第三段内容。\n\n第四段内容。'],
  ];
  for (const [file, b] of snaps) await writeFile(join(histDir, file), codec.serialize(histMeta, b), 'utf8');

  // ---- 金丝雀 config.json（仅全量模式写；vault-only 保留现值）----
  if (!VAULT_ONLY) {
    await writeFile(join(userdata, 'config.json'), JSON.stringify({ kbRoot: vault }, null, 2), 'utf8');
    // ---- 引擎复用拷贝（仅全量模式）----
    const engDst = join(userdata, 'engines');
    await mkdir(join(engDst, 'yt-dlp'), { recursive: true });
    await mkdir(join(engDst, 'ffmpeg', 'bin'), { recursive: true });
    await cp(join(REAL_ENGINES, 'yt-dlp', 'yt-dlp.exe'), join(engDst, 'yt-dlp', 'yt-dlp.exe'));
    const ffmpegBin = join(REAL_ENGINES, 'ffmpeg', 'bin');
    for (const f of await readdir(ffmpegBin)) await cp(join(ffmpegBin, f), join(engDst, 'ffmpeg', 'bin', f));
    try { await cp(join(REAL_ENGINES, 'version.json'), join(engDst, 'version.json')); } catch { /* 可缺 */ }
  }

  // ---- manifest（id→title 映射落盘——走查脚本按标题选行，映射仅作证据面）----
  const manifest = {
    vaultOnly: VAULT_ONLY,
    rigDir: RIG_DIR, vault, userdata, noteCount: notes.length,
    idTitleMap: notes.map(([m]) => ({ id: m.id, title: m.title })),
    historyFiles: snaps.map(([f]) => f),
    generatedAt: new Date().toISOString(),
  };
  await writeFile(join(RIG_DIR, 'seed-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('种子生成完毕：', JSON.stringify({ vaultOnly: VAULT_ONLY, noteCount: notes.length, histId, generatedAt: manifest.generatedAt }));
  console.log('idTitleMap:', JSON.stringify(manifest.idTitleMap));
  if (!VAULT_ONLY) {
    console.log('config.json =', await readFile(join(userdata, 'config.json'), 'utf8'));
    console.log('yt-dlp.exe exists =', !!(await readFile(join(userdata, 'engines', 'yt-dlp', 'yt-dlp.exe'))).length);
  }
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});