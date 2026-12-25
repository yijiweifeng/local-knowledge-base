/**
 * C102 收集窗提交链纯函数子集（0.19.0 批 3 iter-5——测试契约钉面：__tests__/capture-inbox.test.ts
 * 10 例；system-design §5.3「零新逻辑面」纪律施工裁定登记——运行时提交链 = store.captureFragment
 * 既有动作直用（store.ts:1137-1161 C44 同函数零改动，QuickCaptureOverlay 消费面同族），本模块 =
 * 提交链可单测纯函数子集提取（QA 测试先写面契约）：
 * - buildCaptureEntry/appendInboxLine = C44 captureLine/appendCaptureLine 同源 oracle 等价委托
 *   （格式零漂移——收件箱行格式单一来源；quick-capture.ts 同层纯函数互引先例：localTimeLabel
 *   单一来源纪律同谱）；
 * - submitCapture = write 注入依赖倒置编排面（持久化边界抽象——core NoteService 编排归
 *   main/rig 面；测试契约 L27-30 QA 提案口径）。
 * 会话态零落盘纪律（§5.5）：纯函数零 IO 零副作用（确定性断言前提——测试 it10）；收件箱笔记
 * body 落盘 = captureFragment 既有写路径（NoteService 原子写 + mtime 乐观锁）。
 * Tray/窗口/快捷键运行时 = rig 走查面（vitest node 环境零 Tray——测试头注 §10-12 缺口登记口径）。
 * 零真实网络；零真实库（E:\tool\zsk\data 零触达——write 注入即边界）。
 */
import { appendCaptureLine, captureLine } from './quick-capture';

/** 提交编排输入面（write 注入 = 持久化边界抽象——依赖倒置；nextBody 单参） */
export interface SubmitCaptureInput {
  /** 当前收件箱 body（空串 = 首次捕获形态——appendInboxLine 空 body 直返 line 口径） */
  body: string;
  /** 碎片原文（trim 空 → entry null → 保守失败 retained 原文——测试 it9 口径） */
  text: string;
  /** 时钟注入（固定时钟单测纪律——C44 captureLine 同族；本地时区 HH:mm 零填充） */
  now: Date;
  /** 持久化边界注入（测试注入端点零真实 IO；运行时编排归 captureFragment 既有链） */
  write: (nextBody: string) => Promise<void>;
}

/** 提交编排结果面（可辨识联合——ok=true 携追加后 body / ok=false 携保留原文字节） */
export type SubmitCaptureResult = { ok: true; body: string } | { ok: false; retained: string };

/**
 * 捕获条目构造：C44 captureLine 同源委托（oracle 等价——`- {HH:mm} {trim 后文本}` 形态；
 * trim 空 → null 同口径 no-op；localTimeLabel 本地时区零填充单一来源）。
 */
export function buildCaptureEntry(now: Date, text: string): string | null {
  return captureLine(now, text);
}

/**
 * 收件箱追加行拼接：C44 appendCaptureLine 同源委托（尾随空行族归一口径——连续捕获行距
 * 稳定、尾随空行不累积；空 body（或归一后为空）直返 line——首次捕获形态）。
 */
export function appendInboxLine(body: string, entry: string): string {
  return appendCaptureLine(body, entry);
}

/**
 * 提交编排（纯函数面——零 IO 零副作用，持久化边界全经 write 注入）：
 * entry=buildCaptureEntry → nextBody=appendInboxLine → write(nextBody) → ok=true+body
 * （幂等追加：多次收集追加不新建——C44「同日多次捕获 = 追加不新建」同族）；
 * 失败两形态 = write 抛错（持久化边界异常）或 entry=null（trim 空保守面）→
 * ok=false+retained=text（失败保输入——EARS 原文字节级零丢失）。
 */
export async function submitCapture(input: SubmitCaptureInput): Promise<SubmitCaptureResult> {
  const { body, text, now, write } = input;
  const entry = buildCaptureEntry(now, text);
  if (entry === null) return { ok: false, retained: text };
  const nextBody = appendInboxLine(body, entry);
  try {
    await write(nextBody);
  } catch {
    return { ok: false, retained: text };
  }
  return { ok: true, body: nextBody };
}