/**
 * C106 笔记加密（单篇级）——core/note-crypto.ts AES-256-GCM 纯函数面测试先写（受控更新对齐版；v0.20.0
 * 批 4 第二十一枚受控面）。原 shared/__tests__/note-cipher.test.ts 移址 core/__tests__/note-crypto.test.ts：
 * 模块改址 core/note-crypto.ts（架构师 system-design §5.3 锁定——node:crypto 零依赖；与 core/srs-service
 * 同层 core 服务族）。QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 A/B/D 清单 + 设计师线终裁；头注自证口径「机械改址/改名，语义零改动」）：
 * - A 模块改址 + 移址：../note-crypto（原 ../note-cipher）；落位 core（原 shared 提案——架构师 §5.3
 *   锁定 core/note-crypto.ts，NoteService 写路径钩子同层 core）。
 * - B/D 信封格式重写（架构师锁定 §5.3）：原 JSON{format,iv,tag,data} 信封 → 哨兵行格式——行1 明文哨兵
 *   `%%kb-enc:v1%%` + 行2 单行 base64(salt(16B) ‖ iv(12B) ‖ authTag(16B) ‖ ciphertext)；encryptNote(
 *   plainContent, passphrase) → {fileContent, salt}（scryptSync(passphrase, salt=randomBytes(16), 32)
 *   派生面——原 Buffer32 直注入键边界例改派生容错/非参防御面对齐）；isCipherEnvelope → isEncryptedFile
 *   （哨兵行首行正则 ^%%kb-enc:v1%%$ 判别——原四例形状判别改哨兵判别，缺键形状例退役登记）。
 * - 错误三分类对齐（§5.3 L392 锁定）：①错误口令（authTag 校验失败——最高频）②密文损坏（base64 解析
 *   失败/载荷长度不足/iv-tag 越界）③版本不支持（哨兵版本段 ≠ 1）——原四码（AUTH_FAILED/CORRUPT_FORMAT/
 *   INVALID_KEY/UNKNOWN）改三分类；篡改例 → authTag 面（载荷内 tag 段改字节 → authTag 校验失败 = 错误
 *   口令同类——密码学不可区分披露登记）。
 * - 桌面推演重实算（b4p2r-desksim.js H1-H9 全过——node:crypto 真实 API scryptSync/aes-256-gcm 直跑零 mock）。
 *
 * 职责（EARS 回溯 spec.md §9 行 206 C106 + OQ6 代理裁定 + 架构师 §5.2-5.3 锁定）：
 * - 「When 用户加密单篇笔记，系统必须经 node:crypto AES-256-GCM 整文件加密」——encryptNote/decryptNote
 *   往返四样本（CJK/markdown/空串/50KB 长文——签名对齐 passphrase 后语义不变）+ 哨兵信封字节序形状钉
 *   （salt 16/iv 12/tag 16 字节长 + base64 长度实算）+ salt/iv 双随机（同明文两次加密互异均可解）。
 * - 「密钥不落明文盘（会话内存或 safeStorage）」——纯函数面口令入参制自证（密钥材料 scryptSync 派生，
 *   salt 随机存文件头明文非敏感面 §5.2；会话内存 main/note-key-store = 服务面 rig 缺口 test-plan §7.1）。
 * - 「密文对外部工具/MCP 不可读」——明文零泄漏例（fileContent 仅哨兵+base64 零明文子串）；MCP 零消费
 *   note-crypto 绿守护归 batch4-contract-guards it10（扫描串同步改址）。
 * - 「While 加密笔记存在，系统必须将其排除出思源同步范围并在锁定时明示披露」——isEncryptedFile 哨兵判别
 *   （锁定态检测面——listAll/read/watcher 刷新链零 front-matter 解析依赖 §5.3）；planner/manager 消费
 *   接线 canary 归 contract-guards it7；排除行为回环 = rig/e2e（思源排除面=源码级/mock 任务书口径）。
 * - 「If 解密失败，系统必须分类披露错误」——三分类披露四例（错误口令/篡改 authTag 同类/密文损坏/版本
 *   不支持）。
 * - 「首版仅单篇级」——范围锁定自证：单文本入参（批量/牌组零承载——不做即不测，test-plan §7 登记）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：core/note-crypto.ts（§5.3——node:crypto 内置零依赖 AES-256-GCM/scryptSync/randomBytes）。
 *   API 锁定：encryptNote(plainContent, passphrase) → {fileContent, salt} + decryptNote(fileContent,
 *   passphrase) → plainContent + isEncryptedFile(text) → boolean（§5.3 L391 逐字）。
 * - 错误族提案：decryptNote 抛 NoteCryptoError 携 kind 字段（'wrong-passphrase'|'corrupt'|'unsupported-
 *   version' 三分类——§5.3 L392；ipc-handlers 映射 IpcResult error code + 中文 message 词族）；测试面经
 *   结构类型 cast 读 kind（零 any 逃逸——禁加 any 纪律）。哨兵常量字面量 '%%kb-enc:v1%%'（§5.3 锁定）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5 同步）：siyuan 族 192 + sync-manager 17（排除面 = 同步候选
 * 加性过滤——既有未加密夹具零行为变更零碰撞；canary 归 it7）；note-service 30（钩子加性挂载未加密路径
 * 零变更——canary 归 it8）；mcp-tools 56 + mcp-batch3-tools 21（MCP 零消费 note-crypto 绿守护 it10）；
 * icon-governance 20 + settings 族 + shortcuts overlayOpen 20（C106 解锁浮层若入名单 → 20 漂移候选，
 * §5.2 ⑧⑨面——零新增模态裁定下零碰撞自证）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 零盘上夹具零写路径（node:crypto 真实 API 纯函数面——任务书「C106 crypto=纯函数真实 API 零网络」）；
 *   四闸零适用面判定如实披露。
 * - disjoint 断言面：往返族（正路）与篡改/异口令/损坏/版本族（错路）互斥（正路夹具永不做抛错断言）；
 *   口令夹具（'right-pass'/'wrong-pass'/空/长/Unicode）与 salt/iv 随机性例 disjoint（随机性断言互异性非具体值）。
 * - 全部实算值经仓外 scratch 桌面验算（gate b4p2r-desksim.js H1-H9 九枚全过：载荷 45 字节/base64 60 字符/
 *   往返四样本/篡改 wrong-passphrase/损坏 corrupt/版本 unsupported-version/scrypt 派生确定性——D-7）。
 *
 * 红绿预期：模块未建（../note-crypto）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；
 * Phase 3 C106 迭代建件后全数参与红绿。零真实网络（node:crypto 本地纯计算）；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { encryptNote, decryptNote, isEncryptedFile } from '../note-crypto';

/** 哨兵行常量（§5.3 锁定字面量——锁定态检测面） */
const SENTINEL = '%%kb-enc:v1%%';

/** 捕错助手：fn 抛错返回 kind（结构类型 cast 读——零 any 逃逸；未抛错返回 null 显形断言红） */
function kindOf(fn: () => void): string | null {
  try { fn(); } catch (e) { return (e as { kind?: string }).kind ?? null; }
  return null;
}

describe('C106 AES-256-GCM 整文件加密往返（spec §9 L206——架构师 §5.3 哨兵信封格式锁定）', () => {
  it('往返四样本：CJK/markdown front-matter/空串/长文 50KB——decrypt(encrypt(x, pass), pass) === x 恒等', () => {
    const pass = 'correct horse battery staple';
    const samples = ['机密内容 TOP SECRET', '---\nid: x\ntype: note\n---\n# 标题\n正文 **加粗**', '', '行'.repeat(50000)];
    for (const s of samples) {
      const { fileContent } = encryptNote(s, pass);
      expect(decryptNote(fileContent, pass), `往返恒等（样本长度 ${s.length}——node:crypto 真实 API scrypt 派生）`).toBe(s);
    }
  });

  it('哨兵信封字节序形状钉：行1=%%kb-enc:v1%% 明文 + 行2=单行 base64(salt16‖iv12‖tag16‖ct)——载荷长度实算', () => {
    const { fileContent } = encryptNote('x', 'pass');
    const lines = fileContent.split('\n');
    expect(lines[0], '哨兵行明文首行（锁定态检测面——isEncryptedFile 首行正则判定）').toBe(SENTINEL);
    expect(lines.length, '单行 base64 载荷（明文面仅哨兵行 + 载荷行——§5.3 零明文元数据泄漏）').toBe(2);
    // 'x' = 1 字节 UTF-8 → GCM ct=1；payload = salt16+iv12+tag16+ct1 = 45 字节；base64(45) = ceil(45/3)×4 = 60 字符
    const payload = Buffer.from(lines[1], 'base64');
    expect(payload.length, '载荷字节序 salt(16)+iv(12)+authTag(16)+ct(1) = 45').toBe(45);
    expect(lines[1].length, 'base64(45 字节) = 60 字符').toBe(60);
  });

  it('salt+iv 双随机：同明文两次加密 fileContent 互异（salt 随机 + iv 随机）且均以同口令解回', () => {
    const a = encryptNote('same', 'pass');
    const b = encryptNote('same', 'pass');
    expect(a.fileContent, '两次加密信封互异（salt 随机存文件头 + iv 随机——重放不可区分面）').not.toBe(b.fileContent);
    expect(a.salt.equals(b.salt), 'salt 随机互异（16 字节）').toBe(false);
    expect(decryptNote(a.fileContent, 'pass'), '信封 a 可解').toBe('same');
    expect(decryptNote(b.fileContent, 'pass'), '信封 b 可解').toBe('same');
  });
});

describe('C106 密文不可读边界与密钥派生（spec §9 L206「密文对外部工具/MCP 不可读」+「密钥不落明文盘」）', () => {
  it('明文零泄漏：fileContent 仅哨兵+base64 不含明文子串（外部工具不可读数据面）', () => {
    const secret = '密钥笔记绝密内容XYZ';
    const { fileContent } = encryptNote(secret, 'pass');
    expect(fileContent.includes(secret), '密文文件零明文子串泄漏（不可读边界——MCP/外部工具面数据自证）').toBe(false);
    expect(fileContent.split('\n')[0], '明文面仅哨兵行（front-matter/title/tags/正文全数密文内——零知识边界）').toBe(SENTINEL);
  });

  it('scrypt 派生容错：空口令/长口令/Unicode 口令往返恒等（scryptSync(passphrase, salt, 32) 派生 32 字节键对任意口令字符串容错）', () => {
    for (const pass of ['', 'a', '口令密码 passphrase with unicode 字符', 'x'.repeat(1000)]) {
      const { fileContent } = encryptNote('内容', pass);
      expect(decryptNote(fileContent, pass), `口令往返恒等（口令长度 ${pass.length}——salt 随机存文件头明文非敏感面 §5.2）`).toBe('内容');
    }
  });
});

describe('C106 解密失败三分类披露（spec §9 L206「If 解密失败必须分类披露错误」——架构师 §5.3 L392 三分类锁定）', () => {
  it('①错误口令分类：异 passphrase 解密 → kind=wrong-passphrase（authTag 校验失败——最高频面）', () => {
    const { fileContent } = encryptNote('secret', 'right-pass');
    expect(kindOf(() => decryptNote(fileContent, 'wrong-pass')), '异口令 authTag 校验失败 = wrong-passphrase 类').toBe('wrong-passphrase');
  });

  it('①篡改 authTag 同类：载荷内 tag 段改字节 → wrong-passphrase（篡改与异口令同 authTag 失败面——密码学不可区分披露登记）', () => {
    const { fileContent } = encryptNote('secret', 'pass');
    const lines = fileContent.split('\n');
    const payload = Buffer.from(lines[1], 'base64');
    payload[30] ^= 0xff; // authTag 段（偏移 28-43）改字节
    expect(kindOf(() => decryptNote(`${SENTINEL}\n${payload.toString('base64')}`, 'pass')), 'tag 篡改 → authTag 失败归错误口令类（无 key 不可判别篡改 vs 异口令——披露层合并）').toBe('wrong-passphrase');
  });

  it('②密文损坏分类：载荷长度不足（< salt+iv+tag=44）→ kind=corrupt', () => {
    expect(kindOf(() => decryptNote(`${SENTINEL}\n${Buffer.alloc(10).toString('base64')}`, 'pass')), '载荷长度不足 → corrupt 类（base64 解析/长度闸）').toBe('corrupt');
  });

  it('③版本不支持分类：哨兵版本段 ≠ 1（v2）→ kind=unsupported-version', () => {
    expect(kindOf(() => decryptNote('%%kb-enc:v2%%\nAAAA', 'pass')), '哨兵版本段 v2 ≠ 1 → unsupported-version 类（未来格式演进判别面）').toBe('unsupported-version');
  });
});

describe('C106 思源排除面数据基础（spec §9 L206「排除出思源同步范围」——isEncryptedFile 锁定态检测面）', () => {
  it('isEncryptedFile 哨兵判别：真哨兵 true / markdown false / 空串 false / 无哨兵 false / v2 版本 false（缺键形状例退役登记——哨兵判别对齐）', () => {
    const { fileContent } = encryptNote('x', 'pass');
    expect(isEncryptedFile(fileContent), '完整哨兵信封判别真（排除面过滤数据源——listAll/read/watcher 零 front-matter 解析依赖）').toBe(true);
    expect(isEncryptedFile('---\nid: a\n---\n# 普通笔记'), '普通 markdown 零误判').toBe(false);
    expect(isEncryptedFile(''), '空串零误判').toBe(false);
    expect(isEncryptedFile('无哨兵正文'), '无哨兵首行零误判').toBe(false);
    expect(isEncryptedFile('%%kb-enc:v2%%\nAAAA'), '版本段 ≠ v1 → false（不支持版本不排除——分类披露归解密面）').toBe(false);
  });
});
