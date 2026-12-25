/**
 * C108 模板斜杠命令与变量增强 — templates.ts 扩展纯函数测试先写（v0.18.0 批 2；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。行首「/」触发判定 + 模板集过滤 + 插入语义与变量渲染链。
 *
 * 依据（EARS 回溯，spec.md §9 C108 + batch2/DESIGN.md §5）：
 * - ①「When 编辑态键入『/』，系统必须唤起斜杠菜单（既有模板集+搜索过滤），选中即插入模板并渲染
 *   {{date}}/{{title}}/{{time}}、光标落位。」——触发 = 编辑态行首「/」（C-11：行内首个非空白字符位；
 *   行中高频 '/' 防误触）；菜单内容 = 内置组（BUILTIN_TEMPLATES 3 套）+ 自定义组（kb.templateList
 *   既有频道——§5.3 零新增缓存面，IPC 拉取面归 rig/e2e）；过滤 = 「/」后键入实时（fuzzyRank 同口径
 *   TemplateDialog.tsx:60-64 先例——零独立输入框）；变量渲染 = applyPlaceholders 既有纯函数零改动
 *   （{{date}}/{{time}} 本地时区 localDateStamp/localTimeLabel 既有；{{title}} = 当前笔记 meta.title
 *   ——C-12 裁定：调用方 ctx 传入，纯函数零模板名耦合；{{cursor}} 落位 cursorOffset）。
 * - ②「While 模板插入，系统必须为插入语义不覆盖既有内容；命名经 template-name 共享模块清洗。」——
 *   插入四步（§5.2）：触发「/」移除（命令前缀非内容——替换语义）+ insertAtCursor 同族插入光标位
 *   （选区存在替换选区 = 标准编辑语义登记）+ applyPlaceholders 渲染 + 菜单关闭；命名清洗 =
 *   sanitizeTemplateFileName 既有纪律（插入面零新建文件零 .kbmeta/templates 写入——TemplateService
 *   独占写纪律不变，本特性零命名面新增 §5.2 登记）。
 * - ③「命令面板必须同步暴露『从模板插入』双入口动作。」——template.insert 动作（§6.4 定稿：label
 *   「从模板插入」+ keywords 定稿六枚 + group 动作 + when 有选中笔记——note.attributes 同款先例）；
 *   开合信号源 = 模块级发布订阅（批 1 三先例同族 §8——ensure 编辑态 + 开菜单，组件面 rig）。
 *
 * 「转义」面口径披露（任务书 aspects「变量展开/转义/既有模板零回归」之「转义」解释登记）：EARS/DESIGN
 * 无独立「变量转义语法」条款——本文件按两读覆盖：① Esc 序表插位纪律（§5.9/§10——slashMenu 组末新插位
 * 四处同步，源码守护钉 token）；② 未知 {{xxx}} 占位符原样保留零吞（applyPlaceholders 既有口径——正则
 * 只匹配已知四枚天然不吞，绿守护钉死）。若设计轮裁定引入反斜杠字面转义语法（\\{{date}} 族）→ 设计锁定
 * 后补夹具（test-plan §7 登记）。
 *
 * 契约（QA 提案口径——落位提案 = templates.ts 扩展（C04 模板域纯函数族中枢——daily-note.ts 互引先例
 * 同层域聚）；备选 template-slash.ts 新模块，设计轮确认；批 1 D-1 纪律：冲突时 import 机械改址语义零改动）：
 * - findSlashTrigger(text, cursorOffset): { slashIndex, filter } | null——码点偏移口径（Array.from
 *   防代理对——applyPlaceholders cursorOffset/fuzzy.ts 同族）；后扫最近「/」且其为行内首个非空白
 *   字符位 → 命中（行首语义同一行内判定）；filter = 「/」后至光标文本（含空格——§5.4 边界）。
 * - filterSlashTemplates(builtin, custom, keyword): { builtin; custom }——分组产物（内置组先/自定义组
 *   后——TemplateDialog 分组序同源）；fuzzyRank 同口径（空词全集原序/不匹配剔除）。
 * - applyTemplateInsert(body, slashIndex, templateBody, ctx: PlaceholderContext): TemplateDraft——
 *   ① slashIndex 码点处「/」移除 ② applyPlaceholders(templateBody, ctx) 渲染 ③ 合成插入（既有内容
 *   前后字节保全）④ cursorOffset = slashIndex + 模板内偏移（码点合成）。无 {{cursor}} 模板的落位
 *   语义 = 设计待定（本文件只断言带标记形态——test-plan §7 登记）。
 *
 * 夹具算术披露（桌面验算 2026-12-24）：
 * - 码点 vs UTF-16 判别样本： astral 字符 U+20B95（扩展 B——UTF-16 代理对 2 单元/码点 1）以转义记法
 *   入源（P0-1 纪律——源码零字形字面量，注释面一律 U+ 码位记法）；夹具模板 = U+20B95 转义形态 + 换行
 *   + {{cursor}}，模板内偏移 = 2 码点（UTF-16 长度误读 = 3 → 红判别力）。CJK BMP 字符码点 = UTF-16
 *   单元（'第一行' = 3——slashIndex 4 = 3+1 换行）。
 * - 插入合成：'旧内容'（3 码点）+ slashIndex 0 + 模板 '# T\n{{cursor}}'（渲染后 '# T\n' 4 码点）→
 *   输出 '# T\n旧内容'、cursorOffset = 0 + 4 = 4；变量先行样本 '## {{date}}\n{{cursor}}' ctx.date
 *   '2026-12-24' → '## 2026-12-24\n'（3+10+1 = 14 码点）→ cursorOffset = 14。
 * - 触发样本：'/周报' cursor 3 → {slashIndex 0, filter '周报'}；'  /x' cursor 3 → slashIndex 2（前导
 *   空白容忍——首个非空白字符位）；'E:/tool' cursor 6 → null（行中）；'3/4' cursor 2 → null；
 *   '看 /用法' cursor 4 → null；'prev/\ncur' cursor 9 → null（跨行——行首语义同行判定）；
 *   '/a/b' cursor 4 → null（最近「/」索引 2 非行首——单点判定边缘，登记披露）。
 * - 夹具互检：合法插入夹具与拒绝/触发 null 夹具输入 disjoint；过滤夹具关键词（周报/会议/zzz）与
 *   模板名集合（会议纪要/周报/读书笔记/晨间日记/周报扩展）命中面互斥可判（周报双组命中为定算——
 *   builtin 全等 + custom 子串，非同键矛盾）。
 *
 * 红绿预期：findSlashTrigger/filterSlashTemplates/applyTemplateInsert 未建（templates.ts 扩展面）——
 * 运行时红（undefined 调用 TypeError；typecheck TS2305 预期噪声纪律：禁删 import/删测试消除）；
 * 绿守护（BUILTIN_TEMPLATES/applyPlaceholders/sanitizeTemplateFileName 既有面）与源码守护
 * （commands.ts/shortcut-table.ts 既有文件）当前即绿/预期红如实分列台账。视觉面（浮层形态/z 45 阶梯/
 * 入场动效两档/键盘拦截/高亮浅染/960px）= rig 走查面（缺口披露 test-plan §7；DESIGN 附录 B 走查清单 5）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPlaceholders, applyTemplateInsert, BUILTIN_TEMPLATES, filterSlashTemplates, findSlashTrigger } from '../templates';
import { sanitizeTemplateFileName } from '../../../shared/template-name';

const HERE = dirname(fileURLToPath(import.meta.url));
/** 仓库根（src/renderer/lib/__tests__ 上溯四级） */
const REPO_ROOT = join(HERE, '..', '..', '..', '..');

/** 自定义模板夹具（TemplateEntry 结构子集——findDefaultTemplate 先例同形） */
const CUSTOM_TEMPLATES = [
  { name: '晨间日记', body: '# 晨间日记\n{{cursor}}' },
  { name: '周报扩展', body: '# 周报扩展\n{{cursor}}' }
];

/** 变量渲染上下文（调用方职责：date/time 本地时区既有函数产出、title = 当前笔记 meta.title——C-12） */
const CTX = { date: '2026-12-24', time: '10:30', title: '我的笔记' };

describe('C108-① 变量展开与插入语义（spec §9 C108「选中即插入模板并渲染 {{date}}/{{title}}/{{time}}、光标落位」+「插入语义不覆盖既有内容」；DESIGN §5.2 四步）', () => {
  it('插入渲染链：触发「/」移除（命令前缀非内容替换语义）+ 占位符 ctx 透传渲染 + 旧内容字节级零覆盖 + cursorOffset 码点合成（slashIndex + 模板内偏移）', () => {
    const out = applyTemplateInsert('旧内容', 0, '# T\n{{cursor}}', CTX);
    expect(out.body, '触发「/」移除 + 模板插入光标位——旧内容「旧内容」字节保全（EARS ② 插入语义不覆盖既有内容）').toBe('# T\n旧内容');
    expect(out.cursorOffset, 'cursorOffset = slashIndex(0) + 模板内 {{cursor}} 偏移 4（# T\\n = 4 码点——applyPlaceholders 既有产出合成）').toBe(4);
    const varOut = applyTemplateInsert('续文', 0, '## {{date}}\n{{cursor}}', CTX);
    expect(varOut.body, '{{date}} 渲染为 ctx.date（调用方本地时区产出——纯函数透传零重算）且旧内容保全').toBe('## 2026-12-24\n续文');
    expect(varOut.cursorOffset, '变量先行样本：## 2026-12-24\\n = 14 码点（3+10+1——桌面验算在册）').toBe(14);
    const titleOut = applyTemplateInsert('', 0, '# {{title}}', { date: '2026-12-24', time: '10:30', title: '我的笔记' });
    expect(titleOut.body, '{{title}} = ctx.title 透传（C-12：当前笔记 meta.title 语义——调用方注入，纯函数零模板名耦合）').toBe('# 我的笔记');
  });

  it('光标落位码点判别：astral 字符 U+20B95 记 1 码点（转义记法入源零字形字面量——UTF-16 长度误读为 3 即红判别）', () => {
    // 模板 = U+20B95（代理对 2 UTF-16 单元/1 码点）+ \n + {{cursor}} → 模板内偏移 = 2 码点
    const out = applyTemplateInsert('', 0, '\u{20B95}\n{{cursor}}', CTX);
    expect(out.cursorOffset, '码点口径：U+20B95 计 1 码点 + 换行 1 = 2（Array.from 防代理对切断——applyPlaceholders/fuzzy.ts 同族纪律）').toBe(2);
    expect(Array.from(out.body).length, '输出正文码点数 = 模板渲染后全量（标记移除零残留）').toBe(2);
  });

  it('文内行首插入：首行与触发点后剩余内容零覆盖（EARS ② 多行形态——「/第二行剩余」行首触发，前文行与剩余段字节保全）', () => {
    // '第一行\n/第二行剩余'：第一行 3 码点 + \n 1 → 「/」码点偏移 4
    const out = applyTemplateInsert('第一行\n/第二行剩余', 4, '模板行\n{{cursor}}', CTX);
    expect(out.body, '前文行「第一行」+ 剩余「第二行剩余」全保全——模板替换「/」插入（零覆盖）').toBe('第一行\n模板行\n第二行剩余');
    expect(out.body.startsWith('第一行\n'), '首行字节序保持（插入点 = 第二行行首）').toBe(true);
    expect(out.body.endsWith('第二行剩余'), '触发点后剩余内容尾部保全').toBe(true);
  });
});

describe('C108-① 行首「/」触发判定（spec §9 C108「编辑态键入『/』唤起斜杠菜单」；DESIGN §5.1/C-11——行内首个非空白字符位，行中防误触）', () => {
  it('行首命中 + 过滤词累积：「/周报」cursor 3 → {slashIndex 0, filter 周报}；前导空白容忍（首个非空白位）；光标紧邻「/」初开 filter 空串', () => {
    const hit = findSlashTrigger('/周报', 3);
    expect(hit, '行首「/」后键入累积——过滤词 = 「/」后至光标文本（§5.1 零独立输入框）').not.toBeNull();
    expect(hit!.slashIndex, 'slashIndex = 触发「/」码点偏移 0').toBe(0);
    expect(hit!.filter, '过滤词 = 「/」后至光标「周报」（fuzzyRank 消费面）').toBe('周报');
    const spaced = findSlashTrigger('  /x', 3);
    expect(spaced, '前导空白容忍：「/」为行内首个非空白字符位即命中（C-11 行首口径）').not.toBeNull();
    expect(spaced!.slashIndex, 'slashIndex = 2（两空格后）').toBe(2);
    const bare = findSlashTrigger('/', 1);
    expect(bare, '刚键入「/」即唤起（filter 空串 = 菜单初始全量）').not.toBeNull();
    expect(bare!.filter, '初始过滤词空串').toBe('');
  });

  it('行中零触发防误触：路径「E:/tool」、分数「3/4」、词后「看 /用法」三高频样本 + 跨行「prev/\\ncur」均 null（C-11 裁定理由②③实证面）', () => {
    expect(findSlashTrigger('E:/tool', 7), '路径中「/」零触发（E: 前缀非行首——DESIGN §5.1 防误触样本①；cursor 7 = 全串后）').toBeNull();
    expect(findSlashTrigger('3/4', 3), '分数中「/」零触发（样本②；cursor 3 = 全串后）').toBeNull();
    expect(findSlashTrigger('看 /用法', 5), '词后空格「/」零触发（「看」为首个非空白位——样本③；cursor 5 = 全串后）').toBeNull();
    expect(findSlashTrigger('prev/\ncur', 9), '跨行零触发（行首语义同一行内判定——上一行「/」不越行命中）').toBeNull();
  });

  it('单点判定边缘登记：「/a/b」cursor 4 → 最近「/」（索引 2）非行首 → null（菜单开合生命周期 = 组件状态机面 §5.1 keydown 拦截；本函数 = 单点触发判定证据面——披露）', () => {
    expect(findSlashTrigger('/a/b', 4), '后扫最近「/」非行内首个非空白位 → 不命中（边缘口径登记——菜单已开态由组件面承载）').toBeNull();
  });
});

describe('C108-① 模板集过滤（spec §9 C108「斜杠菜单（既有模板集+搜索过滤）」；DESIGN §5.1 fuzzyRank 同口径 + 分组序）', () => {
  it('空过滤词全集原序：内置 3 套 + 自定义全量（fuzzyRank 空查询基线分保持输入序同族——分组产物内置组先/自定义组后）', () => {
    const groups = filterSlashTemplates(BUILTIN_TEMPLATES, CUSTOM_TEMPLATES, '');
    expect(groups.builtin.map((t) => t.name), '内置组全集原序（会议纪要/周报/读书笔记——BUILTIN_TEMPLATES 常量序）').toEqual(['会议纪要', '周报', '读书笔记']);
    expect(groups.custom.map((t) => t.name), '自定义组全集原序（模板列表输入序——template:list 拉取面归 rig/e2e）').toEqual(['晨间日记', '周报扩展']);
  });

  it('关键词过滤命中：「周报」双组命中（内置全等 + 自定义子串——fuzzy 层级序）、「会议」内置独中、无匹配双组空（「无匹配模板」轻文本数据面 §5.4）', () => {
    const hit = filterSlashTemplates(BUILTIN_TEMPLATES, CUSTOM_TEMPLATES, '周报');
    expect(hit.builtin.map((t) => t.name), '「周报」内置组全等命中周报').toEqual(['周报']);
    expect(hit.custom.map((t) => t.name), '「周报」自定义组子串命中周报扩展（fuzzy 子串层级——不匹配剔除纪律）').toEqual(['周报扩展']);
    const meeting = filterSlashTemplates(BUILTIN_TEMPLATES, CUSTOM_TEMPLATES, '会议');
    expect(meeting.builtin.map((t) => t.name), '「会议」命中会议纪要（前缀层级）').toEqual(['会议纪要']);
    expect(meeting.custom, '「会议」自定义组零命中').toEqual([]);
    const none = filterSlashTemplates(BUILTIN_TEMPLATES, CUSTOM_TEMPLATES, 'zzz不存在');
    expect(none.builtin, '无匹配内置组空').toEqual([]);
    expect(none.custom, '无匹配自定义组空（「无匹配模板」轻文本渲染面数据前提——loading≠empty 口径）').toEqual([]);
  });

  it('端到端链路：「/周报」触发判定 → filter 消费入过滤（§5.1 过滤词 = 「/」后正文键入——零独立输入框数据链闭合）', () => {
    const trigger = findSlashTrigger('/周报', 3);
    expect(trigger, '触发命中').not.toBeNull();
    const groups = filterSlashTemplates(BUILTIN_TEMPLATES, CUSTOM_TEMPLATES, trigger!.filter);
    expect(groups.builtin.map((t) => t.name), '过滤词「周报」消费命中').toEqual(['周报']);
  });
});

describe('C108 既有模板零回归（绿守护——templates.test/template-name.test 受保护邻接；C108 插入链消费面契约钉）', () => {
  it('BUILTIN_TEMPLATES 常量面零漂移：3 套 + 名称序 + 占位符面（菜单「既有模板集」数据源——C108 零改动复用非重定义）', () => {
    expect(BUILTIN_TEMPLATES.length, '内置模板恒 3 套（C04 常量面——零落盘代码常量）').toBe(3);
    expect(BUILTIN_TEMPLATES.map((t) => t.name), '名称序钉死（会议纪要/周报/读书笔记——TemplateDialog 分组序同源）').toEqual(['会议纪要', '周报', '读书笔记']);
    const byName = new Map(BUILTIN_TEMPLATES.map((t) => [t.name, t.body]));
    expect(byName.get('会议纪要'), '会议纪要占位符面 {{date}}/{{time}}/{{cursor}}').toContain('{{date}}');
    expect(byName.get('会议纪要'), '会议纪要含 {{time}}').toContain('{{time}}');
    expect(byName.get('会议纪要'), '会议纪要含 {{cursor}}').toContain('{{cursor}}');
    expect(byName.get('周报'), '周报占位符面 {{date}}/{{time}}/{{cursor}}').toContain('{{date}}');
    expect(byName.get('读书笔记'), '读书笔记含 {{title}}（{{date}}/{{time}}/{{cursor}} 同族）').toContain('{{title}}');
  });

  it('applyPlaceholders 既有口径钉：未知 {{xxx}} 原样保留零吞（「转义」面②——正则只匹配已知四枚天然不吞）+ 四占位符替换 + 无标记 cursorOffset 0（C108 复用零改动——C-12 {{title}} 语义由调用方 ctx 承载）', () => {
    const out = applyPlaceholders('{{unknownVar}} 与 {{date}}', { date: '2026-12-24', time: '10:30', title: 'T' });
    expect(out.body, '未知占位符原样保留（零吞——字面转义诉求的既有承载面；反斜杠转义语法如设计轮引入则补夹具）').toContain('{{unknownVar}}');
    expect(out.body, '已知 {{date}} 照常替换').toContain('2026-12-24');
    expect(out.cursorOffset, '无 {{cursor}} 标记 → 0（C04 既有口径——新建场景正文起始）').toBe(0);
    const cursorOut = applyPlaceholders('前{{cursor}}后', { date: 'd', time: 't', title: 'x' });
    expect(cursorOut.body, '{{cursor}} 移除前后文拼接').toBe('前后');
    expect(cursorOut.cursorOffset, '码点偏移 = 标记前文码点数').toBe(1);
  });

  it('sanitizeTemplateFileName 同源纪律（EARS「命名经 template-name 共享模块清洗」——非法字符剔除/空白折叠/60 码点限长/空名抛 TemplateNameError；插入面零命名面新增 §5.2 登记）', () => {
    expect(sanitizeTemplateFileName('模板<>名'), 'Windows 非法字符 <>:"/\\|?* 剔除').toBe('模板名');
    expect(sanitizeTemplateFileName('  多  空格  '), '连续空白折叠单空格 + trim').toBe('多 空格');
    const long = sanitizeTemplateFileName('名'.repeat(61));
    expect(Array.from(long).length, '限长 60 码点（Array.from 防代理对切断）').toBe(60);
    expect(() => sanitizeTemplateFileName('<>'), '纯非法字符清洗后空名 → TemplateNameError（中文消息）').toThrow('模板名称不能为空');
  });
});

describe('批 2 命令面板与 Esc 序表（spec §9 C108「命令面板必须同步暴露『从模板插入』双入口动作」；DESIGN §5.9/§6.4/§10）', () => {
  it('template.insert 动作钉（commands.ts 源码守护——§6.4 定稿：label「从模板插入」逐字 + keywords 定稿面 distinctive 枚（斜杠/slash）+ 头注批 2 增量行惯例（36→39 顶格三枚之一））', async () => {
    const commands = await readFile(join(REPO_ROOT, 'src', 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands.includes("id: 'template.insert'"), '命令面板应登记 template.insert 动作（§6.4 定稿表——C108 双入口之二；批 2 ≤3 动作限额内）').toBe(true);
    expect(commands.includes('从模板插入'), 'template.insert label 应逐字「从模板插入」（§6.4 定稿源——文案逐字纪律；EARS「从模板插入」双入口动作）').toBe(true);
    expect(commands.includes("'斜杠'"), 'keywords 应含定稿枚「斜杠」（§6.4 定稿六枚族：模板/插入/斜杠/template/insert/slash——template.new 既有「模板」枚不具判别力，取 distinctive 枚钉）').toBe(true);
    expect(commands.includes("'slash'"), 'keywords 应含定稿枚「slash」（英文检索面）').toBe(true);
    expect(commands.includes('批 2 增量'), 'commands.ts 头注应含批 2 增量行（批 1「批 1 增量：note.attributes（…34→35 动作）」同款体例——§6.4 受控更新登记惯例；bulk-pdf-plan 计数 36→39 受控更新为编排者授权面——test-plan §5 登记）').toBe(true);
  });

  it('slashMenu Esc 序表插位（shortcut-table.ts 源码守护——§10 组末新插位：tagColorPicker 之后、终态三段之前；四处同步义务①序表头注②closeTopLayer 实现插位本守护承载；层名 token = DESIGN §10 登记钉）', async () => {
    const table = await readFile(join(REPO_ROOT, 'src', 'renderer', 'lib', 'shortcut-table.ts'), 'utf8');
    expect(table.includes('slashMenu'), 'shortcut-table.ts 应登记 slashMenu 层（§5.9/§10——编辑态作用域非模态浮层组末插位；「Esc 先关菜单再触发编辑态脏检查」前插语义；实现命名分歧 = 设计轮同步登记）').toBe(true);
    expect(/slashMenu[\s\S]{0,400}tagColorPicker|tagColorPicker[\s\S]{0,400}slashMenu/.test(table), 'slashMenu 与 tagColorPicker（原组末）应同现序表面（组末插位语义——§10 序表摘录 token 邻接）').toBe(true);
  });
});