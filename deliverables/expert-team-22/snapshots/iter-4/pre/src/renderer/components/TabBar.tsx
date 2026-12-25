/**
 * C99 TabBar 标签条（0.21.0 expert-team-21 iter-4——spec §7「App.tsx .app-body 中栏顶部插
 * TabBar」；system-design §4.3 落位手术承接 + DESIGN §5 七要素全链）。
 *
 * - 落位 = .list-column 中栏包裹容器顶部（340px 与 ItemList 同列——R2/D2 双源逐字：
 *   architecture.md:57 + spec §7；三列 flex 行布局零改动——侧栏/阅读区/BulkActionBar 零位移）。
 * - 退化形态（§5.5——AC-07「零/单标签明确退化形态」）：零标签 = 整条隐藏（零高度零分隔线；
 *   [分屏] 钮随条隐藏——零标签分屏无意义语义自明；split.enabled=true 零集合 = 窗格面零渲染
 *   归 App 右区容器侧承载 §5.1 优先面）；单标签 = 呈现（可关性语义诚实面——关闭末标签 →
 *   closeTab null → clearSelection 回落链完整）。
 * - 溢出承载（§5.4 主承载裁定）：单行水平滚动（容量算式 ≈2.3 枚 → 3 枚起 = 溢出常态面
 *   AC-07 高频面正合；wrapped/下拉/pin 三式否决论证 = §5.4 表；more-horizontal 下拉 = S4
 *   扩展面预登记零激活——icon-paths 30 名零新增纪律维持）。
 * - 结构（§5.2 a11y 结构锁）：双按钮兄弟（标题按钮 role="tab" + aria-selected / 关闭钮——
 *   嵌套 button 零合法面）；tablist 容器 role="tablist" aria-label「打开的笔记」三件套。
 * - 关闭钮三态钉死（§5.3 施工防漏义务）：hover 浮现（visibility hidden 占位零布局抖动 =
 *   search-recent-x global.css 先例配方族）/ 激活标签恒显 / 键盘聚焦恒显（focus-within 链达 +
 *   :focus-visible 直态双通道——Tab 序进入关闭钮 = 可见）；关闭 = 非破坏性零确认（关标签 ≠
 *   删笔记零内容丢失面；脏草稿关闭 = selectNote 既有 unsavedChanges 族复用 §5.6）。
 * - 编排面（system-design §4.2/§4.3）：tab 点击 = activateTabInSession 镜像先行（同步视觉
 *   反馈）→ selectNote 真源驱动 → 伴生 openTabInSession/activateTabForNote 同值幂等回路收敛
 *   （§4.2 联动回路防御核验面）；拦截（脏草稿/加密 return false）回滚镜像 = 激活态不动
 *   （store.selectedId 激活真源纪律——镜像不漂移）；关闭 = closeTabInSession 返回值编排
 *   （null → clearSelection 族；关激活 tab → selectNote 右邻 noteId 直读 instanceSeq 零抽取；
 *   关非激活 = 零选择联动——纯核「关非激活 → 激活态不动」语义承接）。
 * - [分屏] 钮（§5.2 条尾常驻 + §6.3）：setSplitEnabled 取反（palette view.split 动作双入口
 *   同信号源 OQ9 防行为分叉）；aria-pressed + 状态感知双 title（§5.6 文案——动作披露口径
 *   映射构造侧校准登记 ITERATION-NOTES）；零确认可逆非破坏（C94 同族）。
 * - 数据面 = useTabState() 会话镜像（tab-state 信号源壳——§4.4 唯一订阅点纪律）；tab 标题 =
 *   notes 内存面 id lookup（listAll body 常驻核验面同源——笔记消失边缘 = noteId 直读回落
 *   诚实面登记）。
 *
 * 零新依赖；零新图标名（x 复用——icon-paths-core.ts:117 在册核验）；零新 token（全引既有——
 * DESIGN §9.4 枚四命名建议面承接）；零 emoji；零真实网络零真实库零 git 操作。
 */
import { clearSelection, run, selectNote, useApp } from '../state/store';
import { activateTabInSession, closeTabInSession, getTabState, useTabState, type TabModel } from '../lib/tab-state';
import { setSplitEnabled } from '../lib/view-state';
import { Icon } from './Icon';

export function TabBar(): JSX.Element | null {
  const tabState = useTabState();
  const notes = useApp((s) => s.notes);
  const { tabs, activeTabId, split } = tabState;

  // 零标签 = 整条隐藏（§5.5 退化形态——[分屏] 钮随条隐藏；首标签开 = 条浮现条件渲染语义零动效）
  if (tabs.length === 0) return null;

  /** tab 点击编排（§4.2 联动回路防御面）：镜像先行 → 真源驱动 → 伴生同值幂等收敛；拦截回滚
   *  = 激活态不动（脏草稿守卫/加密路由 return false 族——选择失败语义镜像零漂移） */
  const onActivate = (tab: TabModel): void => {
    const prev = getTabState().activeTabId;
    activateTabInSession(tab.tabId);
    void run(async () => {
      let ok = false;
      try {
        ok = await selectNote(tab.noteId);
      } finally {
        // prev===null 不变式防御：非空集合 → activeTabId 非空（openTab/closeTab 语义——零触面）
        if (!ok && prev !== null) activateTabInSession(prev);
      }
    });
  };

  /** 关闭编排（§4.3 verbatim）：closeTab 返回值驱动——非激活关闭零选择联动（纯核解耦语义）；
   *  激活关闭 → null ? clearSelection 族 : selectNote(右邻 noteId)（脏草稿 = 既有族接管） */
  const onClose = (tab: TabModel): void => {
    const wasActive = getTabState().activeTabId === tab.tabId;
    const next = closeTabInSession(tab.tabId);
    if (!wasActive) return;
    if (next.activeTabId === null) {
      clearSelection(); // 末标签 → null → clearSelection 族（阅读区空态承接零新语义——§5.5）
      return;
    }
    const nextTab = next.tabs.find((t) => t.tabId === next.activeTabId);
    if (nextTab !== undefined) {
      void run(() => selectNote(nextTab.noteId)); // TabModel.noteId 直读——instanceSeq 后缀零抽取
    }
  };

  return (
    <div className="tab-bar" role="tablist" aria-label="打开的笔记">
      {tabs.map((tab) => {
        const active = tab.tabId === activeTabId;
        const note = notes.find((n) => n.meta.id === tab.noteId);
        const title = note?.meta.title ?? tab.noteId; // 笔记消失边缘（删除/不在列）= id 直读回落诚实面
        return (
          <div className={`tab-bar-item${active ? ' active' : ''}`} key={tab.tabId}>
            <button
              type="button"
              role="tab"
              aria-selected={active}
              className="tab-bar-title"
              title={title} // 全题披露（§5.6——ellipsis 截断补全 hover 原生 tooltip 零 CSS 增量）
              onClick={() => onActivate(tab)}
            >
              {title}
            </button>
            <button
              type="button"
              className="btn-icon btn-sm tab-bar-close"
              title="关闭标签"
              aria-label="关闭标签" // Icon x 装饰 aria-hidden（全局惯例）+ 可访问名双全（§5.3）
              onClick={() => onClose(tab)}
            >
              <Icon name="x" size="sm" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        className={`btn-sm tab-bar-split${split.enabled ? ' active' : ''}`}
        aria-pressed={split.enabled}
        title={split.enabled ? '恢复单栏布局' : '显示分屏布局（双栏）'} // 状态感知双文案（§5.6/§5.8——动作披露口径映射校准登记在册）
        onClick={() => setSplitEnabled({ enabled: !getTabState().split.enabled })} // OQ9 双入口同信号源；零确认可逆非破坏
      >
        分屏
      </button>
    </div>
  );
}