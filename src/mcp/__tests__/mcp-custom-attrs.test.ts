/**
 * C83 MCP 只读输出自定义属性 — 测试先写（v0.17.0 批 1；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯）：spec.md §9 C83-④「MCP get_note/list_notes 只读输出必须含自定义属性」；
 * spec.md §2 批 1 表 C83 行（MCP 双端同源纪律——读写工具零新增，输出面只增）。
 * 手法惯例：mcp-tools.test.ts 同款（createTestEnv 真实临时知识库 + registerReadTools 直调 handler）。
 *
 * 契约（system-design §3.7 锁定）：
 * - get_note（tools-read.ts:122-148 textResult 显式字段清单）追加
 *   `customAttributes?: Record<string, CustomAttrValue>`——仅非空时携带（只增可选字段，
 *   缺省零回归——RestorePreview badCount 可选字段先例同构纪律）；
 * - list_notes / list_trash 共用 toSummary（:64）追加同键（非空携带）；
 * - 工具数零变化（14 → 批 3 才 17，Spec §5）；写工具零改动。
 * - 既有 mcp-tools.test.ts 契约断言同步更新属 Phase 3 施工域（严禁修改既有测试纪律——
 *   本文件以新文件形态覆盖同断言面，不触碰受保护基线）。
 *
 * 红绿预期：customAttributes 携带类用例红相位预期红（现库输出面无该键；种子文件自定义键
 * 现被 codec 宽读前丢弃——C83 落地后宽读保留 + 输出面携带）。工具数断言当前即绿（守护）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { registerReadTools, type ToolResult } from '../tools-read';
import { registerWriteTools } from '../tools-write';
import type { ToolContext, ToolDef } from '../server';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';

let env: TestEnv;
let tools: Map<string, ToolDef>;

/** 工具结果解析（mcp-tools.test.ts 同款口径：isError 必无 + JSON 文本） */
function parseResult(result: ToolResult): Record<string, unknown> {
  expect(result.isError, '只读输出不应为 isError（属性输出面属正常载荷）').toBeUndefined();
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const def = tools.get(name);
  if (!def) throw new Error(`工具未注册: ${name}`);
  return def.handler(args);
}

/**
 * 种子笔记：直写 .md 落盘（绕开写路径——C83 输出面测试不依赖写入链路落地；
 * front-matter 含自定义键 status/priority——C83 键名规则内合法键，宽读后应保留）。
 */
async function seedNote(withAttrs: boolean): Promise<string> {
  const id = randomUUID();
  const attrLines = withAttrs ? ['status: reading', 'priority: 2'] : [];
  const raw = [
    '---',
    `id: "${id}"`,
    'type: note',
    `title: "属性种子${withAttrs ? '（含属性）' : '（无属性）'}"`,
    'tags: []',
    ...attrLines,
    'createdAt: "2026-01-01T00:00:00.000Z"',
    'updatedAt: "2026-01-02T00:00:00.000Z"',
    '---',
    '',
    '种子正文',
    ''
  ].join('\n');
  await writeFile(join(env.root, 'notes', `${id}.md`), raw, 'utf8');
  return id;
}

beforeEach(async () => {
  env = await createTestEnv();
  const ctx: ToolContext = {
    vault: env.vault,
    notes: env.notes,
    search: env.search,
    tags: env.tags,
    tagGovernance: env.tagGovernance,
    syncReader: env.syncStore
  };
  // 读写工具全量注册（server.ts:96-102 装配同源——工具数 14 断言含写工具面）
  tools = new Map([...registerReadTools(ctx), ...registerWriteTools(ctx)].map((d) => [d.name, d]));
});

afterEach(async () => {
  await env.cleanup();
});

describe('C83 MCP get_note/list_notes 自定义属性只读输出（EARS C83-④；system-design §3.7）', () => {
  it('get_note：含自定义属性的笔记输出 customAttributes 键值齐全（status 字符串/priority 数字——标量保真）', async () => {
    const id = await seedNote(true);
    const data = parseResult(await call('get_note', { id }));
    expect(data['customAttributes'], 'get_note 输出应含 customAttributes 自定义属性面（EARS C83-④：MCP 只读输出必须含自定义属性——§3.7 键名钉死）').toBeDefined();
    expect(data['customAttributes'], 'customAttributes 键值应齐全（status 字符串 + priority 数字——YAML 原生标量语义，宽读保真）')
      .toEqual({ status: 'reading', priority: 2 });
    // 既有输出面零回归（受保护行为同构抽查；body 含尾随换行形态——toContain 口径）
    expect(data['title'], '既有 title 字段应零回归').toContain('属性种子');
    expect(String(data['body']), '既有 body 字段应零回归').toContain('种子正文');
  });

  it('get_note：无自定义属性的笔记 customAttributes 缺省不带（「仅非空时携带」——只增可选字段纪律，JSON 序列化省略键）', async () => {
    const id = await seedNote(false);
    const data = parseResult(await call('get_note', { id }));
    // 前置自证：get_note 正常返回既有输出面（防「整个输出面缺失」形态下的空洞绿）
    expect(data['title'], '前置：无属性种子笔记应正常返回 title（既有输出面在位）').toContain('属性种子');
    expect(String(data['body']), '前置：无属性种子笔记应正常返回 body（含尾随换行形态——toContain 口径）').toContain('种子正文');
    expect(data['customAttributes'], '无属性笔记 customAttributes 应缺省（undefined——仅非空时携带；空对象 {} 亦属零回归面但非锁定口径）')
      .toBeUndefined();
  });

  it('list_notes：摘要非空携带 customAttributes，无属性摘要缺省不带（toSummary 同键——list_trash 顺带一致）', async () => {
    const withId = await seedNote(true);
    const withoutId = await seedNote(false);
    const data = parseResult(await call('list_notes', {}));
    const notes = data['notes'] as Array<Record<string, unknown>>;
    const withAttrs = notes.find((n) => n['id'] === withId);
    const withoutAttrs = notes.find((n) => n['id'] === withoutId);
    expect(withAttrs, 'list_notes 应枚举到种子笔记（直写落盘经 listAll 枚举）').toBeDefined();
    expect(withoutAttrs, 'list_notes 应枚举到无属性种子笔记').toBeDefined();
    expect(withAttrs!['customAttributes'], '有属性摘要应携带 customAttributes 键值').toEqual({ status: 'reading', priority: 2 });
    expect(withoutAttrs!['customAttributes'], '无属性摘要应缺省不带（仅非空时携带——toSummary 省略纪律同 url/summary 先例）')
      .toBeUndefined();
  });

  it('既有 18 工具注册面零回归（C83 输出面只增——工具数与名单不受累；批 3 C94 14→17 + 批 4 C105 17→18 受控同步）', () => {
    expect(tools.size, '批 1 C83 为输出面增量——MCP 工具数应保持 14（spec §5：批 3 才 14→17）；批 3 C94 特性本体 14→17（spec L120「工具数：14 → 17（批 3）」）；批 4 C105 特性本体 17→18（spec L120「→ 18（批 4）」——iter-4 任务书预登记双钉面实测第三钉，QA 碰撞表补登记候选）——iter-1 受控点③受控同步，mcp-tools 先例族同纪律').toBe(18);
  });
});