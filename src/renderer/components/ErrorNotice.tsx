/**
 * L2 持久错误通知（CR-10，expert-team-28 iter-1 v0.40.0）：关键操作（保存 / 备份 /
 * 同步 / 导入 / 导出 / 批量）失败时呈现——role="alert" + 映射表标题 + 原始消息详情
 * 折叠区 + 手动关闭；重试仅当 notice.retry 存在（安全重入操作），破坏性操作无重试。
 * 无自动消失计时器：手动关闭或重试成功后清除；重试失败更新 detail 并保留 notice。
 * 挂载于 App 渲染区末尾（不入 overlayOpen 名单，z-index: 90 结构值豁免——
 * tokens.test 断言⑥ 登记；模态遮罩 z100 族之上、顶栏之下）。
 */
import { dismissErrorNotice, store, useApp } from '../state/store';
import { errorTitle } from '../lib/error-map';

export function ErrorNotice(): JSX.Element | null {
  const notice = useApp((s) => s.errorNotice);
  if (notice === null) return null;

  const onRetry = async (): Promise<void> => {
    if (notice.retry === undefined) return;
    try {
      await notice.retry();
      dismissErrorNotice();
    } catch (err) {
      // 重试失败：更新详情并保留 notice（标题重新映射，原始消息只进详情）
      store.set({
        errorNotice: {
          title: errorTitle(err),
          detail: err instanceof Error ? err.message : String(err)
        }
      });
    }
  };

  return (
    <div className="error-notice" role="alert">
      <div className="error-notice-title">{notice.title}</div>
      {notice.detail !== undefined && (
        <details className="error-notice-details">
          <summary>详情</summary>
          <div className="error-notice-detail">{notice.detail}</div>
        </details>
      )}
      <div className="error-notice-actions">
        {notice.retry !== undefined && (
          <button className="btn btn-sm btn-primary" onClick={() => void onRetry()}>
            重试
          </button>
        )}
        <button className="btn btn-sm" onClick={dismissErrorNotice}>
          关闭
        </button>
      </div>
    </div>
  );
}
