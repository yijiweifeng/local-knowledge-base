/**
 * 拖拽/粘贴媒体提取与文案组合纯函数模块（0.14.0 批次 3 C59，设计 1.11/D4）：零 DOM 依赖、
 * 零 store——File 为结构化输入（node 测试以 { name, type, size } 鸭子类型 stub 可测）。
 *
 * 分组口径（extractMedia，D4 钉死）：
 * - 图片 = file.type.startsWith('image/')（extractImages 既有口径原样内联——不改动现状图片判定）；
 * - 视频/音频 = 扩展名 name.toLowerCase() 末段（含点）∈ VIDEO_EXTS/AUDIO_EXTS 白名单
 *   （shared/constants 迁入双端同源——大小写不敏感：.MP4/.WAV 大写形态入流程，口径单测钉死）；
 * - 其余入 ignored（静默跳过零错误噪音——与图片分支现状同构；P1 披露顺延登记）；
 * - 分组互斥：一文件同时 MIME image/ 且扩展名音视频（罕见构造）→ 图片判定先行。
 *
 * 护栏（MEDIA_DRAG_MAX_BYTES = 200MB，渲染层前置）：交互护栏非安全边界（UNCLEAR-8——主进程
 * media-service bytes 函数不重复限长；IPC 大缓冲内存压力如实披露，OQ7 口径）；超限文件
 * 不进插入流程 + 状态栏中文提示（buildOversizeMessage 独立追加——主文案后空格拼接）。
 */
import { AUDIO_EXTS, VIDEO_EXTS } from '../../shared/constants';

/** 拖拽护栏阈值（200MB——渲染层前置；超限跳过 + 中文提示） */
export const MEDIA_DRAG_MAX_BYTES = 200 * 1024 * 1024;

/** 媒体分组提取结果（分组互斥——图片 MIME 判定优先；ignored 静默跳过） */
export interface MediaGroups {
  images: File[];
  videos: File[];
  audios: File[];
  ignored: File[];
}

/** 扩展名提取：name 末段 `.` 起（含点、小写化）；无点 → ''（白名单不命中 → ignored） */
function extensionOf(name: string): string {
  const idx = typeof name === 'string' ? name.lastIndexOf('.') : -1;
  return idx < 0 ? '' : name.slice(idx).toLowerCase();
}

/**
 * 媒体提取三分组 + ignored：图片 MIME 判定优先（既有口径）；视频/音频扩展名白名单
 * （大小写不敏感）；其余静默忽略。
 */
export function extractMedia(files: File[]): MediaGroups {
  const groups: MediaGroups = { images: [], videos: [], audios: [], ignored: [] };
  for (const file of files) {
    if (file.type.startsWith('image/')) {
      groups.images.push(file); // 图片判定先行（分组互斥——MIME 优先于扩展名）
      continue;
    }
    const ext = extensionOf(file.name);
    if (VIDEO_EXTS.has(ext)) {
      groups.videos.push(file);
      continue;
    }
    if (AUDIO_EXTS.has(ext)) {
      groups.audios.push(file);
      continue;
    }
    groups.ignored.push(file); // 非白名单静默跳过（与图片分支现状同构——零错误噪音）
  }
  return groups;
}

/**
 * 插入文案三态组合（PRD 定稿逐字——buildDropInsertMessage，(0,0) → ''）：
 * 仅图 → 现状文案「已插入 {n} 张图片（保存笔记后生效）」逐字零回归；
 * 仅音视频 → 「已插入 {n} 个视频/音频文件（保存笔记后生效）」；
 * 混合 → 「已插入 {n} 张图片、{m} 个视频/音频文件（保存笔记后生效）」（零分句省略）。
 */
export function buildDropInsertMessage(imgCount: number, mediaCount: number): string {
  const img = Math.max(0, imgCount);
  const media = Math.max(0, mediaCount);
  if (img === 0 && media === 0) return '';
  if (media === 0) return `已插入 ${img} 张图片（保存笔记后生效）`;
  if (img === 0) return `已插入 ${media} 个视频/音频文件（保存笔记后生效）`;
  return `已插入 ${img} 张图片、${media} 个视频/音频文件（保存笔记后生效）`;
}

/**
 * 护栏跳过文案（k > 0）：「已跳过 {k} 个超过 200MB 限制的文件」；k <= 0 → ''。
 * 消费形态（D4 实现定夺）：独立追加——主文案后空格拼接；全跳过无插入 → 独立成条。
 */
export function buildOversizeMessage(k: number): string {
  if (k <= 0) return '';
  return `已跳过 ${k} 个超过 200MB 限制的文件`;
}