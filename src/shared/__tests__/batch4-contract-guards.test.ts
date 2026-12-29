/**
 * 批 4 批次级契约守护——SRS/加密频道与 MCP 18/配置面（测试先写·受控更新对齐版；v0.20.0 批 4
 * 第二十一枚受控面；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 受控更新对齐要点（任务书 A/F/G 清单 + 架构师 system-design §2.4/§5.3 锁定；头注自证口径「机械
 * 改址/改名，语义零改动」+「受控更新协调，禁静默弱化」）：
 * - A canary/扫描串改址：it7/it8/it10 加密面专指串 note-cipher|isCipherEnvelope → note-crypto|
 *   isEncryptedFile（§5.3 模块改址 + 哨兵判别函数名——canary 语义零改动、扫描面零弱化）。
 * - G PREFS_VERSION 钉 3→4（§2.4 三理由确认裁定——it11 标题/注释同步「3 零 bump」→「3→4 bump
 *   确认」；it11 红形态：constants.ts 现值 3，Phase 3 C99 bump 转绿——钉碰撞模板体例：最小 diff +
 *   旧值零残留 + 计数零漂移自证：it 12/expect 26 零漂移）。
 * - 零触面逐字零动：it1/it2 线名/it3 总数 93/it4 KbApi 方法面/it5 载荷类型名/it6 MCP 18 +
 *   shared/srs 同源/it9 SRS_VERSION=1/it12 INDEX_FILE_VERSION=1 + 命名规范/it11 FRONTMATTER_KEYS 九键序。
 *
 * 职责（spec §5 契约清单 L101/L105/L106/L117/L120/L122 受控登记 + 批 1 batch1-contract-guards
 * 「新文件承载 spec §5 断言同步」先例 + 批 3 batch3-contract-guards 体例承用 + 「ipc-contract
 * 预期零触碰——通用断言自动入网新频道」口径延续）：
 * ① srs 双频道线名钉（srs:due / srs:grade——spec §5 L105 C105 今日队列/评分保存）；
 * ② note 双频道线名钉（note:encrypt / note:decrypt——spec §5 L106 C106 密钥一次性输入→会话
 *   密钥/安全存储、密文读写）；
 * ③ 频道总数面 89 + 4 = 93（批 3 终态 89 编排者勘正在册 + 批 4 增量四枚——spec §5 批 4 行
 *   全量；C100/C101 零新频道裁定「零 IPC 或只读复用」L108 在案）；
 * ④ KbApi 方法面/载荷类型面/preload 白名单/handlers 接线源码守护 + MCP 18 钉（list_due_cards
 *   注册 + tools-read 消费 shared/srs 双端同源 + MCP 零消费 note-crypto 绿守护）+ 思源排除面/
 *   NoteService 钩子接线 canary + SRS_VERSION=1 常量钉；
 * ⑤ PREFS_VERSION 3→4 bump 确认钉（架构师 §2.4 三理由：①EARS L203「分屏布局 prefs 持久化」直读
 *   viewState.split 结构性增量非值域扩展 ②批 2 viewState 2→3 先例同构 ③C101/C105 视图模式值域
 *   扩展零 bump 触发面——it11 红形态，Phase 3 C99 bump 转绿；FRONTMATTER_KEYS 九键序同 it 承载
 *   （C105 正文标记/C106 front-matter 零新键——OQ5/OQ7 批 4 复核面））+ 绿守护：MCP 零消费
 *   note-crypto（it10）+ INDEX_FILE_VERSION=1（C100 L139「只优化读路径」索引红线）+ 新频道命名
 *   规范自证（it12——ipc-contract L37 通用断言自动入网前提）。
 *
 * 碰撞面预登记（本文件零触碰受保护面——编排者授权通道在册，test-plan §5 同步预登记）：
 * - mcp-tools.test 56（L93-94 工具数 17 钉 + 名单 sort 钉）+ mcp-batch3-tools.test 21（L205
 *   tools.size 17 钉）：list_due_cards 17→18 落地即令两钉红——受控更新候选（expected 18 +
 *   list_due_cards 入名单 + 计数文案；C49 9→11/C57 11→13/C66 13→14/C94 14→17 四例在册惯例）；
 *   本 QA 轮两文件零编辑（#6 承载批 4 增量守护）。
 * - batch1-contract-guards 10：推送频道总数 8 枚钉（L89-112——批 3 ai:stream 受控更新后现值）
 *   ——批 4 srs/encrypt 四频道全为 invoke 频道零推送（spec §5 L105/L106 载荷要点无推送语义）
 *   → 零新推送零碰撞自证；L84 PREFS_VERSION=3 钉——bump 3→4 确认裁定（§2.4 三理由）→ 受控更新
 *   碰撞候选（Phase 3 bump 落地即令钉红——expected 4 + 计数文案同步；本 QA 轮零编辑，test-plan
 *   §5 登记）。
 * - ipc-contract.test 59：编排者批 3 亲读结论承用——无全局频道计数钉（Object.entries 循环
 *   三覆盖自适应新增键 + 域级显式 describe 族）→ 本 QA 轮零编辑零触碰；srs/encrypt 新域显式
 *   describe = Phase 3 施工迭代面 + 受控登记。
 * - shortcuts 131（overlayOpen 名单 20 钉 L1128）+ icon-governance 20 + settings-search 32 +
 *   settings-dialog 10（27 行 id + 8 分隔线钉）：C106 解锁浮层若入 overlayOpen / 设置行若增
 *   → 漂移候选预登记（spec §7 L161 加密锁态=阅读区徽标+解锁浮层零设置行裁定下预期零碰撞；
 *   本文件零编辑——盘点登记 test-plan §5）。
 * - canary 正则假阳性排查在案：siyuan-sync-planner/siyuan-sync-manager 源码现值含「加密」
 *   （思源笔记本级 encrypted 字段注释族）——#7 canary 采 note-crypto|isEncryptedFile 专指
 *   正则（两源现值 CLEAN 亲验——零假阳性红相位）。
 *
 * 契约（QA 提案口径——批 1 D-1 纪律：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - IPC 新键名提案：SrsDue / SrsGrade / NoteEncrypt / NoteDecrypt（<域>:<动作> 命名规范——
 *   ipc.ts 头部纪律；srs:due/srs:grade/note:encrypt/note:decrypt 线名 spec §5 锁定）；cast 访问
 *   模式 = batch1-contract-guards L117 / batch3-contract-guards 先例（零 TS2339 类型噪声，红
 *   相位以运行时 undefined 显形）。
 * - KbApi 方法名提案：srsDue / srsGrade / noteEncrypt / noteDecrypt（域+动作连接——note:related
 *   → noteRelated / clip:fetch → clipFetch 先例族）；载荷类型名提案 NoteEncryptPayload /
 *   NoteDecryptPayload / SrsGradePayload（srs:due 无入参提案零载荷类型——今日队列缺省当日）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 3 八文件先例承用）：
 * - 本文件零盘上夹具零写路径（源码级静态断言面——ipc-contract/batch1-contract-guards/batch3-
 *   contract-guards 先例同族）；四闸零适用面判定如实披露（防后续批误读为遗漏）。
 * - disjoint 键空间：srs 双频道（srs 域）与 note 双频道（note 域）命名域互斥；线名钉（it1/it2）
 *   与总数面（it3）断言对象 disjoint（键值 vs 计数）；绿守护族（it10/it12）与红相位族（it1-it9 +
 *   it11 PREFS bump 目标）断言面 disjoint（常量面现状即真/新增面现状即假——同文件并存零矛盾，
 *   互不掩盖）。
 * - 源码守护扫描面 disjoint：it4（ipc/preload/handlers 接线）vs it5（ipc 载荷类型）vs it6
 *   （mcp tools-read/tools-write）vs it7（siyuan planner/manager）vs it8（note-service）vs
 *   it9（constants）vs it10（mcp 三文件零消费）——文件集合互不重叠。
 *
 * 红绿预期：本文件可收集侧（import 面全既有——IPC/constants 零 TS2307：cast 模式承载）；预期红
 * 10 例（频道/类型/MCP/接线/SRS_VERSION 未建——Phase 3 C105/C106 迭代落地转绿；+it11 PREFS_VERSION
 * 3→4 bump 目标——constants.ts 现值 3 红显形，Phase 3 C99 bump 转绿）；绿守护 2 例（MCP 零消费
 * note-crypto/INDEX_FILE_VERSION/命名规范——当前即绿激活，Phase 3 施工破坏即回归）。零真实网络；
 * 零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IPC } from '../ipc';
import { FRONTMATTER_KEYS, PREFS_VERSION, INDEX_FILE_VERSION } from '../constants';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/shared/__tests__ 上溯两级——batch3-contract-guards 同款路径基） */
const SRC = join(HERE, '..', '..');

/** cast 访问（batch1-contract-guards L117 先例——未建键零 TS2339；运行时 undefined 显形红） */
function ipcKey(key: string): string | undefined {
  return (IPC as unknown as Record<string, string>)[key];
}

describe('批 4 新增频道线名钉（spec §5 契约清单 L105-106 受控登记；预期红：Phase 3 落地转绿）', () => {
  it('srs 双频道线名固定：srs:due / srs:grade（spec §5 L105 C105——今日队列；评分保存）', () => {
    expect(ipcKey('SrsDue'), 'IPC.SrsDue 应为 srs:due（C105 今日队列——list_due_cards 桌面侧同源频道面）').toBe('srs:due');
    expect(ipcKey('SrsGrade'), 'IPC.SrsGrade 应为 srs:grade（C105 三档评分保存——SM-2 排期更新入口）').toBe('srs:grade');
  });

  it('note 双频道线名固定：note:encrypt / note:decrypt（spec §5 L106 C106——密钥一次性输入；密文读写）', () => {
    expect(ipcKey('NoteEncrypt'), 'IPC.NoteEncrypt 应为 note:encrypt（C106 加密——密钥不落明文盘频道面）').toBe('note:encrypt');
    expect(ipcKey('NoteDecrypt'), 'IPC.NoteDecrypt 应为 note:decrypt（C106 解密——分类披露错误频道面）').toBe('note:decrypt');
  });

  it('频道总数面：89 + 4 + 1 + 1 = 95（批 3 终态 89 编排者勘正在册 + 批 4 增量四枚 spec §5 L105-106 + expert-team-25 it3 三次受控登记 + it5 四次受控登记 1——prefs:setSmartFolders（PrefsSetViewState 先例族，OQ-25-01 降级执行在册）；C100/C101 零新频道裁定 L108「零 IPC 或只读复用」在案）', () => {
    expect(Object.keys(IPC).length, '批 4 落地后频道总数 = 既有 89（批 3 终态——node 正则实测末键 ClipSave 亲验）+ 新增 4（srs:due/srs:grade/note:encrypt/note:decrypt）+ expert-team-25 it3 三次受控登记 1（prefs:setSmartFolders 智能文件夹——受控新频道，PrefsSetViewState 先例族登记；batch3-guards 同源钉同步更新）+ expert-team-25 it5 四次受控登记 1（prefs:setNoteColor 笔记颜色——PrefsSetTagColor 先例族镜像登记；it5 design §3 在册：94→95）= 95').toBe(95);
  });
});

describe('批 4 接线与类型面源码守护（ipc-contract 通用断言自动入网前提的专属钉；预期红：Phase 3 落地转绿）', () => {
  it('KbApi 四方法面 + preload 白名单 + handlers 接线（noteRelated/clipFetch 先例同构——白名单模式不暴露 ipcRenderer 本体）', async () => {
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'KbApi.srsDue（今日队列——srs:due 频道方法面）').toMatch(/srsDue\s*\(/);
    expect(src, 'KbApi.srsGrade（评分保存——srs:grade）').toMatch(/srsGrade\s*\(/);
    expect(src, 'KbApi.noteEncrypt（加密——note:encrypt）').toMatch(/noteEncrypt\s*\(/);
    expect(src, 'KbApi.noteDecrypt（解密——note:decrypt）').toMatch(/noteDecrypt\s*\(/);
    const preload = await readFile(join(SRC, 'preload', 'index.ts'), 'utf8');
    expect(preload, 'preload 白名单 noteEncrypt 转发（batch1 #4 preload 守护同族模式）').toMatch(/noteEncrypt[\s\S]{0,120}IPC\.NoteEncrypt/);
    const handlers = await readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8');
    expect(handlers, 'ipc-handlers 接线 IPC.SrsDue/IPC.NoteEncrypt 注册（note/srs 域 handle + toError 信封既有）').toMatch(/IPC\.SrsDue/);
    expect(handlers, 'ipc-handlers 接线 IPC.NoteEncrypt 注册').toMatch(/IPC\.NoteEncrypt/);
  });

  it('载荷类型面：NoteEncryptPayload / NoteDecryptPayload / SrsGradePayload（ipc.ts 源码守护——srs:due 无入参提案零载荷类型）', async () => {
    const src = await readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src, 'NoteEncryptPayload（note:encrypt 入参——noteId+密钥材料面；spec §5 L106 载荷要点）').toMatch(/NoteEncryptPayload/);
    expect(src, 'NoteDecryptPayload（note:decrypt 入参——密文读写面）').toMatch(/NoteDecryptPayload/);
    expect(src, 'SrsGradePayload（srs:grade 入参——cardId+三档评分）').toMatch(/SrsGradePayload/);
  });

  it('MCP 18 钉：list_due_cards 注册 + 工具总数 17→18 + tools-read 消费 shared/srs 双端同源（spec §5 L117/L120）', async () => {
    const read = await readFile(join(SRC, 'mcp', 'tools-read.ts'), 'utf8');
    const write = await readFile(join(SRC, 'mcp', 'tools-write.ts'), 'utf8');
    const total = (read.match(/name: '/g) ?? []).length + (write.match(/name: '/g) ?? []).length;
    expect(total, 'MCP 工具总数应为 18（17 + list_due_cards——spec §5 L120「工具数：14 → 17（批 3）→ 18（批 4）」；mcp-tools/mcp-batch3-tools 17 钉受控更新碰撞面 test-plan §5）').toBe(18);
    expect(read, 'list_due_cards 只读工具注册（C105 今日队列——MCP 侧消费 shared/srs selectDueCards 同源）').toContain("name: 'list_due_cards'");
    expect(read, 'tools-read 消费 shared/srs（双端同源——C94 get_related 消费 related-notes 先例同构）').toMatch(/shared\/srs/);
  });

  it('思源排除面接线 canary：siyuan-sync-planner / siyuan-sync-manager 消费加密判别（isEncryptedFile|note-crypto 专指——「加密」裸词因思源笔记本级注释族假阳性排除）', async () => {
    const planner = await readFile(join(SRC, 'core', 'siyuan', 'siyuan-sync-planner.ts'), 'utf8');
    const manager = await readFile(join(SRC, 'main', 'siyuan-sync-manager.ts'), 'utf8');
    const combined = `${planner}\n${manager}`;
    expect(combined, 'C106 加密笔记排除出思源同步范围——planner/manager 应消费 note-crypto 判别（OQ6 代理裁定；行为回环归 rig/e2e test-plan §7.1）')
      .toMatch(/note-crypto|isEncryptedFile/);
  });

  it('NoteService 写路径钩子接线 canary：note-service.ts 消费加密面（EARS「挂既有 NoteService 写路径钩子」——受保护基线 30 例零弱化接线自证）', async () => {
    const src = await readFile(join(SRC, 'core', 'note-service.ts'), 'utf8');
    expect(src, 'C106 加解密挂既有写路径钩子——note-service 应消费 note-crypto/encryptNote 面（钩子加性挂载——既有 30 例未加密路径零变更）')
      .toMatch(/note-crypto|encryptNote|isEncryptedFile/);
  });

  it('SRS_VERSION=1 常量钉（spec §6 L128「SRS_VERSION=1」——shared/constants.ts 追加；修改结构时递增并写迁移先例族）', async () => {
    const src = await readFile(join(SRC, 'shared', 'constants.ts'), 'utf8');
    expect(src, 'constants.ts 应声明 SRS_VERSION = 1（.kbmeta/srs.json 结构版本——PREFS_VERSION/SUMMARY_CACHE_VERSION 同款惯例）')
      .toMatch(/export const SRS_VERSION = 1/);
  });
});

describe('批 4 常量面守护（MCP 不可读边界 + 命名规范自证 it10/it12 当前即绿激活；it11 PREFS_VERSION 3→4 bump 目标红——Phase 3 落地转绿/破坏即回归）', () => {
  it('MCP 零消费 note-crypto：tools-read/tools-write/server 三文件零 import 加密面（密文对外部工具/MCP 不可读边界接线——EARS C106 边界披露数据面）', async () => {
    const files = await Promise.all([
      readFile(join(SRC, 'mcp', 'tools-read.ts'), 'utf8'),
      readFile(join(SRC, 'mcp', 'tools-write.ts'), 'utf8'),
      readFile(join(SRC, 'mcp', 'server.ts'), 'utf8')
    ]);
    const combined = files.join('\n');
    expect(combined, 'MCP 侧零 note-crypto 消费（密文不可读——加密笔记内容不得经 MCP 工具泄漏；C94 双端同源面仅限明文域）')
      .not.toMatch(/note-crypto|isEncryptedFile/);
  });

  it('PREFS_VERSION 3→4 bump 确认（架构师 §2.4 三理由——C99 viewState.split 结构性增量；batch1-contract-guards L84 + prefs L345 探针 4 碰撞面受控更新登记）+ FRONTMATTER_KEYS 九键序零漂移（C105 正文标记/C106 front-matter 零新键——OQ5/OQ7 批 4 复核面）', () => {
    expect(PREFS_VERSION, 'PREFS_VERSION 应 bump 至 4（架构师 §2.4 三理由确认：①EARS L203「分屏布局 prefs 持久化」直读 viewState.split 结构性增量非值域扩展 ②批 2 viewState 2→3 先例同构 ③C101/C105 视图模式值域扩展零 bump 触发面——constants.ts 现值 3 红显形，Phase 3 C99 bump 转绿；batch1-contract-guards L84 + prefs-service L345 探针 4 碰撞面 test-plan §5 登记）').toBe(4);
    expect([...FRONTMATTER_KEYS], '固定键名单与键序零漂移（C105 卡片标记=正文载体/C106 整文件密文——front-matter 零新键零触碰）')
      .toEqual(['id', 'type', 'title', 'tags', 'url', 'summary', 'favicon', 'createdAt', 'updatedAt']);
  });

  it('INDEX_FILE_VERSION=1 零变更（C100 L139 索引红线「只优化读路径」——虚拟滚动/分片渲染零索引格式变更）+ 批 4 四频道命名规范自证 ^[a-z]+:[a-zA-Z]+$', () => {
    expect(INDEX_FILE_VERSION, 'INDEX_FILE_VERSION 应保持 1（C100 仅读路径优化——spec §6 L139 锁定；启动/persist 优化先实测基线再改亦零格式变更）').toBe(1);
    const wires = ['srs:due', 'srs:grade', 'note:encrypt', 'note:decrypt'];
    for (const wire of wires) {
      expect(wire, `频道线名 ${wire} 应合命名规范 <域>:<动作>（小写域 + 驼峰动作——ipc.ts 头部纪律）`).toMatch(/^[a-z]+:[a-zA-Z]+$/);
    }
  });
});
