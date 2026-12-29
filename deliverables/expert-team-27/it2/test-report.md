# it2 测试报告 — 品牌与法务（v0.38.0）｜ IS_PASS

> 日期：2026-12-29 ｜ 口径：全量实跑 + 机械核验（cd 绝对路径 ✓ / head-vs-head 未涉 / wc 尾换行 ✓ / tasklist 未涉 / JSON 反斜杠未涉）

## 1. 全量测试

- `npm test`（vitest run）：**150 文件 / 2439 例全绿**（起点 149/2427 → +1 文件 +12 例：brand-legal-guards.test 12 例）。
- `npm run typecheck`：exit 0（一次通过零修复）。

## 2. 守护钉受控更新（四处同步 + 设置元数据钉）

- overlayOpen **24→25**：App.tsx 名单第 25 项（isConfirmDialogOpen() 后追加 isAboutDialogOpen()）+ shortcuts.test :1128 标题链/:1145 成员断言+计数钉 toBe(25) + batch6 canary :144 期望串同轮同步（C106 同类第七实例登记；it1 首跑红根因=漏此钉，本轮双钉原子）——全绿。
- closeTopLayer 插位：settingsOpen 之前（shortcutHelp 之后）——shortcut-table 头注链+终态序表+实现三点同轮；插位理由 = 关于面浮于设置面之上上层先关。
- 设置元数据钉：settings-search.test 分区清单十→十一 + 行数 33→34；settings-dialog.test ids += about-entry + divider 计数 8→9——随批同步全绿。
- 新增守护件 brand-legal-guards.test 12 例：icon.ico magic+4 条目+PNG 签名 / yml win.icon+copyright+signAndEditExecutable / 生成脚本+托盘常量 / LICENSE+THIRD-PARTY-NOTICES+legal-texts+package.json / 关于面五锚点。
- 恒定零触（全量绿即证）：shortcuts 注册表 9 / icon-paths 30（零新图标——关于面零图标复用族）/ tokens 13 / 依赖 runtime 9 + dev 12 冻结 / store.ts 零触碰。

## 3. 机械核验 + 打包实测

- **signAndEditExecutable 实测**：true → **失败**（winCodeSign 归档 darwin 符号链接 libcrypto.dylib/libssl.dylib 非管理员无 SeCreateSymbolicLink 特权 7za 解包中止；原注释归因「macOS 特有」修正为跨平台面）→ 回退 false 复跑 **EXIT=0**。限制登记：exe 本体图标嵌入（rcedit）待签名基建；NSIS 安装器图标经 NSIS 自身（installerIcon 派生 win.icon）不受影响。
- **镜像探测**：`ELECTRON_BUILDER_BINARIES_MIRROR` 未设置；缓存命中 electron-v33.4.11-win32-x64.zip + nsis-3.0.4.1/nsis-resources-3.4.1（v0.18.0 双缓存先例复现）；winCodeSign 未缓存（false 不触发签名工具链）——零网络依赖零镜像引入。
- **产物**：`release\LocalKnowledgeBase-setup-0.38.0.exe`（85,303,086 B）+ `release\LocalKnowledgeBase-portable-0.38.0.exe`（85,101,914 B）——打包完成核验通过。
- **win.icon 生效证据**：构建日志 grep `default Electron icon|application icon` **零命中**（警告消除）；define 注入核验：out/renderer bundle `__APP_VERSION__` 残留 0 + `"0.38.0"` 落位 + 「关于本地知识库」/许可摘要在 bundle。
- global.css 注释平衡：`/*` 438 = `*/` 438（node 口径；EOF append-only 关于分区恰一对开闭）；6139→6170 行；零裸 hex（全 token）。
- 托盘常量：脚本再生与现行 tray-icon.ts base64 **逐字节一致**（deflate level 9 同谱；像素网格逐位对账恒等）——常量零改动仅头注登记再生源。

## 4. 关于面运行时可达性走查面登记（rig 面——vitest node 环境零 UI）

路径：顶栏「设置」→ SettingsDialog 滚动至底部「关于」分区 → 「版本与许可…」按钮 → AboutDialog 模态（v0.38.0 + MIT 摘要 + 隐私政策五段 + 第三方声明四段）→ Esc/「关闭」关闭（closeTopLayer aboutDialog 层先于 settings——上层先关）。视觉/交互核验归末版联验 rig 第二波。

## 5. 验收对照（PRD §3）

1. AC-1 品牌资产：icon.ico 4 条目 + win.icon 接线 + 警告消除 + copyright 对齐 ✓
2. AC-2 signAndEditExecutable：true 实测失败回退 false + 限制登记 ✓
3. AC-3 镜像探测：登记零网络依赖 ✓
4. AC-4 法务三件套：LICENSE/THIRD-PARTY-NOTICES/隐私政策在册 + 关于面可达 ✓
5. AC-5 关于面：版本号 define 注入 + 隐私/第三方 + 设置面入口 ✓
6. AC-6 守护钉：24→25 四处 + 设置元数据钉全绿 ✓
7. AC-7 基线 2427→2439 只增 / typecheck 零错 / 零依赖 ✓