# ADR-004: C95 AI 通道架构（主进程代理面 + 密钥边界 + SSE 自解析）

> 状态：**Accepted**（编排者门禁核定 2026-12-24——批 3 Phase 2；草案来源 = batch3/system-design.md §13.1 verbatim 编译）
> 关联：OQ4（OPEN-DECISIONS L11）/ADR-001（零依赖）/architecture §5 形态②

## 决策

AI 端点调用一律主进程代理（main/ai-client.ts）——密钥 safeStorage 专档（userData/ai-secret.enc）main 独占，渲染层零真实值（hasKey 派生面）；三频道（ai:ask/ai:cancel invoke + ai:stream 推送第 8 枚）；SSE 解析 = Node fetch + getReader + TextDecoder 行缓冲自研（零依赖）；错误五 kind 映射三分类语汇；RAG = 倒排 top-k snippet 级 + 显式选中全文级（发送面最小化）。

## 备选与否决

- 渲染层 fetch 案（否决——密钥必达渲染层违反「永不见真实值」）
- MCP 通道承载案（否决——C95 为应用内即问即答体验，外部 Agent 拉取语义不同构——prd L197 去重论证）
- 第三方 SSE 库案（否决——红线 + 先例自研能力充足）

## 后果

密钥静态加密优于思源 Token 明文现状（统一治理 = 批 3+ 议题）；流式渲染独立主链；会话态零落盘。