/**
 * C95 AI 问答面板——面板状态推导纯函数（ai-native 5 态 + 「未配置」引导态 + 离线降级）测试先写
 * （v0.19.0 批 3；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 批次级 L182 + §9 C95 + §10 离线 + §2 批 3 表②）：
 * - L182「If 用户未配置 AI 端点（批 3 起），系统必须呈『未配置』引导态而非报错（ai-native 5 态：
 *   加载/空/错误/有值/边界全覆盖）」——本文件钉状态推导纯函数面：5 态映射（加载 loading/空 empty/
 *   错误 error/有值 ready + 边界维夹具覆盖）+ 未配置引导态优先级（引导态非错误——L182「而非报错」
 *   数据面）。边界维 = 测试覆盖维度（空白答案/连续提问再入/转移链），非独立状态枚举——映射口径
 *   披露 test-plan §4。
 * - §2 C95「默认关闭+启用披露」——enabled=false → unconfigured（opt-in 纪律数据面：未启用与未配置
 *   同归引导态）。
 * - §10 离线「批 3 AI 通道离线降级『未配置/不可达』引导态」——unreachable 归 error 态（三分类族）
 *   而非 unconfigured（引导态专指配置面缺失；不可达为运行面错误——分类语义互斥 disjoint 钉死）。
 * - EARS C95「可取消」——aborted 非错误态（取消后回落答案基分流——ai-sse.test 分类面联动）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 renderer/lib/ai-view-state.ts（面板状态推导为渲染层单端规则——ADR-001 方案 B 仅应用用
 *   落 renderer/lib；AiErrorKind 类型经 shared/ai-sse import（renderer→shared 合法方向——ai-view-state.ts
 *   建件时接线，本测试文件仅 import ../ai-view-state 单未建面零扩散）。
 * - AiPanelState = 'unconfigured' | 'loading' | 'error' | 'ready' | 'empty'（5 态——spec L182 四态 +
 *   未配置引导态；「边界」为覆盖维度非枚举成员）。
 * - deriveAiPanelState({ configured, enabled, loading, answer, errorKind }) 优先级提案：
 *   ① !configured || !enabled → unconfigured（引导态最高优先——L182「而非报错」）；
 *   ② loading → loading；③ errorKind ∉ {null, 'aborted'} → error；
 *   ④ answer 非 null 且 trim 非空 → ready；⑤ 其余 → empty。
 *   aborted 归用户动作非错误（EARS「可取消」）——回落答案基分流。
 *
 * 夹具算术披露：本文件零码点/零时区/零偏移算术（状态枚举推导面——字符串夹具直构）；答案夹具
 * '这是答案'（4 码点 trim 非空判别）/ '   '（3 空白码点 trim 空判别）/ null（未答形态）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 5 态输入夹具两两 disjoint：unconfigured 族（configured=false / enabled=false）与 loading 族
 *   （配置齐备 + loading）与 error 族（配置齐备 + errorKind）与 ready 族（配置齐备 + 非空答案）
 *   与 empty 族（配置齐备 + 无答案无错误）——每态恰一组互斥输入前提（同输入多态断言零交叉：
 *   优先级用例 it7 为唯一多前提夹具组，其断言面 = 优先级序而非单态归属，与 it1-it6 单态夹具
 *   键空间 disjoint）。
 * - 三分类错误夹具（unreachable/invalid-key/timeout）互斥输入；aborted 对照夹具独立（非错误态
 *   判别——与 error 族 disjoint）。
 * - 转移链 it8：error→loading→ready 三步序列夹具互斥（每步单态前提）；连续提问再入夹具
 *   （loading+旧答案）与 ready 夹具 disjoint（旧答案非空前提下的 loading 优先判别）。
 * - 合法性/存在性/剪枝/容量四闸：本文件零 IO 零盘上零写路径——四闸零适用面判定如实披露（防后续批
 *   误读为遗漏；批 2 报告 §7-1 容量闸零适用先例同口径）。
 *
 * 红绿预期：renderer/lib/ai-view-state.ts 未建——本文件收集失败即红相位预期红（TS2307 同族
 * typecheck 噪声纪律：禁删 import/删测试消除）；8 例全数收集失败侧登记（test-plan 台账闭合表）；
 * Phase 3 C95 迭代建件后参与红绿。视觉面（面板呈现/5 态样式/960px 窄窗/暗色双底/键盘全路径/
 * D7 插位互斥组/禁紫青配色与 sparkle 图标 P0-2）= rig 走查面（缺口披露 test-plan §7——uiux §1
 * 组件族复用纪律面）。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { deriveAiPanelState } from '../ai-view-state';

/** 推导输入基夹具（配置齐备 + 空闲态——各态夹具在此基础上单变量翻转） */
const baseInput = { configured: true, enabled: true, loading: false, answer: null as string | null, errorKind: null as string | null };

describe('C95 面板状态推导（ai-native 5 态 + 未配置引导态——spec §9 L182；预期红：模块未建）', () => {
  it('未配置引导态：configured=false → unconfigured（L182「呈引导态而非报错」——非 error 态判别力钉死）', () => {
    expect(deriveAiPanelState({ ...baseInput, configured: false }), '未配置 → unconfigured 引导态（L182 非报错面）').toBe('unconfigured');
  });

  it('默认关闭面：configured=true + enabled=false → unconfigured（spec §2 C95「默认关闭+启用披露」opt-in 纪律数据面）', () => {
    expect(deriveAiPanelState({ ...baseInput, enabled: false }), '未启用 → unconfigured（与未配置同归引导态——opt-in 语义）').toBe('unconfigured');
  });

  it('加载态：配置齐备 + loading=true → loading（ai-native 5 态之加载——流式渲染中数据面）', () => {
    expect(deriveAiPanelState({ ...baseInput, loading: true }), 'loading → loading 态').toBe('loading');
  });

  it('错误态三分类透传：unreachable/invalid-key/timeout 各 → error（§10 离线降级「不可达」归错误族非引导态——分类互斥判别）', () => {
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'unreachable' }), 'unreachable → error（离线降级三分类族）').toBe('error');
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'invalid-key' }), 'invalid-key → error（密钥无效分类）').toBe('error');
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'timeout' }), 'timeout → error（超时分类）').toBe('error');
  });

  it('取消非错误态：errorKind=aborted + 无答案 → empty（EARS「可取消」——用户动作回落答案基分流，非 error）', () => {
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'aborted' }), 'aborted → 非 error（回落 empty——取消语义数据面）').toBe('empty');
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'aborted', answer: '这是答案' }), 'aborted + 既有答案 → ready（答案基分流复验）').toBe('ready');
  });

  it('有值态与空态：非空答案 → ready；answer=null / 全空白 → empty（trim 口径——边界维夹具）', () => {
    expect(deriveAiPanelState({ ...baseInput, answer: '这是答案' }), '非空答案 → ready（有值态）').toBe('ready');
    expect(deriveAiPanelState({ ...baseInput, answer: null }), 'answer=null → empty（空态——未答/无结果）').toBe('empty');
    expect(deriveAiPanelState({ ...baseInput, answer: '   ' }), '全空白答案 → empty（trim 口径——空白非有值）').toBe('empty');
  });

  it('优先级 disjoint：unconfigured>loading（L182 引导态最高优先）/ error>ready（错误态压旧答案）/ loading>ready（流式优先）', () => {
    expect(deriveAiPanelState({ ...baseInput, configured: false, loading: true }), '未配置 + loading 并发 → unconfigured（引导态最高优先——L182「而非报错」）')
      .toBe('unconfigured');
    expect(deriveAiPanelState({ ...baseInput, errorKind: 'timeout', answer: '这是答案' }), 'error + 旧答案并发 → error（错误态优先——重试按钮数据面）')
      .toBe('error');
    expect(deriveAiPanelState({ ...baseInput, loading: true, answer: '这是答案' }), 'loading + 旧答案并发 → loading（流式渲染优先——再入不呈旧值）')
      .toBe('loading');
  });

  it('转移链（边界维）：error→loading→ready 重试序列 + 连续提问 loading 再入（重试按钮/再入语义状态机自证）', () => {
    const afterError = deriveAiPanelState({ ...baseInput, errorKind: 'unreachable' });
    const afterRetry = deriveAiPanelState({ ...baseInput, loading: true });
    const afterDone = deriveAiPanelState({ ...baseInput, answer: '重试后的答案' });
    expect([afterError, afterRetry, afterDone], '重试转移链 error → loading → ready（三分类错误+重试按钮 EARS 面）')
      .toEqual(['error', 'loading', 'ready']);
    expect(deriveAiPanelState({ ...baseInput, loading: true, answer: '旧答案' }), '连续提问再入：旧答案在位 loading → loading（stale 不阻塞）')
      .toBe('loading');
  });
});