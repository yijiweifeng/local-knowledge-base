/**
 * C106 笔记加密（单篇级）——整文件 AES-256-GCM 纯函数面（0.20.0 批 4 iter-5；
 * system-design §5.3 架构师锁定 + ADR-007 Accepted——哨兵密文格式 + 会话内存密钥主案）。
 *
 * 职责边界（EARS spec §9 L206 C106 条款回溯）：
 * - 「When 用户加密单篇笔记，系统必须经 node:crypto AES-256-GCM 整文件加密」——
 *   encryptNote/decryptNote 往返纯函数（node:crypto 内置零依赖红线——scryptSync/aes-256-gcm/
 *   randomBytes 均 architecture §1.1 在册内置能力；与 core/srs-service 同层 core 服务族，
 *   QA 落位裁定 core 而非 shared——主进程独占域逻辑，密钥材料永达渲染层 = ADR-007 零密钥
 *   材料纪律）；
 * - 「密钥不落明文盘（会话内存或 safeStorage，Phase 2 设计锁定）」——本模块纯函数面口令入参制
 *   自证：密钥材料 = scryptSync(passphrase, salt, 32) 派生（salt = randomBytes(16) 随机存文件头
 *   明文非敏感面 §5.2）；会话密钥注册表 = main/note-key-store.ts Map 进程内存面（本模块零存储
 *   零 IO——服务面装配归 NoteService 钩子 §5.4）；
 * - 「密文对外部工具/MCP 不可读」——fileContent 明文面仅哨兵行 + base64 载荷行（零明文
 *   front-matter/title/tags/正文泄漏——零知识边界：锁定态应用自身亦不知标题 §5.5 占位词族
 *   承载）；MCP 零消费本模块绿守护归 batch4-contract-guards it10；
 * - 「While 加密笔记存在，系统必须将其排除出思源同步范围」——isEncryptedFile 哨兵判别 =
 *   锁定态检测面（listAll/read/watcher 刷新链零 front-matter 解析依赖 §5.3）；思源排除面
 *   消费接线 canary 归 it7（NoteService.listAll 占位 → engine 范围过滤 → planner 护栏链）；
 * - 「If 解密失败，系统必须分类披露错误」——三分类（§5.3 L392 锁定）：①错误口令
 *   （authTag 校验失败——最高频面「密钥不正确」词族；篡改与异口令密码学不可区分同归类）
 *   ②密文损坏（base64 解析失败/载荷长度不足/iv-tag 越界「密文数据损坏」词族）③版本不支持
 *   （哨兵版本段 ≠ 1「不支持的加密版本」词族）；分类错误信封 → ipc-handlers 映射 IpcResult
 *   error code + 中文 message 词族（NoteCryptoError extends CoreError——code 随 kind 映射，
 *   MCP businessErrorResult guard 同族捕获零特设）；零内容丢失纪律：失败解密零写面
 *   （密文文件零触达——解密失败不落任何半成品，写面编排在 handler 侧解密成功之后）。
 *
 * 哨兵信封格式（§5.3 锁定 verbatim——测试契约 b4p2r-desksim H1-H9 建件前实算全过）：
 *   行1（哨兵行·明文）: %%kb-enc:v1%%
 *   行2（载荷·单行 base64）: <base64( salt(16B) ‖ iv(12B) ‖ authTag(16B) ‖ ciphertext )>
 * 字节序实算：'x' = 1 字节 UTF-8 → ct=1 → payload = 16+12+16+1 = 45 字节 → base64(45) = 60 字符；
 * 空明文 → payload = 44 字节（GCM 空 ct 合法——authTag 仍校验）；版本段 v1 单版本
 * （未来格式演进判别面——isEncryptedFile 严格 v1 判别，不支持版本不排除、分类披露归解密面）。
 *
 * scrypt 参数（§5.2）：N=16384 缺省（r=8/p=1 node 内置缺省——施工轮可调登记）；主进程同步
 * 调用实测 25ms 单发（N=16384——坑 #7 取消语义邻接：单次操作低频面可接受，异步化升级路径
 * 登记非首版 §5.2）；口令强度 = 暴力抵抗边界诚实披露（加密对话框披露文案词族设计师线定稿——
 * NoteKeyDialog 施工轮承载）；不可恢复性披露硬闸：口令丢失 = 笔记永久不可恢复（零后门）。
 *
 * 测试契约：core/__tests__/note-crypto.test.ts 10 例（QA「严过关」撰写——移址 core 落位 +
 * 信封格式重写 + 三分类对齐受控更新版；本模块建件即 TS2307 消解 + 10 例转绿）。
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { CoreError } from './safe-fs';

/** 哨兵行常量（§5.3 锁定字面量——锁定态检测面；isEncryptedFile 首行正则判别同源） */
const SENTINEL = '%%kb-enc:v1%%';

/** 哨兵行判别正则（版本段捕获——decryptNote 三分类版本闸用；isEncryptedFile 严格 v1 面） */
const SENTINEL_LINE_RE = /^%%kb-enc:v(\d+)%%$/;

/** 载荷字节序常量（salt 16 ‖ iv 12 ‖ authTag 16——GCM 标准参数；ct 长度自适应） */
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;

/** scrypt 派生键长（AES-256 = 32 字节——§5.2 锁定） */
const KEY_LEN = 32;

/**
 * 解密失败三分类（§5.3 L392 锁定——EARS「If 解密失败，系统必须分类披露错误」）：
 * - wrong-passphrase：authTag 校验失败（最高频面；篡改载荷 tag 段与异口令密码学不可区分
 *   ——披露层合并归类登记，测试第 7 例钉死）；
 * - corrupt：base64 解析失败/载荷长度不足（< salt+iv+tag = 44）/iv-tag 越界；
 * - unsupported-version：哨兵版本段 ≠ 1（未来格式演进判别面）。
 */
export type NoteCryptoErrorKind = 'wrong-passphrase' | 'corrupt' | 'unsupported-version';

/**
 * note-crypto 分类错误（extends CoreError——ipc-handlers toError 映射 IpcResult error code +
 * 中文 message 词族既有链零特设；MCP businessErrorResult guard instanceof CoreError 同族捕获
 * ——「笔记已加密/密钥不正确/密文数据损坏」边界披露文案数据面）。
 * code 随 kind 映射：wrong-passphrase → VALIDATION（用户可重输面）；corrupt/unsupported-version
 * → INTERNAL（数据/格式面——非用户输入可修复）。
 */
export class NoteCryptoError extends CoreError {
  constructor(
    public readonly kind: NoteCryptoErrorKind,
    message: string
  ) {
    super(message, kind === 'wrong-passphrase' ? 'VALIDATION' : 'INTERNAL');
  }
}

/**
 * 锁定态分类错误（§5.4 钩子面——密文文件命中且会话密钥缺失）：NoteService read/update 面
 * 抛出（UI 路由解锁浮层 §5.5；MCP 进程零密钥面天然不可达 → businessErrorResult guard 捕获
 * → isError「笔记已加密，密文对外部工具不可读」词族 §5.6——EARS 边界披露文案原文兑现）。
 * reason='locked' 进程内判别面（IPC 信封仅 code+message 序列化——渲染层施工轮按 message
 * 词族「笔记已加密」路由解锁浮层，登记 §5.5）。
 */
export class EncryptedNoteError extends CoreError {
  public readonly reason = 'locked' as const;
  constructor(message = '笔记已加密，密文对外部工具不可读') {
    super(message, 'VALIDATION');
  }
}

/**
 * 整文件加密：plainContent（front-matter+body 原始全文）→ 哨兵信封密文文件文本。
 * salt/iv 双随机注入（randomBytes——同明文两次加密信封互异，重放不可区分面 §5.3）；
 * 密钥 = scryptSync(passphrase, salt, 32) 派生（salt 随机存文件头明文非敏感面）。
 * 返回 salt（Buffer——会话密钥库/测试断言面；密钥本体零返回零驻留——纯函数面自证）。
 */
export function encryptNote(plainContent: string, passphrase: string): { fileContent: string; salt: Buffer } {
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);
  const key = scryptSync(passphrase, salt, KEY_LEN);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plainContent, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = Buffer.concat([salt, iv, authTag, ciphertext]).toString('base64');
  return { fileContent: `${SENTINEL}\n${payload}`, salt };
}

/**
 * 整文件解密：哨兵信封密文文件文本 + 口令 → 原始全文（往返恒等——encryptNote 逆运算）。
 * 三分类错误披露（NoteCryptoError.kind——§5.3 L392）：版本段先判（≠1 → unsupported-version，
 * 载荷闸之前）→ 载荷长度闸（< 44 → corrupt）→ scrypt 派生 + AES-256-GCM 解密 + authTag 校验
 * （final 失败 → wrong-passphrase——篡改/异口令同类）。零内容丢失：本函数零写面（失败抛错
 * 即止——密文文件零触达半成品纪律 §5.3）。
 */
export function decryptNote(fileContent: string, passphrase: string): string {
  const newline = fileContent.indexOf('\n');
  const firstLine = (newline === -1 ? fileContent : fileContent.slice(0, newline)).trim();
  const sentinel = SENTINEL_LINE_RE.exec(firstLine);
  if (sentinel === null) {
    throw new NoteCryptoError('corrupt', '密文数据损坏：缺少加密哨兵行');
  }
  if (sentinel[1] !== '1') {
    throw new NoteCryptoError('unsupported-version', `不支持的加密版本（v${sentinel[1]}）`);
  }
  const payloadLine = newline === -1 ? '' : fileContent.slice(newline + 1).trim();
  const payload = Buffer.from(payloadLine, 'base64');
  if (payload.length < SALT_LEN + IV_LEN + TAG_LEN) {
    throw new NoteCryptoError('corrupt', '密文数据损坏：载荷长度不足');
  }
  const salt = payload.subarray(0, SALT_LEN);
  const iv = payload.subarray(SALT_LEN, SALT_LEN + IV_LEN);
  const authTag = payload.subarray(SALT_LEN + IV_LEN, SALT_LEN + IV_LEN + TAG_LEN);
  const ciphertext = payload.subarray(SALT_LEN + IV_LEN + TAG_LEN);
  const key = scryptSync(passphrase, salt, KEY_LEN);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  let plaintext: Buffer;
  try {
    plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    // authTag 校验失败 = wrong-passphrase 类（篡改与异口令密码学不可区分——披露层合并 §5.3）
    throw new NoteCryptoError('wrong-passphrase', '密钥不正确');
  }
  return plaintext.toString('utf8');
}

/**
 * 加密文件哨兵判别（锁定态检测面——§5.3「isEncryptedFile：首行正则 ^%%kb-enc:v1%%$ 判定
 * ——listAll/read/watcher 刷新链零 front-matter 解析依赖」）。
 * 严格 v1 判别：版本段 ≠ v1 → false（不支持版本不排除——分类披露归解密面 unsupported-version，
 * 测试第 10 例钉死）；首行 trim 容忍 CRLF/尾随空白（外部编辑容错面）。
 * 消费面：NoteService 三读写面钩子（read 透明解密/update 再加密/listAll 占位）+ note:encrypt/
 * note:decrypt handler 原面包闸（已加密拒绝/未加密拒绝）——思源排除链经 listAll 占位 encrypted
 * 标志派生（engine 范围过滤 → planner S4 护栏，§5.6）。
 */
export function isEncryptedFile(content: string): boolean {
  const firstLine = content.split('\n')[0] ?? '';
  return /^%%kb-enc:v1%%$/.test(firstLine.trim());
}