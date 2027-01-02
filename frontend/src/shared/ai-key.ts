/**
 * C95 AI 问答——密钥安全面纯函数（0.19.0 批 3；spec §4 OQ4 代理裁定 + system-design §2.2/§8
 * 终裁建议 / ADR-004 密钥边界）。
 *
 * 双端共用落位（ADR-001 方案 B）：main safeStorage 链（ai-key-store 专档读写 + ConfigSet
 * apiKey 三分支语义）与渲染层显示（toPublicConfig 派生面）双端消费。真实 safeStorage
 * 加密行为归 rig/e2e（测试面到纯函数/接口层为止——任务书口径；ai-answer.test it9-it12
 * 契约面：序列化扫描零命中真实值脱敏不变量）。
 *
 * toAiConfigPublic——脱敏公开面（思源 Token AppConfigPublic 先例同构——ipc.ts
 * 「siyuan.token 恒为空串，另附 hasToken」/ config-store.ts「真实 Token 只存在于主进程
 * 内存与磁盘，永不回渲染层」口径承接）：apiKey 恒空串 + hasKey = 真实值非空（存在性
 * 布尔披露——「未配置」引导态判据源）；enabled/baseUrl/model 透传（enabled 缺省 false
 * ——EARS「默认关闭」语义）。
 *
 * resolveAiKeyPatch——密钥补丁三分支（思源 Token 同款语义族——ipc.ts SiyuanConfigPatch
 * 「token 省略=保持、空串=清除」先例）：undefined=保持现值 / ''=清除 / 非空=替换
 * （输入即送 main 加密链前置语义——渲染层永不见真实值）。
 */
import type { AiConfig, AiConfigPublic } from './types';

export type { AiConfigPublic };

/**
 * 脱敏公开面派生：apiKey 恒空串 + hasKey 布尔（真实值仅存 main/safeStorage 链——
 * 任何携带路径即破坏脱敏不变量，序列化扫描零命中断言承载）。
 */
export function toAiConfigPublic(cfg: AiConfig): AiConfigPublic {
  const key = typeof cfg.apiKey === 'string' ? cfg.apiKey : '';
  return {
    enabled: cfg.enabled ?? false,
    baseUrl: cfg.baseUrl ?? '',
    model: cfg.model ?? '',
    apiKey: '',
    hasKey: key.length > 0
  };
}

/**
 * 密钥补丁三分支解析（思源 Token 同款语义族）：
 * patch undefined → 保持现值 current（省略=保持）；'' → 清除（空串=清除语义——
 * 显示恒脱敏态配合面）；非空 → 替换 patch（main 侧加密链入参）。
 * @returns 解析后的密钥值（'' = 清除态）
 */
export function resolveAiKeyPatch(current: string, patch?: string): string {
  if (patch === undefined) return current;
  return patch;
}