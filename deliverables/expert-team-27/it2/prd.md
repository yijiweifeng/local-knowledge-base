# it2 PRD — 品牌与法务（v0.38.0，expert-team-27 迭代 2/5）

> 日期：2026-12-29 ｜ 范围：DECISION-LOG 在册两项 CR-01（图标与品牌资产）+ CR-04（法务三件套 + 关于面）
> 决策 #3：关于面随 it2 落地，提前承接 CR-15 版本号显示面

## 1. 背景与现状去重

- **CR-01 现状锚点**（实读）：`electron-builder.yml` 无 win.icon（构建日志实证 `default Electron icon is used reason=application icon is not set`）；`signAndEditExecutable: false`（原注释归因 winCodeSign darwin 符号链接——实测修正见 §6）；`copyright: local_knowledge_base` 与持权者不齐；托盘双档 PNG base64 vendored（`src/main/tray-icon.ts`，teal #0d9488 = --accent token）。
- **CR-04 现状**：仓库根零 LICENSE / 零 THIRD-PARTY-NOTICES；`package.json license: MIT` 已在册但 `author: local_knowledge_base team` 与持权者不齐；零关于面（版本号无显示面，CR-15 承接面缺位）；渲染层无法读仓库文件（法务文案需 vendored）。
- **去重核验**：全库零「关于/About」模态撞名（grep 实证）；设置面十分区无关于分区；palette 零 about 动作（单入口裁定成立）。

## 2. 目标（用户价值）

应用有品牌脸面（图标不再用默认 Electron 图标）+ 法务合规基线（MIT 许可/第三方声明/隐私政策在册且应用内可达）+ 版本号可见面（用户报障/对账有版本号锚）。

## 3. 需求条目（验收口径）

- **AC-1 品牌资产**：`scripts/generate-app-icon.mjs`（仓库内持久、零 npm 依赖）生成 `build/icon.ico`（16/32/48/256 多尺寸 PNG 压缩条目）+ 托盘双档 base64 常量块；`electron-builder.yml` 接线 `win.icon: build/icon.ico`；构建日志 `default Electron icon` 警告消除；copyright 与 LICENSE 持权者一致。
- **AC-2 signAndEditExecutable 实测**：true 实测打包（成功则启用登记；失败回退 false 并登记「exe 本体图标待签名基建」限制——NSIS 安装器图标经 NSIS 自身仍生效）。
- **AC-3 镜像探测**：`ELECTRON_BUILDER_BINARIES_MIRROR` 探测并登记（勿引入网络依赖）。
- **AC-4 法务三件套**：LICENSE（MIT © 2026 yijiweifeng，用户裁定 D5）/ THIRD-PARTY-NOTICES.md（直接依赖逐一 + Electron + 运行时引擎 yt-dlp/ffmpeg 许可与下载源，源码实读）/ 隐私政策（本地优先叙事 + 出网面诚实披露）。
- **AC-5 关于面**：新模态 AboutDialog——版本号（vite define __APP_VERSION__ 注入，零新 IPC 频道）+ 隐私政策全文 + 第三方声明；入口 = 设置面「关于」分区按钮（登记决策）；文案 vendored `lib/legal-texts.ts`。
- **AC-6 守护钉受控更新**：overlayOpen 24→25 四处同步（shortcut-table 头注/closeTopLayer 插位/App 名单/shortcuts.test :1128+:1145 + batch6 canary :144 双钉同轮）；settings 元数据钉（分区清单/行数/divider 计数）随批同步。
- **AC-7 测试基线只增不减**：≥2427 例；typecheck 零错；零新增 npm 依赖。

## 4. 非目标（登记）

- mac/linux 图标（.icns/.png 512）：本轮仅 win.icon 接线（pack --win）；跨平台图标登记未尽事项。
- exe 本体图标嵌入：待签名基建（signAndEditExecutable 实测回退，§6 登记）。
- 更新检查/自升级面：零实现（隐私政策披露口径「后续版本引入将另行披露」）。
- palette about 动作：单入口裁定（关于面低频非工作流动线）。

## 5. 范围修正登记

无（开工前实读去重通过；CR-01/CR-04 均为 DECISION-LOG 在册真实缺口）。

## 6. 实测修正登记（signAndEditExecutable）

true 实测**失败**：winCodeSign 归档含 darwin 符号链接（libcrypto.dylib/libssl.dylib），非管理员/未开开发者模式无 SeCreateSymbolicLink 特权即 7za 解包中止——原 yml 注释归因「macOS 特有」修正为**跨平台面**（Windows 同样触发）。回退 false；exe 本体图标待签名基建；NSIS 安装器图标不受影响（installerIcon 派生自 win.icon 经 NSIS 自身嵌入）。详见 test-report §3。