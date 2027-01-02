//! 入口（Windows 发布版隐藏控制台子系统）。

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    local_knowledge_base_rust_lib::run();
}