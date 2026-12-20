/**
 * C35 字数与阅读时长纯函数单测（50 迭代计划批次 1 T03，设计 1.6/D6 口径逐项钉死）：
 * 中英混排（CJK 逐字 + 词段计 1）、代码围栏内容保留为文本（标记行移除、未闭合至文档尾）、
 * 图片语法剥离（行内/引用式）、链接保留锚文本、标点/空白/符号不计、⌈n/400⌉ 取整、
 * n=0 → { chars: 0, minutes: 0 }、空正文。
 */
import { describe, it, expect } from 'vitest';
import { countWords, READING_SPEED_CPM } from '../word-count';

describe('countWords（C35 OQ8 口径）', () => {
  it('阅读速度常量为 400 字/分（OQ8 代理裁定）', () => {
    expect(READING_SPEED_CPM).toBe(400);
  });

  it('中英混排：CJK 逐字计 + 连续非 CJK 字母/数字串计 1 词', () => {
    // CJK：你好世界 = 4；词段：hello / world / foo123 = 3 → chars 7
    expect(countWords('你好世界 hello world foo123')).toEqual({ chars: 7, minutes: 1 });
  });

  it('代码围栏内容保留为文本（标记行移除；与 preview-text 整段移除口径的差异点）', () => {
    const body = ['# 标题', '', '```js', 'const 你好 = 1;', '```'].join('\n');
    // 围栏标记两行移除；「# 标题」标题 = 2 CJK + 内容行「const 你好 = 1;」= CJK 2 + 词段 const/1 = 2 → 6
    expect(countWords(body).chars).toBe(6);
  });

  it('未闭合围栏内容保留至文档尾', () => {
    const body = ['正文', '```', '未闭合围栏内的中文'].join('\n');
    // 正文 2 + 围栏内「未闭合围栏内的中文」9 CJK = 11
    expect(countWords(body).chars).toBe(11);
  });

  it('~~~ 围栏同口径（标记行移除、内容保留）', () => {
    const body = ['~~~', '中文内容', '~~~'].join('\n');
    expect(countWords(body).chars).toBe(4);
  });

  it('图片语法剥离：行内式与引用式均整段不计（含 alt 与目标）', () => {
    expect(countWords('![报销截图](media/a.png)')).toEqual({ chars: 0, minutes: 0 });
    expect(countWords('![截图][ref]')).toEqual({ chars: 0, minutes: 0 });
    // 图片之外的文字照常计
    expect(countWords('前![图](media/a.png)后')).toEqual({ chars: 2, minutes: 1 });
  });

  it('链接语法保留锚文本（行内式与引用式）', () => {
    // [报销流程](notes/x.md) → 报销流程 = 4 CJK
    expect(countWords('[报销流程](notes/x.md)')).toEqual({ chars: 4, minutes: 1 });
    expect(countWords('[报销流程][ref]')).toEqual({ chars: 4, minutes: 1 });
  });

  it('标点/空白/符号不计（天然落入 CJK 逐字与词段两规则之外）', () => {
    // 「你好，！@#…… 3.5 !」→ CJK 2 + 词段 3 与 5 = 2 → 4
    expect(countWords('你好，！@#…… 3.5 !')).toEqual({ chars: 4, minutes: 1 });
    expect(countWords('   \n\t  ')).toEqual({ chars: 0, minutes: 0 });
  });

  it('阅读时长 ⌈n/400⌉ 向上取整', () => {
    const cjk800 = '字'.repeat(800);
    expect(countWords(cjk800)).toEqual({ chars: 800, minutes: 2 });
    const cjk801 = '字'.repeat(801);
    expect(countWords(cjk801)).toEqual({ chars: 801, minutes: 3 });
    // 边界：400 字整 → 恰 1 分钟
    expect(countWords('字'.repeat(400)).minutes).toBe(1);
  });

  it('空正文 → { chars: 0, minutes: 0 }（展示层 n=0 整段隐藏的数据基础）', () => {
    expect(countWords('')).toEqual({ chars: 0, minutes: 0 });
  });

  it('HTML 标签不剥离（PRD 口径字面执行：仅列图片与链接两项；UNCLEAR-11 登记）', () => {
    // <font color=red>你好</font> → 开闭标签字母段 font/color/red/font 计 4 词 + 你好 2 CJK = 6
    expect(countWords('<font color=red>你好</font>').chars).toBe(6);
  });
});