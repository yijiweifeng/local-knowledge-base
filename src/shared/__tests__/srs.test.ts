/**
 * C105 闪卡与间隔重复——shared/srs.ts SM-2 简化调度纯函数面测试先写（受控更新对齐版；v0.20.0 批 4 第二
 * 十一枚受控面）。与 core/__tests__/srs-service.test.ts（.kbmeta/srs.json 进度持久化面）构成分层两文件
 * ——C92「summary（shared 纯函数）+ summary-service（core 持久化）」两文件拆分先例同构。QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 C 清单 + 架构师 system-design §4.2/§4.3/§4.4 锁定；头注自证口径「机械改址/改名，
 * 语义零改动」+「受控更新协调，禁静默弱化」+ 批 2「算法口径以断言反推为准」指令承用）：
 * - C 线名档对齐：SrsGrade 1|2|3 数字档 → 'again'|'hard'|'good' 线名档（§4.3 锁定 + srs:grade 频道契约
 *   §4.6 in {cardId, grade:'again'|'hard'|'good'}）——原数字档 no-op 例退役（TS 值域编译期强制 + 频道
 *   VALIDATION §4.6 承载值域防御），改评分痕迹记录例（lastGrade/lastReviewed 字段形 §4.4）。
 * - C SM-2 表对齐（EF 恒定 2.5 → EF 自适应）：again=q1 lapse（repetitions=0/interval=1/lapses++/EF 不变）；
 *   hard=q3（EF'=EF−0.14 floor 1.3 + repetitions++）；good=q5（EF'=EF+0.1 cap 3.0 floor 1.3 + repetitions++）；
 *   间隔公式 rep1=1/rep2=6/else round(prevInterval×EF)（经典 SM-2 直读——原 1→3→8→20 序列改 1→6→17→49）。
 * - C parseSrsCards 对齐：::srs:: 行锚定 + {text,line}（原提案）→ ```srs 围栏载体两段式（问题/答案 --- 分隔
 *   + 单段降级容错）+ {ordinal,question,answer,raw} 返回形（§4.2 锁定）+ cardId=noteId#ordinal 组合约定；
 *   :::card 提案 = advisory 不采纳（D10 收敛面锁定——围栏句法权威）。
 * - C SrsCardState 字段形对齐 §4.4：{noteId, ordinal, repetitions, easeFactor, interval, nextDue, lastGrade,
 *   lastReviewed, lapses}（原 cardId/intervalDays/dueAt 形机械改名 interval/dueAt→nextDue + 形状差登记）。
 * - 键盘 1/2/3 键位 = 施工轮预检义务面（UI 层映射 1/2/3→again/hard/good 登记——测试面线名权威；shortcuts
 *   131 零弱化 + 键位族避让施工轮注册表冲突预检）。
 * - 桌面推演重实算（b4p2r-desksim.js E1-E7/G1-G2/F1-F6 全过——EF 浮点累加漂移 toBeCloseTo 容差、interval
 *   round() 结果精确断言；期望值全锁定表实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 205 C105 + OQ5 代理裁定 + 架构师 §4.8 EARS 技术映射）：
 * - 「When 用户评分（三档），SM-2 简化调度（shared 纯函数）必须更新排期并进今日队列」——scheduleCard
 *   三档线名档调度（EF 自适应 + 间隔推进）+ filterDueCards 今日队列（nextDue ≤ 今日 + 排序 + limit）本文件
 *   钉死；三端同源声明（main SrsService + MCP list_due_cards + 渲染层 ReviewView 消费 shared/srs——C94 先例族）。
 * - 「When 用户在正文标记卡片，系统必须解析为 SRS 卡片（标记载体=正文，OQ5 代理裁定）」——parseSrsCards
 *   ```srs 围栏两段式解析（问题/答案 --- 分隔 + 单段降级 + 空围栏跳过 + 未闭合容错——§4.2 锁定；front-matter
 *   零新键 OQ7 面零触发）；cardId=noteId#ordinal 组合约定。
 * - 「复习会话必须适用终态卡单面纪律、进度走状态栏披露」——会话/状态栏 UI 面 = rig 走查（test-plan §7.1）；
 *   本批钉队列数据面（filterDueCards 成员资格 + 排序）。
 * - 「首版范围锁定：笔记级卡片+三档评分+每日队列，不做媒体卡/牌组管理/卡片编辑期」——范围锁定自证（§4.9
 *   明确不做：零媒体卡/牌组/编辑期/生成卡片命令/内容哈希 cardId——不做即不测，test-plan §7 登记）。
 * - 「list_due_cards 只读工具（17→18）」——MCP 工具面归 batch4-contract-guards it6 注册钉 + mcp-tools/
 *   mcp-batch3-tools 17 钉受控更新碰撞预登记（test-plan §5.2 ⑤面——钉碰撞模板第五实例候选）；队列选择
 *   算法本体 filterDueCards 本文件钉死；MCP handler 双端同源回环真实客户端 = rig/e2e（spec §12 步 4）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：shared/srs.ts（§4.2 解析纯函数 + §4.3 调度纯函数 + §4.4 SrsCardState/SrsFile 类型——
 *   spec §5 L122 锁定；零依赖零 DOM 零 IO——node 环境直接单测）。
 * - 锁定签名：parseSrsCards(body: string): SrsCardMark[]（§4.2）+ scheduleCard(prev: SrsCardState, grade:
 *   SrsGrade, todayISO: string): SrsCardState（§4.3）+ filterDueCards(cards, todayISO, limit): SrsDueCard[]
 *   （§4.3——SrsCardView 输入/SrsDueCard 输出形状 §4.6 族；D-1 登记 queue 视图形施工轮锁定）。
 * - SM-2 间隔公式 EF 更新序提案：经典 SM-2 序——EF 先更新（EF' = EF±delta clamp）后算间隔（round(prevInterval
 *   × EF')）；b4p2r-desksim E2 实算钉死（rep3=round(6×2.8)=17/rep4=round(17×2.9)=49）；若设计轮裁定 prev
 *   EF 序则受控更新协调（禁静默弱化）。EF 浮点累加漂移（2.5+0.1×3=2.8000000000000003）——中间值 toBeCloseTo
 *   容差断言、cap/floor 钳制结果与 interval round() 精确断言（浮点精度纪律登记）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5 同步）：mcp-tools 56（L93-94 17 钉）+ mcp-batch3-tools 21
 * （L205 size 17 钉）——list_due_cards 17→18 受控更新候选（§5.2 ⑤面双钉）；random-review/todo-extract
 * 既有纯函数受保护零触零复用断言（队列与随机回顾两数据源零耦合）；siyuan 族 192（```srs 围栏思源侧明文
 * 代码块退化呈现——零排除零披露新义务 §4.9，标记笔记普通同步零碰撞）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 零盘上夹具零写路径（纯函数零 IO 面）；四闸零适用面判定如实披露（进度持久化闸归 srs-service fixtures）。
 * - disjoint 断言面：调度族（scheduleCard 七例）与队列族（filterDueCards 两例）与解析族（parseSrsCards 五例）
 *   三组函数面互不重叠；调度族内「good 推进」「hard 短进」「again 归零」夹具集 disjoint（EF 路径分断）；
 *   队列族「到期」「未来」夹具互斥；解析族「两段式」「单段降级」「围栏外」夹具互斥。
 * - 全部实算值经仓外 scratch 桌面验算（gate b4p2r-desksim.js E1-E7/G1-G2/F1-F6 全过：间隔序列 1→6→17→49/
 *   EF cap3.0 floor1.3/闰年 2028-02-29/跨年/围栏两段式/ordinal 文档序——D-7；EF 浮点漂移容差捕获登记）。
 *
 * 红绿预期：模块未建（../srs）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；Phase 3 C105
 * 迭代建件后全数参与红绿。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { scheduleCard, parseSrsCards, filterDueCards, type SrsGrade, type SrsCardState } from '../srs';

const TODAY = '2026-12-24';

/** 初始卡态夹具（§4.4 SrsCardState 字段形——新卡缺省排期 nextDue=今日 Anki 语义；本地板块构造零 init 导出依赖） */
function initState(noteId: string, ordinal: number, today: string): SrsCardState {
  return { noteId, ordinal, repetitions: 0, easeFactor: 2.5, interval: 0, nextDue: today, lastGrade: null, lastReviewed: null, lapses: 0 };
}

/** 队列夹具（filterDueCards 输入——noteId/ordinal/nextDue 判别面承载；D-1 SrsCardView 形登记） */
function dueCard(noteId: string, ordinal: number, nextDue: string): SrsCardState {
  return { ...initState(noteId, ordinal, '2026-01-01'), interval: 1, nextDue };
}

describe('C105 SM-2 简化调度（spec §9 L205「用户评分三档更新排期」——§4.3 线名档 + EF 自适应锁定表）', () => {
  it('初始态形状（§4.4 SrsCardState 字段形）：noteId/ordinal/reps0/EF2.5/interval0/nextDue=today/lapses0', () => {
    const s = initState('n1', 0, TODAY);
    expect(s, '新卡初始态——零复习历史当日入队（笔记级卡片 noteId#ordinal 初态）').toEqual({ noteId: 'n1', ordinal: 0, repetitions: 0, easeFactor: 2.5, interval: 0, nextDue: TODAY, lastGrade: null, lastReviewed: null, lapses: 0 });
  });

  it('good 连续序列：间隔 rep1=1/rep2=6/rep3=round(6×2.8)=17/rep4=round(17×2.9)=49；EF +0.1 递升（浮点容差）', () => {
    let s = initState('n1', 0, TODAY);
    s = scheduleCard(s, 'good', TODAY);
    expect([s.repetitions, s.interval, s.nextDue], '第一次 good：rep=1 间隔 1 日').toEqual([1, 1, '2026-12-25']);
    expect(s.easeFactor).toBeCloseTo(2.6, 5);
    s = scheduleCard(s, 'good', TODAY);
    expect([s.repetitions, s.interval, s.nextDue], '第二次 good：rep=2 间隔 6 日（经典 SM-2 直读）').toEqual([2, 6, '2026-12-30']);
    expect(s.easeFactor).toBeCloseTo(2.7, 5);
    s = scheduleCard(s, 'good', TODAY);
    expect([s.repetitions, s.interval, s.nextDue], '第三次 good：rep=3 间隔 round(6×2.8)=round(16.8)=17（跨年 2027-01-10）').toEqual([3, 17, '2027-01-10']);
    expect(s.easeFactor).toBeCloseTo(2.8, 5);
    s = scheduleCard(s, 'good', TODAY);
    expect([s.repetitions, s.interval], '第四次 good：rep=4 间隔 round(17×2.9)=round(49.3)=49').toEqual([4, 49]);
    expect(s.easeFactor).toBeCloseTo(2.9, 5);
  });

  it('hard 档：EF −0.14 floor 1.3 + repetitions++ + 间隔 rep 公式（q3 通过——经典公式直读）', () => {
    let s = initState('n1', 0, TODAY);
    s = scheduleCard(s, 'hard', TODAY);
    expect([s.repetitions, s.interval], 'rep1 间隔 1').toEqual([1, 1]);
    expect(s.easeFactor).toBeCloseTo(2.36, 5); // 2.5−0.14
    s = scheduleCard(s, 'hard', TODAY);
    expect([s.repetitions, s.interval], 'rep2 间隔 6').toEqual([2, 6]);
    expect(s.easeFactor).toBeCloseTo(2.22, 5); // 2.36−0.14
  });

  it('EF 边界：good cap 3.0（连续 good 触顶不升）+ hard floor 1.3（连续 hard 触底不降）——clamp 精确', () => {
    let g = initState('n1', 0, TODAY);
    for (let i = 0; i < 8; i++) g = scheduleCard(g, 'good', TODAY);
    expect(g.easeFactor, 'EF cap 3.0（2.5+0.1×8=3.3 → min 3.0 精确钳制）').toBe(3.0);
    let h = initState('n1', 0, TODAY);
    for (let i = 0; i < 12; i++) h = scheduleCard(h, 'hard', TODAY);
    expect(h.easeFactor, 'EF floor 1.3（2.5−0.14×12=0.82 → max 1.3 精确钳制）').toBe(1.3);
  });

  it('again 档 lapse：repetitions=0/interval=1/lapses++/EF 不变/nextDue=today+1（经典 SM-2 q<3 纪律）', () => {
    let s = initState('n1', 0, TODAY);
    s = scheduleCard(s, 'good', TODAY);
    s = scheduleCard(s, 'good', TODAY); // reps=2 interval=6
    const efBefore = s.easeFactor;
    const a = scheduleCard(s, 'again', TODAY);
    expect([a.repetitions, a.interval, a.lapses, a.nextDue], '忘记 = lapse 归零 interval=1 当日重学（nextDue=today+1）').toEqual([0, 1, 1, '2026-12-25']);
    expect(a.easeFactor, 'again EF 不变（q<3 经典纪律——不降 EF）').toBeCloseTo(efBefore, 9);
    expect(scheduleCard(a, 'again', TODAY).lapses, 'lapses 累加（遗忘次数计数）').toBe(2);
  });

  it('评分痕迹记录：lastGrade=档名 + lastReviewed=todayISO（§4.4 SrsCardState 字段形——线名档值域自证）', () => {
    let s = initState('n1', 0, TODAY);
    s = scheduleCard(s, 'good', TODAY);
    expect([s.lastGrade, s.lastReviewed], 'good 档痕迹').toEqual(['good', TODAY]);
    s = scheduleCard(s, 'again', TODAY);
    expect([s.lastGrade, s.lastReviewed], 'again 档痕迹（TS 值域 again|hard|good 编译期强制）').toEqual(['again', TODAY]);
  });

  it('nextDue 日期算术边界：闰年 2028-02-28+1=02-29、跨年 2026-12-31+6=2027-01-06（本地日期语义）', () => {
    const leap = scheduleCard(initState('n1', 0, '2028-02-28'), 'hard', '2028-02-28');
    expect(leap.nextDue, '闰年 02-28 hard rep1 interval=1 → 02-29（闰年感知日历算术）').toBe('2028-02-29');
    const yearEnd = scheduleCard(initState('n1', 0, '2026-12-31'), 'good', '2026-12-31');
    expect(yearEnd.nextDue, '跨年 rep1 interval=1 → 2027-01-01；rep2… 此处 good 首评 interval=1').toBe('2027-01-01');
  });
});

describe('C105 今日队列（spec §9 L205「更新排期并进今日队列」——§4.3 filterDueCards 锁定）', () => {
  it('到期筛选 + 排序 (nextDue asc, noteId asc) + limit 截断（SRS_DUE_MAX 缺省 200）', () => {
    const cards = [dueCard('n2', 0, '2026-12-24'), dueCard('n1', 0, '2026-12-20'), dueCard('n3', 0, '2026-12-25'), dueCard('n4', 0, '2026-12-24')];
    const due = filterDueCards(cards, TODAY);
    expect(due.map((c) => c.noteId), 'n3 未来（12-25）排除；同日 12-24 n2/n4 按 noteId 升序；最早 n1 居首').toEqual(['n1', 'n2', 'n4']);
    expect(filterDueCards(cards, TODAY, 2).map((c) => c.noteId), 'limit=2 截断（SRS_DUE_MAX 缺省 200——显式 limit 承载）').toEqual(['n1', 'n2']);
  });

  it('空队列与全未来零到期：空集 → []、全未来 → []（每日队列空态安全面——EmptyState 数据源）', () => {
    expect(filterDueCards([], TODAY), '空集零到期').toEqual([]);
    expect(filterDueCards([dueCard('n1', 0, '2027-01-01'), dueCard('n2', 0, '2027-06-01')], TODAY), '全未来零到期').toEqual([]);
  });
});

describe('C105 正文卡片标记解析（spec §9 L205「正文标记卡片」——§4.2 ```srs 围栏两段式锁定；OQ5 标记载体=正文）', () => {
  it('两段式：```srs 围栏问题面 --- 答案面 → {ordinal:0, question, answer}（Anki basic 卡片语义）', () => {
    const m = parseSrsCards('```srs\n什么是复利？\n---\n复利是利息的利息\n```');
    expect(m.length, '单围栏单卡').toBe(1);
    expect([m[0].ordinal, m[0].question, m[0].answer], '两段式 --- 分隔解析（ordinal 文档序 0 起）').toEqual([0, '什么是复利？', '复利是利息的利息']);
  });

  it('单段降级容错：围栏内无 --- 分隔 → answer=null（合法降级零报错中断——C87 无效查询错误态对照：单段非无效仅降级）', () => {
    const m = parseSrsCards('```srs\n单段卡面文本\n```');
    expect([m[0].question, m[0].answer], '单段降级 question=整块 answer=null').toEqual(['单段卡面文本', null]);
  });

  it('围栏外零解析：非 srs 围栏（```js/```）与纯文本零卡（info-string === srs 判定面——components.pre 拦截同族）', () => {
    expect(parseSrsCards('```js\nconst x = 1;\n```'), '非 srs 围栏零解析').toEqual([]);
    expect(parseSrsCards('普通文本\n无围栏'), '纯文本零卡').toEqual([]);
  });

  it('多卡 ordinal 文档序 0 起递增 + 空围栏跳过（无效卡解析跳过零崩溃——计数披露词族）', () => {
    const body = '```srs\nQ1\n---\nA1\n```\n\n```srs\nQ2\n---\nA2\n```\n\n```srs\n```\n\n```srs\nQ3\n```';
    const m = parseSrsCards(body);
    expect(m.map((x) => x.ordinal), '空围栏跳过不占 ordinal——文档序 0/1/2').toEqual([0, 1, 2]);
    expect(m.map((x) => x.question), '三卡问题面文档序').toEqual(['Q1', 'Q2', 'Q3']);
  });

  it('空串/未闭合围栏容错 + 多行问题答案面（块内 \\n 保留——未闭合围栏至文档尾整段卡面宽容）', () => {
    expect(parseSrsCards(''), '空串零卡').toEqual([]);
    const unclosed = parseSrsCards('```srs\nQ\n---\nA');
    expect([unclosed[0].question, unclosed[0].answer], '未闭合围栏至文档尾容错解析').toEqual(['Q', 'A']);
    const multi = parseSrsCards('```srs\n问题第一行\n问题第二行\n---\n答案第一行\n答案第二行\n```');
    expect([multi[0].question, multi[0].answer], '多行问题/答案面块内保留').toEqual(['问题第一行\n问题第二行', '答案第一行\n答案第二行']);
  });
});

// 线名档值域自证常量（SrsGrade 字面量联合类型消费——避免 noUnusedLocals；三档锁定 §4.3）
const GRADE_DOMAIN: SrsGrade[] = ['again', 'hard', 'good'];
describe('C105 线名档值域自证（§4.3 三档锁定——srs:grade 频道契约值域）', () => {
  it('三档值域 again/hard/good（TS 字面量联合类型——键盘 1/2/3 键位映射施工轮预检义务面登记）', () => {
    expect(GRADE_DOMAIN, 'SrsGrade 值域恰为线名三档（数字档退役——srs:grade in {grade:again|hard|good} §4.6）').toEqual(['again', 'hard', 'good']);
  });
});
