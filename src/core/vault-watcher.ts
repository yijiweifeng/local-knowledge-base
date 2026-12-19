/**
 * 知识库目录监听器：监视 notes/ 目录的外部变更（MCP / 其他进程写入等），
 * 防抖合并后回调通知，使 UI 无需重启即可实时刷新。
 * 纯 Node 实现（fs.watch），落在 core 层可单测；由主进程负责转发到渲染层。
 */
import { watch, type FSWatcher } from 'node:fs';
import { VaultService } from './vault';

export interface VaultWatcherOptions {
  /** 防抖窗口（毫秒）：窗口内多次文件事件合并为一次通知。默认 300 */
  debounceMs?: number;
}

export interface VaultChangeInfo {
  /** 本次窗口内发生变更的笔记文件名集合（仅 .md） */
  files: string[];
}

export class VaultWatcher {
  private watcher: FSWatcher | null = null;
  /** 回收站目录监听器（软删除/还原实时反映到 UI） */
  private trashWatcher: FSWatcher | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly pending = new Set<string>();

  constructor(
    private readonly vault: VaultService,
    private readonly onChange: (info: VaultChangeInfo) => void,
    private readonly options: VaultWatcherOptions = {}
  ) {}

  /** 开始监听（重复调用先停旧的）；目录不可用时静默降级为不监听 */
  start(): void {
    this.stop();
    try {
      this.watcher = watch(this.vault.notesDir(), { persistent: false }, (_event, filename) => {
        this.schedule(typeof filename === 'string' ? filename : null);
      });
      // 目录被临时移除等错误不打扰用户；下次 start()/rewatch 会重建
      this.watcher.on('error', () => {
        /* noop */
      });
    } catch {
      this.watcher = null;
    }
    // 回收站目录同步监听（MCP 软删除/还原经 .trash/ 变更实时反映）
    try {
      this.trashWatcher = watch(this.vault.trashDir(), { persistent: false }, (_event, filename) => {
        this.schedule(typeof filename === 'string' ? filename : null);
      });
      this.trashWatcher.on('error', () => {
        /* noop */
      });
    } catch {
      this.trashWatcher = null;
    }
  }

  /** 知识库根目录切换后重新挂载（调用方先重建 services 再调用） */
  rewatch(): void {
    this.start();
  }

  private schedule(filename: string | null): void {
    // 原子写中间态（*.tmp）与非笔记文件不触发通知
    if (!filename || !filename.endsWith('.md') || filename.endsWith('.tmp')) return;
    this.pending.add(filename);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const files = [...this.pending];
      this.pending.clear();
      if (files.length > 0) this.onChange({ files });
    }, this.options.debounceMs ?? 300);
    // 不阻塞进程退出
    this.timer.unref?.();
  }

  /** 停止监听并清空待通知状态 */
  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pending.clear();
    this.watcher?.close();
    this.watcher = null;
    this.trashWatcher?.close();
    this.trashWatcher = null;
  }
}