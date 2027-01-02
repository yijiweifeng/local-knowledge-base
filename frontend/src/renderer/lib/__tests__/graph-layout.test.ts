/**
 * graph-layout 纯函数层测试（expert-team-25 it1 v0.31.0——design §6 测试设计七例保护面）。
 * 确定性红线：布局零随机数——同输入两次布局逐坐标相等（例「确定性」守护）。
 * 数据构造走 shared/wiki-links buildLinkGraph 真链路（歧义标题不建链纪律继承验证）。
 */
import { describe, expect, it } from 'vitest';
import type { Note } from '../../../shared/types';
import { buildLinkGraph } from '../../../shared/wiki-links';
import { buildGraphModel, hitTest, layoutGraph, neighborIds, nodeRadius, type GraphNode, type GraphModel } from '../graph-layout';

function makeNote(id: string, title: string, body = ''): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '2026-12-29T00:00:00.000Z', updatedAt: '2026-12-29T00:00:00.000Z' },
    body,
    relativePath: ''
  };
}

function modelOf(notes: Note[]): GraphModel {
  return buildGraphModel(notes, buildLinkGraph(notes));
}

function dist(a: GraphNode, b: GraphNode): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const OPTS = { width: 800, height: 600 };

describe('buildGraphModel（design §2 边语义）', () => {
  it('无向去重：a→b 两次与 b→a 一次合并为一条边；度数两端各计一', () => {
    const notes = [makeNote('a', 'A', '[[B]] 与 [[B]] 再次'), makeNote('b', 'B', '[[A]] 回链')];
    const model = modelOf(notes);
    expect(model.edges).toHaveLength(1);
    const nodeA = model.nodes.find((n) => n.id === 'a')!;
    const nodeB = model.nodes.find((n) => n.id === 'b')!;
    expect(nodeA.degree).toBe(1);
    expect(nodeB.degree).toBe(1);
  });

  it('自环排除：a→a 不建边（图谱边语义与 LinkPanel 入/出链忠实口径差异——design §2 登记）', () => {
    const notes = [makeNote('a', 'A', '[[A]] 自引')];
    const model = modelOf(notes);
    expect(model.edges).toHaveLength(0);
    expect(model.nodes[0].degree).toBe(0);
  });

  it('重名歧义标题不建链：titleToId 缺键纪律继承（wiki-links 既有语义零重复实现）', () => {
    const notes = [makeNote('a', 'A', '[[ dup ]]'), makeNote('b', 'dup'), makeNote('c', 'dup')];
    const model = modelOf(notes);
    expect(model.edges).toHaveLength(0);
    expect(model.nodes).toHaveLength(3); // 歧义节点仍在集（孤立点保留）
  });

  it('零度孤立点保留节点集 + 解析成功链接建边', () => {
    const notes = [makeNote('a', 'A', '[[B]]'), makeNote('b', 'B'), makeNote('lonely', '孤儿笔记')];
    const model = modelOf(notes);
    expect(model.nodes).toHaveLength(3);
    expect(model.edges).toHaveLength(1);
    expect(model.nodes.find((n) => n.id === 'lonely')!.degree).toBe(0);
  });
});

describe('layoutGraph（design §2 确定性 + 收敛性）', () => {
  it('确定性：同输入两次布局逐坐标相等（零随机数红线）', () => {
    const notesA = [makeNote('a', 'A', '[[B]] [[C]]'), makeNote('b', 'B', '[[A]]'), makeNote('c', 'C', '[[A]] [[B]]'), makeNote('d', 'D')];
    const notesB = [makeNote('a', 'A', '[[B]] [[C]]'), makeNote('b', 'B', '[[A]]'), makeNote('c', 'C', '[[A]] [[B]]'), makeNote('d', 'D')];
    const m1 = modelOf(notesA);
    const m2 = modelOf(notesB);
    layoutGraph(m1, OPTS);
    layoutGraph(m2, OPTS);
    for (let i = 0; i < m1.nodes.length; i++) {
      expect(m1.nodes[i].x).toBe(m2.nodes[i].x);
      expect(m1.nodes[i].y).toBe(m2.nodes[i].y);
    }
  });

  it('零 NaN：全节点坐标有限（斥力/弹簧/向心合力不爆炸）', () => {
    const notes = [makeNote('a', 'A', '[[B]] [[C]] [[D]]'), makeNote('b', 'B', '[[A]] [[C]]'), makeNote('c', 'C', '[[A]]'), makeNote('d', 'D', '[[A]] [[B]]')];
    const model = modelOf(notes);
    layoutGraph(model, OPTS);
    for (const node of model.nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(OPTS.width);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeLessThanOrEqual(OPTS.height);
    }
  });

  it('弹簧收敛：相连对距离收缩至初始环形弦长之下（胡克项生效）', () => {
    // 3 节点环形初始弦长 = 2R·sin(60°) ≈ 363.7（R = min(800,600)·0.35 = 210）
    const notes = [makeNote('a', 'A', '[[B]]'), makeNote('b', 'B', '[[A]] [[C]]'), makeNote('c', 'C', '[[B]]')];
    const model = modelOf(notes);
    layoutGraph(model, OPTS);
    const a = model.nodes.find((n) => n.id === 'a')!;
    const b = model.nodes.find((n) => n.id === 'b')!;
    const c = model.nodes.find((n) => n.id === 'c')!;
    expect(dist(a, b)).toBeLessThan(300);
    expect(dist(b, c)).toBeLessThan(300);
  });

  it('斥力非退化：三角形三点两两不重合（>5px——网格斥力下限语义）', () => {
    const notes = [makeNote('a', 'A', '[[B]] [[C]]'), makeNote('b', 'B', '[[A]] [[C]]'), makeNote('c', 'C', '[[A]] [[B]]')];
    const model = modelOf(notes);
    layoutGraph(model, OPTS);
    const [a, b, c] = model.nodes;
    expect(dist(a, b)).toBeGreaterThan(5);
    expect(dist(b, c)).toBeGreaterThan(5);
    expect(dist(a, c)).toBeGreaterThan(5);
  });

  it('退化面：n=0 零触不抛 / n=1 居中 / 零边环形 clamp 进留白', () => {
    expect(() => layoutGraph({ nodes: [], edges: [] }, OPTS)).not.toThrow();
    const single = modelOf([makeNote('only', '单篇')]);
    layoutGraph(single, OPTS);
    expect(single.nodes[0].x).toBe(OPTS.width / 2);
    expect(single.nodes[0].y).toBe(OPTS.height / 2);
    const ring = modelOf([makeNote('a', 'A'), makeNote('b', 'B'), makeNote('c', 'C'), makeNote('d', 'D')]);
    layoutGraph(ring, OPTS);
    for (const node of ring.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(24);
      expect(node.x).toBeLessThanOrEqual(OPTS.width - 24);
    }
  });
});

describe('hitTest / neighborIds / nodeRadius（design §3 交互判定输入）', () => {
  function node(id: string, x: number, y: number, degree = 0): GraphNode {
    return { id, title: id, type: 'note', degree, x, y };
  }

  it('hitTest：半径内命中（nodeRadius+3 容差）/ 半径外 null / 多命中取最近', () => {
    const nodes = [node('a', 100, 100), node('b', 104, 100)];
    expect(hitTest(nodes, 101, 100)?.id).toBe('a'); // 距 a 1px < 距 b 3px——最近者胜
    expect(hitTest(nodes, 300, 300)).toBeNull();
    expect(hitTest([], 0, 0)).toBeNull();
  });

  it('neighborIds：双向合并去自环', () => {
    const edges = [
      { source: 'a', target: 'b' },
      { source: 'c', target: 'b' }
    ];
    expect([...neighborIds(edges, 'b')].sort()).toEqual(['a', 'c']);
    expect(neighborIds(edges, 'a')).toEqual(new Set(['b']));
    expect(neighborIds(edges, 'zzz').size).toBe(0);
  });

  it('nodeRadius：deg0 = 4 下限 / 高度数 clamp 10 上限 / 单调不减', () => {
    expect(nodeRadius(0)).toBe(4);
    expect(nodeRadius(100)).toBe(10);
    expect(nodeRadius(1)).toBeGreaterThanOrEqual(nodeRadius(0));
    expect(nodeRadius(9)).toBeGreaterThanOrEqual(nodeRadius(1));
  });
});