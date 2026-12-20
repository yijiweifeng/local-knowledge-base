/**
 * 标签色板浮卡（0.13.0 批次 5-2 C46，设计 1.7.2）：八色网格（TAG_COLOR_KEYS 单一来源）
 * + 「无颜色」项（= null 清除键）；定位 = 锚点 rect 派生 fixed 坐标（HoverPreviewCard
 * 定位手法同款：右侧优先、窄窗翻转、视口夹取）；点选即生效（store.setTagColor——
 * prefs 落盘 + tagColors 切片实时刷新免重启）；选中/Esc/点击外部关闭。
 * 非模态浮卡不入 overlayOpen（inNoteFind 先例）；禁自建 window Esc 监听（共享约定——
 * Esc 关闭走注册表 closeTopLayer tagColorPicker 层，advancedFilter 之后插入）。
 * 笔记 .md 零触碰、颜色不进指纹不进同步（D3）。
 */
import { TAG_COLOR_KEYS } from '../../shared/constants';
import { closeTagColorPicker, run, setTagColor, useApp } from '../state/store';

/** 浮卡宽度（与 CSS width 同值，定位计算基准） */
const PICKER_WIDTH = 176;
/** 估算高（top clamp 基准；卡片实际高度随内容自适应） */
const PICKER_EST_HEIGHT = 140;
/** 卡与锚点间距 */
const PICKER_GAP = 6;
/** 视口上下留边 */
const VIEWPORT_MARGIN = 8;

export function TagColorPicker({ anchor }: { anchor: DOMRect | null }): JSX.Element | null {
  const tag = useApp((s) => s.tagColorPickerTag);
  const tagColors = useApp((s) => s.tagColors);
  if (tag === null) return null;
  const currentKey = tagColors[tag];

  // 定位：默认锚点右侧 +6px；右侧空间不足翻转到左侧；top 对齐锚点顶并 clamp 进视口
  let left = PICKER_GAP + 4;
  let top = VIEWPORT_MARGIN;
  if (anchor !== null) {
    left = anchor.right + PICKER_GAP;
    if (window.innerWidth - anchor.right < PICKER_WIDTH + PICKER_GAP * 2) {
      left = anchor.left - PICKER_WIDTH - PICKER_GAP; // 窄窗翻转
    }
    top = Math.min(
      Math.max(anchor.top, VIEWPORT_MARGIN),
      Math.max(window.innerHeight - PICKER_EST_HEIGHT - VIEWPORT_MARGIN, VIEWPORT_MARGIN)
    );
    if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN; // 左侧翻转仍越界时贴边兜底
  }

  /** 点选即生效：设色/清除 → 关浮卡（选中即关——设计 1.7.2）；失败经 run 落状态栏 */
  const pick = (colorKey: string | null): void => {
    void run(async () => {
      await setTagColor(tag, colorKey);
    });
    closeTagColorPicker();
  };

  return (
    <>
      {/* 透明全屏背景：点击外部关闭（浮卡卡片 z 序在其上） */}
      <div className="tag-color-backdrop" onMouseDown={() => closeTagColorPicker()} />
      <div className="tag-color-picker" style={{ left, top }}>
        <div className="tag-color-grid">
          {TAG_COLOR_KEYS.map((key) => (
            <button
              key={key}
              className={`tag-color-swatch tag-color-${key}${currentKey === key ? ' active' : ''}`}
              title={key}
              aria-label={`颜色 ${key}`}
              onClick={() => pick(key)}
            />
          ))}
        </div>
        <button
          className={`tag-color-none${currentKey === undefined ? ' active' : ''}`}
          onClick={() => pick(null)}
        >
          无颜色
        </button>
      </div>
    </>
  );
}