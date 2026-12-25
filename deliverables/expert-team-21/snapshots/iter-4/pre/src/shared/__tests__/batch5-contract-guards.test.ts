/**
 * 批 5 批次级契约守护（v0.21.0 expert-team-21 易用性专项——「批 5」= 单批口径；batch1/3/4-
 * contract-guards 先例族体例承用：源码级 readFile + 专指正则/cast 访问零 TS2339 噪声；D 档）。
 *
 * 职责（test-plan §1.4 新增守护文件口径——只钉「本批增量面」，IPC 93/palette 44/overlayOpen 21/
 * 版本常量已由 batch4-contract-guards/bulk-pdf-plan/shortcuts 钉死，本文件零重复钉）：
 * - it1 kb 双包装存在性（renderer/api/kb.ts noteEncrypt/noteDecrypt——渲染层类型化增量；
 *   system-design §1.6 签名 + §1.8「IPC 93 频道零新增——既有频道渲染层包装」口径）；
 * - it3 NoteKeyDialog 挂载 canary 族（R1 死入口修复全链接线——App 挂载/import/hook 订阅/
 *   overlayOpen 第 21 项既有零增量 + commands.ts palette 消费 + ViewerEditor 动作行双入口 +
 *   store.ts selectNote 错误路由自动面）；
 * - it4 badge-enc 落位（ItemList 三分支 + ViewerEditor viewer-meta 四点；badge-lock 计数 3
 *   零漂移双断言——test-plan §6.3② 新钉不触旧钉「接入点数=3」守护协议；AC-02 承载）；
 * - it5 注册表面九枚不变钉（AC-G5②——buildShortcutTable /id: '/ 源码计数 + 注册循环零漂移；
 *   运行时 length 面 = kbd-hints.test.ts 例5 承载——disjoint 互补登记 §1.4）。
 *
 * 红绿相位与施工序分歧登记（ITERATION-NOTES 同步）：test-plan §3 iter-1 预期 = 测试先落红相位
 * （it1/it3/it4 红——未建面）；本施工轮按任务书「新增全绿」交付边界实施「源码施工先行 + 测试
 * 落码即绿」（it1/it3/it4/it5 四例交付即绿）——红转绿轨迹压缩为单迭代交付，语义零改动。
 *
 * 后续迭代预登记（append-only 承载——零 skip 零 todo：反作弊禁⑤面「红相位以台账登记承载，
 * 禁止以 skip 静音」）：it2/it6-it13 = 后续迭代面（test-plan §3 iter-2~5 清单 + §1.4 canary
 * 族——kb srs 双包装（iter-3）/WeeklyView 组件与 ItemList weekly 分支（iter-2，AC-04 it7 面）/
 * review-session 与 review 分支（iter-3，it8/it9 面）/StatusBar 到期位（iter-3，it10 面）/
 * TabBar/view-state split/ViewerEditor 参数化（iter-4/iter-5 面）），随各施工轮只增追加实现
 * （扩展 = 既有本轮新建文件的只增追加——零弱化纪律）；本文件 iter-1 交付面 = it1/it3/it4/it5
 * 四例，偏差登记 ITERATION-NOTES（编排者 iter-2 任务书承接）。
 *
 * 碰撞面预登记：badge-enc 独立结构类名与 item-list-lock-badge /badge badge-lock/ 正则面天然
 * disjoint（R6 裁定——§6.3① 零受控更新面）；App 挂载区增量零触碰 overlayOpen 块正则面
 * （shortcuts.test :1128-1145 21 项钉——isNoteKeyDialogOpen 第 21 项 v0.20.0 已在位零增量）；
 * ViewerEditor 动作行按钮计数 17→18 = 设计师 R7 已登记拥挤度面（零测试钉现值——grep 核定）。
 *
 * 零真实网络零真实库零 git 操作（源码级静态断言面——batch1/3/4 同族口径）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/shared/__tests__ 上溯两级——batch3/batch4-contract-guards 同款路径基） */
const SRC = join(HERE, '..', '..');

describe('批 5 iter-1 契约守护（kb 双包装/挂载 canary/badge-enc 落位/注册表面九枚）', () => {
  it('it1 kb.ts noteEncrypt/noteDecrypt 双包装存在（渲染层类型化增量——system-design §1.6；IPC 93 频道零新增——既有频道包装面 §1.8）', async () => {
    const src = await readFile(join(SRC, 'renderer', 'api', 'kb.ts'), 'utf8');
    // 签名形状钉（Promise<void> 消费面——信封 {noteId} 数据零消费；设计字面 unwrap<void> 与
    // IpcResult<{noteId:string}> 泛型不合 → .then(() => undefined) 承载——偏差登记在册）
    expect(src, 'noteEncrypt 签名（noteId + passphrase → Promise<void>）').toContain('noteEncrypt(noteId: string, passphrase: string): Promise<void>');
    expect(src, 'noteDecrypt 签名（mode 可选传递 → Promise<void>）').toContain('noteDecrypt(noteId: string, passphrase: string, mode?:');
    // 既有频道调用形状钉（noteEncrypt/noteDecrypt 频道方法——preload 白名单 :129-130 在位零新增）
    expect(src, 'noteEncrypt 经既有 api().noteEncrypt 频道包装').toMatch(/api\(\)\.noteEncrypt\(\{ noteId, passphrase \}\)/);
    expect(src, 'noteDecrypt 经既有 api().noteDecrypt 频道包装').toMatch(/api\(\)\.noteDecrypt\(\{ noteId, passphrase, mode \}\)/);
  });

  it('it3 NoteKeyDialog 挂载 canary 族（R1 死入口修复全链——App 挂载/hook/overlayOpen 既有 + palette 消费 + 动作行双入口 + selectNote 路由）', async () => {
    const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
    expect(app, 'App 组件 import 在位（clip-dialog 同族挂载先例形态）').toContain("import { NoteKeyDialog } from './components/NoteKeyDialog';");
    expect(app, 'App 条件挂载行（clipDialog.open 同款形态——挂载即用既有槽位 spec §5）').toContain('{noteKeyDialog.open && <NoteKeyDialog />}');
    expect(app, '信号源 hook 订阅（useNoteKeyDialogState——挂载条件消费面）').toContain('useNoteKeyDialogState');
    expect(app, 'overlayOpen 第 21 项既有零增量（isNoteKeyDialogOpen plain 读取——v0.20.0 在位）').toContain('isNoteKeyDialogOpen()');
    const commands = await readFile(join(SRC, 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands, 'palette note.encrypt run 消费同信号源（R1 死入口修复链上游——:387-398 既有零改动）').toContain("openNoteKeyDialog('encrypt'");
    const viewer = await readFile(join(SRC, 'renderer', 'components', 'ViewerEditor.tsx'), 'utf8');
    expect(viewer, 'ViewerEditor 动作行双态按钮同信号源（OQ9 双入口——system-design §1.4 入口②）').toContain("openNoteKeyDialog(encrypted ? 'decrypt' : 'encrypt', meta.id)");
    expect(viewer, '动作行双态文案（未加密→「加密」/已加密→「解密」——锁定/解锁先例同族形态）').toContain("{encrypted ? '解密' : '加密'}");
    const store = await readFile(join(SRC, 'renderer', 'state', 'store.ts'), 'utf8');
    expect(store, 'selectNote 错误路由 unlock 自动面（EncryptedNoteError 词族命中——system-design §1.4 增量）').toContain("openNoteKeyDialog('unlock', id)");
  });

  it('it4 badge-enc 落位四点（ItemList 三分支每支单点 + ViewerEditor viewer-meta；badge-lock 计数 3 零漂移双断言——§6.3② 新钉不触旧钉）', async () => {
    const list = await readFile(join(SRC, 'renderer', 'components', 'ItemList.tsx'), 'utf8');
    const encCount = (list.match(/badge badge-enc/g) ?? []).length;
    expect(encCount, 'badge-enc 接入点数 = 3（普通/置顶组行 + 回收站行 + 待办行三分支——每支单点防重复接入；AC-02 例1 per-branch 口径登记）').toBe(3);
    const lockCount = (list.match(/badge badge-lock/g) ?? []).length;
    expect(lockCount, 'badge-lock 接入点数 = 3 零漂移（item-list-lock-badge :41 守护钉联动自证——R6 独立类名 disjoint 面）').toBe(3);
    const condCount = (list.match(/note\.encrypted &&/g) ?? []).length;
    expect(condCount, '渲染条件 note.encrypted 同源三分支（运行时派生零新 IPC——system-design §1.5 数据源面）').toBe(3);
    const titleCount = (list.match(/已加密 · 已排除出思源同步/g) ?? []).length;
    expect(titleCount, 'title 全披露面三分支逐字（§8.2 文案表——锁态显式披露词族）').toBe(3);
    const viewer = await readFile(join(SRC, 'renderer', 'components', 'ViewerEditor.tsx'), 'utf8');
    expect((viewer.match(/badge badge-enc/g) ?? []).length, 'ViewerEditor viewer-meta badge-enc 恰一点位（四点④——badge-lock 邻位链尾）').toBe(1);
    expect((viewer.match(/已加密 · 已排除出思源同步/g) ?? []).length, 'viewer-meta title 逐字一点').toBe(1);
    expect(viewer, '入口④ [解密] btn-sm 邻位消费同信号源（DESIGN §1.1 四路表「decrypt meta 徽标邻位」）').toContain("openNoteKeyDialog('decrypt', meta.id)");
    // AC-02 例3 同源登记：isEncryptedFile 判别 = 主侧派生面（note-crypto 零改动资产——
    // note-service 钩子/toNoteWithCrypto 产出 Note.encrypted 字段；渲染层零直接消费——
    // system-design §1.5 数据源逐字面；batch4-contract-guards it7 canary 主侧面零触碰）
  });

  it('it5 注册表面九枚不变钉（AC-G5②——映射消费零注册增量；shortcuts 131 例受保护基线联动自证）', async () => {
    const src = await readFile(join(SRC, 'renderer', 'lib', 'shortcut-table.ts'), 'utf8');
    const idCount = (src.match(/id: '/g) ?? []).length;
    expect(idCount, '注册表面九枚（mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d/mod+j——C122 零新键位审计承接）').toBe(9);
    expect(src, 'buildShortcutTable 导出在位（kbd-hints 例5 运行时 length 面同源联动）').toContain('export function buildShortcutTable');
    expect(src, '注册循环零漂移（构建即注册——冲突开发期暴露纪律）').toContain('shortcutRegistry.register(def)');
    expect(src, 'C122 同域新导出 actionBindingFor（system-design §1.7① 落位裁定——additive 零触碰既有导出）').toContain('export function actionBindingFor');
  });
});

describe('批 5 iter-2 契约守护（WeeklyView 挂载 canary——AC-04 死端消除承载；append-only 零弱化——iter-1 it1/it3/it4/it5 四面零触）', () => {
  // it7 = WeeklyView 组件与 ItemList weekly 分支 canary（头注预登记「AC-04 it7 面」——test-plan
  // §2.2 L196 D 档结构断言 + §3 iter-2 行「weekly 分支为 D 档 canary 已载 batch5 it7」）。命名分歧
  // 诚实登记：任务书措辞「it2 落位」= iter-2 简指，本文件内部编号映射 it2 = kb srs 双包装（iter-3
  // 勿动）而 WeeklyView = it7——以头注映射为准落 it7，分歧承接 ITERATION-NOTES（编排者 iter-2 任务书
  // 承接）。零 skip 零 todo（反作弊禁⑤）——施工序「源码施工先行 → canary 落码即绿」（it1/it3/it4/it5
  // 四例交付即绿同谱单迭代压缩）。源码级 readFile 断言族（batch1/3/4 同谱——D 档结构断言零渲染钉）。
  it('it7 WeeklyView 挂载 canary 族（AC-04 死端消除——ItemList weekly 分支 + import + ViewModeSwitch 四段 + 周度聚合信号源 + 空态词族逐字）', async () => {
    const list = await readFile(join(SRC, 'renderer', 'components', 'ItemList.tsx'), 'utf8');
    expect(list, 'ItemList WeeklyView import 在位（DatabaseView 外提先例同族——坑 #12 分支体外提）').toContain("import { WeeklyView } from './WeeklyView';");
    expect(list, 'ItemList viewMode weekly 分支在位（死端消除承载——现值仅 calendar/database 两分支，weekly 落普通列表 = 静默降级现状 architecture §1.3 缺口 2）').toContain("if (viewMode === 'weekly')");
    expect(list, 'weekly 分支渲染 WeeklyView（notes={filtered}——侧过滤语义跨视图延续 CalendarView/DatabaseView 同款）').toContain('<WeeklyView notes={filtered} />');
    const calendar = await readFile(join(SRC, 'renderer', 'components', 'CalendarView.tsx'), 'utf8');
    expect(calendar, 'ViewModeSwitch 第四段 weekly 枚在位（segments 四枚 list/calendar/database/weekly——review 段 iter-3 预登记不建）').toContain("{ mode: 'weekly', label: '周度回顾' }");
    expect(calendar, 'segments 类型扩 ListViewMode 五值类型域（§2.4——review 段 iter-3 同数组追加零再触类型面）').toContain('Array<{ mode: ListViewMode; label: string }>');
    const weekly = await readFile(join(SRC, 'renderer', 'components', 'WeeklyView.tsx'), 'utf8');
    expect(weekly, 'WeeklyView 信号源消费 useApp recentIds（reviewed 计数数据源——store MRU 面单一记录点覆盖）').toContain('useApp((s) => s.recentIds)');
    expect(weekly, 'WeeklyView 聚合面 summarizeWeekly 消费（weekly-stats 零改动消费——四计数纯函数单源零双源漂移）').toContain('summarizeWeekly');
    expect(weekly, 'WeeklyView 空态 title 逐字（DESIGN §9.2 词族「本周还没有动静」——零自创文案零 emoji）').toContain('本周还没有动静');
    expect(weekly, 'WeeklyView 空态 description 逐字（行动引导双通道——新建/回顾具体行动零空洞打气）').toContain('新建一条笔记，或随机回顾已有笔记，让本周的计数动起来');
  });
});

describe('批 5 iter-3 契约守护（kb srs 双包装/review-session 五态/review 分支/StatusBar 到期位——append-only 零弱化：iter-1 it1/it3/it4/it5 + iter-2 it7 七面零触）', () => {
  // 头注映射登记（it7 先例同谱——命名分歧诚实承接）：任务书措辞 it2/it8/it9/it10 与本文件
  // 内部编号映射——it2 = kb srs 双包装存在性（test-plan §3 iter-3 kb-wrap 表行 4-6 联动面）/
  // it8 = review-session 五态信号源 canary（§2.1 L95 + §3 AC-05 D 档）/ it9 = ItemList review
  // 分支 + ViewModeSwitch 第五段 canary（§3 AC-05 D 档——现值零分支缺口消除自证）/ it10 =
  // StatusBar 到期位消费面 canary（§3 AC-06 D 档——architecture §4.2 缺口 1）。施工序「源码
  // 施工先行 → canary 落码即绿」（it1/it3/it4/it5/it7 五例交付即绿同谱单迭代压缩）。源码级
  // readFile 断言族（batch1/3/4 同谱——D 档结构断言零渲染钉）。零 skip 零 todo（反作弊禁⑤）。
  it('it2 kb.ts srsDue/srsGrade 双包装存在（IPC 93 频道零新增——preload :124-125 白名单既有；system-design §3.4 签名定稿）', async () => {
    const src = await readFile(join(SRC, 'renderer', 'api', 'kb.ts'), 'utf8');
    // 签名形状钉（设计定稿逐字——§3.4：srsDue(limit?) → SrsDueResult / srsGrade(payload) → SrsGradeResult）
    expect(src, 'srsDue 签名（limit 可选 → Promise<SrsDueResult>）').toContain('srsDue(limit?: number): Promise<SrsDueResult>');
    expect(src, 'srsGrade 签名（{cardId, grade} 载荷 → Promise<SrsGradeResult>）').toContain('srsGrade(payload: { cardId: string; grade: SrsGrade }): Promise<SrsGradeResult>');
    // 既有频道调用形状钉（preload :124-125 白名单在位零新增——IPC 93 频道零增量契约面）
    expect(src, 'srsDue 经既有 api().srsDue 频道包装（limit 缺省 {} / 显式 {limit} 两形态——上界单一来源主侧承载）').toMatch(/api\(\)\.srsDue\(limit === undefined \? \{\} : \{ limit \}\)/);
    expect(src, 'srsGrade 经既有 api().srsGrade 频道包装（载荷直传）').toMatch(/api\(\)\.srsGrade\(payload\)/);
    const preload = await readFile(join(SRC, 'preload', 'index.ts'), 'utf8');
    expect(preload, 'preload 白名单 srs 双频道在位（:124-125——v0.20.0 已建零新增）').toContain('srsDue: (payload) => invoke(IPC.SrsDue, payload)');
    expect(preload, 'srsGrade 白名单在位').toContain('srsGrade: (payload) => invoke(IPC.SrsGrade, payload)');
  });

  it('it8 review-session.ts 五态信号源在位 canary（AC-05 主承载——C-19 信号源族同构 + R12 局部键面零 window 监听）', async () => {
    const session = await readFile(join(SRC, 'renderer', 'lib', 'review-session.ts'), 'utf8');
    // 五态类型域逐字（零第六态——§3.3 契约；空态/完成态由 total+gradedCount 判别面承载）
    expect(session, 'ReviewPhase 五态类型域逐字').toContain("export type ReviewPhase = 'idle' | 'cardFront' | 'cardBack' | 'graded' | 'sessionDone';");
    // C-19 信号源族三件套（状态直持 + 订阅 + hook——note-key-dialog 先例同构）
    expect(session, 'useSyncExternalStore 消费（快照订阅面）').toContain('useSyncExternalStore');
    expect(session, 'subscribeReviewSession 导出').toContain('export function subscribeReviewSession');
    expect(session, 'getReviewSessionState 导出').toContain('export function getReviewSessionState');
    expect(session, 'useReviewSession hook 导出（ReviewView/StatusBar 双消费者）').toContain('export function useReviewSession');
    // kb 频道消费（srsDue/srsGrade——零直写侧车纪律：SrsService 独占写 spec §6）
    expect(session, 'kb/KbError 导入（stale 判别 + 频道消费）').toContain("import { KbError, kb } from '../api/kb';");
    // R12 局部键面：零 window 级监听（App.tsx 全局面零触碰——组件局部 keydown 承载）
    expect(session, '零 addEventListener（window 级监听零安装）').not.toMatch(/addEventListener/);
  });

  it('it9 ItemList review 分支 + ViewModeSwitch 第五段在位 canary（AC-05 死端消除——现值零分支缺口消除；五段终态）', async () => {
    const list = await readFile(join(SRC, 'renderer', 'components', 'ItemList.tsx'), 'utf8');
    expect(list, 'ReviewView import 在位（分支体外提——DatabaseView/WeeklyView 先例同族坑 #12 纪律）').toContain("import { ReviewView } from './ReviewView';");
    expect(list, 'ItemList viewMode review 分支在位（§3.6——weekly 分支后插；header = ViewModeSwitch 五段单控件同 weekly 形态）').toContain("if (viewMode === 'review')");
    expect(list, 'review 分支渲染 ReviewView（队列/空态/错误/终态面全自承——R11 单面收敛分支体零判别）').toContain('<ReviewView />');
    const calendar = await readFile(join(SRC, 'renderer', 'components', 'CalendarView.tsx'), 'utf8');
    expect(calendar, 'ViewModeSwitch 第五段 review 枚（段标签 = palette view.review label 逐字 commands.ts:207——四段→五段 §3.5 联动裁定）').toContain("{ mode: 'review', label: '复习视图' }");
    const commands = await readFile(join(SRC, 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands, 'palette view.review 动作在位（OQ9 双入口同信号源 setViewMode——死端消除双轨）').toContain("setViewMode('review')");
  });

  it('it10 StatusBar 到期位消费面在位 canary（AC-06 C126——C-8 零点击纯文本 + 右组顺序钉 + 单信号源双消费者）', async () => {
    const status = await readFile(join(SRC, 'renderer', 'components', 'StatusBar.tsx'), 'utf8');
    expect(status, '信号源消费（useReviewSession total 切片——单信号源双消费者：卡面队列 + 状态栏计数同源零漂移 §3.5）').toContain("import { fetchDueTotal, useReviewSession } from '../lib/review-session';");
    expect(status, '文案纯函数单点（buildDueHintText——§8 文案纪律 video-task 同族）').toContain("import { buildDueHintText } from '../lib/srs-due-hint';");
    expect(status, '条件渲染 total>0（AC-06「When 到期卡数>0」逐字——零值不显示 = 噪声纪律）').toContain('session.total > 0 &&');
    expect(status, '挂载轻拉（fetchDueTotal 应用挂载一次——零轮询零 watcher；idle-only 写入）').toContain('void fetchDueTotal();');
    expect(status, 'C-8 零点击语义纯文本（span 无 onClick——title 被动披露「命令面板可打开复习视图」引导面）').toContain('<span className="status-item" title="命令面板可打开复习视图">');
    // 右组顺序钉（DESIGN §7.1——summaryGen → 到期位 → 快捷键链接 → MCP 末位零触；T03 类落位断言面）
    const idxSummary = status.indexOf('summaryGenText(summaryState.summaryGen.done');
    const idxDue = status.indexOf('buildDueHintText(session.total)');
    const idxShortcut = status.indexOf('store.set({ shortcutHelpOpen: true })');
    expect(idxDue, '到期位落位 = summaryGen 之后').toBeGreaterThan(idxSummary);
    expect(idxDue, '到期位落位 = 快捷键链接之前').toBeLessThan(idxShortcut);
    expect(status, 'MCP 末位零触（既有位零漂移）').toContain('MCP {running ?');
  });
});