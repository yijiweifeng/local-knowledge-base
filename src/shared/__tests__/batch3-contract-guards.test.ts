/**
 * 批 3 批次级契约守护——AI/剪藏频道与配置面（测试先写；v0.19.0 批 3；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。
 *
 * 职责（spec §5 契约清单 L96-104 受控登记 + 批 1 batch1-contract-guards「新文件承载 spec §5
 * 断言同步」先例 + 批 2「ipc-contract 预期零触碰——通用断言自动入网新频道」口径延续）：
 * ① AI 三频道线名钉（ai:ask / ai:cancel / ai:stream——spec §5 L102-103；ai:stream = 第 8 条
 *   main→renderer 推送频道，架构 §1.4 既有 7 条口径 +1）；
 * ② clip 双频道线名钉（clip:fetch / clip:save——spec §5 L104 C109；任务书「83→86 AI 三频道」
 *   口径 vs spec §5 五频道口径两读披露 §7.2——实测基线 84 枚双通道核验）；
 * ③ 频道总数面 + KbApi/ConfigPatch/AiConfig 类型面 + preload/handlers 接线面源码守护；
 * ④ 绿守护：PREFS_VERSION=3 零 bump + FRONTMATTER_KEYS 九键序零漂移（批 3 ai 段归 config.json
 *   ——思源 Token 同族先例不入 prefs → batch1-contract-guards L84 钉零碰撞判定；C109 剪藏笔记
 *   front-matter = 既有键序纪律）+ 新频道命名规范自证（ipc-contract L37 通用断言自动入网前提）。
 *
 * 碰撞面预登记（本文件零触碰受保护面——编排者授权通道在册，test-plan §5 同步预登记；编排者
 * 2026-12-24 频道基线勘正与 ipc-contract 亲读结论在案）：
 * - 基线勘正采纳：IPC 实测 84 键/84 唯一频道（编排者 node 静态计数亲验一致）；任务书「83→86」
 *   口径作废——batch2 system-design §7.4「82→83」漏计 note:related = 批 2 簿记勘误（编排者台账
 *   登记，历史文档不重开）；批 3 全增量 = +5（AI 三 + clip 二——架构师 §2-C109 裁定两 invoke
 *   在案；C94=CLI 参数传输/C96=复用 ai:ask mode/C102=store.captureFragment 既有直用零新频道）
 *   → 89 终态。三数（84 基线/+5 增量/89 终态）test-plan §台账在册。
 * - batch1-contract-guards.test.ts L89-112「推送频道总数 7 条」钉死断言：ai:stream 落地
 *   （main 侧 webContents.send(IPC.AiStream) 接线）即令该守护红（7→8）——受控更新候选
 *   （expected 集合 +AiStream + 计数文案 7→8；批 1「新增推送频道必须先更新本守护 = 受控登记
 *   纪律」自证条款兑现）。该文件为受保护面（10 绿）——本 QA 轮零编辑，授权归编排者+迭代任务书。
 * - ipc-contract.test.ts（59 绿）：编排者亲读结论在案——无全局频道计数钉；机制 = 循环遍历
 *   Object.entries(IPC) 断言 preload/main/handlers 三覆盖（自适应新增键）+ 域级显式断言 describe
 *   族。故本 QA 轮零编辑（59 绿零触）；ai/clip 新域显式 describe = Phase 3 施工迭代面 + 受控
 *   登记（非本 Phase 2 编辑面）；PUSH_CHANNELS 硬编码集合若施工走「推送频道登记」路线则涉受控
 *   更新（实现面两读 §7.2：handlers 内 broadcast 发送 = bulk:progress 先例零触碰 PUSH_CHANNELS）。
 * - mcp-tools.test.ts（56 绿）L91「14 工具」钉死：C94 14→17 受控更新候选（mcp-batch3-tools.test
 *   承载批 3 增量守护；该文件受保护零编辑——授权归编排者）。
 *
 * 契约（QA 提案口径——批 1 D-1 纪律：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - IPC 新键名提案：AiAsk / AiCancel / AiStream / ClipFetch / ClipSave（<域>:<动作> 命名规范
 *   ——ipc.ts 头部纪律）；cast 访问模式 = batch1-contract-guards L117 先例（(IPC as unknown as
 *   Record<string,string>)['AiAsk']——零 TS2339 类型噪声，红相位以运行时 undefined 显形）。
 * - AiConfig 字段集提案 { enabled, baseUrl, apiKey, model }（spec §2 C95「默认关闭」+ architecture
 *   §5 形态②「设置新增 ai 段（baseUrl/apiKey/model）」；字段名/校验面设计待定 §7.2 登记）。
 * - ConfigPatch.ai?: Partial<AiConfig>（siyuan/backup 段先例同构——按字段合并语义）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 本文件零盘上夹具零写路径（源码级静态断言面——ipc-contract/batch1-contract-guards 先例同族）；
 *   四闸零适用面判定如实披露（防后续批误读为遗漏）。
 * - disjoint 键空间：AI 三频道（ai 域）与 clip 双频道（clip 域）命名域互斥；线名钉（it1/it2）与
 *   总数面（it3）断言对象 disjoint（键值 vs 计数）；绿守护族（it8/it9）与红相位族（it1-it7）
 *   断言面 disjoint（常量零回归 vs 新增面存在性——同文件并存零矛盾：常量面现状即真、新增面现状
 *   即假，互不掩盖）。
 * - 源码守护扫描面 disjoint：it4（main/preload 接线）vs it5/it6/it7（shared 类型面）vs it8
 *   （constants 常量面）——文件集合互不重叠（ipc-handlers/index/preload/types/ipc/constants）。
 *
 * 红绿预期：本文件可收集侧（import 面全既有——零 TS2307/TS2305/TS2339：cast 模式承载）；预期红
 * 7 例（频道/类型面未建——Phase 3 C95/C96/C109 迭代落地转绿）；绿守护 2 例（PREFS_VERSION/
 * FRONTMATTER_KEYS/命名规范——当前即绿激活，Phase 3 施工破坏即回归）。零真实网络；零真实库；
 * 零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IPC } from '../ipc';
import { FRONTMATTER_KEYS, PREFS_VERSION } from '../constants';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/shared/__tests__ 上溯两级——batch1-contract-guards 同款路径基） */
const SRC = join(HERE, '..', '..');

/** cast 访问（batch1-contract-guards L117 先例——未建键零 TS2339；运行时 undefined 显形红） */
function ipcKey(key: string): string | undefined {
  return (IPC as unknown as Record<string, string>)[key];
}

describe('批 3 新增频道线名钉（spec §5 契约清单 L102-104 受控登记；预期红：Phase 3 落地转绿）', () => {
  it('AI 三频道线名固定：ai:ask / ai:cancel / ai:stream（spec §5 L102-103——ai:stream = 第 8 条推送频道；命名规范 <域>:<动作>）', () => {
    expect(ipcKey('AiAsk'), 'IPC.AiAsk 应为 ai:ask（C95/C96 提问频道——in: 消息+上下文选择）').toBe('ai:ask');
    expect(ipcKey('AiCancel'), 'IPC.AiCancel 应为 ai:cancel（C95/C96 中止流——EARS「可取消」频道面）').toBe('ai:cancel');
    expect(ipcKey('AiStream'), 'IPC.AiStream 应为 ai:stream（流式 chunk 推送——第 8 条推送频道，架构 §1.4 既有 7 条 +1）').toBe('ai:stream');
  });

  it('clip 双频道线名固定：clip:fetch / clip:save（spec §5 L104 C109——in: url → 正文 Markdown+媒体；save: 落笔记）', () => {
    expect(ipcKey('ClipFetch'), 'IPC.ClipFetch 应为 clip:fetch（用户显式触发出网——§10 数据边界①纪律频道面）').toBe('clip:fetch');
    expect(ipcKey('ClipSave'), 'IPC.ClipSave 应为 clip:save（剪藏落笔记——C10 媒体本地化管线复用编排面）').toBe('clip:save');
  });

  it('频道总数面：89 + 4 + 1 + 1 = 95（expert-team-25 it3 三次受控登记 + it5 四次受控登记——prefs:setSmartFolders 智能文件夹受控新频道落地（PrefsSetViewState/PrefsSetMediaState 先例族登记口径，OPEN-DECISIONS OQ-25-01 降级执行在册：93→94），batch4-guards 同源钉同步更新。历史链：批 4 iter-5 C106 二次受控登记 note:encrypt/note:decrypt（91→93）；批 3 落地 84 + 5 = 89——编排者 2026-12-24 基线勘正采纳：任务书 83→86 口径作废——batch2 system-design §7.4「82→83」漏计 note:related = 批 2 簿记勘误编排者台账登记历史文档不重开；实测基线 84 键 node 正则×2 法双通道核验 + AI 三 + clip 二 = 89 终态 + iter-4 srs 双 = 91；三数（84 基线/+5 增量/89 终态）test-plan §台账在册）', () => {
    expect(Object.keys(IPC).length, '批 4 iter-5 落地后频道总数 = 既有 89（批 3 终态——编排者勘正在册）+ 新增 4（spec §5 L105-106 批 4 行全量：srs:due/srs:grade iter-4 C105 落地 + note:encrypt/note:decrypt iter-5 C106 落地——C100/C101 零新频道裁定 L108 维持；QA 碰撞表补登记候选——钉碰撞模板批 3 频道总数钉首碰撞实例 + iter-4 交接二次受控登记）+ expert-team-25 it3 三次受控登记 1（prefs:setSmartFolders 智能文件夹——受控新频道，PrefsSetViewState 先例族；it3 design §3 零增量声明勘正：IPC 频道总数钉存在，本钉同步更新）+ expert-team-25 it5 四次受控登记 1（prefs:setNoteColor 笔记颜色——PrefsSetTagColor 先例族镜像登记；it5 design §3 在册：94→95）= 95').toBe(95);
  });
});

describe('批 3 接线与类型面源码守护（ipc-contract 通用断言自动入网前提的专属钉；预期红：Phase 3 落地转绿）', () => {
  it('ai:stream 推送接线面：preload 订阅 + main 发送至少一处在位（实现面两读 §7.2：handlers broadcast = bulk:progress 先例 / main 直发 = KbChanged 先例）', async () => {
    const [preload, handlers, main] = await Promise.all([
      readFile(join(SRC, 'preload', 'index.ts'), 'utf8'),
      readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8'),
      readFile(join(SRC, 'main', 'index.ts'), 'utf8')
    ]);
    const combined = `${preload}\n${handlers}\n${main}`;
    expect(combined, 'AiStream 接线在位（preload onAiStream 订阅或 main webContents.send 推送——第 8 条推送频道数据面）')
      .toContain('AiStream');
  });

  it('KbApi ai 面：aiAsk / aiCancel / onAiStream 方法声明（ipc.ts 源码守护——noteRelated L690 先例同族）', async () => {
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'KbApi.aiAsk（提问入口——消息+上下文选择载荷）').toMatch(/aiAsk\s*\(/);
    expect(src, 'KbApi.aiCancel（中止流——EARS「可取消」）').toMatch(/aiCancel\s*\(/);
    expect(src, 'KbApi.onAiStream（流式 chunk 订阅——onVideoProgress/onBulkProgress 推送订阅先例同构）').toMatch(/onAiStream\s*\(/);
  });

  it('ai 配置段面：types.ts AiConfig 接口 + ipc.ts ConfigPatch.ai 段（siyuan/backup 段先例同构——字段集提案 { enabled, baseUrl, apiKey, model } §7.2 登记）', async () => {
    const types = await readFile(join(SRC, 'shared', 'types.ts'), 'utf8');
    expect(types, 'types.ts 应声明 AiConfig（spec §2 C95 默认关闭+启用披露 / OQ4 密钥 safeStorage 段）')
      .toContain('export interface AiConfig');
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'ConfigPatch 应增 ai 可选段（config:set 增量补丁——siyuan L357/backup L371 段先例同构）')
      .toMatch(/ai\??:\s*Partial<AiConfig>/);
  });

  it('clip 接线面：KbApi clipFetch/clipSave + preload 白名单转发（batch1 #4 preload 守护同族模式）', async () => {
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'KbApi.clipFetch（url 入参——C109 用户显式触发）').toMatch(/clipFetch\s*\(/);
    expect(src, 'KbApi.clipSave（落笔记载荷——快照模型承载）').toMatch(/clipSave\s*\(/);
    const preload = await readFile(join(SRC, 'preload', 'index.ts'), 'utf8');
    expect(preload, 'preload 白名单 clipFetch 转发（白名单模式不暴露 ipcRenderer 本体——ipc-contract L73-83 纪律）')
      .toMatch(/clipFetch[\s\S]{0,120}IPC\.ClipFetch/);
  });
});

describe('批 3 绿守护（常量零回归 + 命名规范自证——当前即绿激活，Phase 3 施工破坏即回归）', () => {
  it('PREFS_VERSION=4 + FRONTMATTER_KEYS 九键序零漂移（0.20.0 批 4 C99 受控同步——分屏布局 viewState.split 键 3→4 bump 批 4 架构师 system-design §2.4 三理由裁定；批 3 ai 段归 config.json 思源 Token 同族先例不入 prefs 零碰撞判定延续——batch1-contract-guards L84 钉同族受控更新；C109 剪藏笔记 = 既有键序纪律）', () => {
    expect(PREFS_VERSION, 'PREFS_VERSION 应为 4（0.20.0 批 4 C99 分屏布局 viewState.split 结构性增量 3→4 bump——批 4 system-design §2.4 三理由裁定；批 3 ai 段仍归 config.json 不入 prefs——零 prefs 结构碰撞判定延续；若未来设计轮裁定 ai 视图态入 prefs 须走受控更新 §7.2）').toBe(4);
    expect([...FRONTMATTER_KEYS], '固定键名单与键序零漂移（C109 剪藏笔记 front-matter 走既有键序——C83 扩展白名单先例纪律）')
      .toEqual(['id', 'type', 'title', 'tags', 'url', 'summary', 'favicon', 'createdAt', 'updatedAt']);
  });

  it('批 3 五频道命名规范自证：^[a-z]+:[a-zA-Z]+$ 全命中（ipc-contract L37 通用断言自动入网前提——批 2「ipc-contract 预期零触碰」口径延续）', () => {
    const wires = ['ai:ask', 'ai:cancel', 'ai:stream', 'clip:fetch', 'clip:save'];
    for (const wire of wires) {
      expect(wire, `频道线名 ${wire} 应合命名规范 <域>:<动作>（小写域 + 驼峰动作——ipc.ts 头部纪律）`).toMatch(/^[a-z]+:[a-zA-Z]+$/);
    }
  });
});