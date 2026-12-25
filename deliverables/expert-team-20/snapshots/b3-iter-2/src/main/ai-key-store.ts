/**
 * AiKeyStore：AI 密钥专档存储（0.19.0 批 3 C95；OQ4 代理裁定终裁 system-design §8 /
 * ADR-004 密钥边界——main 独占，渲染层零真实值）。
 *
 * 存储形态：userData/ai-secret.enc 单档 safeStorage 密文（Windows 10+ = DPAPI 后端
 * per-user 加密——跨用户账户不可解密面诚实登记：密钥档绑定当前 Windows 用户，多用户
 * 机器他账户读不到 = 安全属性非缺陷）。**不入 config.json**——否决理由三条（§8 终裁
 * 建议）：① config.json = 文本 JSON + .bak 上一版（密钥入内 = .bak 密钥副本面 + 文本
 * 配置混二进制污染）；② 专档单一职责（损坏隔离不影响配置面）；③ spec L91 原文「经
 * Electron safeStorage 加密后落 userData」语义直读。不入备份白名单（userData 面天然——
 * 备份只覆盖 kbRoot 库内面）。
 *
 * 四纪律（config-store writeConfigText 同族手法）：
 * - 原子写：临时文件落盘后 rename 覆盖（进程被强杀不留半截密文）；
 * - 损坏隔离：解密失败 → *.corrupt-<时间戳> 保留现场（不丢弃）+ 密钥清除（load 返回
 *   null——hasKey false → 引导态数据面 + console 披露「重进密钥」）；
 * - 降级面：isEncryptionAvailable() false（Linux keyring 不可达面——本产品平台 Windows
 *   10+ 为防御登记非预期常态）→ 会话内存密钥（进程生命周期）+ encryptionDegraded 披露
 *   标志（渲染层「系统加密不可用，密钥仅本次会话有效」文案面）——零静默降级；
 * - 与思源 Token 现状对比披露：思源 Token = config.json 明文（既有面零触达）；AI 密钥 =
 *   safeStorage 静态加密（优于思源现状）——统一敏感段治理 = 批 3+ 议题（本批零范围扩张）。
 *
 * Electron safeStorage 内置能力（Electron 33——零依赖红线不破；architecture §1.1 能力面
 * 「Tray/safeStorage/node:crypto/MediaRecorder 均为内置能力」）。真实加密行为归 rig/e2e
 * （测试面零触达——本模块无单测：safeStorage 为 Electron 主进程运行时能力）。
 */
import { safeStorage } from 'electron';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 密钥专档文件名（userData 面——CONFIG_FILE_NAME 同族登记；单档单一职责） */
export const AI_SECRET_FILE = 'ai-secret.enc';

export class AiKeyStore {
  /** 降级面：会话内存密钥（isEncryptionAvailable false 时进程生命周期承载） */
  private memoryKey: string | null = null;
  /** 系统加密不可用登记（零静默降级披露标志——渲染层 keyDegraded 文案面数据源） */
  private readonly degraded: boolean;

  constructor(private readonly userDataDir: string) {
    this.degraded = !safeStorage.isEncryptionAvailable();
    if (this.degraded) {
      // 降级披露（main 侧 console + encryptionDegraded 标志双通道——UI 披露由设置面承载）
      console.warn('[ai-key] 系统加密不可用——AI 密钥降级为会话内存存储（仅本次运行有效）');
    }
  }

  /** 系统加密不可用降级态（true = 密钥仅会话内存有效——toPublicConfig keyDegraded 附加面） */
  get encryptionDegraded(): boolean {
    return this.degraded;
  }

  private get file(): string {
    return join(this.userDataDir, AI_SECRET_FILE);
  }

  /**
   * 保存密钥（非空语义——'' 清除走 clear()；传输面三分支解析在 ConfigSet handler
   * resolveAiKeyPatch 前置完成）。原子写：tmp 落盘 + rename 覆盖。
   */
  save(key: string): void {
    if (key.length === 0) {
      this.clear();
      return;
    }
    if (this.degraded) {
      this.memoryKey = key; // 会话内存降级面（进程生命周期——零落盘）
      return;
    }
    const encrypted = safeStorage.encryptString(key);
    const tmp = `${this.file}.tmp`;
    try {
      mkdirSync(this.userDataDir, { recursive: true });
      writeFileSync(tmp, encrypted);
      renameSync(tmp, this.file);
    } catch (err) {
      try {
        rmSync(tmp, { force: true });
      } catch {
        // 残留临时文件不影响下次写入
      }
      throw err;
    }
  }

  /**
   * 读取密钥（解密失败 = 损坏：隔离 *.corrupt-<ts> 保留现场 + 清除返回 null——
   * 「密钥清除披露（重进密钥）」面；缺失/降级内存面同址判定）。
   */
  load(): string | null {
    if (this.degraded) return this.memoryKey;
    if (!existsSync(this.file)) return null;
    try {
      const encrypted = readFileSync(this.file);
      const key = safeStorage.decryptString(encrypted);
      return key.length > 0 ? key : null;
    } catch (err) {
      // 损坏隔离（config-store quarantineCorrupt 同族手法——现场保留不丢弃）
      const target = `${this.file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      try {
        renameSync(this.file, target);
        console.error('[ai-key] 密钥档损坏已隔离，密钥清除（请重进密钥）:', target, err);
      } catch {
        console.error('[ai-key] 密钥档损坏且隔离失败，密钥清除（请重进密钥）:', err);
      }
      return null;
    }
  }

  /** 清除密钥（空串=清除语义落点——专档删除 + 降级内存面清零；缺失幂等 no-op） */
  clear(): void {
    this.memoryKey = null;
    try {
      rmSync(this.file, { force: true });
    } catch {
      // 清除失败不阻断（下次 load 损坏隔离面兜底）
    }
  }

  /** 密钥存在性（hasKey 派生面数据源——「未配置」引导态判据之一） */
  has(): boolean {
    return (this.load() ?? '').length > 0;
  }
}