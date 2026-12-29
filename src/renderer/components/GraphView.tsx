/**
 * GraphView：图谱视图主体（expert-team-25 it1 v0.31.0——research Cand-1，对标 Obsidian 图谱 /
 * Logseq graph / siyuan 关系图；设计 §3）。
 * canvas 渲染 + 指针交互：滚轮缩放（光标锚点）/ 空白拖拽平移 / 节点拖拽移动（v1 不重模拟——
 * 设计 §7 简化登记）/ 悬停邻接高亮余者淡出 / 单击 selectNote 跳转（图谱驻留——LinkPanel 同入口
 * 「void run(() => selectNote(id))」先例）；拖拽 vs 单击 = 4px 位移阈值（设计 §3 F3）。
 * 布局 = 纯函数层 graph-layout 同步预计算（useMemo——数据/尺寸变更重算；平移/缩放/悬停/拖拽
 * 仅重绘，设计 §2 F5）。
 * 主题色 = badge 族/accent/border/text/text-dim 变量运行时 getComputedStyle 读取 +
 * MutationObserver 监听 data-theme 属性（零裸 hex——global.css 图谱分区同纪律；暗色族自动适配）。
 * a11y：canvas role=img + aria-label 计数披露；键盘遍历 = Backlog（advisory 登记，设计 §4 非目标）。
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Note, NoteType } from '../../shared/types';
import { buildLinkGraph } from '../../shared/wiki-links';
import {
  buildGraphModel,
  hitTest,
  layoutGraph,
  neighborIds,
  nodeRadius,
  type GraphModel,
  type GraphNode
} from '../lib/graph-layout';
import { run, selectNote, store } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

const MIN_SCALE = 0.3;
const MAX_SCALE = 3;
const DRAG_THRESHOLD_PX = 4;
/** 标签渲染度数阈值（悬停/选中恒显；deg≥4 常驻——设计 §3 F2 防 clutter） */
const LABEL_DEGREE_MIN = 4;
const LABEL_MAX_CHARS = 12;

interface ViewTransform {
  scale: number;
  ox: number;
  oy: number;
}

interface ThemeColors {
  byType: Record<NoteType, { bg: string; fg: string }>;
  edge: string;
  edgeActive: string;
  text: string;
}

/** 主题色读取（token 变量名指称——零裸 hex；变量 :root 恒在位，暗色覆盖块自动生效） */
function readColors(): ThemeColors {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string): string => cs.getPropertyValue(name).trim();
  return {
    byType: {
      note: { bg: v('--badge-note-bg'), fg: v('--accent') },
      link: { bg: v('--badge-link-bg'), fg: v('--badge-link-fg') },
      video: { bg: v('--badge-video-bg'), fg: v('--badge-video-fg') },
      music: { bg: v('--badge-music-bg'), fg: v('--badge-music-fg') }
    },
    edge: v('--border'),
    edgeActive: v('--accent'),
    text: v('--text')
  };
}

type Gesture =
  | { kind: 'node'; node: GraphNode; grabDX: number; grabDY: number; startX: number; startY: number; moved: boolean }
  | { kind: 'pan'; startX: number; startY: number; startOX: number; startOY: number; moved: boolean };

export function GraphView({ notes }: { notes: Note[] }): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const model = useMemo<GraphModel>(() => buildGraphModel(notes, buildLinkGraph(notes)), [notes]);
  const modelRef = useRef(model);
  const viewRef = useRef<ViewTransform>({ scale: 1, ox: 0, oy: 0 });
  const colorsRef = useRef<ThemeColors | null>(null);
  const hoverRef = useRef<GraphNode | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const hasNotes = notes.length > 0;

  // —— 重绘面（设计 §3：边→节点→标签三层；focus = 悬停优先，否则 selectedId  plain 读取零订阅）——
  const draw = (): void => {
    const canvas = canvasRef.current;
    const { width: w, height: h } = sizeRef.current;
    if (canvas === null || w === 0 || h === 0) return;
    if (colorsRef.current === null) colorsRef.current = readColors();
    const colors = colorsRef.current;
    const dpr = window.devicePixelRatio || 1;
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;
    const v = viewRef.current;
    const m = modelRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * v.scale, 0, 0, dpr * v.scale, dpr * v.ox, dpr * v.oy);
    const index = new Map<string, GraphNode>();
    for (const node of m.nodes) index.set(node.id, node);
    const hover = hoverRef.current;
    const selectedId = store.getSnapshot().selectedId;
    const focusId = hover !== null ? hover.id : selectedId;
    const focusSet = focusId !== null ? new Set<string>([focusId, ...neighborIds(m.edges, focusId)]) : null;
    // 边（focus 关联边 accent 亮、余者淡出）
    ctx.lineWidth = 1 / v.scale;
    for (const e of m.edges) {
      const a = index.get(e.source);
      const b = index.get(e.target);
      if (a === undefined || b === undefined) continue;
      const touches = focusId !== null && (e.source === focusId || e.target === focusId);
      ctx.strokeStyle = touches && focusSet !== null ? colors.edgeActive : colors.edge;
      ctx.globalAlpha = focusSet !== null && !touches ? 0.15 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    // 节点（类型色填充 + fg 描边；focus 集外淡出 0.25）
    for (const node of m.nodes) {
      const r = nodeRadius(node.degree);
      const c = colors.byType[node.type];
      ctx.globalAlpha = focusSet !== null && !focusSet.has(node.id) ? 0.25 : 1;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.bg;
      ctx.fill();
      ctx.lineWidth = 1.5 / v.scale;
      ctx.strokeStyle = c.fg;
      ctx.stroke();
      if (node.id === focusId) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 3 / v.scale, 0, Math.PI * 2);
        ctx.strokeStyle = colors.edgeActive;
        ctx.stroke();
      }
    }
    // 标签（悬停/选中恒显 + deg≥LABEL_DEGREE_MIN 常驻；屏幕恒定字号 = 字号与偏移除 scale）
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.font = `${11 / v.scale}px "Segoe UI", system-ui, sans-serif`;
    for (const node of m.nodes) {
      const isFocus = node.id === focusId;
      if (!isFocus && node.degree < LABEL_DEGREE_MIN) continue;
      if (focusSet !== null && !isFocus && !focusSet.has(node.id)) continue;
      const r = nodeRadius(node.degree);
      const label = node.title.length > LABEL_MAX_CHARS ? `${node.title.slice(0, LABEL_MAX_CHARS)}…` : node.title;
      ctx.fillText(label, node.x, node.y + r + 12 / v.scale);
    }
    ctx.globalAlpha = 1;
  };
  useEffect(() => {
    drawRef.current = draw;
  });

  // 尺寸观察（容器 → canvas 世界）
  useEffect(() => {
    const el = containerRef.current;
    if (el === null || !hasNotes) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect === undefined) return;
      setSize({ width: rect.width, height: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasNotes]);

  // 主题观察（data-theme 变更 → 重读色 + 重绘——暗色切换即时适配）
  useEffect(() => {
    const mo = new MutationObserver(() => {
      colorsRef.current = readColors();
      drawRef.current();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);

  // 滚轮缩放（native passive:false——React onWheel 合成面 preventDefault 不可靠先例规避；光标锚点）
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null || !hasNotes) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const v = viewRef.current;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
      if (next === v.scale) return;
      v.ox = mx - ((mx - v.ox) * next) / v.scale;
      v.oy = my - ((my - v.oy) * next) / v.scale;
      v.scale = next;
      drawRef.current();
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [hasNotes]);

  // 模型切换 → 视图重置（数据变更新坐标系）；仅尺寸变化保留平移/缩放
  const prevModel = useRef(model);
  useEffect(() => {
    if (prevModel.current !== model) {
      prevModel.current = model;
      viewRef.current = { scale: 1, ox: 0, oy: 0 };
      hoverRef.current = null;
    }
  }, [model]);

  // 模型/尺寸变更 → 同步预布局 + 重绘（设计 §2 F5：数据变即重算；尺寸变即重排）
  useEffect(() => {
    modelRef.current = model;
    if (size.width === 0 || size.height === 0) return;
    layoutGraph(model, { width: size.width, height: size.height });
    drawRef.current();
  }, [model, size]);

  const toWorld = (e: ReactPointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (canvas === null) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (e.clientX - rect.left - v.ox) / v.scale, y: (e.clientY - rect.top - v.oy) / v.scale };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    const p = toWorld(e);
    const node = hitTest(modelRef.current.nodes, p.x, p.y);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (node !== null) {
      gestureRef.current = { kind: 'node', node, grabDX: node.x - p.x, grabDY: node.y - p.y, startX: e.clientX, startY: e.clientY, moved: false };
    } else {
      const v = viewRef.current;
      gestureRef.current = { kind: 'pan', startX: e.clientX, startY: e.clientY, startOX: v.ox, startOY: v.oy, moved: false };
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const g = gestureRef.current;
    if (g === null) {
      // 悬停面（无手势）：命中切换才重绘；cursor 直写 style（grabbing 态由手势面接管）
      const p = toWorld(e);
      const node = hitTest(modelRef.current.nodes, p.x, p.y);
      if (node !== hoverRef.current) {
        hoverRef.current = node;
        canvas.style.cursor = node !== null ? 'pointer' : 'grab';
        drawRef.current();
      }
      return;
    }
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD_PX) g.moved = true;
    if (!g.moved) return;
    if (g.kind === 'node') {
      const p = toWorld(e);
      g.node.x = p.x + g.grabDX;
      g.node.y = p.y + g.grabDY;
    } else {
      const v = viewRef.current;
      v.ox = g.startOX + dx;
      v.oy = g.startOY + dy;
    }
    canvas.style.cursor = 'grabbing';
    drawRef.current();
  };

  const onPointerUp = (): void => {
    const g = gestureRef.current;
    gestureRef.current = null;
    const canvas = canvasRef.current;
    if (canvas !== null) canvas.style.cursor = hoverRef.current !== null ? 'pointer' : 'grab';
    if (g === null) return;
    if (!g.moved && g.kind === 'node') {
      void run(() => selectNote(g.node.id)); // 单击 = 跳转阅读区（图谱驻留不切视图——设计 §3 F3）
    }
    drawRef.current();
  };

  const onPointerLeave = (): void => {
    if (gestureRef.current !== null || hoverRef.current === null) return;
    hoverRef.current = null;
    drawRef.current();
  };

  if (!hasNotes) {
    return (
      <div className="graph-view" ref={containerRef}>
        <EmptyState
          className="graph-empty"
          iconNode={<Icon name="network" size="lg" />}
          title="暂无可绘制的笔记"
          description="笔记之间建立双向链接后，这里会显示关系图谱"
        />
      </div>
    );
  }

  return (
    <div className="graph-view" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="graph-canvas"
        role="img"
        aria-label={`知识图谱：${model.nodes.length} 个节点，${model.edges.length} 条连接`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
      />
      <span className="graph-count">
        共 {model.nodes.length} 篇 · {model.edges.length} 连接
      </span>
    </div>
  );
}