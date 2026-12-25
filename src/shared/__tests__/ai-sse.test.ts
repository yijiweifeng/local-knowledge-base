/**
 * C95 AI 问答面板——流式解析纯函数面（SSE 自解析 + 错误三分类 + 取消语义）测试先写
 * （v0.19.0 批 3；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 C95 + §9 批次级 L182 + §10 离线降级 + §2 批 3 表②）：
 * - 「When 用户提问，系统必须经原生 fetch+ReadableStream SSE 自解析流式渲染、可取消；
 *   端点不可达/密钥无效/超时三分类错误+重试按钮」——本文件钉自解析纯函数面（帧状态机/分块
 *   边界累积/终止哨兵/CRLF 纪律）与错误三分类映射纯函数面。
 * - 「可取消」——aborted 归用户动作非错误态（与三分类错误互斥——取消语义数据面）。
 * - §10 离线红线：「批 3 AI 通道离线降级『未配置/不可达』引导态」——unreachable 分类可重试
 *   （重试按钮数据面）；面板状态机面（未配置引导态/5 态推导）归 ai-view-state.test（渲染层提案）。
 * - 技术口径（architecture §5 形态②）：「原生 fetch + ReadableStream 解析 SSE 行实现流式
 *   （平台能力，零依赖）」——零新增 npm 依赖红线；解析纯函数零 DOM 零 fetch（node 环境直接单测）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 shared/ai-sse.ts（双端共用：main ai:ask 处理器 fetch 消费 + 渲染层流式展示消费——
 *   ADR-001 方案 B 双端共用落 shared；若架构域裁定 renderer/lib 单端落位 → import 机械改址预授权
 *   同批 2 C86 先例）。
 * - AiSseParser 类提案：feed(chunk: string): AiSseEvent[]——增量缓冲状态机（跨 chunk 半帧累积；
 *   帧终止 = 空行 \\n\\n 或 \\r\\n\\r\\n；data 多行以 \\n 连接；event 字段可选；注释行 : 前缀丢弃；
 *   data 值 [DONE] → done 事件）。OpenAI 兼容端点 SSE 口径（spec「用户自配 OpenAI 兼容端点」）。
 * - AiErrorKind = 'unreachable' | 'invalid-key' | 'timeout' | 'aborted' | 'unknown'；
 *   classifyAiError({ kind: 'network' | 'http-status' | 'timeout' | 'abort', status? }) 映射提案：
 *   network→unreachable / 401,403→invalid-key / 其余 status→unreachable（服务端不可用族——设计待定
 *   §7.2 登记）/ timeout→timeout / abort→aborted；isAiErrorRetryable：unreachable,timeout→true；
 *   invalid-key,aborted,unknown→false（密钥错误重试无益——修键面；取消非错误非重试）。
 *
 * 夹具算术披露（桌面算术联立验算——node 实跑核验 2026-12-24，scratch 脚本第一轮）：
 * - 完整帧 'data: {"delta":"你好"}\n\n' 长度 = 22（JSON 体 14 + 'data: ' 前缀 6 + 帧尾 2）；
 * - 分块边界夹具：half1 'data: {"del'（11）+ half2 'ta":"你好"}\n\n'（11）= 22 恰半——JSON 体
 *   中部切分判别（缓冲累积纪律：前半零事件、后半合成单帧）；
 * - CRLF 帧 'data: x\r\n\r\n' 长度 = 11；[DONE] 帧 data 值 = '[DONE]'（7 码点）；
 * - 分类映射五输入互斥（network/401/403/500/timeout 各归其位）；可重试四态互斥。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 完整帧（it1）vs 半帧累积（it2/it8）vs 空 feed（it9）为互斥输入面——同 parser 实例不同夹具
 *   序列（每用例独立实例零状态泄漏）；完整帧断言 1 事件与半帧断言 0→1 事件 disjoint（前半程
 *   零事件断言先行钉死，后半程合成断言不交叉）。
 * - 分类映射五输入 disjoint（每输入单断言）；可重试四态 disjoint（true 族 2 枚/false 族 2 枚
 *   无同输入双断言）。
 * - 合法性/存在性/剪枝/容量四闸：本文件零 IO 零盘上夹具零写路径——四闸零适用面判定如实披露
 *   （防后续批误读为遗漏；批 2 报告 §7-1 容量闸零适用先例同口径）。
 *
 * 红绿预期：shared/ai-sse.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck 噪声
 * 纪律：禁删 import/删测试消除——批 2 database-view TS2307 期先例）；12 例全数收集失败侧登记
 * （test-plan 台账闭合表）；Phase 3 C95 迭代建件后参与红绿。零真实网络纪律：全部合成字符串夹具
 * ——零 fetch 零端点零端口监听（mock/注入端点纪律之纯函数面承载——真实 fetch 编排归 rig/e2e）。
 * 零真实库（E:\tool\zsk\data 零触达）；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { AiSseParser, classifyAiError, isAiErrorRetryable } from '../ai-sse';
import type { AiErrorKind } from '../ai-sse';

describe('C95 SSE 自解析纯函数（帧状态机——spec §9 C95「原生 fetch+ReadableStream SSE 自解析」；预期红：模块未建）', () => {
  it('单完整帧解析：feed 一帧 → 1 事件 data 原样（帧长 22 实算；OpenAI 兼容 delta 形态）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: {"delta":"你好"}\n\n');
    expect(events.length, '完整单帧 → 恰 1 事件').toBe(1);
    expect(events[0].data, 'data 值 = JSON 体原样（解析层零改写——渲染层消费面自解析）').toBe('{"delta":"你好"}');
  });

  it('跨 chunk 半帧累积：前半 11 码点零事件 + 后半合成单帧（11+11=22 恰半切分判别——JSON 体中部边界）', () => {
    const parser = new AiSseParser();
    const first = parser.feed('data: {"del');
    expect(first.length, '半帧未达帧终止 → 零事件（缓冲保持——不得发半帧）').toBe(0);
    const second = parser.feed('ta":"你好"}\n\n');
    expect(second.length, '后半到达帧终止 → 合成单帧').toBe(1);
    expect(second[0].data, '跨 chunk 合成 data 完整（字节边界透明——ReadableStream chunk 任意切分纪律）').toBe('{"delta":"你好"}');
  });

  it('多行 data 以换行连接：data: a\\ndata: b → "a\\nb"（SSE 规范多行 data 语义）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: a\ndata: b\n\n');
    expect(events.length, '单帧多行 data → 1 事件').toBe(1);
    expect(events[0].data, '多行 data 连接 = \\n（SSE 规范口径）').toBe('a\nb');
  });

  it('event 字段透出：event: error + data → event/data 双字段（错误帧承载面——三分类错误流内传递通道）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('event: error\ndata: {"message":"端点不可达"}\n\n');
    expect(events.length, '单帧').toBe(1);
    expect(events[0].event, 'event 字段原样透出').toBe('error');
    expect(events[0].data, 'data 原样').toBe('{"message":"端点不可达"}');
  });

  it('[DONE] 终止哨兵：data 值 [DONE] → done 事件（流终止标记——可取消/完成语义数据面）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: [DONE]\n\n');
    expect(events.length, '哨兵帧 → 1 事件').toBe(1);
    expect(events[0].done, 'done=true（提案口径——消费端据此收尾流式渲染）').toBe(true);
  });

  it('CRLF 变体帧终止：data: x\\r\\n\\r\\n → 1 事件（\\r\\n 纪律——跨平台端点兼容；帧长 11 实算）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: x\r\n\r\n');
    expect(events.length, 'CRLF 帧终止识别 → 1 事件').toBe(1);
    expect(events[0].data, 'CRLF 下 data 值零残留（\\r 剥除口径）').toBe('x');
  });

  it('注释行丢弃：": ping" 心跳帧零事件 + 后续数据帧正常（SSE 注释语义——端点保活噪声免疫）', () => {
    const parser = new AiSseParser();
    expect(parser.feed(': ping\n\n').length, '注释帧 → 零事件').toBe(0);
    const events = parser.feed('data: a\n\n');
    expect(events.length, '注释后数据帧正常解析').toBe(1);
    expect(events[0].data, '数据值零污染').toBe('a');
  });

  it('不完整帧零事件：feed 半 JSON 无帧终止 → []（不得发半帧——缓冲保持纪律 it2 前半程同款断言独立夹具）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: {"partial": tru');
    expect(events.length, '无帧终止 → 零事件（半帧抑制）').toBe(0);
  });

  it('空 feed 幂等：feed("") 两次 → 双 []（零输入零事件——状态机空转安全）', () => {
    const parser = new AiSseParser();
    expect(parser.feed(''), '首次空 feed → []').toEqual([]);
    expect(parser.feed(''), '重复空 feed → []（幂等）').toEqual([]);
  });

  it('单 feed 多帧顺序：两帧连喂 → 2 事件保序（流式渲染顺序语义——chunk 乱序禁令数据面）', () => {
    const parser = new AiSseParser();
    const events = parser.feed('data: a\n\ndata: b\n\n');
    expect(events.length, '两帧 → 2 事件').toBe(2);
    expect([events[0].data, events[1].data], '保序 [a, b]').toEqual(['a', 'b']);
  });
});

describe('C95 错误三分类 + 取消语义（spec §9「端点不可达/密钥无效/超时三分类错误+重试按钮」；预期红：模块未建）', () => {
  it('三分类映射：network→unreachable / 401→invalid-key / 403→invalid-key / timeout→timeout / 500→unreachable（提案口径——5xx 归服务端不可用族 §7.2 登记）', () => {
    expect(classifyAiError({ kind: 'network' }), '网络层失败 → unreachable（离线降级引导态数据面 §10）').toBe('unreachable');
    expect(classifyAiError({ kind: 'http-status', status: 401 }), '401 → invalid-key（密钥无效）').toBe('invalid-key');
    expect(classifyAiError({ kind: 'http-status', status: 403 }), '403 → invalid-key（密钥族同归）').toBe('invalid-key');
    expect(classifyAiError({ kind: 'timeout' }), '超时 → timeout（三分类枚 3）').toBe('timeout');
    expect(classifyAiError({ kind: 'http-status', status: 500 }), '500 → unreachable（提案口径——服务端不可用族；设计待定 §7.2）').toBe('unreachable');
  });

  it('取消语义 + 可重试性：abort→aborted（非错误态）；unreachable/timeout 可重试，invalid-key/aborted 不可重试（重试按钮数据面——EARS「三分类错误+重试按钮」）', () => {
    expect(classifyAiError({ kind: 'abort' }), 'abort → aborted（用户动作非错误——EARS「可取消」数据面）').toBe('aborted');
    expect(isAiErrorRetryable('unreachable'), '不可达可重试（离线恢复/端点修复后重试有益）').toBe(true);
    expect(isAiErrorRetryable('timeout'), '超时可重试').toBe(true);
    expect(isAiErrorRetryable('invalid-key'), '密钥错误重试无益（修键面——重试按钮不呈或降级披露）').toBe(false);
    expect(isAiErrorRetryable('aborted'), '取消非错误非重试').toBe(false);
    expect(isAiErrorRetryable('unknown'), 'unknown 兜底档不可重试（披露面口径——设计待定 §7.2 登记）').toBe(false);
    const kinds: AiErrorKind[] = ['unreachable', 'invalid-key', 'timeout', 'aborted', 'unknown'];
    expect(kinds.map((k) => isAiErrorRetryable(k)), '五态可重试性确定性序列（同输入恒同输出——纯函数零随机纪律）')
      .toEqual([true, false, true, false, false]);
  });
});