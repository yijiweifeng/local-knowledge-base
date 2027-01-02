/**
 * C31 悬浮预览卡片（批次 2 T04，设计 1.7.2）：position: fixed 悬浮卡
 * （脱离 .item-list 的 overflow 裁剪；坐标由 ItemList 以行 getBoundingClientRect() 计算后经 props 传入）。
 * pointer-events: none 永不拦截点击/悬停——行点击直达（P1 口径由样式保证而非事件逻辑）；
 * z-index 40 阶梯登记（高于批量操作栏 5、低于同步面板 60 与遮罩 100）。
 * 零交互：卡片不响应点击（P2「点击打开」本期不做，降低误触）。
 */
import type { NoteType } from '../../shared/types';
import { PREVIEW_EMPTY_TEXT } from '../../shared/preview-text';

/** 类型徽标文案（与 ItemList 的 TYPE_LABEL 同源同文案；跨组件 import 会成环，本地登记） */
const TYPE_LABEL: Record<NoteType, string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 预览卡展示数据（定位坐标 + 内容；陈旧命中降级时 type/updatedAt 缺省不渲染对应行） */
export interface HoverPreviewData {
  /** fixed 定位 left（px，ItemList 计算：默认行右侧 +8px，右侧空间不足翻转到行左侧） */
  left: number;
  /** fixed 定位 top（px，行顶对齐并 clamp 进视口，上下留 8px） */
  top: number;
  /** 标题（陈旧命中降级时用 hit.id 兜底文案，UNCLEAR-11） */
  title: string;
  /** 类型（渲染徽标；降级场景 undefined 不渲染） */
  type?: NoteType;
  /** 更新时间（ISO 字符串；降级场景 undefined 不渲染时间行） */
  updatedAt?: string;
  /** 纯文本摘要（extractPreviewText 产出；空串显示 PREVIEW_EMPTY_TEXT） */
  summary: string;
  /** link 类型原始 URL（摘要行前拼接展示，PRD 口径；非 link 或缺省不渲染） */
  url?: string;
}

export function HoverPreviewCard({ data }: { data: HoverPreviewData }): JSX.Element {
  return (
    <div className="hover-preview-card" style={{ left: data.left, top: data.top }}>
      <div className="hover-preview-head">
        <span className="hover-preview-title">{data.title}</span>
        {data.type !== undefined && (
          <span className={`badge badge-${data.type}`}>{TYPE_LABEL[data.type]}</span>
        )}
      </div>
      {data.updatedAt !== undefined && (
        <div className="hover-preview-meta">更新于 {data.updatedAt.slice(0, 16).replace('T', ' ')}</div>
      )}
      {data.url !== undefined && data.url.length > 0 && (
        <div className="hover-preview-url">{data.url}</div>
      )}
      {/* 空摘要文案判定在组件层（纯函数只负责 body → 文本，设计 1.7.1） */}
      <div className="hover-preview-summary">
        {data.summary.length > 0 ? data.summary : PREVIEW_EMPTY_TEXT}
      </div>
    </div>
  );
}