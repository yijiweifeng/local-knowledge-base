/**
 * C92 摘录式自动摘要 — shared/summary.ts 纯函数测试先写（v0.17.0 批 1；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。零模型：块清洗 → 分句 → 词频 → 句评分 → 选句拼接五步管线。
 *
 * 依据（EARS 回溯，spec.md §9 C92 + batch1/DESIGN.md §5 + system-design §5.1）：
 * - ①「When 笔记打开或列表加载，系统必须提供摘录式摘要（首句优先+词频选句+标题词权重），
 *   手动 front-matter summary 非空时必须优先呈现手动摘要。」——纯函数面承担「首句优先+词频+
 *   标题词权重」选句；手动优先链属载荷/渲染层（§5.3 优先表序 1，meta.summary 非空即手动——
 *   不进入 extractSummary 入参；渲染链 rig 手工面缺口披露于 test-plan.md）。
 * - ②「When 笔记为空或纯媒体，摘要必须降级披露「无文本内容」不得报错。」——degraded 语义。
 * - ③ mtime 失效/缓存面属 SummaryService（core/__tests__/summary-service.test.ts）与
 *   main/summary-scheduler.ts（进度泵经既有 kb:changed + note:list summaryGen——零新频道，
 *   编排者中转④口径）；本文件只钉纯函数。
 *
 * 契约（system-design §5.1 锁定，测试逐条对照）：
 * - extractSummary(req: {title, body, tokenize: TokenizeFn}, options?: {maxChars?, maxSentences?})
 *   → {text, degraded}；degraded=true 时 text 恒空串。
 * - 常量 SUMMARY_MAX_CHARS=160 / SUMMARY_MAX_SENTENCES=2（缺省选句数，上限 3——显式传值亦钳）。
 * - 五步：块清洗（围栏/标题行/表格行/媒体行剥除；链接取锚文本；行内反引号剥记号留文本）
 *   → 分句（。！？；!?; 及换行；trim；<4 码点碎句过滤；同句去重保留首现）
 *   → 词频（清洗后全文段落池注入分词；标题 token 权重 ×2）
 *   → 句评分 score = (Σ 句内 token 频次[标题词×2]) / √(句码点数)；首句加成 ×1.5
 *   → 选句 top maxSentences 按原句序恢复排列（乱序拼接 = 沉默逻辑错误高发区——定向钉死）；
 *     句间直接拼接；总长 ≤ maxChars 句界截断；零句 → {text:'', degraded:true}。
 * - 确定性：同输入恒同输出；评分平手按句序前者优先。
 *
 * 夹具算术披露（分数 = Tokenizer 2-gram 口径实算；实现读法方差风险登记 test-plan.md——
 * 选句胜负断言以边距 ≥20% 样本为主，窄边距样本改用「结构断言」（入选数/标志物计数）而非分数）：
 * - 首句加成：S1 9 字（标题词 3 个 ×2 → Σ11，√9=3 → 3.667×1.5=5.5）> S2 17 字（Σ16/√17=3.881）。
 * - 词频选句：S2 重复词主导（番茄 ×3 → 去重频次 Σ15/√16=3.75；逐现计法 21/4=5.25 同向）>
 *   S1 首句加成（Σ3/√4=1.5×1.5=2.25）——两种频次读法下胜负一致（稳健性披露）。
 * - 标题词权重：第 2 位标题句（Σ6/√4=3.0）压过第 1 位普通句（Σ6/√7=2.268）——无标题加权则
 *   反转（1.5 < 2.268），单变量隔离钉死 ×2。
 * - 原句序恢复：分数序 {S3 5.485, S1 3.061} 输出须为原句序 {S1, S3}——乱序即红。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSummary } from '../summary';
import { Tokenizer } from '../../core/search/tokenizer';
import { SUMMARY_MAX_CHARS, SUMMARY_MAX_SENTENCES } from '../constants';

/** TokenizeFn 本地镜像（§4.1 同签名；不 import related-notes——测试文件间零耦合） */
type TokenizeFn = (text: string) => string[];

/** 真实分词器注入（2-gram 口径单一来源——tokenizer.ts:12-41；测试跨层特权，被测模块不得 import core） */
const tokenizer = new Tokenizer();
const tokenize: TokenizeFn = (text: string): string[] => tokenizer.tokenize(text);

function req(title: string, body: string): { title: string; body: string; tokenize: TokenizeFn } {
  return { title, body, tokenize };
}

/** 重复构造长句（maxChars 截断夹具用——去重只剔全句重复，构造内重复不影响截断语义断言） */
function longSentence(prefix: string, times: number): string {
  return `${prefix}${'知识库治理项目'.repeat(times)}终`;
}

describe('C92 首句优先 + 词频选句 + 标题词权重（system-design §5.1 步 3/4；EARS C92-①）', () => {
  it('首句加成 ×1.5：maxSentences=1 时首句（裸分劣势方）应胜出（无加成则次句翻盘——加成钉死）', () => {
    // S1 9 字：标题词 番茄/茄烹/烹饪 ×2 → Σ11/√9=3.667 ×1.5=5.5；S2 17 字：Σ16/√17=3.881
    const out = extractSummary(
      req('番茄烹饪指南', '番茄烹饪食谱大全集。知识库治理项目计划风险对策预算进度。'),
      { maxSentences: 1 }
    );
    expect(out.degraded, '有文本正文不应降级').toBe(false);
    expect(out.text, '首句应入选（首句加成 ×1.5 使 5.5 > 3.881——§5.1 步 4 首句优先）').toContain('番茄烹饪食谱大全集');
    expect(out.text, '次句不应入选（maxSentences=1）').not.toContain('知识库治理');
  });

  it('词频选句：重复词主导句（Σ15/√16=3.75）应压过首句加成句（Σ3/√4×1.5=2.25）——maxSentences=1', () => {
    // 标题「散步心得」与两句零交集（标题加权不介入本样本——词频单变量）
    const out = extractSummary(
      req('散步心得', '出门走走。番茄烹饪番茄食谱番茄大全番茄存储。'),
      { maxSentences: 1 }
    );
    expect(out.text, '词频主导句应胜出（「词频选句」EARS 语义——高频词推高句分）').toContain('番茄烹饪番茄食谱番茄大全番茄存储');
    expect(out.text, '首句不应入选').not.toContain('出门走走');
  });

  it('标题词权重 ×2：第 2 位标题句（Σ6/√4=3.0）压过第 1 位普通句（Σ6/√7=2.268）——无 ×2 则反转', () => {
    // 单变量隔离：标题「紫水晶洞」只在 S2 出现；S1 普通句无标题词（4 码点边界句保留）
    const out = extractSummary(
      req('紫水晶洞', '出门走走平安全。紫水晶洞。'),
      { maxSentences: 1 }
    );
    expect(out.text, '标题词句应胜出（标题 token ×2 → Σ6/√4=3.0 > 2.268；无标题加权则 1.5 < 2.268 反转——×2 钉死）')
      .toContain('紫水晶洞');
    expect(out.text, '第 1 位普通句不应入选').not.toContain('出门走走');
  });

  it('缺省选句数 = 2（SUMMARY_MAX_SENTENCES）：三分数梯度句只取前二，最低分句被舍', () => {
    // S1 首句加成 3.712 > S3 3.015 > S2 2.475（边距 22%）；标题「无关标题」与三句零交集
    const out = extractSummary(
      req('无关标题', '出门走走平安全顺。短一些的句子样本。番茄烹饪食谱大全集收录。'),
      {}
    );
    const markers = ['出门走走平安全顺', '短一些的句子样本', '番茄烹饪食谱大全集收录'];
    const hit = markers.filter((m) => out.text.includes(m));
    expect(hit.length, '缺省应选 2 句（SUMMARY_MAX_SENTENCES=2——常量独立钉死于下方）').toBe(2);
    expect(out.text, '首句（加成后最高分）应入选').toContain('出门走走平安全顺');
    expect(out.text, '最低分句应被舍').not.toContain('短一些的句子样本');
  });

  it('maxSentences 上限 3：五句候选 + maxSentences=5 → 恰选 3 且为句序前三（上限钳制 + 平手句序 tie-break）', () => {
    const body = ['一号样本句子甲', '二号样本句子乙', '三号样本句子丙', '四号样本句子丁', '五号样本句子戊']
      .map((s) => `${s}。`)
      .join('\n');
    const out = extractSummary(req('无关', body), { maxSentences: 5 });
    const markers = ['一号', '二号', '三号', '四号', '五号'];
    const hit = markers.filter((m) => out.text.includes(m));
    expect(hit.length, '上限 3 应钳制选句数（maxSentences=5 不得穿透——防摘要过长）').toBe(3);
    expect(hit, '首句加成 + 同分句序优先——入选者应为句序前三（§5.1 确定性纪律）').toEqual(['一号', '二号', '三号']);
  });

  it('常量钉死：SUMMARY_MAX_CHARS=160 / SUMMARY_MAX_SENTENCES=2（shared/constants.ts 追加——§5.1）', () => {
    expect(SUMMARY_MAX_CHARS, 'SUMMARY_MAX_CHARS 应为 160（摘要总长上限，句界截断）').toBe(160);
    expect(SUMMARY_MAX_SENTENCES, 'SUMMARY_MAX_SENTENCES 应为 2（缺省选句数）').toBe(2);
  });
});

describe('C92 原句序恢复与确定性（§5.1 步 5「乱序拼接是沉默逻辑错误高发区」定向钉死；§11 坑 #10）', () => {
  it('分数序 ≠ 原句序时按原句序拼接：{S3 最高分 5.485, S1 次高 3.061} 输出序应为 S1 在前 S3 在后', () => {
    const out = extractSummary(
      req('知识库治理', '出门走走而已。番茄烹饪食谱大全。知识库治理知识库治理样本。'),
      { maxSentences: 2 }
    );
    expect(out.text, '两句都应入选（S2 2.475 最低被舍）').toContain('出门走走而已');
    expect(out.text, '最高分句应入选').toContain('知识库治理知识库治理样本');
    expect(out.text.indexOf('出门走走而已'), 'indexOf 非负自证（防 -1 < x 空洞通过）').toBeGreaterThanOrEqual(0);
    expect(out.text.indexOf('出门走走而已'), '原句序恢复：第 1 位句应在第 3 位句之前（按分数序拼接即沉默逻辑错误）')
      .toBeLessThan(out.text.indexOf('知识库治理知识库治理样本'));
    expect(out.text, '最低分句 S2 应被舍').not.toContain('番茄烹饪');
  });

  it('同句去重保留首现：重复句只计一次（选句池——§5.1 步 2；未去重则 maxSentences=3 下出现 2 次）', () => {
    const out = extractSummary(
      req('无关', '出门走走平安全。\n出门走走平安全。\n知识库治理项目多。'),
      { maxSentences: 3 }
    );
    const occurrences = out.text.match(/出门走走平安全/g) ?? [];
    expect(occurrences, '同句去重应只保留首现').toHaveLength(1);
  });

  it('确定性：同输入两次调用输出深相等（无随机无时序依赖——§5.1 确定性纪律）', () => {
    const request = req('知识库治理', '出门走走而已。番茄烹饪番茄食谱。知识库治理样本段落。');
    const first = extractSummary(request, { maxSentences: 2 });
    const second = extractSummary(request, { maxSentences: 2 });
    expect(second, '同输入两次调用输出应深相等').toEqual(first);
  });
});

describe('C92 块清洗管线（§5.1 步 1——围栏/标题/表格/媒体剥除；链接锚文本；反引号剥记号）', () => {
  it('标题行剥除：标题行内容不进选句池也不进输出（heading 词只进权重不进池——§5.1 步 1）', () => {
    const out = extractSummary(req('无关', '# 内部研发笔记\n出门走走平安全。'), { maxSentences: 2 });
    expect(out.text, '正文句应入选').toContain('出门走走平安全');
    expect(out.text, '标题行内容不得泄漏进摘要').not.toContain('内部研发笔记');
  });

  it('围栏代码块剥除：围栏内句子不入池不入输出（FENCE_RE 口径——word-count/headings 同族）', () => {
    const out = extractSummary(
      req('无关', '```\n数据库连接池配置示例段落内容。\n```\n出门走走平安全。'),
      { maxSentences: 2 }
    );
    expect(out.text, '围栏外正文句应入选').toContain('出门走走平安全');
    expect(out.text, '围栏内代码示例不得入摘要').not.toContain('数据库连接池');
  });

  it('媒体引用行 + 表格行剥除：图片语法/表格行不入池（detectMediaReferences 同族口径——「剥…行」）', () => {
    const out = extractSummary(
      req('无关', '![封面图](media/cover.png)\n| 表格列一 | 表格列二 |\n| --- | --- |\n出门走走平安全。'),
      { maxSentences: 2 }
    );
    expect(out.text, '正文句应入选').toContain('出门走走平安全');
    expect(out.text, '图片语法行不得入摘要').not.toContain('cover.png');
    expect(out.text, '表格行内容不得入摘要').not.toContain('表格列一');
  });

  it('链接语法取锚文本（URL 剥除——extractPreviewText 同族口径）', () => {
    const out = extractSummary(
      req('无关', '参见 [官方文档](https://example.com/guide) 即可。\n出门走走平安全。'),
      { maxSentences: 2 }
    );
    expect(out.text, '锚文本应保留（「官方文档」）').toContain('官方文档');
    expect(out.text, 'URL 不得泄漏进摘要').not.toContain('https');
    expect(out.text, 'URL 域名不得泄漏').not.toContain('example.com');
  });

  it('行内反引号剥记号留文本（代码词保留、反引号残渣零容忍——preview-text.ts:110-112 先例）', () => {
    const out = extractSummary(
      req('无关', '执行 `npm run build` 命令后即可。\n出门走走平安全。'),
      { maxSentences: 2 }
    );
    expect(out.text, '代码词文本应保留').toContain('npm');
    expect(out.text, '反引号残渣不得泄漏').not.toContain('`');
  });
});

describe('C92 分句与碎句过滤（§5.1 步 2——切分符集/trim/下限 4 码点）', () => {
  it('碎句过滤：<4 码点句不入池（「好」「哦」单字句被舍；恰 4 码点边界句保留——<4 非 ≤4）', () => {
    const out = extractSummary(
      req('无关', '好。\n哦。\n出门走走平安全。\n四字句在。\n知识库治理多。'),
      { maxSentences: 3 }
    );
    expect(out.text, '4 码点边界句「四字句在」应保留').toContain('四字句在');
    expect(out.text, '1 码点碎句「好」不得入摘要').not.toContain('好');
    expect(out.text, '1 码点碎句「哦」不得入摘要').not.toContain('哦');
  });

  it('多切分符集：！？；均为句界（。与换行由其余夹具覆盖——§5.1 步 2 符集全枚举）', () => {
    const out = extractSummary(
      req('无关', '第一句话在此！第二句话在此？第三句话在此；'),
      { maxSentences: 3 }
    );
    for (const marker of ['第一句话在此', '第二句话在此', '第三句话在此']) {
      expect(out.text, `！？；切分句应完整切出（${marker}——§5.1 步 2 符集）`).toContain(marker);
    }
  });
});

describe('C92 降级与长度上限（EARS C92-②「不得报错」；§5.1 步 5 截断）', () => {
  it('空标题空正文 → {text:"", degraded:true}（degraded 时 text 恒空串——§5.1 SummaryOutput 形状钉死）', () => {
    const out = extractSummary(req('', ''));
    expect(out, '空笔记应降级且零文本（形状 = 锁定接口 {text, degraded}）').toEqual({ text: '', degraded: true });
  });

  it('纯空白正文 → degraded（清洗后零句——不报错）', () => {
    const out = extractSummary(req('标题', '  \n\t \n  '));
    expect(out.degraded, '纯空白应降级').toBe(true);
    expect(out.text, '降级条目 text 恒空串').toBe('');
  });

  it('纯媒体正文（图片语法 + HTML video 标签行）→ degraded（「无文本内容」数据源——EARS C92-②）', () => {
    const out = extractSummary(req('封面', '![封面](media/cover.png)\n<video controls src="media/clip.mp4"></video>'));
    expect(out.degraded, '纯媒体笔记应降级（media-only 零可摘文本）').toBe(true);
    expect(out.text, '降级条目 text 恒空串').toBe('');
  });

  it('全碎句正文（全 <4 码点）→ degraded（碎句过滤后零句）', () => {
    const out = extractSummary(req('标题', '好。\n哦。\n嗯。'));
    expect(out.degraded, '全碎句应降级').toBe(true);
    expect(out.text, '降级条目 text 恒空串').toBe('');
  });

  it('标题行即全部内容 → degraded（标题剥除后零句——标题词不进池的降级面）', () => {
    const out = extractSummary(req('标题', '# 一级标题\n## 二级标题'));
    expect(out.degraded, '仅标题行应降级').toBe(true);
    expect(out.text, '降级条目 text 恒空串').toBe('');
  });

  it('maxChars 默认 160 句界截断：三长句（总长 >160）→ 总长 ≤160 且整句粒度取舍（末句被舍，零半句残留）', () => {
    const body = [longSentence('首句', 9), longSentence('次句', 9), longSentence('末句', 9)].map((s) => `${s}。`).join('\n');
    const out = extractSummary(req('无关', body), { maxSentences: 3 });
    expect(Array.from(out.text).length, '总长应 ≤ SUMMARY_MAX_CHARS=160（码点口径——Array.from 防代理对）')
      .toBeLessThanOrEqual(SUMMARY_MAX_CHARS);
    expect(out.text, '截断应保首句（整句粒度——前句完整保留）').toContain('首句');
    expect(out.text, '两句已在界内应保留').toContain('次句');
    expect(out.text, '第三句超界应被舍（句界截断——不得半句残留）').not.toContain('末句');
  });

  it('maxChars 显式覆盖：maxChars=8 → 首句（6 码点）保留、次句超界整句被舍（句界粒度不半句）', () => {
    const out = extractSummary(req('无关', '出门走走而已。知识库治理项目计划。'), { maxChars: 8, maxSentences: 2 });
    expect(Array.from(out.text).length, 'maxChars=8 覆盖生效（总长 ≤8 码点）').toBeLessThanOrEqual(8);
    expect(out.text, '首句应完整保留').toContain('出门走走而已');
    expect(out.text, '次句超界应整句舍去（半句残留即违约）').not.toContain('知识库治理');
  });
});

describe('C92 模块纪律（§5.1 纯函数双端同源——esbuild MCP bundle 可达性硬约束）', () => {
  it('shared/summary.ts 零 electron/零 core/零 node IO import（分词经 TokenizeFn 注入——方向纪律）', async () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', 'summary.ts'), 'utf8');
    expect(src, 'shared/summary.ts 不得 import electron（双端同源纯函数硬约定）').not.toMatch(/from\s+'electron'/);
    expect(src, 'shared/summary.ts 不得 import core（方向纪律——分词器经注入，shared 为最低层）')
      .not.toMatch(/from\s+'(\.\.\/)+core\//);
    expect(src, 'shared/summary.ts 不得 import node: 内建（纯函数零 IO）').not.toMatch(/from\s+'node:/);
    expect(src, 'shared/summary.ts 不得触碰 DOM 全局（纯函数零 DOM）').not.toMatch(/\b(document|window)\b/);
  });
});