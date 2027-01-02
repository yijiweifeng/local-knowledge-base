/**
 * C87 文内查询块渲染组件（v0.18.0 批 2 iter-3；DESIGN §3.2-§3.8 / system-design §3.3-§3.6）：
 * ViewerEditor react-markdown components.pre 拦截面消费（queryBlockInputFromPre 词法判定单源
 * 导出同文件）——query info-string 围栏内容替换为实时结果列表渲染；块级隔离（其余正文节点
 * 零影响；组件内异常 try/catch 兜底错误弱文本——EARS「不得阻断其余正文渲染」渲染结构保证）。
 *
 * 执行编排 = SearchBar doSearch 同款两路复用（system-design §3.4；spec §9 C87「复用
 * search-syntax AST 与 SearchService」）：路 A 含自由词 → kb.searchQuery 既有 IPC
 * （search:query 频道零新增）+ filterHitsBySyntax 后置过滤（异步——块内轻文本加载态
 * 「正在检索…」，loading ≠ empty 语义区分 §3.4）；路 B 纯操作符 → runQueryBlock 同步
 * 直出零加载态（数据面单源——cap 内化/sort 与 shape 既有口径零重实现）。
 *
 * 状态五态（DESIGN §3.4）：加载（仅路 A）/空（ok 零命中「没有匹配的笔记」轻文本——
 * 行级嵌入块空态用轻文本，C92 附录 C-3 口径同族）/错误（form-hint-error 族——空值标记族
 * 文案「查询条件不完整：{prefix} 需要值」公式 + IPC 失败块级弱文本 + 状态栏分类披露
 * run() 口径）/有值（结果行列表 + cap 尾行 buildQueryBlockTruncationNotice 诚实披露）/
 * 边界（多行内容 scanTokens 空白切分兼容——shared 词法层消化；同文多块每块独立实例
 * 独立状态独立披露）。
 *
 * 视觉（DESIGN §3.2/§3.5）：容器 bg-alt 底 + 1px border hairline + radius-sm + space-md
 * （表面分层三级语汇，squint test 一眼可辨嵌入结果块非正文）；块头组头弱化四 token
 * 「查询结果 · N 篇」（N = 总命中数——system-design §3.4 头部计数口径）；结果行 =
 * button 语义（可访问名 = 标题 aria-label；Enter/Space 原生触发）单行结构标题 ellipsis +
 * badge-{type} 徽标（TYPE_LABEL 同语汇）+ 时间微行；hover = bg-hover；行点击 = selectNote
 * 只读跳转零定位（与搜索行 openNoteAndLocate 语义区分登记——查询结果是笔记级命中非段落级）。
 * 脚注披露每块一行（EARS「退化纯文本并披露」落实——思源侧围栏按普通代码块渲染天然退化）。
 * Icon 零使用（§3.5 密度纪律——块头为文本组头；查询块零图标登记）。全 var token 引用
 * 零新色值（暗色分区自动适配 §3.7）；窄窗防御 §3.8（标题 min-width:0 ellipsis/徽标与
 * 时间 nowrap/块头 nowrap/脚注自然折行）。
 */
import { isValidElement, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { kb } from '../api/kb';
import { run, selectNote, store, useApp } from '../state/store';
import { filterHitsBySyntax, parseSearchSyntax } from '../../shared/search-syntax';
import {
  buildQueryBlockTruncationNotice,
  isQueryBlockLang,
  parseQueryBlockInput,
  QUERY_BLOCK_RESULT_LIMIT,
  runQueryBlock,
  type QueryBlockErrorKind,
  type QueryBlockResult
} from '../../shared/query-block';
import type { NoteType } from '../../shared/types';
import { LoadingState } from './LoadingState';

/** 空表达式错误态文案（system-design §3.5 定稿——「发生了什么 + 怎么修」公式） */
const EMPTY_QUERY_TEXT = '查询条件不完整：请提供搜索表达式';

/** 检索/内部异常错误态弱文本（块级兜底——分类详情经状态栏 run() 口径披露，DESIGN §3.4 ②③） */
const EXECUTION_FAILED_TEXT = '查询执行失败';

/** react-markdown 代码元素语言类名前缀（hast 惯例 language-{info}——pre 拦截判定地基） */
const LANGUAGE_CLASS_PREFIX = 'language-';

/** 类型标签文案（ItemList/database-view TYPE_LABEL 同语汇同值——模块私有 const 零导出本地定义
 *  先例纪律：CalendarView/CommandPalette/HoverPreviewCard 同族——跨组件 import 成环防御） */
const TYPE_LABEL: Record<NoteType, string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 结果行（hits → 笔记 meta 解析产物；陈旧 id 行跳过不渲染——诚实口径 filterHitsBySyntax 剔除同哲学） */
interface QueryBlockRow {
  id: string;
  title: string;
  type: NoteType;
  updatedAt: string;
}

/** 条件不完整文案合成（system-design §3.5「{prefix} 需要值」公式——prefix = parseQueryBlockInput detail） */
function incompleteText(prefix: string | undefined): string {
  return `查询条件不完整：${prefix ?? '查询条件'} 需要值`;
}

/** 错误态分类 → 文案映射（路 B 防御支数据源——runQueryBlock errorKind；文案与预检合成同源） */
function queryBlockErrorText(kind: QueryBlockErrorKind | undefined): string {
  if (kind === 'emptyTag') return incompleteText('tag:');
  if (kind === 'emptyType') return incompleteText('type:');
  if (kind === 'emptyTask') return incompleteText('task:');
  if (kind === 'emptyExclude') return incompleteText('-');
  return EMPTY_QUERY_TEXT;
}

/** 代码元素子树文本平铺（围栏内容 = 文本节点为主；元素/数组形态防御性递归——渲染管线兼容） */
function flattenCodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map((item) => flattenCodeText(item)).join('');
  if (isValidElement(node)) return flattenCodeText((node.props as { children?: ReactNode }).children);
  return '';
}

/**
 * pre 子树 → 查询块输入判定（ViewerEditor components.pre 拦截面词法判定单源——system-design §3.3）：
 * 子元素为 code 元素（className language-* 前缀）且语言 ∈ query 词法族（isQueryBlockLang 首段
 * trim toLowerCase 全等）→ 返回围栏内容文本（原样——scanTokens 空白切分词法层消化）；其余
 * （js/无 info/queryx 近似名/非元素子节点）返回 null——非 query 围栏回落既有渲染零回归。
 */
export function queryBlockInputFromPre(children: ReactNode): string | null {
  const block = Array.isArray(children) ? children.find((item) => isValidElement(item)) : children;
  if (!isValidElement(block)) return null;
  const props = block.props as { className?: unknown; children?: ReactNode };
  const className = props.className;
  if (typeof className !== 'string' || !className.startsWith(LANGUAGE_CLASS_PREFIX)) return null;
  if (!isQueryBlockLang(className.slice(LANGUAGE_CLASS_PREFIX.length))) return null;
  return flattenCodeText(props.children);
}

/**
 * 查询块组件（围栏内容 input 原样入参；每块独立实例独立状态——同文多块 §3.4 边界）。
 * 计算触发口径 = input 变化（挂载/围栏内容变化）——SearchBar「计算即执行」同款哲学；
 * 行标题经 useApp notes 反应式解析（笔记改名实时跟随；计算面零 IPC 重发——登记解释性裁定）。
 */
export function QueryBlock({ input }: { input: string }): JSX.Element {
  /** 路 A 异步加载态（loading ≠ empty 语义区分 §3.4；路 B 同步直出恒 false） */
  const [loading, setLoading] = useState(false);
  /** 执行结果（路 B runQueryBlock 产物 / 路 A cap 后构造——status 恒 ok 至此；错误走 failureText） */
  const [result, setResult] = useState<QueryBlockResult | null>(null);
  /** 错误态文案（预检空值族/路 B 防御支/IPC 失败三源合一——form-hint-error 族呈现） */
  const [failureText, setFailureText] = useState<string | null>(null);
  /** 笔记清单（反应式——行标题/类型/时间解析源；store 零触碰 C83/C88 先例） */
  const notes = useApp((s) => s.notes);

  useLayoutEffect(() => {
    // 预检（system-design §3.2/§3.5——parseQueryBlockInput 设计侧 API）：空表达式/前缀缺值 →
    // 错误态块（不发检索——零 IPC 短路；文案公式渲染层面合成）
    const parsed = parseQueryBlockInput(input);
    if (!parsed.ok) {
      setLoading(false);
      setResult(null);
      setFailureText(parsed.reason === 'empty' ? EMPTY_QUERY_TEXT : incompleteText(parsed.detail));
      return;
    }
    setFailureText(null);
    const ast = parseSearchSyntax(parsed.input);
    if (ast.textTokens.length > 0) {
      // 路 A（含自由词）：索引路径——kb.searchQuery 既有 IPC + filterHitsBySyntax 后置过滤
      //（SearchBar doSearch 增量分支同款编排；异步渲染期间块内轻文本加载态）
      let cancelled = false;
      setLoading(true);
      void (async () => {
        try {
          const hits = await kb.search(ast.textTokens.join(' '));
          if (cancelled) return;
          const filtered = filterHitsBySyntax(hits, store.getSnapshot().notes, ast);
          const truncated = filtered.length > QUERY_BLOCK_RESULT_LIMIT;
          setResult({
            status: 'ok',
            hits: truncated ? filtered.slice(0, QUERY_BLOCK_RESULT_LIMIT) : filtered,
            total: filtered.length,
            truncated
          });
          setLoading(false);
        } catch (err) {
          if (cancelled) return;
          // IPC 失败（信封 ok=false → KbError 中文消息）：错误态弱文本 + 状态栏分类披露
          //（run() 口径同款——DESIGN §3.4 ③；块级隔离单块异常局部化）
          setResult(null);
          setLoading(false);
          setFailureText(EXECUTION_FAILED_TEXT);
          store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    // 路 B（纯操作符）：同步直出零加载态——runQueryBlock 数据面单源（cap 内化/sort 与 shape
    // 既有口径；store.getSnapshot().notes 全量内存零 IPC——SearchBar 先例同款）
    setLoading(false);
    try {
      const r = runQueryBlock(store.getSnapshot().notes, parsed.input);
      if (r.status === 'error') {
        // 防御支：预检同源同解析器已拦截同错误族（理论不可达）——零抛错口径兜底登记
        setResult(null);
        setFailureText(queryBlockErrorText(r.errorKind));
        return;
      }
      setResult(r);
    } catch {
      // 块级隔离兜底（DESIGN §3.2/§3.4 ②——组件内异常 try/catch 回落错误弱文本；
      // 不阻断其余正文渲染——EARS 逐字）
      setResult(null);
      setFailureText(EXECUTION_FAILED_TEXT);
    }
  }, [input]);

  /** 结果行解析（hits → 笔记 meta；陈旧 id 跳过——命中后笔记删除竞态诚实口径） */
  const rows = useMemo(() => {
    if (result === null || result.status !== 'ok') return [];
    const out: QueryBlockRow[] = [];
    for (const hit of result.hits) {
      const note = notes.find((n) => n.meta.id === hit.id);
      if (note === undefined) continue;
      out.push({ id: note.meta.id, title: note.meta.title, type: note.meta.type, updatedAt: note.meta.updatedAt });
    }
    return out;
  }, [result, notes]);

  return (
    <div className="query-block" role="region" aria-label="查询块结果">
      {loading ? (
        <LoadingState className="query-block-loading" variant="spinner" label="正在检索…" />
      ) : failureText !== null ? (
        <div className="form-hint form-hint-error">{failureText}</div>
      ) : result !== null && result.status === 'ok' ? (
        <>
          {/* 块头：组头弱化四 token「查询结果 · N 篇」——N = 总命中数（system-design §3.4
              头部计数口径；cap 时与尾行「共 N 条」关系对用户透明） */}
          <div className="query-block-header">查询结果 · {result.total} 篇</div>
          {result.hits.length === 0 ? (
            /* 空态轻文本（行级/嵌入块空态——C92 附录 C-3 口径同族；非错误正常语义分支） */
            <div className="query-block-empty">没有匹配的笔记</div>
          ) : (
            rows.map((row) => (
              /* 结果行 = button 语义（§3.6 可访问名 = 标题；Enter/Space 原生触发跳转）；
                 点击 = selectNote 只读跳转零定位（run() 包裹失败落状态栏——ViewerEditor 内链同款）；
                 时间微行 = ItemList list-item-time 词族（UTC ISO 前缀分钟精度） */
              <button
                key={row.id}
                type="button"
                className="query-block-row"
                aria-label={row.title}
                onClick={() => void run(() => selectNote(row.id))}
              >
                <span className="query-block-row-title">{row.title}</span>
                <span className={`badge badge-${row.type}`}>{TYPE_LABEL[row.type]}</span>
                <span className="query-block-row-time">{row.updatedAt.slice(0, 16).replace('T', ' ')}</span>
              </button>
            ))
          )}
          {/* cap 尾行弱文本（诚实披露：cap 是展示面非查询面——C76 截断披露同哲学禁虚构全量） */}
          {result.truncated && (
            <div className="query-block-truncated">
              {buildQueryBlockTruncationNotice(result.hits.length, result.total)}
            </div>
          )}
        </>
      ) : null}
      {/* 脚注披露（EARS「退化纯文本并披露」落实——每块一行；思源侧围栏按普通代码块渲染
          天然退化纯文本零信息丢失，DESIGN §3.1②/OQ3 同哲学） */}
      <div className="query-block-footnote">查询块在本地实时渲染；思源侧此标记以纯文本显示</div>
    </div>
  );
}