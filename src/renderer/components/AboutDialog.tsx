/**
 * AboutDialog：关于对话框模态（expert-team-27 it2 v0.38.0 CR-04——决策 #3：关于面随 it2
 * 落地，提前承接 CR-15 版本号显示面）。三段呈现：版本号（vite define __APP_VERSION__
 * 注入——零新 IPC 频道）+ 许可摘要行 + 隐私政策全文 + 第三方声明精简文本（后两者
 * = lib/legal-texts vendored 常量——渲染层无法读仓库文件）。
 *
 * 骨架 = modal-mask/modal 家族（RecallDialog 先例）；零自建 window Esc 监听（共享约定
 * ——Esc 经 closeTopLayer aboutDialog 层——settingsOpen 之前插位：主入口在设置面
 * 「关于」分区，关于面浮于设置面之上上层先关）；零任务锁（纯浏览面即关）。
 * 开合态 = lib/about-dialog 信号源（App 挂载条件同源）；版本号 typeof 守卫 = 非 vite
 * 构建上下文（如单测误触达）防御回落 'dev'——构建链 define 恒在位正常路径零触。
 * a11y：家族对话框先例零 role 声明（一致性优先）；关闭按钮 = 原生 button 键盘可达。
 */
import { useState } from 'react';
import { closeAboutDialog, useAboutDialogState } from '../lib/about-dialog';
import { LICENSE_SUMMARY_TEXT, PRIVACY_POLICY_TEXT, THIRD_PARTY_NOTICES_TEXT } from '../lib/legal-texts';
// CR-03 更新检查（expert-team-27 it3 v0.39.0——关于面内嵌检查区：零新模态零新设置行，
// overlayOpen/settings 元数据钉零触；三态结果近场呈现 + 下载页引导经既有外链链 window.open）
import { DialogShell } from './DialogShell';
import { kb } from '../api/kb';
import { KB_RELEASES_PAGE_URL } from '../../shared/constants';
import type { UpdateCheckResult } from '../../shared/ipc';

/** 版本号取法登记（PRD 钉死）：优先 vite define 注入（electron.vite.config.ts 读
 *  package.json version）；typeof 守卫防御非构建上下文回落（正常路径恒真零触）。 */
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export function AboutDialog(): JSX.Element | null {
  const { open } = useAboutDialogState();
  // CR-03 更新检查面（组件本地瞬态——store.ts 零触碰纪律 C83/C88 组件本地瞬态先例同族）
  const [checking, setChecking] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);

  /** 手动触发检查（零后台轮询——本地优先叙事）；catch 面 = invoke 极端失败（preload 未就绪
   *  等）降级 failed 态——downloadUrl 常量回落与主侧整形同源（KB_RELEASES_PAGE_URL） */
  const handleCheckUpdate = async (): Promise<void> => {
    if (checking) return;
    setChecking(true);
    try {
      setUpdateResult(await kb.checkUpdate());
    } catch {
      setUpdateResult({
        state: 'failed',
        currentVersion: APP_VERSION,
        latestVersion: null,
        downloadUrl: KB_RELEASES_PAGE_URL,
        message: '检查更新失败：网络不可达或服务暂不可用，您仍可以前往下载页手动下载。'
      });
    } finally {
      setChecking(false);
    }
  };

  if (!open) return null;

  return (
    <DialogShell id="about-dialog" title="关于本地知识库">
        <div className="modal-title">关于本地知识库</div>
        <div className="about-version">v{APP_VERSION}</div>
        <div className="form-hint">{LICENSE_SUMMARY_TEXT}</div>

        <div className="about-section">
          <div className="about-section-title">更新</div>
          <div className="form-row">
            <button className="btn" onClick={() => void handleCheckUpdate()} disabled={checking}>
              {checking ? '正在检查…' : '检查更新'}
            </button>
          </div>
          {updateResult !== null && (
            <div className="form-row">
              <div className="form-hint">{updateResult.message}</div>
              {updateResult.state !== 'up-to-date' && (
                <button className="btn" onClick={() => window.open(updateResult.downloadUrl, '_blank')}>
                  前往下载页
                </button>
              )}
            </div>
          )}
        </div>

        <div className="about-section">
          <div className="about-section-title">隐私政策</div>
          <div className="about-legal-text">{PRIVACY_POLICY_TEXT}</div>
        </div>

        <div className="about-section">
          <div className="about-section-title">第三方声明</div>
          <div className="about-legal-text">{THIRD_PARTY_NOTICES_TEXT}</div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={() => closeAboutDialog()}>
            关闭
          </button>
        </div>
    </DialogShell>
  );
}