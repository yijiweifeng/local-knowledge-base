/**
 * expert-team-23 iter-3 QA rig 门禁轮种子夹具生成器（只读产品面零触；夹具全部落
 * %TEMP%\kb-rig-et23-iter3 临时目录；真实库 E:\tool\zsk 与 data 联接绝对零触达）。
 * iter-2 rig-iter2-seed.ts 方法论承用（UUID 种子 RC1 教训：vault.assertNoteId UUID_PATTERN
 * 强校验拒自定义 id → crypto.randomUUID()；engines 只读复用拷贝；config.json kbRoot 指向 vault）。
 * 种子设计（iter-3 口径 = test-ledger §4.4 专项四面 + DESIGN §3.7 走查口径）：
 * - 「时序走查长样本」：四节 h2 长文（节间长段落撑满视口高度）——大纲面板入口载体
 *   （更多→大纲 overflow 路径）+ reduced-motion jumpTo 滚动差量实证载体（.viewer 滚动容器，
 *   末节跳转须真实滚动距离方能区分 auto/smooth）；
 * - 「置顶走查笔记」：OBS-1 搭车复测载体（置顶→Ctrl+K→取消置顶→落达布尔，spec §9.3③）；
 * - 常规笔记甲/乙/丙：列表富度（.list-item hover/按压过渡族承载面）+ UnsavedChangesDialog
 *   脏草稿切换拦截载体（编辑甲→注入草稿→点选丙 → 未保存对话框实证面）；
 * - userdata\config.json：kbRoot 指向 vault；engines 自真实 userData 只读复制；
 * - iter-3 五类时序代表面零图像依赖——本种子不含 media PNG（iter-2 checkerPng 面本轮无消费）。
 * 幂等：先 rm 整个 rig 目录再重建。
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-23/rig/iter-3/scripts/rig-iter3-seed.ts
 */
import { rm, mkdir, writeFile, cp, readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FrontmatterCodec } from '../../../../../src/core/frontmatter';

const RIG_DIR = join(tmpdir(), 'kb-rig-et23-iter3');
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

const PARA = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活。';
function body(paras: number, head = ''): string {
  const parts: string[] = [];
  if (head) parts.push(head);
  for (let i = 0; i < paras; i++) parts.push(`第 ${i + 1} 段落：${PARA.slice(0, 120)}`);
  return parts.join('\n\n') + '\n';
}

/** 时序走查长样本——四节 h2 + 节间长段落（jumpTo 末节跳转真实滚动距离承载；大纲条目 ≥4） */
function timingSampleBody(): string {
  const sections: string[] = [];
  sections.push('# 时序走查长样本（大纲跳转与滚动差量实证载体）');
  sections.push(body(2, '引言段：承载动效走查的基线阅读面——本笔记仅供 rig 走查消费，零真实数据。'));
  for (let s = 1; s <= 4; s++) {
    sections.push(`## 第${'一二三四'[s - 1]}节（h2 锚点 ${s}——jumpTo 目标族）`);
    sections.push(body(3));
  }
  return sections.join('\n\n') + '\n';
}

async function writeNote(vaultDir: string, m: SeedMeta, b: string): Promise<void> {
  await writeFile(join(vaultDir, 'notes', `${m.id}.md`), codec.serialize(m, b), 'utf8');
}

async function main(): Promise<void> {
  await rm(RIG_DIR, { recursive: true, force: true });
  const vault = join(RIG_DIR, 'vault');
  const userdata = join(RIG_DIR, 'userdata');
  await mkdir(join(vault, 'notes'), { recursive: true });
  await mkdir(userdata, { recursive: true });

  // ---- 种子笔记（UUID id——assertNoteId 强校验面；updatedAt 倒序族）----
  const notes: Array<[SeedMeta, string]> = [
    [meta(randomUUID(), '时序走查长样本', [], '2026-12-25T13:00:00.000Z', '五类时序代表面与大纲跳转载体'),
      timingSampleBody()],
    [meta(randomUUID(), '置顶走查笔记', [], '2026-12-25T12:00:00.000Z', 'OBS-1 置顶/取消置顶载体'),
      body(1, '# 置顶走查')],
    [meta(randomUUID(), '常规笔记甲', [], '2026-12-24T10:00:00.000Z', 'UnsavedChanges 脏草稿载体'), body(1)],
    [meta(randomUUID(), '常规笔记乙', [], '2026-12-23T10:00:00.000Z'), body(1)],
    [meta(randomUUID(), '常规笔记丙', [], '2026-12-22T10:00:00.000Z', '脏切换目标载体'), body(1)],
  ];
  for (const [m, b] of notes) await writeNote(vault, m, b);

  // ---- 金丝雀 config.json + 引擎复用拷贝（只读源——零写真实面）----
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
    timingSampleTitle: '时序走查长样本',
    pinNoteTitle: '置顶走查笔记',
    idTitleMap: notes.map(([m]) => ({ id: m.id, title: m.title })),
    generatedAt: new Date().toISOString(),
  };
  await writeFile(join(RIG_DIR, 'seed-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('种子生成完毕：', JSON.stringify({ noteCount: notes.length, generatedAt: manifest.generatedAt }));
  console.log('idTitleMap:', JSON.stringify(manifest.idTitleMap));
  console.log('config.json =', await readFile(join(userdata, 'config.json'), 'utf8'));
  console.log('yt-dlp.exe exists =', !!(await readFile(join(engDst, 'yt-dlp', 'yt-dlp.exe'))).length);
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});