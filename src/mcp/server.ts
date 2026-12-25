/**
 * McpServer：MCP 工具注册与传输层（stdio / Streamable HTTP）。
 * - 纯 Node 进程，不依赖 Electron（bin.ts 可直接被外部 MCP 客户端拉起）
 * - 工具定义先登记到内部注册表，再由 stdio 单实例 / HTTP 每请求实例重放，
 *   以满足 Streamable HTTP 无状态模式（sessionIdGenerator: undefined）
 * - SDK 的 McpServer 与本类别同名，导入时别名 SdkMcpServer 避免冲突
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { z } from 'zod';
import { McpServer as SdkMcpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { NoteService } from '../core/note-service';
import type { SearchService } from '../core/search/search-service';
import type { SrsService } from '../core/srs-service';
import type { StorageService } from '../core/storage-service';
import type { SummaryService } from '../core/summary-service';
import type { TagGovernanceService } from '../core/tag-governance-service';
import type { TagService } from '../core/tag-service';
import type { VaultService } from '../core/vault';
import type { SyncAssociation } from '../shared/types';
import { registerReadTools, type ToolResult } from './tools-read';
import { registerWriteTools } from './tools-write';

/**
 * 只读同步记录读取器（P1-11）：MCP 侧仅按笔记 id 取思源关联信息，
 * 不触发任何写入。SiyuanSyncStore 满足该形状（bin.ts 装配时传入）。
 */
export interface SyncRecordReader {
  getAssociation(noteId: string): SyncAssociation | undefined;
}

/** MCP 工具处理器入参上下文（core 服务集合） */
export interface ToolContext {
  vault: VaultService;
  notes: NoteService;
  search: SearchService;
  tags: TagService;
  /**
   * 标签治理服务（0.13.0 批次 5-2 C49，D5）：rename_tag 工具复用 C40 交付资产（零改动复用）；
   * 必选装配——bin.ts 与测试夹具同供（busy 锁进程内独立——跨进程并发由 mtime 乐观锁兜底，
   * UNCLEAR-12 登记）。
   */
  tagGovernance: TagGovernanceService;
  /** 思源同步记录只读读取器（缺省时 get_note 的 siyuan 关联信息恒为 null） */
  syncReader?: SyncRecordReader;
  /**
   * 摘要缓存服务（0.19.0 批 3 C94；system-design §1.2/§7.2 可选键条件增纪律——坑 #12）：
   * .kbmeta/summaries 侧车只读消费面；bin.ts 恒装配，写面仍 main 独占（summary-scheduler
   * 首算专属——MCP 侧零写入零首算触发）。get_summaries 当前按 #1 测试契约实现
   * extractSummary 同源读侧计算（夹具 ctx 缺席 + oracle 等价断言面钉死——缓存消费面
   * 升级路径登记 iter-1 笔记）。
   */
  summaries?: SummaryService;
  /** 存储体检服务（C94 get_vault_stats includeStorage 显式启用面——stat 遍历昂贵面默认关闭） */
  storage?: StorageService;
  /**
   * SRS 进度服务（0.20.0 批 4 iter-4 C105；system-design §4.7/§7.2 可选键条件增纪律——坑 #12）：
   * .kbmeta/srs.json 侧车只读消费面（list_due_cards 今日复习队列——今日队列/SRS 到期卡片词族）；
   * bin.ts 恒装配，写面仍 main 独占（grade 零暴露 §4.4——MCP 侧零写纪律）。缺席容错 = isError
   * 「SRS 服务不可用」披露（get_vault_stats storage null 同族先例 §1.2——测试夹具可缺席）。
   */
  srs?: SrsService;
  /**
   * C94 读写权限开关（ADR-006）：写工具调用期拒绝闸——缺省/true = 允许写（零键增量
   * 缺省 true 零回归）；false = 五写工具 handler 前置返回 isError 披露（tools/list 稳定
   * ——工具注册不变；「拒写」语义 = 调用期拒绝非列表隐藏）。传输面 = bin.ts
   * --no-write-tools CLI 参数（McpManager spawn——MCP 进程零接触应用配置）。
   */
  writeToolsEnabled?: boolean;
}

/** 工具回调：zod raw shape 校验后的参数 → MCP 工具结果 */
export type ToolHandler = (args: Record<string, unknown>) => Promise<ToolResult>;

/** 内部工具定义（注册表条目） */
export interface ToolDef {
  name: string;
  description: string;
  /** zod 原始形状（registerTool 会自动包装为 z.object） */
  inputSchema: z.ZodRawShape;
  handler: ToolHandler;
}

/** HTTP 请求体大小上限（防御超大 payload） */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

/** 读取并解析 JSON 请求体；非法 JSON / 超限时 reject */
function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise<unknown>((resolvePromise, rejectPromise) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        rejectPromise(new Error('请求体超过大小上限'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        rejectPromise(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', rejectPromise);
  });
}

export class McpServer {
  private readonly ctx: ToolContext;
  /** 工具注册表（registerReadTools/registerWriteTools 填充） */
  private readonly toolDefs: ToolDef[] = [];

  constructor(ctx: ToolContext) {
    this.ctx = ctx;
  }

  /** 登记全部只读工具定义 */
  registerReadTools(): void {
    this.toolDefs.push(...registerReadTools(this.ctx));
  }

  /** 登记全部写入工具定义 */
  registerWriteTools(): void {
    this.toolDefs.push(...registerWriteTools(this.ctx));
  }

  /**
   * 创建一个绑定了全部工具的 SDK server 实例。
   * HTTP 无状态模式下每个请求都需要新实例（一实例一 transport）。
   */
  private createInstance(): SdkMcpServer {
    const instance = new SdkMcpServer(
      { name: 'local-knowledge-base', version: '0.1.0' },
      { capabilities: { tools: {} } }
    );
    // SDK registerTool 的回调参数类型由 inputSchema 泛型推导，
    // 此处以统一签名重放注册表，做一次受控的函数类型断言。
    const register = instance.registerTool.bind(instance) as unknown as (
      name: string,
      config: { description: string; inputSchema: z.ZodRawShape },
      cb: ToolHandler
    ) => void;
    for (const def of this.toolDefs) {
      register(def.name, { description: def.description, inputSchema: def.inputSchema }, def.handler);
    }
    return instance;
  }

  /** stdio 传输：连接后进程常驻，由 MCP 客户端管理生命周期 */
  async runStdio(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.createInstance().connect(transport);
  }

  /**
   * Streamable HTTP 传输（无状态模式）：
   * 仅响应 POST /mcp，每个请求独立创建 server + transport；
   * 只绑定 127.0.0.1，避免暴露到局域网。listen 成功后本方法即返回，
   * HTTP server 挂起事件循环维持进程存活。
   */
  async runHttp(port: number): Promise<void> {
    const httpServer = createServer((req: IncomingMessage, res: ServerResponse) => {
      // 本地工具场景放行跨域（浏览器端调试工具可能直连）
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, mcp-session-id, mcp-protocol-version');
      res.setHeader('Access-Control-Expose-Headers', 'mcp-session-id');

      void (async () => {
        if (req.method === 'OPTIONS') {
          res.writeHead(204).end();
          return;
        }
        const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
        if (url.pathname !== '/mcp') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Not Found' }));
          return;
        }
        if (req.method !== 'POST') {
          // 无状态模式不支持 GET(SSE 流) / DELETE(会话终止)
          res.writeHead(405, { 'Content-Type': 'application/json', Allow: 'POST, OPTIONS' });
          res.end(JSON.stringify({ error: 'Method Not Allowed（无状态模式仅支持 POST）' }));
          return;
        }

        let body: unknown;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Bad Request' }));
          return;
        }

        try {
          const instance = this.createInstance();
          const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
          await instance.connect(transport);
          await transport.handleRequest(req, res, body);
          res.on('close', () => {
            void transport.close().catch(() => undefined);
            void instance.close().catch(() => undefined);
          });
        } catch (err) {
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal Server Error' }));
          } else {
            res.end();
          }
        }
      })().catch(() => {
        // 响应已尽力发出；此处仅兜底防止未处理 rejection
        if (!res.writableEnded) res.end();
      });
    });

    await new Promise<void>((resolvePromise, rejectPromise) => {
      httpServer.once('error', rejectPromise);
      // 仅绑定回环地址：知识库为个人本地数据，不对外暴露
      httpServer.listen(port, '127.0.0.1', resolvePromise);
    });
  }
}