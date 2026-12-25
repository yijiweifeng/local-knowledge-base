/**
 * kb.ts 笔记加密双包装单测（0.21.0 expert-team-21 易用性专项 iter-1——test-plan §3 iter-1
 * C 档四例：存在性/noteEncrypt/noteDecrypt/错误信封；AC-01/AC-02 承载）。
 *
 * window.kb 信封桩手法 = video-task.test.ts:141-206 先例同款（savedWindow 保存还原
 * beforeEach/afterEach + 内存载荷捕获面）；test-plan §1.2 C 档边界披露——桩断言辖「调用形状
 * 与载荷」，不辖主进程真实行为（真实回环归 rig）；零真实网络零真实库零磁盘写入。
 *
 * 红绿相位：包装方法 iter-1 施工前缺位（kb.noteEncrypt undefined——存在性例红相位承载面）；
 * 本施工轮源码先行交付 → 四例落码即绿（test-plan §3「红 → iter-1 转绿」轨迹单迭代压缩——
 * 分歧登记 ITERATION-NOTES）。
 *
 * iter-3 扩展（test-plan §3 AC-05「iter-3 扩展 srsDue/srsGrade 4 例——扩展只增零弱化」）：
 * 共享桩 installWindowStub 加性扩展 srsDue/srsGrade 频道（iter-1 四面零触零弱化——反作弊
 * 五禁合规）；新 describe 追加例5-例8（srsDue 透传/srsGrade 透传/srs 错误信封/四包装存在性）。
 *
 * 新目录登记：src/renderer/api/__tests__/ = test-plan §3 iter-1 文件面字面落位（新建测试目录）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { SrsDueResult, SrsGradeResult } from '../../../shared/ipc';
import type { SrsGrade } from '../../../shared/srs';
import { kb, KbError } from '../kb';

/** 信封桩捕获面（载荷数组 + 可配置回包——ok:false 错误信封例消费） */
interface WrapStub {
  encryptCalls: Array<{ noteId: string; passphrase: string }>;
  decryptCalls: Array<{ noteId: string; passphrase: string; mode?: string }>;
  encryptEnvelope: { ok: boolean; data?: { noteId: string }; error?: { code: string; message: string } };
  decryptEnvelope: { ok: boolean; data?: { noteId: string }; error?: { code: string; message: string } };
  // ---- iter-3 扩展（srs 域——只增零弱化：字段/频道加性挂载，iter-1 捕获面零触碰）----
  srsDueCalls: Array<{ limit?: number } | undefined>;
  srsGradeCalls: Array<{ cardId: string; grade: string }>;
  srsDueEnvelope: { ok: boolean; data?: SrsDueResult; error?: { code: string; message: string } };
  srsGradeEnvelope: { ok: boolean; data?: SrsGradeResult; error?: { code: string; message: string } };
}

let stub: WrapStub;
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

function installWindowStub(): void {
  stub = {
    encryptCalls: [],
    decryptCalls: [],
    encryptEnvelope: { ok: true, data: { noteId: 'note-1' } },
    decryptEnvelope: { ok: true, data: { noteId: 'note-1' } },
    srsDueCalls: [],
    srsGradeCalls: [],
    srsDueEnvelope: {
      ok: true,
      data: {
        due: [
          {
            cardId: 'note-1#0',
            noteId: 'note-1',
            ordinal: 0,
            nextDue: '2026-12-25',
            interval: 0,
            repetitions: 0,
            lapses: 0,
            noteTitle: '笔记一',
            questionExcerpt: '什么是间隔重复？'
          }
        ],
        total: 1,
        generatedAt: '2026-12-25T08:00:00.000Z'
      }
    },
    srsGradeEnvelope: {
      ok: true,
      data: { cardId: 'note-1#0', nextDue: '2026-12-26', interval: 1, repetitions: 1, dueRemaining: 0 }
    }
  };
  const kbStub = {
    noteEncrypt: (payload: { noteId: string; passphrase: string }) => {
      stub.encryptCalls.push(payload);
      return Promise.resolve(stub.encryptEnvelope);
    },
    noteDecrypt: (payload: { noteId: string; passphrase: string; mode?: 'unlock' | 'decrypt' }) => {
      stub.decryptCalls.push(payload);
      return Promise.resolve(stub.decryptEnvelope);
    },
    // ---- iter-3 扩展频道（srs 域——preload :124-125 白名单在位零新增）----
    srsDue: (payload?: { limit?: number }) => {
      stub.srsDueCalls.push(payload);
      return Promise.resolve(stub.srsDueEnvelope);
    },
    srsGrade: (payload: { cardId: string; grade: string }) => {
      stub.srsGradeCalls.push(payload);
      return Promise.resolve(stub.srsGradeEnvelope);
    }
  };
  (globalThis as unknown as { window: unknown }).window = { kb: kbStub };
}

beforeEach(() => {
  installWindowStub();
});

afterEach(() => {
  if (savedWindow === undefined) {
    delete (globalThis as unknown as { window?: unknown }).window;
  } else {
    (globalThis as unknown as { window: unknown }).window = savedWindow;
  }
});

/** 捕获异常例：thunk 惰性求值吞 rejection（window.kb 缺失守卫面 = api() 同步抛形态——
 *  thunk 化令同步抛亦入捕获域；组件面 try { await kb.xxx() } 同构承接零源码改动） */
async function captureError(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action();
    return null;
  } catch (err) {
    return err;
  }
}

describe('kb.ts noteEncrypt/noteDecrypt 包装（C 档——window.kb 信封桩载荷捕获）', () => {
  it('例1 存在性面：双包装方法在位（红相位承载面——iter-1 建件转绿；typeof 直查零调用）', () => {
    expect(typeof kb.noteEncrypt, 'kb.noteEncrypt 包装方法在位（渲染层类型化增量——system-design §1.6）').toBe('function');
    expect(typeof kb.noteDecrypt, 'kb.noteDecrypt 包装方法在位').toBe('function');
  });

  it('例2 noteEncrypt 成功面：载荷形状捕获（noteId + passphrase 展开为既有 NoteEncryptPayload 形状）+ Promise<void> 落地（信封 data 零消费）', async () => {
    const result = await kb.noteEncrypt('note-1', 'pass-phrase');
    expect(result, 'unwrap then drop——UI 面无数据消费（Promise<void> 签名字面）').toBeUndefined();
    expect(stub.encryptCalls, '频道调用恰一次').toHaveLength(1);
    expect(stub.encryptCalls[0], '载荷形状 = NoteEncryptPayload {noteId, passphrase}（ipc.ts :879-884 同构）').toEqual({
      noteId: 'note-1',
      passphrase: 'pass-phrase'
    });
  });

  it('例3 noteDecrypt 成功面：mode 传递（缺省 = unlock 语义零键值 / decrypt 显式）+ Promise<void> 落地', async () => {
    const r1 = await kb.noteDecrypt('note-2', 'secret');
    expect(r1).toBeUndefined();
    const r2 = await kb.noteDecrypt('note-2', 'secret', 'decrypt');
    expect(r2).toBeUndefined();
    expect(stub.decryptCalls, '两模式调用各一次').toHaveLength(2);
    expect(stub.decryptCalls[0], '缺省 mode——主侧 :1427 缺省 "unlock" 语义面（密钥校验 + 会话注册 + 文件保持密文）').toEqual({
      noteId: 'note-2',
      passphrase: 'secret',
      mode: undefined
    });
    expect(stub.decryptCalls[1], 'decrypt 显式——文件级解密落盘面（明文还原 + 会话密钥删除）').toEqual({
      noteId: 'note-2',
      passphrase: 'secret',
      mode: 'decrypt'
    });
  });

  it('例4 错误信封面：ok=false unwrap 抛 KbError（code+message 逐字——三分类披露数据面）+ window.kb 缺失 INTERNAL 守卫', async () => {
    // wrong-passphrase 词族例（NoteCryptoError kind→VALIDATION 映射——note-crypto.ts :151 同源）
    stub.encryptEnvelope = { ok: false, error: { code: 'VALIDATION', message: '密钥不正确' } };
    const err1 = await captureError(() => kb.noteEncrypt('note-1', 'bad'));
    expect(err1, 'ok=false → KbError 抛出（KbError 类先例 :75-83）').toBeInstanceOf(KbError);
    expect((err1 as KbError).code, 'IpcErrorCode 逐字承载（组件三分类分派数据面——code 判别）').toBe('VALIDATION');
    expect((err1 as KbError).message, '中文 message 词族逐字（近场文案映射单点承载判别面）').toBe('密钥不正确');
    // corrupt 词族例（INTERNAL 映射——「密文数据损坏」判别面）
    stub.decryptEnvelope = { ok: false, error: { code: 'INTERNAL', message: '密文数据损坏：缺少加密哨兵行' } };
    const err2 = await captureError(() => kb.noteDecrypt('note-1', 'bad'));
    expect(err2, 'corrupt 信封 → KbError').toBeInstanceOf(KbError);
    expect((err2 as KbError).code, 'corrupt → INTERNAL（三分类映射表 §1.3 数据面）').toBe('INTERNAL');
    expect((err2 as KbError).message).toBe('密文数据损坏：缺少加密哨兵行');
    // window.kb 缺失守卫面（api() :93-95——INTERNAL「preload API 未就绪」词族）
    (globalThis as unknown as { window: unknown }).window = {};
    const err3 = await captureError(() => kb.noteEncrypt('note-1', 'x'));
    expect(err3, 'window.kb 缺失 → INTERNAL 守卫').toBeInstanceOf(KbError);
    expect((err3 as KbError).code, '守卫码 INTERNAL').toBe('INTERNAL');
    expect((err3 as KbError).message, '守卫文案词族逐字').toContain('preload API 未就绪');
  });
});

describe('kb.ts srs 双包装扩展（iter-3——test-plan §3 AC-05 C 档例5-例8；只增零弱化——iter-1 例1-例4 零触）', () => {
  it('例5 srsDue 包装：队列拉取透传（limit 缺省 {} / limit=1 显式两形态——上界单一来源主侧承载）+ SrsDueResult 全形状落地', async () => {
    // 缺省形态——limit undefined → 载荷 {}（零 limit 键；SRS_DUE_MAX=200 上界校验主侧
    // normalizeSrsLimit/filterDueCards 单点——渲染层零判别 architecture §1.4）
    const r1 = await kb.srsDue();
    expect(stub.srsDueCalls[0], 'limit 缺省 → 载荷 {}').toEqual({});
    expect(stub.srsDueCalls[0], '零 limit 键').not.toHaveProperty('limit');
    expect(r1, 'unwrap 落地 SrsDueResult 全形状（due/total/generatedAt——ipc.ts:855-858 契约面）').toEqual(
      stub.srsDueEnvelope.data
    );
    expect(r1.due, 'due 队列形状（SrsDueCardView——进度面七字段 + 呈现面 join）').toHaveLength(1);
    expect(r1.due[0].cardId).toBe('note-1#0');
    expect(r1.total).toBe(1);
    // 显式形态——limit=1 轻拉（fetchDueTotal 到期位轻拉消费面——total 截断前全量口径）
    await kb.srsDue(1);
    expect(stub.srsDueCalls[1], 'limit=1 显式载荷').toEqual({ limit: 1 });
    expect(stub.srsDueCalls, '两形态调用各一次').toHaveLength(2);
  });

  it('例6 srsGrade 包装：{cardId, grade} 载荷透传 + 三档值域 + SrsGradeResult 落地（排期回显面）', async () => {
    const grades: SrsGrade[] = ['again', 'hard', 'good'];
    for (const g of grades) {
      const res = await kb.srsGrade({ cardId: 'note-1#0', grade: g });
      expect(res, 'unwrap 落地 SrsGradeResult（cardId/nextDue/interval/repetitions/dueRemaining 五键）').toEqual(
        stub.srsGradeEnvelope.data
      );
      expect(stub.srsGradeCalls.at(-1), '载荷形状 = SrsGradePayload {cardId, grade}（ipc.ts:839-842 同构）').toEqual({
        cardId: 'note-1#0',
        grade: g
      });
    }
    expect(stub.srsGradeCalls, '三档各一次').toHaveLength(3);
    expect(stub.srsGradeEnvelope.data?.dueRemaining, 'dueRemaining 状态栏披露面数据源（ipc.ts:868 注释）').toBe(0);
  });

  it('例7 srs 错误信封面：ok=false → KbError（NOT_FOUND stale 词族「卡片不存在」——review-session 跳过前进判别数据面；VALIDATION 值域词族）', async () => {
    // NOT_FOUND 词族（srs:grade handler NotFoundError 中文信封——「卡片不存在」词族 §3.7-4
    // stale 调和边缘；review-session grade catch instanceof KbError + code 判别消费面）
    stub.srsGradeEnvelope = { ok: false, error: { code: 'NOT_FOUND', message: '卡片不存在: note-1#0' } };
    const err1 = await captureError(() => kb.srsGrade({ cardId: 'note-1#0', grade: 'good' }));
    expect(err1, 'ok=false → KbError 抛出').toBeInstanceOf(KbError);
    expect((err1 as KbError).code, 'NOT_FOUND 码透传（stale 判别面）').toBe('NOT_FOUND');
    expect((err1 as KbError).message, '中文 message 词族逐字').toBe('卡片不存在: note-1#0');
    // VALIDATION 词族（srs:grade 值域防御 §4.6——档外输入 handler 侧拒绝形态）
    stub.srsGradeEnvelope = { ok: false, error: { code: 'VALIDATION', message: '评分档位无效' } };
    const err2 = await captureError(() => kb.srsGrade({ cardId: 'note-1#0', grade: 'again' }));
    expect((err2 as KbError).code).toBe('VALIDATION');
    // srs:due 失败信封（队列加载失败降级面——review-session openReviewSession catch 消费）
    stub.srsDueEnvelope = { ok: false, error: { code: 'INTERNAL', message: '内部错误' } };
    const err3 = await captureError(() => kb.srsDue());
    expect((err3 as KbError).code).toBe('INTERNAL');
    expect((err3 as KbError).message).toBe('内部错误');
  });

  it('例8 白名单方法面存在性（4 包装齐备自证——noteEncrypt/noteDecrypt/srsDue/srsGrade；batch5 it1/it2 源码断言联动——行为面 + 存在面双通道）', () => {
    expect(typeof kb.noteEncrypt, 'iter-1 noteEncrypt 在位').toBe('function');
    expect(typeof kb.noteDecrypt, 'iter-1 noteDecrypt 在位').toBe('function');
    expect(typeof kb.srsDue, 'iter-3 srsDue 在位（preload :124 白名单——IPC 93 频道零新增）').toBe('function');
    expect(typeof kb.srsGrade, 'iter-3 srsGrade 在位（preload :125 白名单）').toBe('function');
  });
});