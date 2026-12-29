# it2 设计 — 品牌与法务（v0.38.0）

## §1 数据流（store.ts 零触碰红线）

- 关于面开合态：`lib/about-dialog.ts` 模块级信号源（C-19 裁定承接 recall-dialog.ts 体例逐字——单键 {open} 状态直持 + tryClose 层消费 + useSyncExternalStore 消费面）；零任务锁纯浏览面（closeTopLayer 即关——recallDialog 零锁族同口径）。
- 版本号：`electron.vite.config.ts` 构建期读 package.json version → renderer `define.__APP_VERSION__` 注入（零新 IPC 频道）；AboutDialog 消费 `typeof __APP_VERSION__ === 'string'` 守卫回落 'dev'（非构建上下文防御）。
- 法务文案：`lib/legal-texts.ts` vendored 三常量（PRIVACY_POLICY_TEXT / THIRD_PARTY_NOTICES_TEXT / LICENSE_SUMMARY_TEXT）——渲染层无法读仓库文件，权威源 = 仓库根 LICENSE/THIRD-PARTY-NOTICES.md（两文件同轮同步纪律）。

## §2 新增模块

| 文件 | 职责 | 纪律 |
|---|---|---|
| `scripts/generate-app-icon.mjs` | ICO 封装（ICONDIR + ICONDIRENTRY×4 + PNG 数据区）+ PNG 最小编码（IHDR/IDAT zlib-deflate/IEND + CRC32）+ 托盘双档 base64 输出 | 零 npm 依赖（node:zlib/node:fs）；全部条目头在前 + PNG 数据区在后（ICO 规范，首跑交错布局踩坑登记）；扫描线落位 +1（filter 字节占位，首跑 off-by-one 踩坑登记） |
| `src/types/app-version.d.ts` | __APP_VERSION__ 全局声明 | gray-matter.d.ts 同族非模块全局声明件 |
| `src/renderer/lib/legal-texts.ts` | 隐私政策/第三方声明/许可摘要三常量 | vendored（tray-icon base64 先例同族）；权威源分立登记 |
| `src/renderer/lib/about-dialog.ts` | 信号源七件套：get/subscribe/useSyncExternalStore/isAboutDialogOpen/open/close/tryClose | recall-dialog.ts 体例；无 busy（零异步面） |
| `src/renderer/components/AboutDialog.tsx` | 版本行 + 许可摘要 + 隐私政策 + 第三方声明三段模态 | modal-mask/modal 家族（RecallDialog 骨架）；零自建 Esc 监听（共享约定）；.modal 既有 max-height/overflow 承载滚动 |

## §3 接线清单（C-19 四处同步义务 + 设置元数据钉）

1. **shortcut-table.ts**：头注链（CR-04 条目）+ 终态序表插位（shortcutHelp 之后 settings 之前）+ closeTopLayer 实现插位（tryCloseAboutDialog() 于 `if (s.settingsOpen)` 前）+ import。插位理由：主入口在设置面「关于」分区，关于面浮于设置面之上——Esc 先关关于再关设置（上层先关语义链）；确认对话框保持浮层组首零扰动（CR-08 既有裁定不动）。
2. **App.tsx**：lib import（confirm-dialog 后）+ 组件 import（ConfirmDialog 后）+ 订阅（confirmDialogOpen 后）+ overlayOpen 名单第 25 项（isConfirmDialogOpen() 后追加 `|| isAboutDialogOpen()`）+ 挂载（ConfirmDialog 后——DOM 序 SettingsDialog 后，同 z100 族 paint 在上）。
3. **SettingsDialog.tsx**：「关于」分区（client-example 行后、modal-actions 前）sectionVisible('关于') + show('about-entry') 按钮 openAboutDialog()；**settings-search.ts** SETTINGS_ROWS += `{ id: 'about-entry', label: '关于', section: '关于' }`。
4. **守护钉受控更新**：shortcuts.test :1128 标题链 += it2 24→25、:1145 注释+toBe(25)+成员断言 isAboutDialogOpen()；batch6 canary :144 期望串 24→25（C106 同类第七实例）；settings-search.test 分区清单十→十一 + 行数 33→34；settings-dialog.test ids += about-entry + divider 计数 8→9。
5. **global.css**：EOF append-only 关于对话框分区（恰一对开闭标记 437→438 守恒；零裸 hex 全 var token——版本行 --accent、正文 --text-dim）。

## §4 文案面（verbatim 登记）

「关于本地知识库」「v{version}」「MIT License · Copyright (c) 2026 yijiweifeng」「隐私政策」「第三方声明」「关闭」；设置面分区题「关于」行题「关于」按钮「版本与许可…」hint「版本号、MIT 许可、隐私政策与第三方声明。」；隐私政策五段（本地优先/无账号/无遥测/网络请求披露/MCP 服务）；第三方声明四段。

## §5 落位

- 图标图形：teal 几何「打开书本」（双页自中央书槽向两侧上方展开 + 实色基座）；色值双 token（页面 #0d9488 = --accent、基座 #0f766e = --accent-strong，零新增色）；16×16 网格整数倍最近邻放大（48=3×/256=16×）零模糊。
- 托盘图形：「下箭头落入托盘 U 形」逐像素保留（收集功能语义与托盘绑定，应用图标才是品牌面）；脚本再生逐字节核对一致（tray-icon.ts 常量零改动仅头注登记再生源）。
- 关于面入口：设置面「关于」分区（登记决策——语义归属设置面；用户心智「设置→关于」惯例）。