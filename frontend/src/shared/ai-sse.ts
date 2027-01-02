/**
 * C95 AI 问答——SSE 自解析纯函数面 + 错误分类（0.19.0 批 3；system-design §2.3 / ADR-004）。
 *
 * 双端共用落位（ADR-001 方案 B）：main ai:ask 处理器 fetch 消费（Node fetch + getReader +
 * TextDecoder 行缓冲——link-fetcher.ts:108-119 先例同族，编排面归 main/ai-client.ts）+
 * 渲染层流式展示消费。本模块 = 纯函数面：零 DOM 零 fetch 零网络（node 环境直接单测——
 * ai-sse.test 12 例契约面）；真实 fetch 编排归 main/ai-client.ts 与 rig/e2e（零真实网络
 * 测试纪律——测试面全合成字符串夹具）。
 *
 * AiSseParser 状态机口径（OpenAI 兼容端点 SSE——spec「用户自配 OpenAI 兼容端点」）：
 * - 增量缓冲：跨 chunk 半帧累积（ReadableStream chunk 任意切分纪律——字节边界透明）；
 * - 帧终止 = 空行（\n\n 或 \r\n\r\n——CRLF 跨平台端点兼容，\r 剥除口径）；
 * - data 多行以 \n 连接（SSE 规范）；字段值单导前空格剥除；
 * - event 字段可选透出（错误帧承载面——三分类错误流内传递通道）；
 * - 注释行（: 前缀）丢弃（端点保活噪声免疫）；id/retry/未知字段跳过（容错纪律——
 *   单行异常局部化，C87 块级隔离同族）；
 * - data 值 [DONE] → done 事件（流终止哨兵——可取消/完成语义数据面）。
 *
 * 错误分类契约（测试头注权威面——D-1：设计锁定文本 AiErrorKind 五值 'unreachable'|
 * 'invalid-key'|'timeout'|'aborted'|'unknown' 与 system-design §2.3 设计面五 kind
 * 'auth'/'http' 命名的机械映射：auth→invalid-key、http（非 401/403 状态码族）→
 * unreachable 服务端不可用族——语义零改动，design 待定 §7.2 登记承用）。
 */

/** SSE 事件（feed 产出单元——data/event/done 三字段皆可选：普通帧携 data；错误帧携
 *  event+data；终止哨兵帧携 done=true） */
export interface AiSseEvent {
  /** data 字段值（多行 data 以 \n 连接；[DONE] 哨兵帧不携） */
  data?: string;
  /** event 字段值（可选透出——错误帧承载面） */
  event?: string;
  /** data 值 [DONE] → done=true（流终止标记——消费端据此收尾流式渲染） */
  done?: boolean;
}

/** SSE 行缓冲解析器（增量状态机——每实例独立缓冲，零状态泄漏；feed 可任意切分喂入） */
export class AiSseParser {
  /** 未达帧终止的残余缓冲（半帧累积面——跨 chunk 拼接） */
  private buffer = '';
  /** 当前帧 data 行缓冲（多行以 \n 连接——帧终止时派发并清空） */
  private dataLines: string[] = [];
  /** 当前帧 event 字段值（帧终止时随派发消费并清零——帧语义隔离） */
  private eventValue: string | null = null;

  /**
   * 喂入一个 chunk（ReadableStream 解码文本或任意字符串片段）：返回本次新合成完成的
   * 事件数组（半帧保持零事件——不得发半帧；空输入幂等零事件）。
   */
  feed(chunk: string): AiSseEvent[] {
    this.buffer += chunk;
    const events: AiSseEvent[] = [];
    let idx: number;
    // 完整行提取：\n 为行终止（CRLF 纪律——\r 尾随剥除；行尾 \r 单独出现时保留至
    // 下一 chunk 判定为 \r\n 的保守面不做——单 \r 非本契约帧终止符，design 口径 \n\n/\r\n\r\n）
    while ((idx = this.buffer.indexOf('\n')) !== -1) {
      let line = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 1);
      if (line.endsWith('\r')) line = line.slice(0, -1);
      if (line === '') {
        // 帧终止（空行）：data 缓冲非空才派发（SSE 规范——event-only 空帧零派发）
        if (this.dataLines.length > 0) {
          const data = this.dataLines.join('\n');
          if (data === '[DONE]') {
            events.push({ done: true });
          } else if (this.eventValue !== null) {
            events.push({ data, event: this.eventValue });
          } else {
            events.push({ data });
          }
          this.dataLines = [];
          this.eventValue = null;
        } else {
          this.eventValue = null; // 空帧：event 残留清零（帧间语义隔离）
        }
        continue;
      }
      if (line.startsWith(':')) continue; // 注释行（心跳保活噪声免疫——SSE 注释语义）
      const colon = line.indexOf(':');
      const field = colon === -1 ? line : line.slice(0, colon);
      let value = colon === -1 ? '' : line.slice(colon + 1);
      if (value.startsWith(' ')) value = value.slice(1); // 单导前空格剥除（SSE 规范）
      if (field === 'data') this.dataLines.push(value);
      else if (field === 'event') this.eventValue = value;
      // id/retry/未知字段：跳过（非 data 行跳过纪律——system-design §2.3）
    }
    return events;
  }
}

/**
 * AI 错误分类五值（测试契约权威面）：
 * unreachable=端点不可达（网络层失败/服务端不可用族——离线降级引导态数据面）/
 * invalid-key=密钥无效（401/403 族——修键面）/timeout=请求超时（首字节超时族）/
 * aborted=用户取消（非错误态——EARS「可取消」取消语义数据面）/unknown=兜底档（披露面）。
 */
export type AiErrorKind = 'unreachable' | 'invalid-key' | 'timeout' | 'aborted' | 'unknown';

/** 错误分类输入（实现面观测形态——网络层失败/HTTP 状态码/超时/中止四观测族） */
export interface AiErrorInput {
  /** 观测族：network=fetch 网络异常（TypeError/ENOTFOUND/ECONNREFUSED）；http-status=非 2xx
   *  响应（status 携带状态码）；timeout=首字节超时/AbortSignal.timeout；abort=用户取消中止 */
  kind: 'network' | 'http-status' | 'timeout' | 'abort';
  /** HTTP 状态码（kind='http-status' 时携带——401/403 → invalid-key 族判别） */
  status?: number;
}

/**
 * 错误分类映射（纯函数——五输入互斥各归其位）：
 * network → unreachable；401/403 → invalid-key；其余 status → unreachable（服务端不可用族
 * ——设计待定 §7.2 登记承用）；timeout → timeout；abort → aborted（用户动作非错误）。
 */
export function classifyAiError(input: AiErrorInput): AiErrorKind {
  switch (input.kind) {
    case 'network':
      return 'unreachable';
    case 'http-status': {
      const status = input.status ?? 0;
      return status === 401 || status === 403 ? 'invalid-key' : 'unreachable';
    }
    case 'timeout':
      return 'timeout';
    case 'abort':
      return 'aborted';
    default:
      return 'unknown';
  }
}

/**
 * 可重试性判定（重试按钮数据面——EARS「三分类错误+重试按钮」）：
 * unreachable/timeout → true（离线恢复/端点修复后重试有益）；
 * invalid-key → false（密钥错误重试无益——修键面）；aborted → false（取消非错误非重试）；
 * unknown → false（兜底档不可重试——披露面口径，设计待定 §7.2 登记）。
 * 同输入恒同输出——纯函数零随机纪律。
 */
export function isAiErrorRetryable(kind: AiErrorKind): boolean {
  return kind === 'unreachable' || kind === 'timeout';
}