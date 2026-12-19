/**
 * 思源客户端单元测试（设计 1.13 / 1.16）：对假思源服务器走真实 HTTP
 * （只监听 127.0.0.1），覆盖「测试连接」六种结果分类、失败归类、只读语义、
 * 时区探测退回、SQL 截断语义与新建笔记本校验。
 */
import { describe, expect, it } from 'vitest';
import { ValidationError } from '../../safe-fs';
import {
  SiyuanClient,
  SiyuanError,
  compareVersions,
  isReadonlyError,
  sha256Hex,
  siyuanEndpointFp,
  siyuanTestedFp
} from '../siyuan-client';
import { FakeSiyuanServer } from './fake-siyuan-server';

function makeClient(
  server: FakeSiyuanServer,
  opts: { token?: string; probeTimeoutMs?: number } = {}
): SiyuanClient {
  return new SiyuanClient({
    baseUrl: server.baseUrl,
    tokenProvider: () => opts.token ?? 'fake-token',
    ...(opts.probeTimeoutMs !== undefined ? { probeTimeoutMs: opts.probeTimeoutMs } : {})
  });
}

describe('SiyuanClient 连接探测（设计 1.13 六种结果）', () => {
  it('成功：版本号、笔记本数、时区偏移都正确', async () => {
    const server = new FakeSiyuanServer({
      notebooks: [
        { id: '20210808180117-aaaaaaa', name: '笔记本 A', closed: false, encrypted: false, unlocked: true },
        { id: '20210808180118-bbbbbbb', name: '笔记本 B', closed: false, encrypted: false, unlocked: true }
      ],
      timezoneOffsetMinutes: 480
    });
    await server.start();
    try {
      const caps = await makeClient(server).probeCapabilities();
      expect(caps.ok).toBe(true);
      expect(caps.kind).toBe('success');
      expect(caps.version).toBe('3.9.0');
      expect(caps.notebooks).toHaveLength(2);
      expect(caps.readonly).toBe(false);
      expect(caps.timezoneOffsetMinutes).toBe(480);
      expect(caps.timezoneProbeFailed).toBe(false);

      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(true);
      expect(result.message).toBe('已连接 · 思源 3.9.0 · 2 个笔记本');
      expect(result.version).toBe('3.9.0');
      expect(result.notebookCount).toBe(2);
      expect(result.readonly).toBe(false);
    } finally {
      await server.stop();
    }
  });

  it('Token 无效：笔记本接口返回 401', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const caps = await makeClient(server, { token: 'wrong-token' }).probeCapabilities();
      expect(caps.kind).toBe('token-invalid');
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(false);
      expect(result.message).toBe('Token 无效：请核对思源「设置 → 关于」中的 API token 后重新填写。');
    } finally {
      await server.stop();
    }
  });

  it('限流：笔记本接口返回 429', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.addFault({ path: '/api/notebook/lsNotebooks', action: { type: 'status', status: 429 } });
      const caps = await makeClient(server).probeCapabilities();
      expect(caps.kind).toBe('rate-limited');
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(false);
      expect(result.message).toBe('认证失败次数过多：思源暂时拒绝了连接，请稍后再试。');
    } finally {
      await server.stop();
    }
  });

  it('超时：版本接口响应过慢（全程时限由 probeTimeoutMs 决定）', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.addFault({ path: '/api/system/version', action: { type: 'delay', ms: 800 } });
      const started = Date.now();
      const caps = await makeClient(server, { probeTimeoutMs: 150 }).probeCapabilities();
      expect(Date.now() - started).toBeLessThan(2000);
      expect(caps.kind).toBe('timeout');
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.message).toBe('无法连接思源：请检查地址与端口是否正确、思源是否已启动。');
    } finally {
      await server.stop();
    }
  });

  it('无法连接：端口没有监听', async () => {
    const tmp = new FakeSiyuanServer({});
    await tmp.start();
    const deadUrl = tmp.baseUrl;
    await tmp.stop();
    const client = new SiyuanClient({ baseUrl: deadUrl, tokenProvider: () => 'fake-token' });
    const caps = await client.probeCapabilities();
    expect(caps.kind).toBe('unreachable');
    const result = SiyuanClient.buildConnectionResult(caps);
    expect(result.message).toBe('无法连接思源：请检查地址与端口是否正确、思源是否已启动。');
  });

  it('版本过低：假思源报 3.8.2', async () => {
    const old = new FakeSiyuanServer({ version: '3.8.2' });
    await old.start();
    try {
      const caps = await makeClient(old).probeCapabilities();
      expect(caps.kind).toBe('version-too-low');
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(false);
      expect(result.message).toContain('当前 3.8.2');
      expect(result.message).toContain('v3.9.0');
    } finally {
      await old.stop();
    }
  });

  it('只读实例：SQL 探测被只读签名拒绝 → readonly', async () => {
    const ro = new FakeSiyuanServer({ readonly: true });
    await ro.start();
    try {
      const caps = await makeClient(ro).probeCapabilities();
      expect(caps.kind).toBe('readonly');
      expect(caps.readonly).toBe(true);
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(false);
      expect(result.readonly).toBe(true);
      expect(result.message).toBe('已连接，但该实例为只读模式：无法推送，也无法拉取。请关闭思源的只读模式后再试。');
    } finally {
      await ro.stop();
    }
  });

  it('SQL 不可用：查询接口返回 code!=0（非只读签名）', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.addFault({ path: '/api/query/sql', action: { type: 'apiError', code: -1, msg: 'publish mode' } });
      const caps = await makeClient(server).probeCapabilities();
      expect(caps.kind).toBe('sql-unavailable');
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(false);
      expect(result.message).toContain('缺少同步所需的接口');
    } finally {
      await server.stop();
    }
  });

  it('flush 只读签名同样归为 readonly', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      // SQL 探测正常（第 1 个查询请求），flushTransaction 返回只读信封（第 2 个故障位）
      server.addFault({
        path: '/api/sqlite/flushTransaction',
        action: { type: 'apiError', code: -1, msg: '只读模式下不支持该操作' }
      });
      const caps = await makeClient(server).probeCapabilities();
      expect(caps.kind).toBe('readonly');
      expect(caps.readonly).toBe(true);
    } finally {
      await server.stop();
    }
  });

  it('时区探测失败不影响整体结论：退回本机时区并附说明', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      // 第 4 步 SQL 正常（查询请求第 1 次），第 6 步时区 SQL 出错（第 2 次）
      server.addFault({ path: '/api/query/sql', callIndex: 2, action: { type: 'apiError', code: 1, msg: 'boom' } });
      const caps = await makeClient(server).probeCapabilities();
      expect(caps.ok).toBe(true);
      expect(caps.kind).toBe('success');
      expect(caps.timezoneProbeFailed).toBe(true);
      expect(caps.timezoneOffsetMinutes).toBeNull();
      const result = SiyuanClient.buildConnectionResult(caps);
      expect(result.ok).toBe(true);
      expect(result.timezoneNote).toBeTruthy();
    } finally {
      await server.stop();
    }
  });

  it('取消信号：探测抛 aborted 错误（调用方按取消处理）', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const controller = new AbortController();
      controller.abort();
      const err = await makeClient(server).probeCapabilities(controller.signal).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SiyuanError);
      expect((err as SiyuanError).kind).toBe('aborted');
    } finally {
      await server.stop();
    }
  });
});

describe('SiyuanClient SQL 与截断语义', () => {
  it('无 LIMIT 语句：按 64 行截断且 truncated=true', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.setQueryRows(/FROM big_table/, Array.from({ length: 100 }, (_, i) => ({ id: i })));
      const result = await makeClient(server).sql('SELECT id FROM big_table');
      expect(result.rows).toHaveLength(64);
      expect(result.truncated).toBe(true);
      expect(result.limit).toBe(64);
    } finally {
      await server.stop();
    }
  });

  it('自带 LIMIT 语句：不截断（limit=0、truncated=false）', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.setQueryRows(/FROM limited_table/, Array.from({ length: 100 }, (_, i) => ({ id: i })));
      const result = await makeClient(server).sql('SELECT id FROM limited_table LIMIT 100');
      expect(result.rows).toHaveLength(100);
      expect(result.truncated).toBe(false);
      expect(result.limit).toBe(0);
    } finally {
      await server.stop();
    }
  });

  it('请求超时：短超时 + 慢响应 → SiyuanError timeout', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      server.addFault({ path: '/api/notebook/lsNotebooks', action: { type: 'delay', ms: 500 } });
      const err = await makeClient(server).lsNotebooks({ timeoutMs: 60 }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SiyuanError);
      expect((err as SiyuanError).kind).toBe('timeout');
    } finally {
      await server.stop();
    }
  });

  it('空 Token：不带 Authorization 头的请求按 401 处理', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const err = await makeClient(server, { token: '' }).lsNotebooks().catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SiyuanError);
      expect((err as SiyuanError).kind).toBe('auth');
    } finally {
      await server.stop();
    }
  });

  it('非法地址：构造客户端即抛中文校验错误', () => {
    expect(() => new SiyuanClient({ baseUrl: 'nas.local:6806', tokenProvider: () => 't' })).toThrow(ValidationError);
    expect(() => new SiyuanClient({ baseUrl: '', tokenProvider: () => 't' })).toThrow(ValidationError);
  });
});

describe('SiyuanClient 新建笔记本校验（设计 1.2 / P0-07）', () => {
  it('正常创建：笔记本进入假思源列表', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const created = await makeClient(server).createNotebook('  专用笔记本  ');
      expect(created.name).toBe('专用笔记本');
      expect(server.getNotebooks().some((nb) => nb.name === '专用笔记本')).toBe(true);
    } finally {
      await server.stop();
    }
  });

  it('空名称：中文校验错误，不发请求', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const err = await makeClient(server).createNotebook('   ').catch((e: unknown) => e);
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as Error).message).toContain('不能为空');
      expect(server.getNotebooks()).toHaveLength(0);
    } finally {
      await server.stop();
    }
  });

  it('名称过长（513 码点）：中文校验错误，不发请求', async () => {
    const server = new FakeSiyuanServer();
    await server.start();
    try {
      const err = await makeClient(server).createNotebook('字'.repeat(513)).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as Error).message).toContain('512');
      expect(server.getNotebooks()).toHaveLength(0);
    } finally {
      await server.stop();
    }
  });

  it('只读实例：返回中文原因', async () => {
    const ro = new FakeSiyuanServer({ readonly: true });
    await ro.start();
    try {
      const err = await makeClient(ro).createNotebook('专用笔记本').catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SiyuanError);
      expect((err as Error).message).toContain('只读');
    } finally {
      await ro.stop();
    }
  });
});

describe('纯函数工具', () => {
  it('compareVersions：按数值段比较', () => {
    expect(compareVersions('3.9.0', '3.9.0')).toBe(0);
    expect(compareVersions('3.8.2', '3.9.0')).toBeLessThan(0);
    expect(compareVersions('3.10.0', '3.9.0')).toBeGreaterThan(0);
    expect(compareVersions('3.9', '3.9.0')).toBe(0);
  });

  it('isReadonlyError：只认 code -1 + 只读提示', () => {
    expect(
      isReadonlyError(new SiyuanError({ kind: 'api', message: 'x', apiCode: -1, apiMsg: '只读模式下不支持该操作' }))
    ).toBe(true);
    expect(
      isReadonlyError(new SiyuanError({ kind: 'api', message: 'x', apiCode: 1, apiMsg: '只读模式下不支持该操作' }))
    ).toBe(false);
    expect(isReadonlyError(new SiyuanError({ kind: 'api', message: 'x', apiCode: -1, apiMsg: 'boom' }))).toBe(false);
    expect(isReadonlyError(new Error('只读模式下不支持该操作'))).toBe(false);
  });

  it('指纹：地址或 Token 变化即变化，末尾斜杠不影响', () => {
    const fp = siyuanTestedFp('http://nas:6806', 'tok');
    expect(fp).toBe(siyuanTestedFp('http://nas:6806/', 'tok'));
    expect(fp).not.toBe(siyuanTestedFp('http://nas:6807', 'tok'));
    expect(fp).not.toBe(siyuanTestedFp('http://nas:6806', 'tok2'));
    expect(siyuanEndpointFp('http://nas:6806')).toBe(sha256Hex('http://nas:6806'));
    // 地址指纹不含 Token：Token 不同不影响 endpointFp
    expect(siyuanEndpointFp('http://nas:6806')).toBe(siyuanEndpointFp('http://nas:6806'));
  });
});