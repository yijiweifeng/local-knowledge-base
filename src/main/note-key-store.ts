/**
 * C106 会话密钥库——main 进程内存实现（0.20.0 批 4 iter-5；ADR-007 Accepted 会话内存主案：
 * Map<noteId, passphrase> 进程生命周期零磁盘面——system-design §5.2 五理由裁定）。
 *
 * 职责边界（NoteKeyStore 接口归 core/note-service.ts 依赖倒置——IndexWriter/NoteHistoryHook
 * 同族惯例；本模块为实现面）：
 * - 注册时机：encrypt 成功 / unlock 成功（§5.2 会话密钥生命周期）；
 * - 注销时机：文件级 decrypt 成功（明文笔记零密钥驻留——状态一致性）；
 * - 应用退出 = 零出（进程内存面天然——before-quit 链零触碰）；
 * - 渲染层零密钥材料纪律（ADR-007）：本模块实例永驻 main 进程内存（CoreServiceBundle.
 *   noteKeys——createCoreServices 装配 + NoteService.setNoteKeyStore 晚注入）；IPC 载荷面
 *   passphrase 传输即弃；hasKey 类布尔披露面零需要（锁定态 = Note.encrypted + note:read
 *   EncryptedNoteError 数据面天然承载 §5.2）；
 * - MCP 进程零注入 = 零密钥面天然不可达（architecture §1.5 隔离边界 §5.6——密文对外部工具
 *   不可读：MCP NoteService 密钥缺 → EncryptedNoteError → businessErrorResult guard isError）；
 * - safeStorage 持久化升级路径（用户免重输需求触发）= batch 4+ ADR 候选登记（§5.2 理由五；
 *   userData/enc-keys.json 四纪律同族——ai-key-store 先例）。
 *
 * 跨 vault 语义：CoreServiceBundle 随 kbRoot 切换重建（rebuildVault Object.assign 原地替换）
 * → 新库新空密钥库（旧库会话密钥零残留——换库即锁定态诚实披露，重启代价同构 §5.2 理由三）。
 */
import type { NoteKeyStore } from '../core/note-service';

/** 会话密钥库内存实现（Map<noteId, 口令>——进程生命周期；salt 存文件头明文非敏感面，
 *  解密侧 scryptSync 再派生 §5.2——本模块仅持口令材料） */
export class NoteKeyStoreMemory implements NoteKeyStore {
  private readonly keys = new Map<string, string>();

  get(id: string): string | undefined {
    return this.keys.get(id);
  }

  set(id: string, passphrase: string): void {
    this.keys.set(id, passphrase);
  }

  delete(id: string): void {
    this.keys.delete(id);
  }
}