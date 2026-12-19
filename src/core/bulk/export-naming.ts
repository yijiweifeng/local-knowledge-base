/**
 * ExportNaming：批量导出的命名规划与媒体引用提取/改写（纯函数，设计 1.3（3）/1.6）。
 * 正则约定与归一规则参照 storage-service 的 MEDIA_REF_PATTERN 与 siyuan-convert 的
 * 三形态提取（图片语法 / 链接语法 / HTML src 属性 + normPath），但不跨模块 import
 * （批量功能不依赖思源模块，保持低耦合；约定见设计第 8 节共享知识）。
 *
 * 站内媒体引用形态：相对知识库根目录的 POSIX 路径 `media/<子目录>/<文件>`；
 * 导出文件位于导出目录根、媒体在其下 media/ 子目录——库根相对路径恰好等于
 * 导出文件位置的相对路径，因此改写规则为「仅归一、不改路径语义」：
 * `./media/…` 与 `/media/…` 归一为 `media/…`；其余 `media/…` 原样。
 * 外部引用（file://、http(s)://、siyuan://、锚点）一律不处理、原样保留。
 */

/** 图片语法：![alt](target "title"?） */
const IMAGE_RE = /!\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** 链接语法（排除图片语法）：[alt](target "title"?) */
const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** HTML src 属性（video/audio/img/iframe/source）：组1=前缀（含标签名与 src=），组2=目标 */
const HTML_SRC_RE = /(<(?:video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*)"([^"]+)"/gi;

/** Windows 文件名非法字符（\ / : * ? " < > |）+ 控制字符（<0x20，含 TAB/换行）→ 替换为 _ */
const ILLEGAL_STEM_CHARS_RE = /[\x00-\x1f\\/:"*?<>|]/g;

/** 是否外部 URL：带协议的绝对 URL（file://、http(s)://、siyuan:// 等）或页内锚点 */
function isExternalUrl(target: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(target) || target.startsWith('#');
}

/** 路径归一：统一反斜杠、去前导 ./ 与 /（与 siyuan-convert 的 normPath 同规则） */
function normPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\//, '');
}

/** 站内媒体引用判定：归一后以 media/ 开头（fixed 与 flat 布局都在 media/ 下） */
function isMediaRef(target: string): boolean {
  if (isExternalUrl(target)) return false;
  return normPath(target).startsWith('media/');
}

export const ExportNaming = {
  /**
   * 文件名主干清洗（设计 1.6 命名规则）：
   * Windows 非法字符与控制字符替换为 _；去首尾空白；
   * 标题为空（或清洗后为空）回退笔记 id。扩展名固定 .md（由 uniqueFileName 拼接）。
   */
  sanitizeFileStem(title: string, id: string): string {
    const cleaned = (title ?? '').replace(ILLEGAL_STEM_CHARS_RE, '_').trim();
    return cleaned.length > 0 ? cleaned : id;
  },

  /**
   * 同名冲突去重（设计 1.6）：基准名 `<stem><ext>` 已被占用时追加序号
   * `<stem> (2)<ext>`、`<stem> (3)<ext>`……
   * @param stem 清洗后的文件名主干（不含扩展名）
   * @param taken 已占用文件名集合（导出目录既有名 ∪ 本批次已规划名；
   *              大小写不敏感比较——集合内应为小写形态，适配 Windows）
   * @param ext 扩展名（含点；0.11.0 批次 4 C11 只增参数——缺省 '.md' 行为与现状完全一致，
   *            HTML 导出传 '.html'；既有调用方零改动零回归）
   * @returns 未冲突的完整文件名（含扩展名）。本函数不修改 taken，
   *          调用方须把返回值加入 taken（同批次后续篇目参与比对）。
   */
  uniqueFileName(stem: string, taken: Set<string>, ext: string = '.md'): string {
    const base = `${stem}${ext}`;
    if (!taken.has(base.toLowerCase())) return base;
    for (let n = 2; ; n += 1) {
      const candidate = `${stem} (${n})${ext}`;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  },

  /**
   * 提取正文中的站内媒体引用（设计 1.6 步骤 3）：
   * 图片语法 / 链接语法 / HTML src 三形态；按出现顺序去重（同 siyuan-convert 约定）；
   * `./media/…` 与 `/media/…` 归一为 `media/…`；外部 URL 与非 media/ 路径不提取。
   * @returns 归一后的库根相对路径（media/… 形态），可直接经 VaultService.resolveSafe 解析
   */
  extractMediaRefs(body: string): string[] {
    const refs: string[] = [];
    const seen = new Set<string>();
    const collect = (target: string): void => {
      // 站内媒体引用判定与改写共用同一谓词（外部 URL 一律不收）
      if (!isMediaRef(target)) return;
      const norm = normPath(target);
      if (seen.has(norm)) return;
      seen.add(norm);
      refs.push(norm);
    };
    for (const m of body.matchAll(IMAGE_RE)) collect(m[2]);
    for (const m of body.matchAll(LINK_RE)) collect(m[2]);
    for (const m of body.matchAll(HTML_SRC_RE)) collect(m[2]);
    return refs;
  },

  /**
   * 正文媒体引用改写（设计 1.3（3）/1.6 步骤 4）：
   * includeMedia=true → 仅归一站内引用（./media/… 与 /media/… → media/…），其余原样；
   * includeMedia=false → 引用一律保持原样（连归一也不做），正文逐字返回。
   * 外部引用（file://、http(s)://、siyuan://、锚点）任何情况下都不处理。
   */
  rewriteMediaRefs(body: string, includeMedia: boolean): string {
    if (!includeMedia) return body;
    const rewrite = (target: string): string => (isMediaRef(target) ? normPath(target) : target);
    let out = body.replace(IMAGE_RE, (whole, alt: string, target: string, title: string) => {
      const next = rewrite(target);
      return next === target ? whole : `![${alt}](${next}${title})`;
    });
    out = out.replace(LINK_RE, (whole, alt: string, target: string, title: string) => {
      const next = rewrite(target);
      return next === target ? whole : `[${alt}](${next}${title})`;
    });
    out = out.replace(HTML_SRC_RE, (whole, prefix: string, target: string) => {
      const next = rewrite(target);
      return next === target ? whole : `${prefix}"${next}"`;
    });
    return out;
  }
};