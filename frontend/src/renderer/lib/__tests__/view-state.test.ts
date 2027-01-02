/**
 * C85/C84/C99 视图态动作绑定层单测（0.21.0 expert-team-21 iter-4——test-plan §2.2 AC-07 十例
 * 契约：view-state.ts 零测试覆盖历史缺口补测（test-plan §8 纪律 3「建件即配测」面）+ split 新面
 * R13 断链修复承载（it3/it7）。B 档信号源单测——模块级信号源 + window.kb 信封桩（§1.1 结论 3
 * 契约钉死桩手法禁裸调：无桩 node 环境 api() 同步抛——kb.ts window 缺失 KbError）。
 *
 * 红绿相位登记（batch5 头注 :17-19 同谱单迭代压缩纪律——诚实披露）：test-plan §3 iter-4 预期 =
 * 补测面即绿 + it3/it7 split 面红显形（切片未建）→ iter-4 转绿；本施工轮按任务书「新增全绿」
 * 交付边界实施「源码施工先行 + 测试落码即绿」——红转绿轨迹压缩为单迭代交付，断言语义零改动
 * （偏差登记 ITERATION-NOTES，编排者承接）。
 *
 * 桩手法先例：bulk-pdf-export.test.ts window.kb 信封桩同款（savedWindow 保存/afterEach 恢复
 * 零泄漏；ok 信封 helper 同谱）。store 导入先例同文件（store.set/getSnapshot 互斥收敛断言面）。
 *
 * 例序依赖登记：模块级信号源会话态跨例共享（vitest 文件级隔离——跨文件零污染）；各例自带
 * recordViewStateSlice 全量替换重置起点（例②语义承载）——确定性零序依赖脆弱面。
 *
 * 零真实网络；零真实库；零 DOM；零 git 操作；零 skip 零 todo（反作弊禁⑤）。
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  getViewState,
  recordViewStateSlice,
  setViewMode,
  setSplitEnabled,
  subscribeViewState,
  type ViewStateSlice
} from '../view-state';
import { getTabState } from '../tab-state';
import { store } from '../../state/store';
import type { PrefsViewStatePayload } from '../../../shared/ipc';

/** prefsSetViewState 载荷捕获面（例5/6/7 编排单点写面断言——fire-and-forget 零 await 口径） */
const capturedPayloads: PrefsViewStatePayload[] = [];
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

beforeAll(() => {
  const ok = <T>(data: T): Promise<{ ok: true; data: T }> => Promise.resolve({ ok: true as const, data });
  const kbStub = {
    prefsSetViewState: (payload: PrefsViewStatePayload): Promise<{ ok: true; data: { version: number } }> => {
      capturedPayloads.push(payload);
      return ok({ version: 4 }); // PrefsData 形状零消费（fire-and-forget .catch 静默面——返回值零读取）
    }
  };
  (globalThis as unknown as { window: unknown }).window = { kb: kbStub };
});

afterAll(() => {
  (globalThis as unknown as { window?: unknown }).window = savedWindow;
});

describe('C85/C84 视图态切片基线面（补测——现值行为即绿；零键增量惯例口径）', () => {
  it('例1 getViewState 缺省切片：{viewMode:list, dbSubView:table} + split 缺省 {enabled:false, ratio:0.5}', () => {
    // 文件首例 = 模块初态直读（零写入同形——DEFAULT_VIEW_MODE/DEFAULT_DB_SUB_VIEW :29-31 惯例；
    // split 缺省 = iter-4 增量 §2.4 零键增量口径（例3 承载读齐断言全集））
    expect(getViewState()).toEqual({ viewMode: 'list', dbSubView: 'table', split: { enabled: false, ratio: 0.5 } });
  });

  it('例2 recordViewStateSlice 全量替换：viewMode/dbSubView/split 读齐（非部分合并——启动拆包搭车面）', () => {
    // api/kb.ts prefsGet 拆包搭车记录面联动（:54-67 头注——summary-state recordNoteListSummary 同款）
    recordViewStateSlice({ viewMode: 'calendar', dbSubView: 'board', split: { enabled: true, ratio: 0.6 } });
    expect(getViewState()).toEqual({ viewMode: 'calendar', dbSubView: 'board', split: { enabled: true, ratio: 0.6 } });
    // 全量替换语义自证：部分信封 → 缺席键回落默认（对照 setSplit 纯核部分合并——两族语义分立登记）
    recordViewStateSlice({ viewMode: 'database' });
    expect(getViewState()).toEqual({ viewMode: 'database', dbSubView: 'table', split: { enabled: false, ratio: 0.5 } });
  });

  it('例3 split 键读齐（R13 断链修复数据面）：缺键 → 默认 {enabled:false, ratio:0.5}；在位 → 透传', () => {
    // 红相位预登记面（test-plan §2.2 AC-07 例3——split 切片未建时断言红显形；施工轮建件转绿）
    // 缺键（旧形状信封 version 无关化——batch4 §5.2 ②「键缺失=默认」路线承用）
    recordViewStateSlice({ viewMode: 'list', dbSubView: 'table' });
    expect(getViewState().split, 'split 缺键 → 默认（SPLIT_RATIO_DEFAULT=0.5 同口径）').toEqual({ enabled: false, ratio: 0.5 });
    recordViewStateSlice(undefined);
    expect(getViewState().split, '信封整体缺失 → 默认全回落').toEqual({ enabled: false, ratio: 0.5 });
    // 在位透传（主侧 normalizeSplitFromDisk 值域权威——渲染层零重复 normalize，ADR-003 档二纪律）
    recordViewStateSlice({ split: { enabled: true, ratio: 0.7 } });
    expect(getViewState().split, 'split 在位 → 透传（磁盘真相快照——App 挂载镜像同步源）').toEqual({ enabled: true, ratio: 0.7 });
    // 字段级缺键回落（防御面：?? 现值行为同口径承接——服务端 normalize 后完整形为常态路径）
    recordViewStateSlice({ split: { enabled: true } });
    expect(getViewState().split, 'split 字段级缺键 → ratio 回落 0.5（?? DEFAULT 同谱）').toEqual({ enabled: true, ratio: 0.5 });
  });

  it('例4 recordViewStateSlice 非法信封回落：缺键/旧形状 → 全默认（version 无关化）', () => {
    // :60-66 `?? DEFAULT` 现值行为承用——recordViewStateSlice 零 version 读取（batch4 §5.2 ②面）
    recordViewStateSlice({ viewMode: 'review', dbSubView: 'board', split: { enabled: true, ratio: 0.8 } });
    recordViewStateSlice({});
    expect(getViewState(), '空信封 → 全默认').toEqual({ viewMode: 'list', dbSubView: 'table', split: { enabled: false, ratio: 0.5 } });
    recordViewStateSlice(undefined);
    expect(getViewState(), 'undefined 信封 → 全默认').toEqual({ viewMode: 'list', dbSubView: 'table', split: { enabled: false, ratio: 0.5 } });
  });

  it('例5 setViewMode 编排：模块态变更 + 互斥收敛 store.set + prefs fire-and-forget 载荷捕获', () => {
    // window.kb 信封桩必要性实证（§1.1 结论 3）：无桩 node 环境 api() 同步抛——契约钉死桩手法
    store.set({ viewTrash: true, viewTodos: true }); // 预置覆盖层双开（互斥收敛断言基座）
    const before = capturedPayloads.length;
    setViewMode('calendar');
    expect(getViewState().viewMode, '模块态变更（本地面）').toBe('calendar');
    const snap = store.getSnapshot();
    expect(snap.viewTrash, '互斥收敛：进入日历退出回收站（view.trash 先例同族）').toBe(false);
    expect(snap.viewTodos, '互斥收敛：进入日历退出待办').toBe(false);
    expect(capturedPayloads.length, 'prefs 写面一次（fire-and-forget 同步调用捕获）').toBe(before + 1);
    expect(capturedPayloads[capturedPayloads.length - 1], '载荷捕获 {viewMode}（setViewMode :79 同谱）').toEqual({ viewMode: 'calendar' });
  });

  it('例6 setViewMode(weekly/review/graph) 值域对齐：AC-04/AC-05 + expert-team-25 it1 入口编排面 + 载荷逐枚捕获', () => {
    // ListViewMode 六值域 'list'/'calendar'/'database'/'weekly'/'review'/'graph'（shared/types.ts:189 实读；graph = expert-team-25 it1 增量）
    setViewMode('weekly');
    expect(getViewState().viewMode, 'weekly 值域在位（C101 入口编排面）').toBe('weekly');
    expect(capturedPayloads[capturedPayloads.length - 1], 'weekly 写载荷').toEqual({ viewMode: 'weekly' });
    setViewMode('review');
    expect(getViewState().viewMode, 'review 值域在位（C105 入口编排面）').toBe('review');
    expect(capturedPayloads[capturedPayloads.length - 1], 'review 写载荷').toEqual({ viewMode: 'review' });
    setViewMode('graph');
    expect(getViewState().viewMode, 'graph 值域在位（expert-team-25 it1 图谱视图入口编排面）').toBe('graph');
    expect(capturedPayloads[capturedPayloads.length - 1], 'graph 写载荷').toEqual({ viewMode: 'graph' });
  });

  it('例7 split 写面：setSplitEnabled 编排单点——tab-state 镜像写 + prefs {split:{enabled,ratio}} 载荷捕获', () => {
    // R13 修复面承载（§4.4 编排/写面）：镜像写 = 反应式消费唯一面（getTabState 直读断言）；
    // ViewStateSlice.split 不回写 = 启动快照面语义（消费面 = 镜像同步源——登记断言）
    const before = capturedPayloads.length;
    setSplitEnabled({ enabled: true, ratio: 0.6 });
    expect(capturedPayloads.length, 'prefs 写面一次').toBe(before + 1);
    expect(capturedPayloads[capturedPayloads.length - 1], 'split 子载荷捕获（shared/ipc.ts:598 PrefsViewStatePayload.split 在位）').toEqual({
      split: { enabled: true, ratio: 0.6 }
    });
    expect(getTabState().split, '会话镜像写（tab-state 壳 setSplit 纯核承接——反应式真值面）').toEqual({ enabled: true, ratio: 0.6 });
    expect(getViewState().split.enabled, 'ViewStateSlice.split 不回写（启动快照面语义——双反应源分歧零面）').toBe(false);
    // 取反回位（commands view.split / TabBar 条尾钮同信号源口径——enabled 单字段部分合并）
    setSplitEnabled({ enabled: false });
    expect(getTabState().split, '部分合并：ratio 保持现值 0.6（省略字段保持——纯核 :131-143 语义）').toEqual({ enabled: false, ratio: 0.6 });
  });

  it('例8 订阅面：notify 计数 / 退订零泄漏（:37-39/:47-52 现值行为断言）', () => {
    let count = 0;
    const unsubscribe = subscribeViewState(() => {
      count++;
    });
    recordViewStateSlice({ viewMode: 'calendar' });
    expect(count, '写入面 notify 一次').toBe(1);
    recordViewStateSlice(undefined);
    expect(count, '再次写入 notify 累计').toBe(2);
    unsubscribe();
    recordViewStateSlice({ viewMode: 'database' });
    expect(count, '退订后零泄漏（组件卸载自动退订同机制）').toBe(2);
  });

  it('例9 快照引用稳定性：getViewState 零写入同引用（仅写入面整体替换——getSnapshot 契约）', () => {
    recordViewStateSlice(undefined);
    const a = getViewState();
    const b = getViewState();
    expect(a).toBe(b); // 零写入同引用（:33 头注——useSyncExternalStore getSnapshot 要求）
    recordViewStateSlice({ viewMode: 'calendar' });
    const c = getViewState();
    expect(c).not.toBe(a); // 写入面整体替换（引用稳定边界语义）
    expect(c).toEqual({ viewMode: 'calendar', dbSubView: 'table', split: { enabled: false, ratio: 0.5 } });
  });

  it('例10 双跑同构：record 序列确定性（tab-state it4 同纪律——零随机零落盘会话态）', () => {
    const runSeq = (): ViewStateSlice => {
      recordViewStateSlice({ viewMode: 'calendar', dbSubView: 'board' });
      recordViewStateSlice({ viewMode: 'database' });
      recordViewStateSlice(undefined);
      recordViewStateSlice({ viewMode: 'list', dbSubView: 'table', split: { enabled: true, ratio: 0.6 } });
      return getViewState();
    };
    const first = runSeq();
    const second = runSeq();
    expect(second, '同 record 序列双跑终态同构（确定性会话态——应用重启零残留 EARS 直读同谱）').toEqual(first);
    expect(second).not.toBe(first); // 引用分立（每次整体替换新对象——toEqual 深比较承载语义）
  });
});