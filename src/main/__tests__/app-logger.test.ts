/**
 * CR-05 主进程日志模块单测（expert-team-27 it3 v0.39.0）：轮转纯函数（needsRotation/
 * rotationPlan 零 IO 断言）+ createAppLogger 真目录回环（config-store.test mkdtempSync
 * 先例——真实临时目录，小阈值注入驱动轮转链）。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  LOG_DIR_NAME,
  LOG_FILE_NAME,
  LOG_KEEP_GENERATIONS,
  LOG_MAX_BYTES,
  createAppLogger,
  needsRotation,
  rotationPlan
} from '../app-logger';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kb-app-logger-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('needsRotation 纯函数（大小阈值判定）', () => {
  it('阈值常量登记（决策 #4：1MB 阈值 + 4 代轮转件 = 5 文件封顶）', () => {
    expect(LOG_MAX_BYTES).toBe(1024 * 1024);
    expect(LOG_KEEP_GENERATIONS).toBe(4);
    expect(LOG_FILE_NAME).toBe('app.log');
    expect(LOG_DIR_NAME).toBe('logs');
  });

  it('低于阈值不轮转 / 达到阈值轮转（>= 边界含等）', () => {
    expect(needsRotation(0)).toBe(false);
    expect(needsRotation(1024)).toBe(false);
    expect(needsRotation(1024 * 1024 - 1)).toBe(false);
    expect(needsRotation(1024 * 1024)).toBe(true);
    expect(needsRotation(2 * 1024 * 1024)).toBe(true);
    // 注入小阈值（回环测试口径）
    expect(needsRotation(99, 100)).toBe(false);
    expect(needsRotation(100, 100)).toBe(true);
  });
});

describe('rotationPlan 纯函数（旧→新改名序列防碰撞）', () => {
  it('默认 4 代序列：最老代先让位（.3→.4, .2→.3, .1→.2, 当前→.1）', () => {
    expect(rotationPlan()).toEqual([
      { from: 'app.log.3', to: 'app.log.4' },
      { from: 'app.log.2', to: 'app.log.3' },
      { from: 'app.log.1', to: 'app.log.2' },
      { from: 'app.log', to: 'app.log.1' }
    ]);
  });

  it('自定义文件名/代数参数化（注入回环口径）', () => {
    expect(rotationPlan('x.log', 2)).toEqual([
      { from: 'x.log.1', to: 'x.log.2' },
      { from: 'x.log', to: 'x.log.1' }
    ]);
  });
});

describe('createAppLogger 真目录回环（best-effort 落盘 + 轮转链）', () => {
  it('首写建目录建文件：userData/logs/app.log 行格式 [ISO] [LEVEL] [scope] message', () => {
    const logger = createAppLogger(dir);
    logger.info('main', '应用启动 v0.39.0');
    const file = join(dir, LOG_DIR_NAME, LOG_FILE_NAME);
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, 'utf8');
    expect(text).toMatch(/^\[\d{4}-\d{2}-\d{2}T[\d:.]+Z\] \[INFO\] \[main\] 应用启动 v0\.39\.0\n$/);
  });

  it('error 级携 extra 堆栈续行；三级别混写全落盘', () => {
    const logger = createAppLogger(dir);
    logger.info('main', '启动');
    logger.warn('window', '子进程退出：type=GPU');
    logger.error('renderer', '渲染层错误 [window-error]: boom', 'Error: boom\n    at x');
    const text = readFileSync(join(dir, LOG_DIR_NAME, LOG_FILE_NAME), 'utf8');
    expect(text).toContain('[WARN] [window] 子进程退出：type=GPU');
    expect(text).toContain('[ERROR] [renderer] 渲染层错误 [window-error]: boom\nError: boom\n    at x\n');
  });

  it('大小轮转链：小阈值注入——超限触发轮转 + 当前文件重起 + 最老代删除封顶', () => {
    // 每行 ≈ 76 字节（ISO 24 + 级别/scope 16 + 消息 34 + 换行）——maxBytes=120 → 两行超限
    const logger = createAppLogger(dir, { maxBytes: 120, generations: 2 });
    const logDir = join(dir, LOG_DIR_NAME);
    // 首两行未超限（76/152——第二行写前判定 76 < 120 不轮转）：仅当前文件
    logger.info('main', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    logger.info('main', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');
    expect(readdirSync(logDir).sort()).toEqual(['app.log']);
    // 第三行写前判定 152 ≥ 120 → 轮转：app.log→.1，新当前文件重起
    logger.info('main', 'cccccccccccccccccccccccccccccccccc');
    expect(readdirSync(logDir).sort()).toEqual(['app.log', 'app.log.1']);
    // 第四行未超限不轮转；第五行再超限 → .1→.2 + app.log→.1（三文件）
    logger.info('main', 'ddddddddddddddddbbbbbbbbbbbbbbbbbb');
    logger.info('main', 'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee');
    expect(readdirSync(logDir).sort()).toEqual(['app.log', 'app.log.1', 'app.log.2']);
    // 封顶验证：generations=2 → 最多 3 文件；继续写最老代 .2 删除重轮（零 .3 产生）
    logger.info('main', 'ffffffffffffffffffffffffffffffffff');
    logger.info('main', 'gggggggggggggggggggggggggggggggggg');
    expect(readdirSync(logDir).sort()).toEqual(['app.log', 'app.log.1', 'app.log.2']);
    // 轮转件内容自证：改名链非空转——.1 = w5+w6 代（eeee）、.2 = w3+w4 代（cccc）
    expect(readFileSync(join(logDir, 'app.log.1'), 'utf8')).toContain('eeeeeeee');
    expect(readFileSync(join(logDir, 'app.log.2'), 'utf8')).toContain('cccccccc');
  });

  it('best-effort 纪律：userDataDir 指向文件（logs 子目录必建失败）零抛错', () => {
    // mkdirSync 对文件路径必抛——createAppLogger 内部全链 try/catch：构造与写入均不抛
    const filePath = join(dir, 'not-a-dir');
    writeFileSync(filePath, 'x');
    const logger = createAppLogger(filePath);
    expect(() => {
      logger.info('main', 'should not throw');
      logger.error('main', 'should not throw', 'stack');
    }).not.toThrow();
  });
});