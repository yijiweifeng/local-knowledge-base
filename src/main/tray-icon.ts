/**
 * C102 托盘图标 vendored 资产模块（0.19.0 批 3 iter-5——主进程侧；system-design §5.2/§7.2
 * 常量追加段双落位登记：加速键常量归 shared/constants.ts 追加段，托盘图标常量（base64
 * 资产面）归本模块承载——icon-paths path 常量 vendoring 先例同族代码级 vendoring，
 * 零 npm 依赖红线不破；nativeImage.createFromDataURL = Electron 内置 API 消费面）。
 *
 * 仓库零既有图标资源实读核验（electron-builder.yml「无自定义图标」注释 +
 * win.signAndEditExecutable:false；build/ 仅 installer.nsh）→ vendored PNG base64 常量。
 * DESIGN §5.1「既有构建资源」口径与实读冲突——以 system-design §5.2 实读裁定为准（披露登记）。
 *
 * 图形 = teal 单色几何形（自绘像素网格——零第三方资产零许可面）：下箭头落入托盘 U 形
 * （「收集入收件箱」语义；收件箱/托盘语义载体）：
 * - 色值 #0d9488 = global.css token 分区 --accent 同源色值（global.css:29 在册；P0 双纪律：
 *   零 emoji 零紫粉——几何像素非 emoji 码位，base64 为二进制资产面非字符串字面量）；
 * - 双档高密度屏适配：16×16（标准 DPI）/ 32×32（高密度 2×）——tray-window 按屏幕
 *   scaleFactor ≥1.5 档选消费；32 档 = 16 网格 2× 最近邻放大（偶数坐标整数像素零模糊）；
 * - 视觉质量走查 = rig 面登记（本轮不验——批 3 Phase 4 rig 第二波核验面）。
 *
 * 生成方式登记：Temp 桌面脚本 PNG 最小编码（IHDR/IDAT zlib-deflate/IEND + CRC32 全链自验
 * ——签名/宽高/IEND/CRC 四真）；构建链零改动零依赖（非打包资产——源码常量直携）。
 *
 * v0.38.0 CR-01 再生源登记：scripts/generate-app-icon.mjs（仓库持久脚本，零 npm 依赖）
 * 接管双档再生——本常量块经脚本输出逐字节核对一致（deflate level 9 同谱），像素网格
 * 逐位对账恒等（托盘图形语义「下箭头落入托盘=收集入收件箱」保留裁定：托盘是收集功能
 * 面非品牌面，应用图标才是品牌面=书本；底色 --accent 同色已一致化）。再生命令：
 * node scripts/generate-app-icon.mjs（stdout paste-ready 常量块核对同步）。
 */

/** 16×16 标准 DPI 档（teal #0d9488 几何形——透明底；PNG 101 字节） */
export const TRAY_ICON_DATA_URL_STANDARD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAALElEQVR42mNgoCXgndLxH4SHoAEwjeiYIkMGJgyGGCDWvzjVDSMDiMVUC3wANxJjMZti+SoAAAAASUVORK5CYII=';

/** 32×32 高密度屏档（同图形 2× 最近邻——PNG 127 字节） */
export const TRAY_ICON_DATA_URL_HIGH_DPI = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAARklEQVR42mNgGAVkAt4pHf+R8agDRh0w/B2AbiEhPPwcQKxDBjwqRnPBKBgFo2DQZS+SzRt1wKgDRh0w6BxAbTz4HTDiAACC9ozQaDIGbgAAAABJRU5ErkJggg==';