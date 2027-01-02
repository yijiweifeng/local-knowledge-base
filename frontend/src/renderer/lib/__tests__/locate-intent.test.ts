/**
 * C38 定位意图状态机单测（50 迭代计划批次 1 T06，设计 1.9 口径钉死）：
 * createLocateIntent（trim 空 → null / 非空 → 对象）、reduceLocateIntent 时机
 * （consume 保留；switchNote/newSearch/degrade 清除；null 安全）。
 * openNoteAndLocate 守卫拦截路径为 store 层行为——隔离手工覆盖，纯函数层钉死语义（设计测试策略）。
 */
import { describe, it, expect } from 'vitest';
import { createLocateIntent, reduceLocateIntent, type LocateEvent } from '../locate-intent';

describe('createLocateIntent', () => {
  it('trim 后空 → null（空查询不产生定位意图）', () => {
    expect(createLocateIntent('')).toBeNull();
    expect(createLocateIntent('   ')).toBeNull();
    expect(createLocateIntent('\t\n')).toBeNull();
  });

  it('非空 → 对象（query 为 trim 后值）', () => {
    expect(createLocateIntent('报销')).toEqual({ query: '报销' });
    expect(createLocateIntent('  报销流程  ')).toEqual({ query: '报销流程' });
  });
});

describe('reduceLocateIntent（OQ9 时机语义单一来源）', () => {
  const intent = { query: '报销' };

  it('consume → 保留（高亮持续至切换笔记或发起新搜索，无定时器淡出）', () => {
    expect(reduceLocateIntent(intent, 'consume')).toBe(intent); // 同引用保留
  });

  it('switchNote / newSearch / degrade → 清除', () => {
    expect(reduceLocateIntent(intent, 'switchNote')).toBeNull();
    expect(reduceLocateIntent(intent, 'newSearch')).toBeNull();
    expect(reduceLocateIntent(intent, 'degrade')).toBeNull();
  });

  it('null 输入任何事件 → null（null 安全）', () => {
    const events: LocateEvent[] = ['consume', 'switchNote', 'newSearch', 'degrade'];
    for (const event of events) {
      expect(reduceLocateIntent(null, event)).toBeNull();
    }
  });

  it('四事件枚举完备（判定序穷举口径防回归）', () => {
    // 逐事件核对归约结果与 OQ9 语义一一对应
    expect(reduceLocateIntent(intent, 'consume')).not.toBeNull();
    for (const event of ['switchNote', 'newSearch', 'degrade'] as const) {
      expect(reduceLocateIntent(intent, event)).toBeNull();
    }
  });
});