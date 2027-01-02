/**
 * gray-matter 本地类型声明（npm 上无 @types/gray-matter，官方包也不带类型）。
 * 仅声明本项目用到的 API 面：默认导出函数 + 解析结果结构。
 */
declare module 'gray-matter' {
  /** 解析结果 */
  export interface GrayMatterFile<T> {
    /** front-matter 解析后的数据 */
    data: T;
    /** 去除 front-matter 后的正文 */
    content: string;
    /** 原始输入全文 */
    orig: string;
    /** excerpt 配置下的摘录（本项目未使用） */
    excerpt: string;
  }

  /** 解析选项（本项目仅用默认行为） */
  export interface GrayMatterOptions {
    [key: string]: unknown;
  }

  /** 命名导出：与默认导出同一函数（兼容两种导入风格） */
  export function matter(input: string, options?: GrayMatterOptions): GrayMatterFile<string>;

  export default matter;
}