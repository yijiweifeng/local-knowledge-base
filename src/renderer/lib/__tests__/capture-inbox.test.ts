/**
 * C102 全局收集窗——收集模型纯函数面（会话态/持久化边界 + C44 收件箱语义同源）测试先写
 * （v0.19.0 批 3；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 C102 + §2 批 3 表⑤）：
 * - 「When 收集提交，系统必须幂等追加『收件箱』语义（C44 复用）；失败保输入」——本文件钉收集模型
 *   纯函数面：提交条目构造与 C44 captureLine/appendCaptureLine 同源 oracle 等价（格式零漂移——
 *   收件箱单篇追加语义 C44 复用声明的数据面）+ 失败保输入（write 注入失败 → retained 原文零丢失）
 *   + 成功追加（幂等追加：多次收集追加不新建——C44「同日多次捕获 = 追加不新建」it 同族口径）。
 * - 「When 应用非前台，托盘图标与独立小窗必须可收集（同进程次级 BrowserWindow——不得起第二实例
 *   进程，单实例锁纪律）」——托盘/窗口行为 = rig 面（缺口登记 §7：Tray 注册/次级窗口/单实例锁/
 *   全局快捷键唤起——Electron 能力面零 node 单测可承载）。频道面披露（编排者 2026-12-24 架构师
 *   裁定在案）：C102 零新频道——提交路径 = store.captureFragment 既有直用（store.ts:1137 在位亲验
 *   ——C44 QuickCaptureOverlay 消费面同函数；收集窗小窗复用既有提交链零新建 IPC 面）。
 * - 会话态不落盘边界：纯函数面零 IO 零落盘副作用（确定性断言承载）；收件箱笔记 body 落盘 =
 *   core NoteService 写路径（rig/集成面 §7 登记——submitCapture write 注入即持久化边界抽象）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 renderer/lib/capture-inbox.ts（与 quick-capture.ts 同层——同层纯函数互引先例：
 *   quick-capture.ts import templates.ts localTimeLabel 纪律；收集窗为渲染层单端面。若架构域裁定
 *   C44 函数上移 shared 供 main 侧收集窗复用 → 双文件机械改址预授权）。
 * - buildCaptureEntry(now, text): string | null——C44 captureLine 同源（oracle：=== captureLine(now,
 *   text)；trim 空 → null 同口径；HH:mm 本地时区零填充——localTimeLabel 单一来源）。
 * - appendInboxLine(body, entry): string——C44 appendCaptureLine 同源（尾部空行归一口径）。
 * - INBOX_TITLE 同源引用：=== '收件箱'（C44 OQ2 代理裁定常量——quick-capture.ts:16 零漂移守护）。
 * - submitCapture({ body, text, now, write }): Promise<{ ok:true; body } | { ok:false; retained }>
 *   ——成功：entry=buildCaptureEntry → nextBody=appendInboxLine(body, entry) → write(nextBody) →
 *   ok=true+body；失败（write 抛错或 entry=null）：ok=false+retained=text（失败保输入——EARS）。
 *   write 注入 = 依赖倒置（持久化边界抽象——core NoteService 编排归 main/rig 面）。
 *
 * 夹具算术披露（桌面算术联立验算——node 实跑核验 2026-12-24，scratch 脚本第一轮）：
 * - localTimeLabel 实算：new Date(2026,11,24,9,5) → '09:05'（个位小时零填充）；(2026,11,24,23,59)
 *   → '23:59'（跨零点边界——C44 quick-capture.test it2 同族口径）；
 * - captureLine 实算：'- 09:05 记住这件事'（trim 前导空白 '  带空白  ' → '- 09:05 带空白'；
 *   '   ' → null）；
 * - appendCaptureLine 实算：('body\n\n\n', '- 09:05 x') → 'body\n- 09:05 x'（尾随空行族归一——
 *   尾部空行不累积口径）；('', line) → line 直返。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 成功追加族（it6：write 成功注入）vs 失败保输入族（it7：write 抛错注入）为互斥胜负面——两族
 *   write 注入行为互斥（resolve vs reject），断言面 disjoint（ok=true 族永不做 retained 断言、
 *   ok=false 族永不做 body 追加断言）；失败-再成功序列（it8）为两族时序组合（retained 文本 →
 *   二次成功入 body——输入零丢失链）。
 * - 空文本 no-op（it9：trim 空）与合法文本族 disjoint（'   ' 夹具永不施追增加载断言）。
 * - C44 同源 oracle（it1/it4）与 C102 自有面（it6-it10）断言对象 disjoint（既有纯函数输出 vs
 *   提案模块行为）。
 * - 合法性/存在性/剪枝/容量四闸：本文件零盘上夹具（write 注入零真实 IO）——存在性/合法性闸零适用
 *   面；剪枝/容量闸零适用面判定如实披露（收集窗无 recent/prefs 写路径——防后续批误读为遗漏；
 *   批 2 报告 §7-1 同口径）。
 *
 * 红绿预期：renderer/lib/capture-inbox.ts 未建——本文件收集失败即红相位预期红（TS2307 同族
 * typecheck 噪声纪律：禁删 import/删测试消除）；10 例全数收集失败侧登记（test-plan 台账闭合表）；
 * 其中 it1/it4/it5 含 C44 既有面同源绿守护（quick-capture.ts 在位——休眠侧登记口径批 2 D-5 先例：
 * 收集失败侧文件内绿守护红相位不跑，建件后激活）。托盘/窗口/单实例锁/全局快捷键 = rig 面（§7）。
 * 零真实网络；零真实库（E:\tool\zsk\data 零触达——write 注入零落盘）；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { buildCaptureEntry, appendInboxLine, submitCapture } from '../capture-inbox';
import { captureLine, appendCaptureLine, INBOX_TITLE } from '../quick-capture';

/** 固定时钟夹具（localTimeLabel 本地时区口径——C44 单测纪律同款注入） */
const NOW_MORNING = new Date(2026, 11, 24, 9, 5);
const NOW_MIDNIGHT = new Date(2026, 11, 24, 23, 59);

describe('C102 收集条目构造 C44 同源（幂等追加「收件箱」语义复用——EARS C44 复用条款；预期红：模块未建）', () => {
  it('buildCaptureEntry oracle：=== captureLine(now, text)（格式零漂移——「- 09:05 记住这件事」实算值）', () => {
    const entry = buildCaptureEntry(NOW_MORNING, '记住这件事');
    expect(entry, 'C44 captureLine 同源输出（oracle 等价——收件箱行格式单一来源）').toBe(captureLine(NOW_MORNING, '记住这件事'));
    expect(entry, '实算值钉死：- {HH:mm} {text} 形态').toBe('- 09:05 记住这件事');
  });

  it('trim 空 no-op 同源：buildCaptureEntry(now, "   ") === null === captureLine 同口径（C44 空内容 no-op 语义复用）', () => {
    expect(buildCaptureEntry(NOW_MORNING, '   '), 'trim 空 → null（C44 口径同源）').toBeNull();
    expect(buildCaptureEntry(NOW_MORNING, '   '), 'oracle 等价复验').toBe(captureLine(NOW_MORNING, '   '));
  });

  it('HH:mm 本地时区零填充：23:59 跨零点夹具（localTimeLabel 单一来源——C44 跨零点边界同族口径）', () => {
    expect(buildCaptureEntry(NOW_MIDNIGHT, '跨零点收集'), '个位分零填充 + 23 时非零填充').toBe('- 23:59 跨零点收集');
    expect(buildCaptureEntry(NOW_MORNING, '边界'), '个位小时零填充（09:05 实算）').toBe('- 09:05 边界');
  });

  it('appendInboxLine oracle：=== appendCaptureLine(body, entry)（尾随空行归一口径——「body\\n- 09:05 x」实算值）', () => {
    const line = '- 09:05 x';
    expect(appendInboxLine('body\n\n\n', line), '尾随空行族归一（C44 口径同源）').toBe(appendCaptureLine('body\n\n\n', line));
    expect(appendInboxLine('body\n\n\n', line), '实算值钉死：body 去尾部空行 + \\n + line').toBe('body\n- 09:05 x');
    expect(appendInboxLine('', line), '空 body 直返 line（首次捕获形态）').toBe(line);
  });

  it('INBOX_TITLE 常量同源：=== 收件箱（C44 OQ2 代理裁定常量零漂移——quick-capture.test it8 同族守护；绿守护休眠侧）', () => {
    expect(INBOX_TITLE, '收件箱标题约定值（pickDailyNote 精确匹配口径——收集窗与浮层同一收件箱前提）').toBe('收件箱');
  });
});

describe('C102 提交编排纯函数面（失败保输入 + 幂等追加 + 会话态零落盘；预期红：模块未建）', () => {
  it('成功提交追加：write 注入成功 → ok=true + body=追加结果 + write 收到追加后 body（幂等追加语义——C44「追加不新建」同族）', async () => {
    const written: string[] = [];
    const write = async (nextBody: string): Promise<void> => {
      written.push(nextBody);
    };
    const result = await submitCapture({ body: '', text: '首条收集', now: NOW_MORNING, write });
    expect(result.ok, '成功提交 ok=true').toBe(true);
    if (!result.ok) return; // 类型收窄守卫（不可达分支——ok=true 前提）
    expect(result.body, '空 body 首次收集 → 直返行（appendInboxLine 空 body 口径）').toBe('- 09:05 首条收集');
    expect(written.length, 'write 恰调用一次（持久化边界单点）').toBe(1);
    expect(written[0], 'write 入参 = 追加后 body（落盘编排面数据）').toBe('- 09:05 首条收集');
    // 幂等追加复验：同 body 二次收集 → 追加不新建（单收件箱多行）
    const second = await submitCapture({ body: result.body, text: '第二条收集', now: NOW_MIDNIGHT, write });
    expect(second.ok, '二次提交 ok=true').toBe(true);
    if (!second.ok) return;
    expect(second.body, '二次追加 = 两行（追加不新建——C44 同日多次捕获同族口径）').toBe('- 09:05 首条收集\n- 23:59 第二条收集');
  });

  it('失败保输入（EARS「失败保输入」）：write 注入抛错 → ok=false + retained === 原文本（零丢失）', async () => {
    const write = async (): Promise<void> => {
      throw new Error('模拟落盘失败');
    };
    const result = await submitCapture({ body: '既有收件箱内容', text: '失败也要保住的内容', now: NOW_MORNING, write });
    expect(result.ok, 'write 失败 → ok=false').toBe(false);
    if (result.ok) return; // 类型收窄守卫（不可达分支）
    expect(result.retained, 'retained = 原文本字节级（失败保输入——用户输入零丢失判别力）').toBe('失败也要保住的内容');
  });

  it('失败-再成功序列：失败 retained 文本二次成功提交 → 入 body（输入零丢失链——窗口保草稿语义数据面）', async () => {
    let fail = true;
    const write = async (nextBody: string): Promise<void> => {
      if (fail) throw new Error('模拟瞬时失败');
      void nextBody;
    };
    const input = '瞬时失败后保住的内容';
    const first = await submitCapture({ body: '', text: input, now: NOW_MORNING, write });
    expect(first.ok, '首投失败 ok=false').toBe(false);
    if (first.ok) return;
    expect(first.retained, '失败保输入').toBe(input);
    fail = false; // 瞬时失败恢复（重试语义）
    const second = await submitCapture({ body: '', text: first.retained, now: NOW_MORNING, write });
    expect(second.ok, '恢复后二投成功').toBe(true);
    if (!second.ok) return;
    expect(second.body, 'retained 文本入收件箱（零丢失链闭合）').toBe('- 09:05 瞬时失败后保住的内容');
  });

  it('空文本提交保守面：trim 空 → ok=false + retained=原文本（no-op 不落盘但输入保留——C44 null 语义同族；措辞两读 §7.2 登记）', async () => {
    const written: string[] = [];
    const write = async (nextBody: string): Promise<void> => {
      written.push(nextBody);
    };
    const result = await submitCapture({ body: '既有内容', text: '   ', now: NOW_MORNING, write });
    expect(result.ok, '空文本非成功落地').toBe(false);
    expect(written.length, '零落盘调用（no-op——C44 空内容 Enter no-op 同族）').toBe(0);
    if (!result.ok) {
      expect(result.retained, '空文本 retained 保留（输入零丢失保守面——两读登记 §7.2：no-op 成功 vs 保守失败）').toBe('   ');
    }
  });

  it('确定性（会话态零落盘数据前提）：同输入两次提交 → 深相等输出（纯函数零副作用——持久化边界全经 write 注入）', async () => {
    const written1: string[] = [];
    const written2: string[] = [];
    const input = { body: '既有内容\n', text: '确定性夹具', now: NOW_MORNING };
    const first = await submitCapture({ ...input, write: async (b: string) => { written1.push(b); } });
    const second = await submitCapture({ ...input, write: async (b: string) => { written2.push(b); } });
    expect(second, '同输入两次结果深相等（确定性纪律——会话态不落盘的可测前提）').toEqual(first);
    expect(written2, 'write 入参序列同构（零随机零时序依赖）').toEqual(written1);
  });
});