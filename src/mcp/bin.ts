#!/usr/bin/env node
/**
 * MCP 独立进程可执行入口（不依赖 Electron）。
 * 供外部 MCP 客户端通过 command 直接拉起，或被应用主进程作为子进程 spawn。
 *
 * 用法：
 *   node dist-mcp/bin.js --root <知识库根目录> [--transport stdio|http] [--port N] [--index-dir <目录>]
 */
import { join } from 'node:path';
import { INDEX_DIR_NAME } from '../shared/constants';
import { VaultService } from '../core/vault';
import { SafeFs, defaultUserDataDir } from '../core/safe-fs';
import { NoteService } from '../core/note-service';
import { HistoryService } from '../core/history-service';
import { SearchService } from '../core/search/search-service';
import { StorageService } from '../core/storage-service';
import { SrsService } from '../core/srs-service';
import { SummaryService } from '../core/summary-service';
import { TagService } from '../core/tag-service';
import { TagGovernanceService } from '../core/tag-governance-service';
import { FrontmatterCodec } from '../core/frontmatter';
import { SiyuanSyncStore } from '../core/siyuan/siyuan-sync-store';
import { McpServer } from './server';

/** CLI 参数解析结果 */
interface CliOptions {
  /** 知识库根目录（必填） */
  root: string;
  /** 传输方式，默认 stdio */
  transport: 'stdio' | 'http';
  /** http 模式监听端口 */
  port: number;
  /** 索引目录（默认与 Electron 应用一致，保证共享同一索引） */
  indexDir: string;
  /** C94 写工具权限开关（ADR-006）：缺省 true——--no-write-tools 参数缺席 = 现状零回归 */
  writeToolsEnabled: boolean;
}

const USAGE = `用法: kb-mcp --root <知识库根目录> [选项]

选项:
  --root <dir>        知识库根目录（必填）
  --transport <t>     传输方式：stdio（默认）或 http
  --port <n>          http 模式监听端口（默认 37321，仅绑定 127.0.0.1）
  --index-dir <dir>   索引目录（默认 <应用数据目录>/index，与应用共享索引）
  --no-write-tools    关闭写工具（读写权限开关关闭——写工具调用被拒绝并披露；只读工具不受影响）
  --help              显示本帮助
`;

/** 解析命令行参数；--root 缺失时返回 null */
export function parseCliArgs(argv: string[]): CliOptions | null {
  let root = '';
  let transport: 'stdio' | 'http' = 'stdio';
  let port = 37321;
  let indexDir = '';
  let writeToolsEnabled = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--help':
      case '-h':
        process.stdout.write(USAGE);
        process.exit(0);
        break;
      case '--root':
        root = argv[++i] ?? '';
        break;
      case '--transport': {
        const t = argv[++i] ?? '';
        if (t !== 'stdio' && t !== 'http') {
          throw new Error(`--transport 仅支持 stdio/http，收到: ${t}`);
        }
        transport = t;
        break;
      }
      case '--port': {
        const n = Number(argv[++i]);
        if (!Number.isInteger(n) || n <= 0 || n > 65535) {
          throw new Error(`--port 需为 1-65535 的整数，收到: ${argv[i]}`);
        }
        port = n;
        break;
      }
      case '--index-dir':
        indexDir = argv[++i] ?? '';
        break;
      case '--no-write-tools':
        // C94 读写权限开关（ADR-006）：参数在位 = 写工具调用期拒绝闸启用
        // （ToolContext.writeToolsEnabled=false——MCP 进程零接触应用配置，开关经 spawn 参数传输）
        writeToolsEnabled = false;
        break;
      default:
        throw new Error(`未知参数: ${arg}\n\n${USAGE}`);
    }
  }

  if (!root) {
    process.stderr.write(USAGE);
    return null;
  }
  return { root, transport, port, indexDir: indexDir || join(defaultUserDataDir(), INDEX_DIR_NAME), writeToolsEnabled };
}

/** 组装领域服务并启动 MCP server */
async function main(): Promise<void> {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!opts) {
    process.exit(1);
  }

  // 初始化知识库（目录不存在时自动创建结构）
  const vault = new VaultService(opts.root);
  await vault.init();

  const safeFs = new SafeFs();
  const notes = new NoteService(vault, safeFs);
  const search = new SearchService(vault, notes, opts.indexDir);
  // 依赖倒置：写入端在 create/update/delete 后回调索引重建
  notes.setIndexWriter(search);
  // 版本历史（0.10.0 批次 3 C05）：MCP 写入同经 NoteService 钩子链，与应用行为一致
  const history = new HistoryService(opts.root, notes);
  notes.setHistoryHook(history);
  const tags = new TagService(notes);
  // 标签治理（0.13.0 批次 5-2 C49）：rename_tag 工具复用 C40 服务（notes 先建后注入惯例；
  // FrontmatterCodec 纯 Node 可达——规范化经 sanitizeTags 单一来源）
  const tagGovernance = new TagGovernanceService(notes, new FrontmatterCodec());

  // 思源同步记录只读装配（P1-11）：MCP 进程只拿 --root，不接触应用配置与 Token（设计 1.5/1.6 S7）。
  // 记录加载失败（权限/占用等）时降级为空记录——所有笔记按未同步返回，不影响其余工具。
  const syncStore = new SiyuanSyncStore(opts.root);
  try {
    await syncStore.load();
  } catch (err) {
    process.stderr.write(
      `[mcp] 同步记录读取失败，关联信息按未同步处理：${err instanceof Error ? err.message : String(err)}\n`
    );
  }

  // C94 装配面（system-design §1.2/§7.2）：摘要缓存服务（只读消费面——写面仍 main 独占，
  // MCP 侧零写入零首算触发）+ 存储体检服务（get_vault_stats includeStorage 显式启用面）
  const summaries = new SummaryService(opts.root, safeFs);
  const storage = new StorageService(vault, history);
  // C105 装配面（system-design §4.7/§7.2——坑 #12 可选键恒装配同款）：SRS 进度服务只读消费面
  //（list_due_cards 今日复习队列——写面仍 main 独占 §4.4，MCP 侧零写入零 grade 暴露）；
  // load 缺失 = 空态零抛错、损坏 = 隔离降级（服务内三件套纪律——启动期零阻断）
  const srs = new SrsService(opts.root, safeFs);
  await srs.load();

  const server = new McpServer({
    vault,
    notes,
    search,
    tags,
    tagGovernance,
    syncReader: syncStore,
    summaries,
    storage,
    srs,
    writeToolsEnabled: opts.writeToolsEnabled
  });
  server.registerReadTools();
  server.registerWriteTools();

  if (opts.transport === 'http') {
    await server.runHttp(opts.port);
    // stdout 被 MCP 客户端用作 stdio 通道，日志一律走 stderr
    process.stderr.write(`[mcp] Streamable HTTP 已启动: http://127.0.0.1:${opts.port}/mcp (root=${opts.root})\n`);
  } else {
    await server.runStdio();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`[mcp] 启动失败: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});