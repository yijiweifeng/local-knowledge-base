/**
 * graph-layout：图谱视图纯函数层（expert-team-25 it1 v0.31.0——research Cand-1，设计 §1/§2）。
 * 零 React/零 DOM——vitest 直测（设计 §6 七例保护面）。
 * 数据源 = shared/wiki-links buildLinkGraph 产出 LinkGraph：边语义自动继承既有纪律
 * （重名歧义标题不建链——titleToId 缺键天然排除；代码围栏/嵌入块排除口径随提取侧）。
 * 布局确定性红线：初始环形排布 + 网格斥力/弹簧/向心/阻尼模拟，零随机数
 * （同输入两次布局逐坐标相等——graph-layout.test 例①守护）。
 */
import type { Note, NoteType } from '../../shared/types';
import type { LinkGraph } from '../../shared/wiki-links';

/** 图谱节点（布局后 x/y 为画布世界坐标，px） */
export interface GraphNode {
  id: string;
  title: string;
  type: NoteType;
  /** 无向去重边计数（半径映射输入——GraphView nodeRadius 同源） */
  degree: number;
  x: number;
  y: number;
}

/** 图谱边（无向化去重后：source/target 无序对仅存一条） */
export interface GraphEdge {
  source: string;
  target: string;
}

export interface GraphModel {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface LayoutOptions {
  width: number;
  height: number;
  /** 理想边长（斥力网格胞元同值）；缺省 90 */
  idealLength?: number;
  /** 模拟步数；缺省 300 */
  ticks?: number;
}

/** 节点显示半径（度数 √ 缩放，clamp 4–10——设计 §3 F2） */
export function nodeRadius(degree: number): number {
  return Math.min(10, 4 + Math.sqrt(degree) * 1.6);
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * 图模型构建：节点=notes 全集（含零度孤立点）；边=outBySource 解析成功链接的无向化去重
 * （自环排除；目标不在节点集排除——防御面，buildLinkGraph 解析集=notes 本集时恒成立）。
 * 度数=无向边表两向累计（每唯一边两端各 +1）。
 */
export function buildGraphModel(notes: Note[], graph: LinkGraph): GraphModel {
  const idSet = new Set<string>();
  for (const note of notes) idSet.add(note.meta.id);
  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  const degree = new Map<string, number>();
  for (const note of notes) {
    const outs = graph.outBySource.get(note.meta.id);
    if (outs === undefined) continue;
    for (const link of outs) {
      if (link.targetId === note.meta.id) continue; // 自环排除（LinkPanel 入/出链忠实口径含自引——图谱边语义不同，登记设计 §2）
      if (!idSet.has(link.targetId)) continue;
      const key = link.targetId < note.meta.id ? `${link.targetId}|${note.meta.id}` : `${note.meta.id}|${link.targetId}`;
      if (seen.has(key)) continue; // 无向去重（a→b 与 b→a 及重复链接合并一条）
      seen.add(key);
      edges.push({ source: note.meta.id, target: link.targetId });
      degree.set(note.meta.id, (degree.get(note.meta.id) ?? 0) + 1);
      degree.set(link.targetId, (degree.get(link.targetId) ?? 0) + 1);
    }
  }
  const nodes: GraphNode[] = notes.map((note) => ({
    id: note.meta.id,
    title: note.meta.title,
    type: note.meta.type,
    degree: degree.get(note.meta.id) ?? 0,
    x: 0,
    y: 0
  }));
  return { nodes, edges };
}

/**
 * 力导引布局（原地写 x/y；确定性——设计 §2/§7）。
 * 初始环形（索引角 2πi/n）→ 网格斥力（3×3 邻胞库仑斥力，O(n·k) 避大库 O(n²)）
 * + 边弹簧（胡克）+ 向心 + 阻尼 0.85，alpha 线性冷却 1→0.05，尾部 clamp 进画布留白。
 * 退化面：n=0 直接返回；n=1 居中；零边=环形已展开仅 clamp（弹簧无输入）。
 */
export function layoutGraph(model: GraphModel, opts: LayoutOptions): void {
  const { nodes, edges } = model;
  const n = nodes.length;
  if (n === 0) return;
  const w = Math.max(opts.width, 120);
  const h = Math.max(opts.height, 120);
  const L = opts.idealLength ?? 90;
  const ticks = opts.ticks ?? 300;
  const cx = w / 2;
  const cy = h / 2;
  const MARGIN = 24;

  const R = Math.min(w, h) * 0.35;
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n;
    nodes[i].x = cx + R * Math.cos(angle);
    nodes[i].y = cy + R * Math.sin(angle);
  }
  if (n === 1) {
    nodes[0].x = cx;
    nodes[0].y = cy;
    return;
  }

  const indexOf = new Map<string, number>();
  for (let i = 0; i < n; i++) indexOf.set(nodes[i].id, i);
  const edgeIdx: Array<[number, number]> = [];
  for (const e of edges) {
    const a = indexOf.get(e.source);
    const b = indexOf.get(e.target);
    if (a !== undefined && b !== undefined && a !== b) edgeIdx.push([a, b]);
  }
  if (edgeIdx.length === 0) {
    for (const node of nodes) {
      node.x = clamp(node.x, MARGIN, w - MARGIN);
      node.y = clamp(node.y, MARGIN, h - MARGIN);
    }
    return;
  }

  const DAMP = 0.85;
  const K_CENTER = 0.012;
  const K_SPRING = 0.03;
  const K_REP = L * L;
  const vx = new Float64Array(n);
  const vy = new Float64Array(n);
  const cell = L;

  for (let t = 0; t < ticks; t++) {
    const alpha = 1 - (t / ticks) * 0.95;
    // 网格斥力（每 tick 按当前位置重建网格——坐标在变，确定性不受影响）
    const grid = new Map<string, number[]>();
    for (let i = 0; i < n; i++) {
      const key = `${Math.floor(nodes[i].x / cell)},${Math.floor(nodes[i].y / cell)}`;
      const bucket = grid.get(key);
      if (bucket === undefined) grid.set(key, [i]);
      else bucket.push(i);
    }
    for (let i = 0; i < n; i++) {
      const ni = nodes[i];
      const gx = Math.floor(ni.x / cell);
      const gy = Math.floor(ni.y / cell);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = grid.get(`${gx + ox},${gy + oy}`);
          if (bucket === undefined) continue;
          for (const j of bucket) {
            if (j <= i) continue; // 成对一次（j>i 半邻接）
            let dx = ni.x - nodes[j].x;
            let dy = ni.y - nodes[j].y;
            let d2 = dx * dx + dy * dy;
            if (d2 < 0.01) {
              // 重合点确定性分离（索引奇偶定向——零随机数红线）
              dx = i % 2 === 0 ? 0.1 : -0.1;
              dy = 0.1;
              d2 = 0.02;
            }
            const d = Math.sqrt(d2);
            const f = (K_REP / d2) * alpha;
            const fx = (dx / d) * f;
            const fy = (dy / d) * f;
            vx[i] += fx;
            vy[i] += fy;
            vx[j] -= fx;
            vy[j] -= fy;
          }
        }
      }
    }
    // 弹簧（胡克，向平衡长 L 收/扩）
    for (const [a, b] of edgeIdx) {
      const dx = nodes[b].x - nodes[a].x;
      const dy = nodes[b].y - nodes[a].y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const f = (d - L) * K_SPRING * alpha;
      const fx = (dx / d) * f;
      const fy = (dy / d) * f;
      vx[a] += fx;
      vy[a] += fy;
      vx[b] -= fx;
      vy[b] -= fy;
    }
    // 向心 + 阻尼积分
    for (let i = 0; i < n; i++) {
      vx[i] = (vx[i] + (cx - nodes[i].x) * K_CENTER * alpha) * DAMP;
      vy[i] = (vy[i] + (cy - nodes[i].y) * K_CENTER * alpha) * DAMP;
      nodes[i].x += vx[i];
      nodes[i].y += vy[i];
    }
  }

  for (const node of nodes) {
    node.x = clamp(node.x, MARGIN, w - MARGIN);
    node.y = clamp(node.y, MARGIN, h - MARGIN);
  }
}

/** 命中测试：半径内（nodeRadius+3px 容差）取最近节点；无命中 null（设计 §3 交互判定输入） */
export function hitTest(nodes: GraphNode[], x: number, y: number): GraphNode | null {
  let best: GraphNode | null = null;
  let bestD2 = Infinity;
  for (const node of nodes) {
    const r = nodeRadius(node.degree) + 3;
    const dx = node.x - x;
    const dy = node.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= r * r && d2 < bestD2) {
      bestD2 = d2;
      best = node;
    }
  }
  return best;
}

/** 邻接集（双向合并——悬停高亮消费面，设计 §3 F3） */
export function neighborIds(edges: GraphEdge[], id: string): Set<string> {
  const set = new Set<string>();
  for (const e of edges) {
    if (e.source === id) set.add(e.target);
    else if (e.target === id) set.add(e.source);
  }
  return set;
}