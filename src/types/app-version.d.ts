/**
 * __APP_VERSION__ 全局常量声明（expert-team-27 it2 v0.38.0 CR-04）：
 * electron.vite.config.ts renderer define 注入（package.json version 单一来源——
 * 版本号显示面零新 IPC 频道；AboutDialog 消费）。gray-matter.d.ts 同族全局声明件
 * （tsconfig include src 覆盖；非模块 .d.ts = 全局脚本声明）。
 */
declare const __APP_VERSION__: string;