# ADR-006: C94 MCP 读写权限开关（CLI 参数传输 + 调用期拒绝）

> 状态：**Accepted**（编排者门禁核定 2026-12-24——批 3 Phase 2；草案来源 = batch3/system-design.md §13.3 verbatim 编译）
> 关联：architecture §1.5 隔离边界三保证/Notion 管控思想（prd [E-4.1]）

## 决策

开关落 config mcp 段（allowWrites 零键增量缺省 true）；传输 = McpManager spawn CLI 参数 --no-write-tools（MCP 进程零接触应用配置——隔离边界不破）；生效 = 子进程重启即时（目录切换重启先例族）+ 状态栏披露；拒绝 = 写工具调用期 isError 披露（tools/list 稳定——agent 可预测面）；其余 mcp 段字段变更零自动重启（范围控制）。

## 备选与否决

- MCP 直读 config.json 案（否决——隔离边界违反）
- 运行时 IPC 回查询案（否决——MCP 独立运行场景应用关闭即失效，spec L13 冲突）
- 注册期过滤案（否决——列表不稳定 + 「拒写并披露」语义不直读）

## 后果

外部 Agent 写权限用户可控（Notion 管控叙事落地）；既有 14 工具行为零退化；逐工具粒度 = 批 3+ 议题。