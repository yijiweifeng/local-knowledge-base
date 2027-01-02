/**
 * 设置弹窗：知识库根目录 / 媒体布局 / 思源笔记同步 / MCP 配置（传输方式、端口、自启、写权限）与启停控制。
 * 变更即持久化；kbRoot 或媒体布局变更会触发主进程重建核心服务。
 * 思源段（0.6.0）：地址、Token（掩码、不回显、可清除）、测试连接、自动推送开关与保护阈值。
 * 0.19.0 批 3 C94：MCP 分区「写权限」行（ADR-006——开关变更 MCP 运行中自动重启子进程生效）。
 * 0.19.0 批 3 C95：AI 问答分区四行（启用/端点/模型/密钥——DESIGN §2.7 定稿；分区位置 =
 * MCP 服务之后；密钥 = safeStorage 专档传输面 config.json 零落盘 ADR-004；密钥永不回显
 * siyuan-token 同族三件——显示/隐藏/清除）。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SiyuanConfigPatch } from '../../shared/ipc';
import type {
  ListDensityMode,
  MediaLayout,
  McpConfig,
  McpStatus,
  McpTransport,
  ReadingFontSize,
  ReadingLineWidth,
  SiyuanConnectionResult,
  StorageReport,
  ThemeMode
} from '../../shared/types';
import { kb } from '../api/kb';
import { refreshNotes, openBackupDialog, run, store, useApp } from '../state/store';
import { formatLocalDateTime } from '../lib/backup-status';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——孤儿媒体清理/清空回收站确认模态化）
import { openConfirm } from '../lib/confirm-dialog';
// 关于对话框入口（expert-team-27 it2 v0.38.0 CR-04——「关于」分区按钮 → AboutDialog 信号源）
import { openAboutDialog } from '../lib/about-dialog';
import type { BackupScheduleConfig } from '../../shared/types';
import { formatBytes, formatMediaDetailLine } from '../lib/storage-detail';
import { BUILTIN_TEMPLATES } from '../lib/templates';
import { SETTINGS_ROWS, filterSettingsRows, sectionMatchKey } from '../lib/settings-search';
import { errorTitle, showErrorNotice } from '../lib/error-map';
import { DialogShell } from './DialogShell';

/** 孤儿媒体清单在设置页内最多展示的条数（超出时提示总数，避免长列表撑爆弹窗） */
const ORPHAN_PREVIEW_LIMIT = 50;

export function SettingsDialog(): JSX.Element {
  const open = useApp((s) => s.settingsOpen);
  const config = useApp((s) => s.config);
  const mcpStatus = useApp((s) => s.mcpStatus);
  /** 最近备份时间（0.14.0 批次 3 C58）：prefs lastBackupAt 切片——refreshNotes prefsGet 搭车
   *  （备份终态 BackupDialog refreshNotes 调用即刷——P1 同会话即时；watcher 防抖联动沿用既有） */
  const lastBackupAt = useApp((s) => s.lastBackupAt);
  const [portText, setPortText] = useState('');
  const [busy, setBusy] = useState(false);
  const [storageReport, setStorageReport] = useState<StorageReport | null>(null);
  // ---- 思源同步段 ----
  const [urlText, setUrlText] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [tokenText, setTokenText] = useState(''); // 永不预填真实 Token（渲染层拿不到）
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connResult, setConnResult] = useState<SiyuanConnectionResult | null>(null);
  const [largeUpdateText, setLargeUpdateText] = useState('');
  const [largeCreateText, setLargeCreateText] = useState('');
  const [batchDeleteCountText, setBatchDeleteCountText] = useState('');
  const [batchDeleteRatioText, setBatchDeleteRatioText] = useState('');
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  // ---- 默认模板段（0.16.0 批次 5 T06 C80，设计 D6⑤）：自定义模板名列表（对话框打开拉取
  // template:list——TemplateDialog 先例；watcher 实时联动列 P1 观察不承诺）----
  const [customTemplateNames, setCustomTemplateNames] = useState<string[]>([]);
  // ---- 定时备份段（0.17.0 批次 1 C91，DESIGN §2）：保留代文本态 + 三行近场错误态
  //  （urlError/thresholdError 同族——保存期校验拒绝近场披露 + 值回落，不写半态）----
  const [retentionText, setRetentionText] = useState('');
  const [retentionError, setRetentionError] = useState<string | null>(null);
  const [backupDirError, setBackupDirError] = useState<string | null>(null);
  const [backupEnableError, setBackupEnableError] = useState<string | null>(null);
  // ---- AI 问答段（0.19.0 批 3 C95，DESIGN §2.7）：端点/模型文本态 + 密钥脱敏三件
  //  （siyuan-token 同族——密钥永不回填：渲染层仅收 hasKey 布尔面，真实密钥永不出
  //  主进程 ADR-004；提交 = applyPatch 通道状态栏披露零近场错误态）----
  const [aiBaseUrlText, setAiBaseUrlText] = useState('');
  const [aiModelText, setAiModelText] = useState('');
  const [aiKeyText, setAiKeyText] = useState(''); // 永不预填真实密钥（渲染层拿不到——仅 hasKey 布尔面）
  const [showAiKey, setShowAiKey] = useState(false);
  // ---- 设置搜索（0.16.0 批次 5 T07 C81，设计 D8）：搜索文本会话态 + 行可见集（无防抖——单机规模；
  // 关闭即重置全量——重开现状恒等）----
  const [query, setQuery] = useState('');

  /** 读取存储体检报告并刷新面板 */
  const loadStorageReport = useCallback(async (): Promise<void> => {
    const report = await kb.storageInspect();
    setStorageReport(report);
  }, []);

  // 存储体检防抖（毫秒）：合并短时间内的多次变更事件
  const REPORT_DEBOUNCE_MS = 400;

  useEffect(() => {
    if (!open || !config) return;
    setPortText(String(config.mcp.port));
    // 思源段文本跟随配置（tokenText 永不回填：真实 Token 不进渲染层）
    setUrlText(config.siyuan.baseUrl);
    setUrlError(null);
    setLargeUpdateText(String(config.siyuan.thresholds.largeUpdateCount));
    setLargeCreateText(String(config.siyuan.thresholds.largeCreateCount));
    setBatchDeleteCountText(String(config.siyuan.thresholds.batchDeleteCount));
    setBatchDeleteRatioText(String(config.siyuan.thresholds.batchDeleteRatio));
    setThresholdError(null);
    // 定时备份段文本态跟随配置（C91）：retention 缺键 = 未启用滚动淘汰（全保留）显示空；
    // 近场错误态重置（重开全量——query 同款口径）
    setRetentionText(config.backup?.retention !== undefined ? String(config.backup.retention) : '');
    setRetentionError(null);
    setBackupDirError(null);
    setBackupEnableError(null);
    // AI 问答段文本态跟随配置（C95）：端点/模型回填；密钥文本态永不回填（siyuan-token
    // 同口径——仅 hasKey 布尔面；重开 = 输入空 + 显示/隐藏复位）
    setAiBaseUrlText(config.ai?.baseUrl ?? '');
    setAiModelText(config.ai?.model ?? '');
    setAiKeyText('');
    setShowAiKey(false);
    void run(async () => {
      const status = await kb.mcpStatus();
      store.set({ mcpStatus: status });
      await loadStorageReport();
    });
    // 默认模板选项列表：对话框打开拉取自定义模板名（TemplateDialog 先例；失败静默——内置项不受影响）
    void run(async () => {
      try {
        const entries = await kb.templateList();
        setCustomTemplateNames(entries.map((e) => e.name));
      } catch {
        setCustomTemplateNames([]);
      }
    });
    // 笔记/回收站增删（含 MCP 等外部进程写入）后体检数据实时跟随，无需重开设置
    let timer: number | null = null;
    const unsubscribe = kb.onKbChanged(() => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        void run(loadStorageReport);
      }, REPORT_DEBOUNCE_MS);
    });
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      unsubscribe();
    };
  }, [open, config, loadStorageReport]);

  /** C81 行可见集（空查询全量——useMemo 依赖 trim 后查询；filterSettingsRows 纯函数单一来源） */
  const trimmedQuery = query.trim();
  const visibleIds = useMemo(() => filterSettingsRows(SETTINGS_ROWS, trimmedQuery), [trimmedQuery]);

  const close = useCallback((): void => {
    store.set({ settingsOpen: false });
    setQuery(''); // C81 关闭重置（重开全量恢复现状恒等）
  }, []);

  /** C81 行可见性判定（条件渲染——OQ9② 定稿；隐藏行不占滚动空间） */
  const show = (id: string): boolean => visibleIds.has(id);
  /** 分区可见性（divider/标题成对隐藏——分区内全部行隐藏时分隔线随之隐藏，D8③ 规则登记；
   * 0.20.0 批 4 iter-5g 收敛轮 P2-1：显示名可携全角括号后缀描述——sectionMatchKey 归一化后
   * 比较（显示名与匹配键分立，批 4 DESIGN §7.2 裁定——MCP 分区头严格相等失配修复） */
  const sectionVisible = (section: string): boolean => {
    const key = sectionMatchKey(section);
    return SETTINGS_ROWS.some((r) => r.section === key && visibleIds.has(r.id));
  };
  const searchEmpty = trimmedQuery.length > 0 && visibleIds.size === 0;

  /** 提交配置补丁并刷新本地状态（知识库目录/布局变更后同步刷新列表与存储体检） */
  const applyPatch = useCallback(async (patch: Parameters<typeof kb.setConfig>[0], reloadList = false): Promise<void> => {
    setBusy(true);
    try {
      const next = await kb.setConfig(patch);
      store.set({ config: next });
      if (reloadList) {
        await refreshNotes();
        store.set({ selected: null, selectedId: null, editing: false });
        await loadStorageReport();
      }
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setBusy(false);
    }
  }, [loadStorageReport]);

  /** 选择知识库根目录 */
  const chooseRoot = useCallback(async (): Promise<void> => {
    const dir = await kb.chooseDir();
    if (dir) {
      await applyPatch({ kbRoot: dir }, true);
    }
  }, [applyPatch]);

  /** 切换媒体布局 */
  const changeLayout = useCallback((layout: MediaLayout): void => {
    void run(async () => { await applyPatch({ mediaLayout: layout }, true); });
  }, [applyPatch]);

  /** 更新 MCP 配置（端口非法时提示） */
  const changeMcp = useCallback((patch: Partial<McpConfig>): void => {
    void run(async () => { await applyPatch({ mcp: patch }); });
  }, [applyPatch]);

  /** C94 写权限开关（0.19.0 批 3；ADR-006）：变更 = config:set 即存；MCP 运行中时主进程自动
   * 重启子进程即时生效（ConfigSet 接线——目录切换重启先例族）；状态栏披露生效结果（零新 IPC——
   * 保存后 mcpStatus 拉取派生）；未运行时存值于下次启动生效（诚实两分支披露）。
   * applyPatch 同款 busy/错误纪律（run() 统一状态栏错误落点——不写半态）。 */
  const changeWritePermission = useCallback((allow: boolean): void => {
    void run(async () => {
      setBusy(true);
      try {
        const next = await kb.setConfig({ mcp: { allowWrites: allow } });
        store.set({ config: next });
        const status = await kb.mcpStatus().catch(() => null);
        if (status !== null) store.set({ mcpStatus: status });
        store.set({
          statusMessage: {
            kind: 'info',
            text: status?.running === true
              ? 'MCP 写权限开关已生效（子进程已重启）'
              : 'MCP 写权限开关已保存（下次启动 MCP 时生效）'
          }
        });
      } finally {
        setBusy(false);
      }
    });
  }, []);

  /** C95 AI 段提交族（DESIGN §2.7——applyPatch 通道：config:set 即存 + 状态栏披露
   * （run() 统一状态栏错误落点——不写半态；主进程 validateAiPatch 校验闸中文信封）。
   * 密钥三分支：空输入 no-op / 新值替换 / 清除 = 空串（主进程 resolveAiKeyPatch：
   * apiKey undefined 零触碰、'' 清除、非空 save——safeStorage 专档 userData/ai-secret.enc
   * 零 config.json 落盘 ADR-004）；baseUrl/model 提交 = trim + 即存（siyuan-url 同族
   * onBlur/Enter 提交时机；零近场错误态——校验拒绝经状态栏披露） */
  const changeAiEnabled = useCallback((enabled: boolean): void => {
    void run(async () => { await applyPatch({ ai: { enabled } }); });
  }, [applyPatch]);

  const commitAiBaseUrl = useCallback((): void => {
    void run(async () => { await applyPatch({ ai: { baseUrl: aiBaseUrlText.trim() } }); });
  }, [aiBaseUrlText, applyPatch]);

  const commitAiModel = useCallback((): void => {
    void run(async () => { await applyPatch({ ai: { model: aiModelText.trim() } }); });
  }, [aiModelText, applyPatch]);

  const commitAiKey = useCallback((): void => {
    const text = aiKeyText.trim();
    if (text === '') return; // 空输入不触发「清除」语义：清除走单独按钮（siyuan-token commitToken 同纪律）
    setAiKeyText('');
    setShowAiKey(false);
    void run(async () => { await applyPatch({ ai: { apiKey: text } }); });
  }, [aiKeyText, applyPatch]);

  const clearAiKey = useCallback((): void => {
    setAiKeyText('');
    setShowAiKey(false);
    void run(async () => { await applyPatch({ ai: { apiKey: '' } }); });
  }, [applyPatch]);

  /** 更新思源配置（校验失败的原因来自主进程，均为中文，落状态栏） */
  const changeSiyuan = useCallback((patch: SiyuanConfigPatch): void => {
    void run(async () => { await applyPatch({ siyuan: patch }); });
  }, [applyPatch]);

  /** 更新全局快捷键总开关（0.8.0 C23；变更即持久化，渲染层接线处即时生效无需重启） */
  const changeShortcuts = useCallback((enabled: boolean): void => {
    void run(async () => { await applyPatch({ shortcuts: { enabled } }); });
  }, [applyPatch]);

  /** 更新阅读字号档位（0.9.0 批次 2 C19；变更即持久化，App 的 data-font-size 属性接线即时生效） */
  const changeFontSize = useCallback((fontSize: ReadingFontSize): void => {
    void run(async () => { await applyPatch({ reading: { fontSize } }); });
  }, [applyPatch]);

  /** 更新阅读行宽档位（expert-team-25 it4——changeFontSize 同构；变更即持久化，App 的 data-line-width 属性接线即时生效） */
  const changeLineWidth = useCallback((lineWidth: ReadingLineWidth): void => {
    void run(async () => { await applyPatch({ reading: { lineWidth } }); });
  }, [applyPatch]);

  /** 更新主题模式（0.9.0 批次 2 C14；变更即持久化，App 的 data-theme + matchMedia 接线即时生效免重启） */
  const changeTheme = useCallback((mode: ThemeMode): void => {
    void run(async () => { await applyPatch({ theme: { mode } }); });
  }, [applyPatch]);

  /** 更新列表密度档位（0.13.0 批次 5-2 C50；变更即持久化，ItemList 的 data-density 属性接线即时生效免重启） */
  const changeListDensity = useCallback((density: ListDensityMode): void => {
    void run(async () => { await applyPatch({ list: { density } }); });
  }, [applyPatch]);

  // ---- 定时备份段（0.17.0 批次 1 C91，DESIGN §2.2：变更即持久化——applyPatch 既有即存基线零新交互）----

  /** backup 段提交：保存期校验拒绝（validateBackupPatch 第一闸——KbError 中文原因）落近场错误态
   *  （form-hint-error 同 urlError/thresholdError 族），控件值不写入（不写半态——主进程内存态与
   *  磁盘态均不变；ConfigStore 四纪律保护面）；成功清错误态 */
  const commitBackup = useCallback(
    async (patch: Partial<BackupScheduleConfig>, setError: (msg: string | null) => void): Promise<void> => {
      setBusy(true);
      try {
        const next = await kb.setConfig({ backup: patch });
        store.set({ config: next });
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    []
  );

  /** 定时备份开关（opt-in）：开启时若 frequency 缺键随启写入建议默认 daily（DESIGN §2.1 设计侧
   *  建议值——保存期组合规则要求 enabled=true 频率齐备，UI 引导而非依赖闸拒）；拒绝原因落开关行近场 */
  const changeBackupEnabled = useCallback(
    (enabled: boolean): void => {
      const patch: Partial<BackupScheduleConfig> = { enabled };
      if (enabled && config?.backup?.frequency === undefined) patch.frequency = 'daily';
      void commitBackup(patch, setBackupEnableError);
    },
    [config?.backup?.frequency, commitBackup]
  );

  /** 备份频率（radio 仅发送合法两档；保存链路走 applyPatch——拒绝原因落状态栏既有通道） */
  const changeBackupFrequency = useCallback(
    (frequency: NonNullable<BackupScheduleConfig['frequency']>): void => {
      void run(async () => { await applyPatch({ backup: { frequency } }); });
    },
    [applyPatch]
  );

  /** 保留代数提交（失焦/回车）：整数 1-99 校验（DESIGN §2.2——非法值不写入 + 近场披露 + 值回落
   *  上一合法值；commitPort 同款单字段即时校验形态）。空值口径：未设定且未输入 → 静默 no-op
   *  （零键增量「缺省 = 全保留」语义不报错惊扰）；已设定被清空 → 显示回落上一合法值（不写入） */
  const commitRetention = useCallback((): void => {
    const text = retentionText.trim();
    const current = config?.backup?.retention;
    if (text.length === 0) {
      setRetentionError(null);
      setRetentionText(current !== undefined ? String(current) : '');
      return;
    }
    const n = Number(text);
    if (!Number.isInteger(n) || n < 1 || n > 99) {
      setRetentionError('保留代数需为 1-99 的整数');
      setRetentionText(current !== undefined ? String(current) : '');
      return;
    }
    setRetentionError(null);
    if (n !== current) void commitBackup({ retention: n }, setRetentionError);
  }, [retentionText, config?.backup?.retention, commitBackup]);

  /** 备份目录选择（DESIGN §2.2——dialog:chooseDir 既有频道，kb-root 行「更换…」同族先例）：
   *  选定即持久化（保存期校验被拒 → 近场 form-hint-error 披露 + 值不写入）；取消 = 不写入（无半态） */
  const chooseBackupDir = useCallback(async (): Promise<void> => {
    const current = config?.backup?.dir;
    const chosen = await kb.chooseDir({
      title: '选择备份目录',
      ...(current !== undefined && current.length > 0 ? { defaultPath: current } : {})
    });
    if (chosen === null) return; // 取消 = 不写入
    await commitBackup({ dir: chosen }, setBackupDirError);
  }, [config?.backup?.dir, commitBackup]);

  /** 地址提交（失焦/回车）：非 http/https 即时提示、不落盘 */
  const commitUrl = useCallback((): void => {
    const text = urlText.trim();
    if (text !== '' && !/^https?:\/\/\S+$/i.test(text)) {
      setUrlError('思源地址必须以 http:// 或 https:// 开头');
      return;
    }
    setUrlError(null);
    if (text !== config?.siyuan.baseUrl) {
      changeSiyuan({ baseUrl: text });
    }
  }, [urlText, config?.siyuan.baseUrl, changeSiyuan]);

  /** Token 提交（失焦/回车）：提交后立即清空输入框（不回显） */
  const commitToken = useCallback((): void => {
    const text = tokenText.trim();
    if (text === '') return; // 空输入不触发「清除」语义：清除走单独按钮
    setTokenText('');
    setShowToken(false);
    changeSiyuan({ token: text });
  }, [tokenText, changeSiyuan]);

  /** 清除已保存的 Token（空串=清除，设计 1.14） */
  const clearToken = useCallback((): void => {
    setTokenText('');
    setShowToken(false);
    changeSiyuan({ token: '' });
  }, [changeSiyuan]);

  /** 测试连接：结果展示 + 重取配置（testedFp/只读变化影响 connectionPassed 与自动推送开关） */
  const testConnection = useCallback(async (): Promise<void> => {
    setTesting(true);
    try {
      const result = await kb.siyuanTestConnection();
      setConnResult(result);
      const next = await kb.getConfig();
      store.set({ config: next });
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setTesting(false);
    }
  }, []);

  /** 阈值提交：单字段即时校验（正整数 / 比例 0–1），非法即提示且不落盘 */
  const commitThreshold = useCallback(
    (field: 'largeUpdateCount' | 'largeCreateCount' | 'batchDeleteCount' | 'batchDeleteRatio', text: string): void => {
      const label =
        field === 'batchDeleteRatio'
          ? '批量删除比例'
          : field === 'batchDeleteCount'
            ? '批量删除阈值'
            : field === 'largeUpdateCount'
              ? '大规模更新阈值'
              : '大规模新增阈值';
      const n = Number(text);
      const valid =
        field === 'batchDeleteRatio' ? Number.isFinite(n) && n > 0 && n <= 1 : Number.isInteger(n) && n > 0;
      if (!valid) {
        setThresholdError(field === 'batchDeleteRatio' ? '批量删除比例需在 0 到 1 之间' : `${label}需为正整数`);
        return;
      }
      setThresholdError(null);
      changeSiyuan({ thresholds: { [field]: n } });
    },
    [changeSiyuan]
  );

  /** 端口提交（失焦/回车时） */
  const commitPort = useCallback((): void => {
    const n = Number(portText);
    if (!Number.isInteger(n) || n <= 0 || n > 65535) {
      store.set({ statusMessage: { kind: 'error', text: '端口需为 1-65535 的整数' } });
      setPortText(String(config?.mcp.port ?? ''));
      return;
    }
    if (n !== config?.mcp.port) {
      changeMcp({ port: n });
    }
  }, [portText, config?.mcp.port, changeMcp]);

  /** 启动/停止 MCP */
  const toggleMcp = useCallback(async (): Promise<void> => {
    const running = mcpStatus?.running === true;
    setBusy(true);
    try {
      const status: McpStatus = running ? await kb.mcpStop() : await kb.mcpStart();
      store.set({ mcpStatus: status });
    } catch (err) {
      // CR-10 L2：启动/停止失败 → 持久错误通知（标题映射 + 原始消息仅进详情 + 安全重入重试）
      showErrorNotice({ title: errorTitle(err), err, retry: () => toggleMcp() });
      const status = await kb.mcpStatus().catch(() => mcpStatus);
      if (status) store.set({ mcpStatus: status });
    } finally {
      setBusy(false);
    }
  }, [mcpStatus]);

  /** 清理孤儿媒体（未被引用的媒体移入 .trash/media/，确认后执行；可移回恢复） */
  const cleanOrphans = useCallback(async (): Promise<void> => {
    const count = storageReport?.orphans.length ?? 0;
    if (count === 0) {
      store.set({ statusMessage: { kind: 'info', text: '没有需要清理的孤儿媒体' } });
      return;
    }
    // CR-08 模态化（expert-team-27 it1）：文案零改动迁移
    const orphanOk = await openConfirm({
      title: '清理孤儿媒体',
      message: `将 ${count} 个未被引用的媒体文件移入回收站（.trash/media/）？如需恢复，把文件移回 media/ 下的原位置即可。`
    });
    if (!orphanOk) {
      return;
    }
    const result = await kb.cleanOrphanMedia();
    store.set({ statusMessage: { kind: 'info', text: `已移入回收站 ${result.moved} 个孤儿媒体` } });
    await loadStorageReport();
  }, [storageReport, loadStorageReport]);

  /** 清空回收站（永久删除 .trash/ 内的笔记与已清理媒体，确认弹窗） */
  const emptyTrash = useCallback(async (): Promise<void> => {
    // CR-08 模态化（expert-team-27 it1）：永久删除危险动作——danger 态确认钮
    const emptyOk = await openConfirm({
      title: '清空回收站',
      message: '确认清空回收站？其中的笔记与已清理的媒体将被永久删除，不可恢复。',
      confirmText: '清空',
      danger: true
    });
    if (!emptyOk) return;
    await kb.emptyTrash();
    store.set({ statusMessage: { kind: 'info', text: '回收站已清空' } });
    await loadStorageReport();
  }, [loadStorageReport]);

  // expert-team-29 iter-1（K1 hook 序修复）：早退下移至全部 hook 之后——config 异步到达
  // 前后 hook 数恒定（React #310 结构消除）；早退后仅剩非 hook 派生与渲染。
  if (!open || !config) {
    return <></>;
  }

  const transport: McpTransport = config.mcp.transport;
  const running = mcpStatus?.running === true;

  return (
    <DialogShell id="settings-dialog" title="设置" className="modal modal-wide" onMaskClick={close}>
        <div className="modal-title">设置</div>

        {/* C81 设置搜索框（设计 D8⑤——modal-title 之后首个 form-row 之前顶部行；占位符定稿
            「搜索设置…」；无防抖——单机规模）；Esc 口径 OQ9③/D8④：文本非空 → 清文本 +
            阻止传播（不触达全局注册表——共享约定合规，零 window 级监听）；文本空 → 不拦截
            （冒泡走既有 closeTopLayer settings 层现状语义）；搜索态零改变行控件行为 */}
        <input
          className="editor-input settings-search-input"
          type="search"
          placeholder="搜索设置…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query.length > 0) {
              e.preventDefault();
              e.stopPropagation();
              setQuery('');
            }
          }}
        />
        {searchEmpty && (
          <div className="form-hint settings-search-empty">没有匹配的设置项</div>
        )}

        {show('kb-root') && (
        <div className="form-row">
          <label className="form-label">知识库根目录</label>
          <div className="form-inline">
            <input className="editor-input" value={config.kbRoot} readOnly />
            <button className="btn" disabled={busy} onClick={() => void run(chooseRoot)}>更换…</button>
          </div>
          <div className="form-hint">笔记存于 notes/，媒体存于 media/；更换后列表自动刷新。</div>
        </div>
        )}

        {show('media-layout') && (
        <div className="form-row">
          <label className="form-label">媒体目录布局</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="media-layout"
                checked={config.mediaLayout === 'fixed'}
                onChange={() => changeLayout('fixed')}
                disabled={busy}
              />
              固定结构（media/images + media/videos）
            </label>
            <label>
              <input
                type="radio"
                name="media-layout"
                checked={config.mediaLayout === 'flat'}
                onChange={() => changeLayout('flat')}
                disabled={busy}
              />
              平铺（media/）
            </label>
          </div>
        </div>
        )}

        {sectionVisible('外观') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">外观</div>
        </>)}

        {show('theme') && (
        <div className="form-row">
          <label className="form-label">主题</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="theme-mode"
                checked={config.theme.mode === 'light'}
                onChange={() => changeTheme('light')}
                disabled={busy}
              />
              浅色
            </label>
            <label>
              <input
                type="radio"
                name="theme-mode"
                checked={config.theme.mode === 'dark'}
                onChange={() => changeTheme('dark')}
                disabled={busy}
              />
              深色
            </label>
            <label>
              <input
                type="radio"
                name="theme-mode"
                checked={config.theme.mode === 'system'}
                onChange={() => changeTheme('system')}
                disabled={busy}
              />
              跟随系统
            </label>
          </div>
          <div className="form-hint">切换立即生效，无需重启；「跟随系统」实时跟随操作系统明暗设置。</div>
        </div>
        )}

        {/* 列表密度三态行（0.13.0 批次 5-2 C50，OQ7 采纳设置分区裁定）：阅读字号三档同族形态；变更即存即效免重启 */}
        {show('list-density') && (
        <div className="form-row">
          <label className="form-label">列表密度</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="list-density"
                checked={config.list.density === 'compact'}
                onChange={() => changeListDensity('compact')}
                disabled={busy}
              />
              紧凑
            </label>
            <label>
              <input
                type="radio"
                name="list-density"
                checked={config.list.density === 'standard'}
                onChange={() => changeListDensity('standard')}
                disabled={busy}
              />
              标准
            </label>
            <label>
              <input
                type="radio"
                name="list-density"
                checked={config.list.density === 'loose'}
                onChange={() => changeListDensity('loose')}
                disabled={busy}
              />
              宽松
            </label>
          </div>
          <div className="form-hint">切换立即生效，重启后仍然有效。</div>
        </div>
        )}

        {/* 默认模板行（0.16.0 批次 5 T06 C80，设计 D6⑤——OQ8① 名字引用口径）：选项 = 「无」+
            内置 3 套 + 自定义模板名（template:list 对话框打开拉取，TemplateDialog 分组序同源）；
            title 提示定稿逐字；变更即存即效免重启（config:set templates 段链路） */}
        {show('default-template') && (
        <div className="form-row">
          <label className="form-label">默认模板</label>
          <select
            className="editor-input"
            title="新建笔记将自动以此模板的内容起始（每日笔记与快速收集不受影响）"
            value={config.templates?.defaultTemplate ?? ''}
            disabled={busy}
            onChange={(e) => void applyPatch({ templates: { defaultTemplate: e.target.value } })}
          >
            <option value="">无</option>
            {BUILTIN_TEMPLATES.map((t) => (
              <option key={`builtin-${t.name}`} value={t.name}>
                {t.name}
              </option>
            ))}
            {customTemplateNames.map((name) => (
              <option key={`custom-${name}`} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="form-hint">新建笔记自动以此模板起始；模板删除后回落空白。</div>
        </div>
        )}

        {sectionVisible('阅读') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">阅读</div>
        </>)}

        {show('reading-font-size') && (
        <div className="form-row">
          <label className="form-label">阅读字号</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="reading-font-size"
                checked={config.reading.fontSize === 'compact'}
                onChange={() => changeFontSize('compact')}
                disabled={busy}
              />
              小（14px）
            </label>
            <label>
              <input
                type="radio"
                name="reading-font-size"
                checked={config.reading.fontSize === 'medium'}
                onChange={() => changeFontSize('medium')}
                disabled={busy}
              />
              标准（15px，与当前观感一致）
            </label>
            <label>
              <input
                type="radio"
                name="reading-font-size"
                checked={config.reading.fontSize === 'large'}
                onChange={() => changeFontSize('large')}
                disabled={busy}
              />
              大（16px）
            </label>
          </div>
          <div className="form-hint">切换立即生效，重启后仍然有效。</div>
        </div>
        )}

        {/* 阅读行宽档位（expert-team-25 it4——reading-font-size 行块同构镜像；C81 行注册 settings-search.ts） */}
        {show('reading-line-width') && (
        <div className="form-row">
          <label className="form-label">阅读行宽</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="reading-line-width"
                checked={config.reading.lineWidth === 'compact'}
                onChange={() => changeLineWidth('compact')}
                disabled={busy}
              />
              窄（680px）
            </label>
            <label>
              <input
                type="radio"
                name="reading-line-width"
                checked={config.reading.lineWidth === 'medium'}
                onChange={() => changeLineWidth('medium')}
                disabled={busy}
              />
              标准（840px，与当前观感一致）
            </label>
            <label>
              <input
                type="radio"
                name="reading-line-width"
                checked={config.reading.lineWidth === 'wide'}
                onChange={() => changeLineWidth('wide')}
                disabled={busy}
              />
              宽（980px）
            </label>
          </div>
          <div className="form-hint">切换立即生效，重启后仍然有效。</div>
        </div>
        )}

        {sectionVisible('通用') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">通用</div>
        </>)}

        {show('shortcuts-enabled') && (
        <div className="form-row">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.shortcuts.enabled}
              onChange={(e) => changeShortcuts(e.target.checked)}
              disabled={busy}
            />
            启用全局快捷键
          </label>
          <div className="form-hint">关闭后所有全局快捷键（Ctrl/Cmd 组合键、? 、Esc 分层）静默失效，鼠标操作不受影响。</div>
        </div>
        )}

        {sectionVisible('思源笔记同步') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">思源笔记同步</div>
        </>)}

        {show('siyuan-url') && (
        <div className="form-row">
          <label className="form-label">思源地址</label>
          <input
            className="editor-input"
            value={urlText}
            placeholder="http://127.0.0.1:6806"
            onChange={(e) => setUrlText(e.target.value)}
            onBlur={commitUrl}
            onKeyDown={(e) => { if (e.key === 'Enter') commitUrl(); }}
            disabled={busy}
          />
          {urlError !== null && <div className="form-hint form-hint-error">{urlError}</div>}
          <div className="form-hint">思源内核的访问地址；变更即保存，重启后仍然有效。</div>
        </div>
        )}

        {show('siyuan-token') && (
        <div className="form-row">
          <label className="form-label">API Token</label>
          <div className="form-inline">
            <input
              className="editor-input"
              type={showToken ? 'text' : 'password'}
              value={tokenText}
              placeholder={config.siyuan.hasToken ? '已保存（不回显）· 输入新值可替换' : '未填写'}
              onChange={(e) => setTokenText(e.target.value)}
              onBlur={commitToken}
              onKeyDown={(e) => { if (e.key === 'Enter') commitToken(); }}
              disabled={busy}
            />
            <button className="btn btn-sm" onClick={() => setShowToken((v) => !v)} disabled={busy}>
              {showToken ? '隐藏' : '显示'}
            </button>
            <button className="btn btn-sm" onClick={clearToken} disabled={busy || !config.siyuan.hasToken}>
              清除
            </button>
          </div>
          <div className="form-hint">在思源「设置 → 鉴权」中查看 API token（旧版本在「设置 → 关于」）；Token 只保存在本机主进程，界面永不回显。</div>
        </div>
        )}

        {show('siyuan-connection') && (
        <div className="form-row">
          <label className="form-label">连接状态</label>
          <div className="form-inline">
            <button
              className="btn"
              onClick={() => void run(testConnection)}
              disabled={busy || testing || config.siyuan.baseUrl.trim() === '' || !config.siyuan.hasToken}
            >
              {testing ? '测试中…' : '测试连接'}
            </button>
            <span className={`mcp-dot ${config.siyuan.connectionPassed ? 'on' : 'off'}`} />
            <span>
              {config.siyuan.baseUrl.trim() === '' || !config.siyuan.hasToken
                ? '未配置思源地址与 Token'
                : config.siyuan.connectionPassed
                  ? `已通过${config.siyuan.connection.version !== '' ? `（v${config.siyuan.connection.version} · ${config.siyuan.connection.notebookCount} 个笔记本）` : ''}`
                  : '未通过（同步与自动推送不可用）'}
            </span>
          </div>
          {connResult !== null && (
            <div className={connResult.ok ? 'form-hint' : 'form-hint form-hint-error'}>{connResult.message}</div>
          )}
          {connResult !== null && connResult.ok && connResult.timezoneNote !== undefined && (
            <div className="form-hint">{connResult.timezoneNote}</div>
          )}
        </div>
        )}

        {show('siyuan-autopush') && (
        <div className="form-row">
          <label className="form-label">自动推送</label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.siyuan.autoPush}
              onChange={(e) => changeSiyuan({ autoPush: e.target.checked })}
              disabled={busy || !config.siyuan.connectionPassed}
            />
            本地改动后 30 秒自动推送到思源（连续改动合并为一次推送）
          </label>
          {!config.siyuan.connectionPassed && (
            <div className="form-hint">需先完成「测试连接」才能开启（只读实例与版本过低的实例同样视为未通过）。</div>
          )}
        </div>
        )}

        {show('siyuan-thresholds') && (
        <div className="form-row">
          <label className="form-label">保护阈值</label>
          <div className="form-inline">
            <span>大规模更新</span>
            <input
              className="editor-input editor-input-short"
              value={largeUpdateText}
              onChange={(e) => setLargeUpdateText(e.target.value)}
              onBlur={() => commitThreshold('largeUpdateCount', largeUpdateText)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitThreshold('largeUpdateCount', largeUpdateText); }}
              disabled={busy}
            />
            <span>篇 ·</span>
            <span>大规模新增</span>
            <input
              className="editor-input editor-input-short"
              value={largeCreateText}
              onChange={(e) => setLargeCreateText(e.target.value)}
              onBlur={() => commitThreshold('largeCreateCount', largeCreateText)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitThreshold('largeCreateCount', largeCreateText); }}
              disabled={busy}
            />
            <span>篇</span>
          </div>
          <div className="form-inline">
            <span>批量删除</span>
            <input
              className="editor-input editor-input-short"
              value={batchDeleteCountText}
              onChange={(e) => setBatchDeleteCountText(e.target.value)}
              onBlur={() => commitThreshold('batchDeleteCount', batchDeleteCountText)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitThreshold('batchDeleteCount', batchDeleteCountText); }}
              disabled={busy}
            />
            <span>篇以上，或超过已同步篇数的</span>
            <input
              className="editor-input editor-input-short"
              value={batchDeleteRatioText}
              onChange={(e) => setBatchDeleteRatioText(e.target.value)}
              onBlur={() => commitThreshold('batchDeleteRatio', batchDeleteRatioText)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitThreshold('batchDeleteRatio', batchDeleteRatioText); }}
              disabled={busy}
            />
          </div>
          {thresholdError !== null && <div className="form-hint form-hint-error">{thresholdError}</div>}
          <div className="form-hint">单次变更达到阈值会停下等待手动确认；批量删除达到阈值时默认不删除。</div>
        </div>
        )}

        {sectionVisible('MCP 服务（供 AI 客户端读写本知识库）') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">MCP 服务（供 AI 客户端读写本知识库）</div>
        </>)}

        {show('mcp-transport') && (
        <div className="form-row">
          <label className="form-label">传输方式</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="mcp-transport"
                checked={transport === 'stdio'}
                onChange={() => changeMcp({ transport: 'stdio' })}
                disabled={busy || running}
              />
              stdio
            </label>
            <label>
              <input
                type="radio"
                name="mcp-transport"
                checked={transport === 'http'}
                onChange={() => changeMcp({ transport: 'http' })}
                disabled={busy || running}
              />
              Streamable HTTP
            </label>
          </div>
        </div>
        )}

        {show('mcp-port') && (
        <div className="form-row">
          <label className="form-label">HTTP 端口</label>
          <input
            className="editor-input editor-input-short"
            value={portText}
            onChange={(e) => setPortText(e.target.value)}
            onBlur={commitPort}
            onKeyDown={(e) => { if (e.key === 'Enter') commitPort(); }}
            disabled={busy || running || transport !== 'http'}
          />
        </div>
        )}

        {show('mcp-autostart') && (
        <div className="form-row">
          <label className="form-label">启动时自动运行</label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.mcp.autoStart}
              onChange={(e) => changeMcp({ autoStart: e.target.checked })}
              disabled={busy}
            />
            应用启动时自动拉起 MCP 进程
          </label>
        </div>
        )}

        {show('mcp-write-permission') && (
        <div className="form-row">
          <label className="form-label">写权限</label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.mcp.allowWrites ?? true}
              onChange={(e) => changeWritePermission(e.target.checked)}
              disabled={busy}
            />
            允许外部客户端写入知识库
          </label>
          <div className="form-hint">关闭后外部客户端仅可读取；写入请求将被 MCP 端拒绝并披露。只读工具（含本批新增的关联/摘要/库统计）不受影响。</div>
        </div>
        )}

        {show('mcp-status') && (
        <div className="form-row">
          <label className="form-label">状态</label>
          <div className="form-inline">
            <span className={`mcp-dot ${running ? 'on' : 'off'}`} />
            <span>{running ? `运行中（${transport}${transport === 'http' ? ` :${config.mcp.port}` : ''}）` : '未运行'}</span>
            <button className="btn" disabled={busy} onClick={() => void run(toggleMcp)}>
              {running ? '停止' : '启动'}
            </button>
          </div>
          {mcpStatus?.detail && <div className="form-hint form-hint-error">{mcpStatus.detail}</div>}
        </div>
        )}

        {/* AI 问答分区（0.19.0 批 3 C95，DESIGN §2.7 定稿）：渲染位置 = MCP 服务之后、存储
            体检之前（§2.7 分区位置定稿「MCP 服务之后」——服务/连接主题相邻）；分区头 =
            settings-divider + sidebar-title 同族零新样式（备份分区先例）；启用行 =
            shortcuts-enabled 同形（checkbox-label 字幕 + form-hint EARS 核心句逐字 + 边界
            补充句——§2.4 第 1 层披露常驻）；密钥行 = siyuan-token 三件同族（password +
            显示/隐藏 + 清除——真实密钥永不回填 hasKey 布尔面 placeholder）；keyDegraded =
            safeStorage 不可用降级披露（「密钥仅本次会话有效」诚实面——AiConfigPublic 附加
            可选键，toAiConfigPublic 契约 5 字段形状零改动） */}
        {sectionVisible('AI 问答') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">AI 问答（可选 · 你配置的端点）</div>
        </>)}

        {show('ai-enabled') && (
        <div className="form-row">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.ai?.enabled === true}
              onChange={(e) => changeAiEnabled(e.target.checked)}
              disabled={busy}
            />
            启用 AI 问答
          </label>
          <div className="form-hint">启用后，问答内容将发送至你配置的端点——这是应用唯一的主动对外通道，仅在你主动提问时发生。默认关闭，随时可关。</div>
        </div>
        )}

        {show('ai-base-url') && (
        <div className="form-row">
          <label className="form-label">端点地址</label>
          <input
            className="editor-input"
            value={aiBaseUrlText}
            placeholder="OpenAI 兼容端点地址，例如 http://127.0.0.1:11434/v1"
            onChange={(e) => setAiBaseUrlText(e.target.value)}
            onBlur={commitAiBaseUrl}
            onKeyDown={(e) => { if (e.key === 'Enter') commitAiBaseUrl(); }}
            disabled={busy}
          />
          <div className="form-hint">OpenAI 兼容 chat 端点地址；仅在启用 AI 问答时使用。</div>
        </div>
        )}

        {show('ai-model') && (
        <div className="form-row">
          <label className="form-label">模型名称</label>
          <input
            className="editor-input"
            value={aiModelText}
            placeholder="模型标识，以你的端点文档为准"
            onChange={(e) => setAiModelText(e.target.value)}
            onBlur={commitAiModel}
            onKeyDown={(e) => { if (e.key === 'Enter') commitAiModel(); }}
            disabled={busy}
          />
        </div>
        )}

        {show('ai-api-key') && (
        <div className="form-row">
          <label className="form-label">API 密钥</label>
          <div className="form-inline">
            <input
              className="editor-input"
              type={showAiKey ? 'text' : 'password'}
              value={aiKeyText}
              placeholder={config.ai?.hasKey ? '已保存（不回显）· 输入新值可替换' : '未填写'}
              onChange={(e) => setAiKeyText(e.target.value)}
              onBlur={commitAiKey}
              onKeyDown={(e) => { if (e.key === 'Enter') commitAiKey(); }}
              disabled={busy}
            />
            <button className="btn btn-sm" onClick={() => setShowAiKey((v) => !v)} disabled={busy}>
              {showAiKey ? '隐藏' : '显示'}
            </button>
            <button className="btn btn-sm" onClick={clearAiKey} disabled={busy || !config.ai?.hasKey}>
              清除
            </button>
          </div>
          <div className="form-hint">
            {config.ai?.keyDegraded === true
              ? '系统加密不可用，密钥仅本次会话有效。'
              : '密钥经系统安全存储加密后仅保存于本机；界面永不回显；绝不进入知识库目录、备份与同步。'}
          </div>
        </div>
        )}

        {sectionVisible('存储体检') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">存储体检</div>
        </>)}

        {show('storage-usage') && (
        <div className="form-row">
          <label className="form-label">目录占用</label>
          <div className="form-inline">
            <span>笔记 {formatBytes(storageReport?.dirSizes.notes ?? 0)}</span>
            <span>媒体 {formatBytes(storageReport?.dirSizes.media ?? 0)}</span>
            <span>回收站 {formatBytes(storageReport?.dirSizes.trash ?? 0)}</span>
            <span>总计 {formatBytes(storageReport?.totalBytes ?? 0)}</span>
          </div>
          <div className="form-hint">笔记 {storageReport?.noteCount ?? 0} 条 · 回收站 {storageReport?.trashCount ?? 0} 条</div>
        </div>
        )}

        {/* 媒体细分行（0.15.0 批次 4 C71，设计 §1.5）：fixed 布局三子目录分解（图片/视频/音频）；
            全零恒渲染 0 B 三值（OQ8④ 诚实展示）；flat 布局三值 0（无子目录——诚实口径）；
            report null（面板未开/未加载）→ 缺省 0 三值同族形态；watcher 防抖联动沿用（C58 先例零新联动） */}
        {show('storage-media') && (
        <div className="form-row">
          <label className="form-label">媒体细分</label>
          <div className="form-inline">
            <span>
              {formatMediaDetailLine(
                storageReport?.mediaDetail?.images ?? 0,
                storageReport?.mediaDetail?.videos ?? 0,
                storageReport?.mediaDetail?.audio ?? 0
              )}
            </span>
          </div>
        </div>
        )}

        {/* 版本历史快照摘要行（0.10.0 批次 3 C05 P1，设计 1.5.4）：篇数/份数/字节数；
            孤儿目录仅列清单不自动删除（OQ4 保守裁定） */}
        {show('storage-history') && (
        <div className="form-row">
          <label className="form-label">版本历史快照</label>
          <div className="form-inline">
            <span>
              {storageReport?.history?.dirs ?? 0} 篇 · {storageReport?.history?.files ?? 0} 份 ·{' '}
              {formatBytes(storageReport?.history?.bytes ?? 0)}
            </span>
          </div>
          {(storageReport?.history?.orphanIds.length ?? 0) > 0 && (
            <div className="form-hint">
              孤儿快照目录 {storageReport?.history?.orphanIds.length} 个（笔记已不存在；仅列清单，不自动删除）
            </div>
          )}
        </div>
        )}

        {/* 数据备份入口（0.11.0 批次 4 C06 P1，设计 1.4.5）：打开备份与恢复对话框（默认立即备份路径）；
            分区归属留「存储体检」（C91 设计师 C-4 裁定——迁移改变搜索分区归属面大于收益，DESIGN §2.1） */}
        {show('storage-backup') && (
        <div className="form-row">
          <label className="form-label">数据备份</label>
          <div className="form-inline">
            <button className="btn" onClick={() => openBackupDialog()}>立即备份…</button>
            <span className="form-hint">一键备份整库到自选目录，支持从备份保守还原（不含历史快照与回收站）</span>
          </div>
        </div>
        )}

        {show('storage-orphans') && (
        <div className="form-row">
          <label className="form-label">孤儿媒体（未被引用）</label>
          <div className="form-inline">
            <span>
              {storageReport?.orphans.length ?? 0} 个 · 合计{' '}
              {formatBytes(storageReport?.orphans.reduce((sum, o) => sum + o.size, 0) ?? 0)}
            </span>
            <button className="btn" onClick={() => void run(cleanOrphans)}>清理…</button>
            <button className="btn btn-danger" onClick={() => void run(emptyTrash)}>清空回收站…</button>
          </div>
          {storageReport?.orphans.length === 0 && <div className="form-hint">无孤儿媒体</div>}
          {storageReport?.orphans.slice(0, ORPHAN_PREVIEW_LIMIT).map((o) => (
            <div className="form-hint" key={o.relPath}>
              {o.relPath} · {formatBytes(o.size)}
            </div>
          ))}
          {storageReport && storageReport.orphans.length > ORPHAN_PREVIEW_LIMIT && (
            <div className="form-hint">
              仅显示前 {ORPHAN_PREVIEW_LIMIT} 个，共 {storageReport.orphans.length} 个
            </div>
          )}
          <div className="form-hint">清理仅移入回收站 .trash/media/，可移回恢复；清空回收站为永久删除。</div>
        </div>
        )}

        {/* 备份分区（0.17.0 批次 1 C91，DESIGN §2.1）：渲染位置 = 存储体检之后、客户端接入之前
            （数据安全主题相邻）；分区头 = settings-divider + sidebar-title 同族零新样式；
            开关联动：开关关闭时频率/保留代/目录三行控件 disabled（保持可见传达结构） */}
        {sectionVisible('备份') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">备份</div>
        </>)}

        {show('backup-enabled') && (
        <div className="form-row">
          <label className="form-label">定时备份</label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={config.backup?.enabled === true}
              onChange={(e) => changeBackupEnabled(e.target.checked)}
              disabled={busy}
            />
            启用定时备份
          </label>
          {backupEnableError !== null && <div className="form-hint form-hint-error">{backupEnableError}</div>}
          <div className="form-hint">到达计划时刻自动备份整库，沿用现有备份格式；自动备份反映知识库已保存状态。</div>
        </div>
        )}

        {show('backup-frequency') && (
        <div className="form-row">
          <label className="form-label">备份频率</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="backup-frequency"
                checked={(config.backup?.frequency ?? 'daily') === 'daily'}
                onChange={() => changeBackupFrequency('daily')}
                disabled={busy || config.backup?.enabled !== true}
              />
              每日
            </label>
            <label>
              <input
                type="radio"
                name="backup-frequency"
                checked={config.backup?.frequency === 'weekly'}
                onChange={() => changeBackupFrequency('weekly')}
                disabled={busy || config.backup?.enabled !== true}
              />
              每周
            </label>
          </div>
          <div className="form-hint">按本机时钟的自然日/自然周（周一起）界限自动补齐备份；本周期已有备份（含手动）不重复。</div>
        </div>
        )}

        {show('backup-retention') && (
        <div className="form-row">
          <label className="form-label">保留代数</label>
          <input
            className="editor-input editor-input-short"
            type="number"
            min={1}
            max={99}
            value={retentionText}
            onChange={(e) => setRetentionText(e.target.value)}
            onBlur={commitRetention}
            onKeyDown={(e) => { if (e.key === 'Enter') commitRetention(); }}
            disabled={busy || config.backup?.enabled !== true}
          />
          {retentionError !== null && <div className="form-hint form-hint-error">{retentionError}</div>}
          <div className="form-hint">仅保留最近 N 代备份，超出滚动淘汰；最小 1。</div>
        </div>
        )}

        {show('backup-dir') && (
        <div className="form-row">
          <label className="form-label">备份目录</label>
          <div className="form-inline">
            <input className="editor-input" value={config.backup?.dir ?? ''} readOnly placeholder="未选择" />
            <button className="btn" disabled={busy || config.backup?.enabled !== true} onClick={() => void chooseBackupDir()}>选择…</button>
          </div>
          {backupDirError !== null && <div className="form-hint form-hint-error">{backupDirError}</div>}
          <div className="form-hint">定时备份的保存目录（须为知识库库外绝对路径）；选择即持久化，取消则不写入。</div>
        </div>
        )}

        {/* 最近备份行（0.14.0 批次 3 C58，设计 1.6.2/D3；C91 迁移入「备份」分区居末——DESIGN §2.1/§2.8，
            展示联动零改动）：lastBackupAt 切片——有记录展示「最近备份：{yyyy-MM-dd HH:mm}」
            （formatLocalDateTime 本地时区）/无记录「尚未备份」；非法时间串防御回落「尚未备份」
            （展示层容错——normalize 宽松口径同款哲学）；自动备份成功终态同刷该字段——定时备份
            成果经本行与启动轻提示零新机制自动披露（system-design §2.5） */}
        {show('storage-last-backup') && (
        <div className="form-row">
          <label className="form-label">最近备份</label>
          <div className="form-inline">
            <span>
              {(() => {
                if (lastBackupAt === null) return '尚未备份';
                const parsed = new Date(lastBackupAt);
                if (Number.isNaN(parsed.getTime())) return '尚未备份';
                return `最近备份：${formatLocalDateTime(parsed)}`;
              })()}
            </span>
          </div>
        </div>
        )}

        {show('client-example') && (
        <div className="form-row">
          <label className="form-label">客户端接入示例</label>
          <pre className="code-block">{`// stdio：MCP 客户端配置
{
  "command": "node",
  "args": ["<安装目录>/resources/mcp/bin.js", "--root", ${JSON.stringify(config.kbRoot)}]
}

// http：浏览器/客户端直连
http://127.0.0.1:${config.mcp.port}/mcp`}</pre>
        </div>
        )}

        {/* 关于分区（expert-team-27 it2 v0.38.0 CR-04）：版本号/许可/隐私政策/第三方声明入口——
            about-entry 行按钮开 AboutDialog（信号源 openAboutDialog；Esc 层序 settingsOpen 之前
            插位——关于面浮于设置面之上）；SETTINGS_ROWS about-entry 行 + 分区清单/行数/divider
            计数钉随批受控同步（settings-search.test/settings-dialog.test——C81 元数据纪律） */}
        {sectionVisible('关于') && (<>
        <div className="settings-divider" />
        <div className="sidebar-title">关于</div>
        </>)}

        {show('about-entry') && (
        <div className="form-row">
          <label className="form-label">关于</label>
          <div className="form-inline">
            <button className="btn" onClick={() => openAboutDialog()}>版本与许可…</button>
          </div>
          <div className="form-hint">版本号、MIT 许可、隐私政策与第三方声明。</div>
        </div>
        )}

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={close}>关闭</button>
        </div>
    </DialogShell>
  );
}