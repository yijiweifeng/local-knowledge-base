# ops 打包轮报告 — LocalKnowledgeBase v0.30.0（expert-team-24）

> 角色：运维交付专家「卜宕机」（MVP 开发专家团）｜ 日期：2026-12-26
> 仓库：`E:\workspace\商城\knowledge-base`（基线 v0.29.0 → 本轮 bump 0.30.0；我是唯一 bump 承载者）
> 性质：**打包轮**——version bump + CHANGELOG 承载 + 构建 + 产物验证；仅打包不装机不启动不自启
> 前置门禁（任务书宣告，本轮独立复跑互证）：QA pass（P0=0，总档 Bronze）+ 测试基线 2345/2345 绿 + tsc 净 + build 通过
> 改动面：src\main\video-cookies.ts（新）/ video-fetcher.ts / ipc-handlers.ts / VideoSaver.tsx + 3 测试文件（git status 实测恰 4 改 + 4 新，零越界）

---

## 1. version bump 证据（唯一源码配置变更面）

| 项 | 值 | 自证 |
|---|---|---|
| package.json version | 0.29.0 → **0.30.0** | git diff 单行：`1 file changed, 1 insertion(+), 1 deletion(-)`，恰 version 行；node JSON.parse 自验 version=0.30.0 |
| deps 面 | runtime 9 / devDeps 12——**零触** | JSON.parse 后 Object.keys 实测 9/12 |
| 受保护配置 | electron-builder.yml / package-lock.json / tsconfig×3 / vitest.config.ts / electron.vite.config.ts | git status 零命中（AC-12 兑现） |

## 2. CHANGELOG 承载

`## [0.30.0] - 2026-12-26` 顶部插入（体例沿 [0.29.0] 同构）：Added 七条（抖音/小红书多平台下载 F1-F3 / 抖音无水印 AC-3 / 隐窗 cookie 引导方案 B / FORMAT_SPEC avc1 护栏 / 中文错误映射单点 mapVideoError / placeholder 文案 AC-11 唯一 UI 改动 / 测试面三文件）+ 批末收官对账节（2345 全绿实证 / 受保护面改动清单 / 零新增依赖 / Bronze 评级沿用披露）。前 4 行（标题 + 导语）零回改。

## 3. 打包口径与环境（历史批先例承用）

- **链路**：`npm run build`（build:mcp esbuild → dist-mcp/bin.js 1,119,968 B；electron-vite 三束：main 596.70 kB / preload 20.48 kB / renderer JS 1,719.07 kB + CSS 159.66 kB，exit 0）→ electron-builder 24.13.3 **wrapper 口径**（`Temp\kb-pack-017\eb-wrapper.cjs`，defaultApp=true + noAsar=true——用前存在性预检通过；「npx electron-builder --win」直连因 yargs hideBin × Electron node 模式缺陷在册不可用）`--win` nsis+portable 双 target，exit 0。
- **PATH 注入**：node-v26（E:\tool\node-v26\node-v26.15.1-win-x64）+ node_modules\7zip-bin\win\x64（**/e/ 风格**——E:/ 风格 which 不识别坑在册预防；7za.exe 在位实证）。devshim 未现——循 iter-3/4 在册判定（历史环境产物），实际生效 = 7zip-bin + node-v26 + wrapper 三件，构建 exit 0。
- **环境**：electron=33.4.11 / os=10.0.26300 / win x64；缓存全命中零网络（日志零 download/error 行）；警告两条均存量面（default Electron icon + 无本轮新增）。
- **构建窗纪律**：bump 后重跑 build 保证 asar 内版本为 0.30.0（实证见 §5）；临时面仓外（日志落 Temp\kb-pack-030\）。

## 4. 测试基线复跑（批末对账互证）

`npx vitest run` 独立复跑：**139 文件 / 2345 收集 / 2345 通过 / 0 失败**（10.24s）——与任务书基线 2345/2345 精确一致；对 v0.29.0 基线 136/2324 增量 = +3 文件 / +21 例（三新测试文件承载），零弱化。

## 5. 产物核验（字节 + SHA256 + latest.yml + 三向对账）

| 产物 | 大小（字节） | SHA256 | 版本面 |
|------|------|--------|--------|
| release\LocalKnowledgeBase-portable-0.30.0.exe | 85,103,228 | `75319a57a47d7cdd02776d5662d15b322b0dcd384544fe3919af4de1c26b25e7` | — |
| release\LocalKnowledgeBase-setup-0.30.0.exe | 85,326,564 | `36b20707e5017eb1c471cf6492d935459449ef24161a63bab45dbd39d692ba1f` | — |
| release\LocalKnowledgeBase-setup-0.30.0.exe.blockmap | 89,174 | — | 配套 |
| release\latest.yml | 367 | — | version=0.30.0；size=85,326,564 与 setup 包全等；sha512 base64 node crypto 独立重算全等 **MATCH=true** |

- **asar 版本面**：win-unpacked\resources\app.asar（26,361,597 B）内 package.json version=0.30.0（字节偏移 950242 实证）。
- **extraResources 核验**：win-unpacked\resources\mcp\bin.js 与 dist-mcp\bin.js 字节全等（1,119,968 B，cmp IDENTICAL）。
- **三向对账**：package.json（0.30.0）= CHANGELOG（[0.30.0]）= 包内版本（asar 0.30.0 / latest.yml 0.30.0）——全等通过。

## 6. 与 0.29.0 量级对比

| 产物 | 0.29.0 | 0.30.0 | 增量 |
|------|--------|--------|------|
| portable | 84,947,000 | 85,103,228 | **+156,228** |
| setup | 85,170,390 | 85,326,564 | **+156,174** |

双 target 增量高度一致（差 54 B）——内容面均匀增量的强证；量级与本轮改动面相称（video-cookies.ts 新模块 4.5 kB + video-fetcher 错误映射 +81 行 + renderer JS +10.09 kB + main +3.76 kB，经 NSIS/LZMA 压缩对齐后呈 +156 kB 级）。历史趋势参考：0.21.0→0.29.0 八轮累计 +224 kB（均值 +28 kB/轮），本轮 +156 kB 为特性轮量级（新模块 + 映射单点），非异常膨胀。

## 7. 纪律自证

- **仅打包不装机不启动不自启**：未运行 setup 安装器、未启动 portable、未写注册表/启动项；本轮零进程启动（金丝雀 smoke 非本轮义务，未执行）。
- **零 git 提交**：全程未执行 git commit（工作树改动留待用户裁定）；git diff/status 仅只读取证。
- **不动 electron-builder.yml（AC-12）**：git status 零命中实证。
- **零新增依赖**：runtime 9 / devDeps 12 实测完形；抖音走 yt-dlp 既有提取器，隐窗为 Electron 内置 API。
- **真实库零触达**：本轮零启动面，结构性保证。
- **临时面仓外**：构建/打包日志落 Temp\kb-pack-030\；wrapper 复用 Temp\kb-pack-017\（存在性预检通过）。

## 8. RoleVerdict 结构化裁决

```
verdict: pass
blocking: []
advisory:
  - devshim 未现（循 iter-3/4 在册判定为历史环境产物；实际生效 7zip-bin+node-v26+wrapper 三件，构建 exit 0）
  - 产物增量 +156 kB 级较往轮均值（+28 kB/轮）偏高——双 target 增量一致性 + 源面增量实证为均匀内容增量，归因压缩对齐；如后续轮出现同源面复包增量漂移再行深查
  - 装机待用户裁定（本轮仅打包；DEPLOY 口径沿先例「装机需用户另行确认」）
evidence:
  - package.json 单行 diff（git diff 1 insertion/1 deletion）+ JSON.parse version=0.30.0 / deps 9 / devDeps 12
  - vitest 139 文件/2345 通过/0 失败（本轮独立复跑 10.24s）
  - 打包日志 Temp\kb-pack-030\pack.log exit 0（electron-builder 24.13.3 / electron 33.4.11）
  - SHA256：portable 75319a57…26b25e7 / setup 36b20707…d2ba1f；latest.yml sha512 独立重算 MATCH=true + size 全等
  - asar 内 version=0.30.0（偏移 950242）+ mcp bin.js cmp IDENTICAL（1,119,968 B）
  - 受保护配置 git status 零命中（electron-builder.yml / package-lock / tsconfig×3 / vitest.config / electron.vite.config）
```