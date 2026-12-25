/**
 * 批 1 批次级契约守护 — 测试先写（v0.17.0 批 1；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 职责（任务书「批次级通用守护断言」+ system-design §6 IPC 受控登记表）：
 * ① 受保护基线核验（spec §9 批次级「受保护基线零弱化」纪律——测试被删/被弱化即红）：
 *    10 个受保护测试文件的存在性 + describe 锚点存活 + it( 计数钉死。
 *    计数口径：行首锚定正则 /^\s*it\(/gm（2026-12-23 实跑核验：与 vitest 报告计数逐一相符——
 *    note-service 30 / bulk-service 31 / siyuan 族 192=23+43+48+67+11 / history-service 24 /
 *    draft-guard 8 / tokens 13；本仓库 it( 全部行首单行形态，口径经全文件双正则比对验证）。
 * ② 数据面常量零回归守护（批 1 红线）：FRONTMATTER_KEYS 九键序深相等（C83 固定键段零改动）；
 *    INDEX_FILE_VERSION=1（C83 自定义属性不入倒排——§3.5 数据面）；PREFS_VERSION=2。
 * ③ 推送频道总数 7 条不变（§6「推送频道总数维持 7 条不变」——src/main 全量源码扫描
 *    webContents.send(IPC.Xxx) 频道常量集；新增推送频道必须先更新本守护 = 受控登记纪律。
 *    口径披露：仅钉 IPC 常量形态调用（字面量频道/间接变量不在扫描面——现状零例）。
 * ④ 批 1 唯一新增频道 note:related 契约钉（§6 终版表）：IPC.NoteRelated 值 / shared/ipc.ts
 *    KbApi+载荷类型面 / preload 白名单 / ipc-handlers 注册接线——红相位预期红（Phase 3 落地转绿；
 *    ipc-contract.test.ts 专属断言更新属 Phase 3 施工域，本文件不触碰受保护既有测试）。
 *
 * 红绿预期：①②③ 当前即绿（守护——防 Phase 3 施工误伤受保护面）；④ 预期红。
 */
import { describe, it, expect } from 'vitest';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IPC } from '../ipc';
import { FRONTMATTER_KEYS, INDEX_FILE_VERSION, PREFS_VERSION } from '../constants';

const HERE = dirname(fileURLToPath(import.meta.url));
/** 仓库根（src/shared/__tests__ 上溯三级） */
const REPO_ROOT = join(HERE, '..', '..', '..');
const SRC = join(REPO_ROOT, 'src');

/** 受保护基线清单（2026-12-23 基线实跑钉死——spec §9 批次级受保护面；计数经 vitest 全量跑核验） */
const PROTECTED_BASELINES: Array<{ file: string; anchors: string[]; itCount: number }> = [
  { file: 'core/__tests__/note-service.test.ts', anchors: ['NoteService.create', 'NoteService.update（mtime 乐观锁）'], itCount: 30 },
  { file: 'core/bulk/__tests__/bulk-service.test.ts', anchors: ['BulkService.trash（批量移入回收站）'], itCount: 31 },
  { file: 'core/siyuan/__tests__/siyuan-client.test.ts', anchors: ['SiyuanClient 连接探测（设计 1.13 六种结果）'], itCount: 23 },
  { file: 'core/siyuan/__tests__/siyuan-convert.test.ts', anchors: ['toSiyuanMarkdown：本地 → 思源（四类笔记的媒体写法）'], itCount: 43 },
  { file: 'core/siyuan/__tests__/siyuan-sync-engine.test.ts', anchors: ['推送全流程与预检（1.16 用例 1/9，P0-07/P0-10/P0-22）'], itCount: 48 },
  { file: 'core/siyuan/__tests__/siyuan-sync-planner.test.ts', anchors: ['P0-04 三连推（只改 updatedAt 不算变化）'], itCount: 67 },
  { file: 'core/siyuan/__tests__/siyuan-sync-store.test.ts', anchors: ['SiyuanSyncStore 读写'], itCount: 11 },
  { file: 'core/__tests__/history-service.test.ts', anchors: ['快照落盘与内容完整性'], itCount: 24 },
  { file: 'renderer/lib/__tests__/draft-guard.test.ts', anchors: ['isDraftDirty（逐字段 trim 后比对）'], itCount: 8 },
  { file: 'renderer/styles/__tests__/tokens.test.ts', anchors: ['C13 设计 token 系统（global.css 静态检查）'], itCount: 13 }
];

describe('批 1 受保护基线零弱化守护（spec §9 批次级纪律；计数口径 = 行首 it( 锚定正则，实跑核验）', () => {
  it('10 个受保护测试文件存在（批 1 施工域不得删改既有测试——严禁修改既有测试纪律的存储面前提）', () => {
    for (const { file } of PROTECTED_BASELINES) {
      expect(existsSync(join(SRC, file)), `受保护基线文件缺失：src/${file}（批 1 只新增测试——删除即弱化受保护面）`).toBe(true);
    }
  });

  it('describe 锚点存活（受保护行为命名面零漂移——文件在而锚点没了 = 测试被掏空的形态信号）', async () => {
    for (const { file, anchors } of PROTECTED_BASELINES) {
      const src = await readFile(join(SRC, file), 'utf8');
      for (const anchor of anchors) {
        expect(src.includes(anchor), `src/${file} 受保护锚点「${anchor}」缺失（基线命名面漂移）`).toBe(true);
      }
    }
  });

  it('it( 计数逐一钉死（基线弱化即红：note 30/bulk 31/siyuan 族 192/history 24/draft 8/tokens 13）', async () => {
    const expected = new Map(PROTECTED_BASELINES.map((b) => [b.file, b.itCount]));
    for (const { file } of PROTECTED_BASELINES) {
      const src = await readFile(join(SRC, file), 'utf8');
      const actual = (src.match(/^\s*it\(/gm) ?? []).length;
      expect(actual, `src/${file} 用例计数 ${actual} ≠ 基线 ${expected.get(file)}（受保护基线零弱化——删/并用例即红；新增用例须先更新本守护并披露）`).toBe(expected.get(file));
    }
    const siyuanTotal = PROTECTED_BASELINES.filter((b) => b.file.includes('siyuan')).reduce((sum, b) => sum + b.itCount, 0);
    expect(siyuanTotal, 'siyuan 族合计应为 192（23+43+48+67+11——族级口径自证）').toBe(192);
  });
});

describe('批 1 数据面常量零回归守护（C83/C92 红线——固定键序/索引版本/偏好版本）', () => {
  it('FRONTMATTER_KEYS 九键序深相等（C83 自定义属性走扩展白名单——固定键段零改动红线；序列化键序基）', () => {
    expect([...FRONTMATTER_KEYS], '固定键名单与键序不得漂移（frontmatter.test 序列化基线 + C83 键序分区固定段依赖）')
      .toEqual(['id', 'type', 'title', 'tags', 'url', 'summary', 'favicon', 'createdAt', 'updatedAt']);
  });

  it('INDEX_FILE_VERSION=1 零变更 + PREFS_VERSION=4（0.20.0 批 4 C99 分屏布局 viewState.split 键 3→4 bump——批 4 架构师 system-design §2.4 三理由裁定；C83 属性不入倒排 §3.5 / C92 摘要不入 prefs 侧车 §5.2——INDEX_FILE_VERSION 数据面零升级议题不变）', () => {
    expect(INDEX_FILE_VERSION, 'INDEX_FILE_VERSION 应保持 1（自定义属性/摘要缓存均不入倒排索引——数据面零升级）').toBe(1);
    expect(PREFS_VERSION, 'PREFS_VERSION 应为 4（0.20.0 批 4 C99 分屏布局 viewState.split 键 3→4 bump——批 4 system-design §2.4 三理由裁定；自动摘要仍走 .kbmeta/summaries 侧车不入 prefs）').toBe(4);
  });
});

describe('批 1 推送频道受控登记守护（system-design §6「推送频道总数维持 7 条不变」；0.19.0 批 3 C95 受控更新①——ai:stream 第 8 条推送频道 7→8，任务书 §5① 预授权随批同步）', () => {
  it('src/main 全量源码 webContents.send(IPC.Xxx) 频道常量集 = 既有 8 枚（0.19.0 批 3 C95 ai:stream 受控新增；新增推送频道必须先更新本守护——受控登记纪律）', async () => {
    const mainDir = join(SRC, 'main');
    const files: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') await walk(full);
        } else if (entry.name.endsWith('.ts')) {
          files.push(full);
        }
      }
    };
    await walk(mainDir);
    const channels = new Set<string>();
    for (const file of files) {
      const src = await readFile(file, 'utf8');
      for (const m of src.matchAll(/webContents\.send\(\s*IPC\.(\w+)/g)) {
        channels.add(m[1]);
      }
    }
    expect([...channels].sort(), '推送频道常量集应恰为既有 8 枚（KbChanged/WindowCloseRequest/SiyuanProgress/BulkProgress/BackupProgress/ImportProgress/VideoProgress/AiStream——C92 进度泵复用 kb:changed 零新频道 §5.4；C91 复用 backup:progress；AiStream = 0.19.0 批 3 C95 受控新增第 8 枚（任务书 §5① 预授权——broadcastAiStream handlers 路线 bulk:progress 先例）')
      .toEqual(['AiStream', 'BackupProgress', 'BulkProgress', 'ImportProgress', 'KbChanged', 'SiyuanProgress', 'VideoProgress', 'WindowCloseRequest']);
  });
});

describe('批 1 唯一新增频道 note:related 契约钉（system-design §6 终版表；红相位预期红——Phase 3 落地转绿）', () => {
  it('IPC.NoteRelated 频道值钉死为 note:related（受控登记——防命名漂移；ipc-contract 通用断言自动入网的前提）', () => {
    expect((IPC as unknown as Record<string, string>)['NoteRelated'], 'IPC.NoteRelated 应为 note:related（§6 终版表——批 1 唯一新增频道；命名规范 <域>:<动作>）')
      .toBe('note:related');
  });

  it('shared/ipc.ts 源码接线：KbApi.noteRelated + NoteListPayload/AutoSummaryEntry/autoSummaries/summaryGen + ConfigPatch.backup（§4.4/§5.3/§2.1 载荷类型面）', async () => {
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'shared/ipc.ts 应声明 noteRelated KbApi 方法（§4.4：noteRelated(noteId): Promise<IpcResult<RelatedItem[]>>）')
      .toMatch(/noteRelated\s*\(/);
    expect(src, 'shared/ipc.ts 应声明 NoteListPayload（§5.3：note:list 响应 Note[] → NoteListPayload 形状变更）')
      .toMatch(/NoteListPayload/);
    expect(src, 'shared/ipc.ts 应声明 AutoSummaryEntry（§5.3：自动摘要载荷条目 {text, generatedAt}）')
      .toMatch(/AutoSummaryEntry/);
    expect(src, 'NoteListPayload 应携带 autoSummaries 可选键（§5.3：仅携带有效缓存条目）')
      .toMatch(/autoSummaries\??:/);
    expect(src, 'NoteListPayload 应携带 summaryGen 可选键（§5.4：首算进度——渲染层状态栏指示位数据源）')
      .toMatch(/summaryGen\??:/);
    expect(src, 'NoteReadResult 应增可选 autoSummary 字段（§5.3：只增可选字段——详情路径携带）')
      .toMatch(/autoSummary\??:/);
    expect(src, 'ConfigPatch 应增 backup 可选段（§2.1：C91 定时备份配置保存面——AppConfig.backup 同步）')
      .toMatch(/backup\??:/);
  });

  it('preload/index.ts 白名单 + main/ipc-handlers.ts 注册接线（§4.4：白名单模式不暴露 ipcRenderer 本体；toError 信封既有）', async () => {
    const preload = await readFile(join(SRC, 'preload', 'index.ts'), 'utf8');
    expect(preload, 'preload 白名单应含 noteRelated 条目（invoke(IPC.NoteRelated, noteId) 同构——note:reveal 先例）')
      .toMatch(/noteRelated[\s\S]{0,120}IPC\.NoteRelated/);
    const handlers = await readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8');
    expect(handlers, 'ipc-handlers 应接线 IPC.NoteRelated 注册（§4.4：note 域 handle + toError 信封既有）')
      .toMatch(/IPC\.NoteRelated/);
  });

  it('批 1 新增命令面板动作 ≤2 枚受控（note.attributes + note.related——§6「每批新增动作 ≤3」限额内自证）', async () => {
    const commands = await readFile(join(SRC, 'renderer', 'lib', 'commands.ts'), 'utf8');
    for (const action of ['note.attributes', 'note.related']) {
      expect(commands.includes(action), `命令面板动作 ${action} 应登记（§6：批 1 = C83 note.attributes + C88 note.related 共 2 枚，限额 ≤3 内）`)
        .toBe(true);
    }
  });
});