/**
 * C34 图片放大浮层（50 迭代计划批次 1 T02，设计 1.5）：全屏暗遮罩 + 居中等比放大
 * （object-fit: contain 适配窗口）。关闭路径三选一：点击遮罩 / Esc（closeTopLayer
 * lightbox 层——浮层组件禁止自建 window Esc 监听，共享约定）/「关闭」按钮（文案定稿）。
 * 加载失败显示占位文案「图片加载失败」（与既有 img-fallback 口径一致）；多图独立开合
 * ——store.lightboxSrc 单一来源，关闭即清、再开即新（无状态残留）。
 * 零写零 IPC：图片字节走既有 kbmedia:// 协议 / 外部 URL 原样；放大前后笔记 .md 不变。
 */
import { useState } from 'react';
import { closeLightbox, useApp } from '../state/store';

export function ImageLightbox(): JSX.Element | null {
  const src = useApp((s) => s.lightboxSrc);
  /** 失败按 src 记忆（换图自动复位——多图独立开合无状态残留） */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src === null) return null;
  const failed = failedSrc === src;

  return (
    <div className="lightbox-mask" onClick={closeLightbox}>
      <div className="lightbox-body" onClick={(e) => e.stopPropagation()}>
        {failed ? (
          <span className="lightbox-fallback">图片加载失败</span>
        ) : (
          <img className="lightbox-img" src={src} alt="放大查看" onError={() => setFailedSrc(src)} />
        )}
      </div>
      <button className="btn lightbox-close" onClick={closeLightbox}>关闭</button>
    </div>
  );
}