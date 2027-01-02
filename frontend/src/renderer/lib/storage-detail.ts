/**
 * 存储体检展示纯函数（0.15.0 批次 4 C71，设计 §1.5）：字节格式化 + 媒体细分行组合。
 * 零依赖零 DOM——node 环境直接单测；formatBytes 为 SettingsDialog 既有口径的唯一来源
 * （B/KB/MB 三档——原组件内局部函数收编入本模块，既有消费点全部零变化）。
 */

/** 字节数 → 可读单位（B/KB/MB）——SettingsDialog 既有 formatBytes 口径逐字收编（零漂移单一来源） */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/**
 * 媒体细分行值组合（PRD C71 定稿逐字）：「图片 {x} · 视频 {y} · 音频 {z}」。
 * 全零恒渲染 0 B 三值（OQ8④ 诚实展示）；flat 布局三值 0 同族形态。
 */
export function formatMediaDetailLine(images: number, videos: number, audio: number): string {
  return `图片 ${formatBytes(images)} · 视频 ${formatBytes(videos)} · 音频 ${formatBytes(audio)}`;
}