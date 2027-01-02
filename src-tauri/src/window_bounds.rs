//! C79 窗口边界钳制纯函数（0.16.0 批次 5 T04——Electron src/main/window-bounds.ts 移植）。
//!
//! 防御面（多显示器断开/DPI 缩放变化/脏配置数据）：
//! - workArea 交集钳制：超屏尺寸收窄至 workArea；坐标钳制到「窗口完整落在 workArea 内」
//!   （workArea 小于窗口时贴 workArea 原点——保证至少部分可见）；
//! - width/height 下限：minWidth/minHeight（960/600——与窗口配置同源）；
//! - 坐标缺失回落：不传 x/y → None（Tauri/系统默认居中——首启零回归）；
//! - 非法值防御：NaN/非有限/非正 → width/height 回落现状默认（1280×840），坐标省略；
//! - bounds None（无记录）→ 现状默认 {1280×840}（无 x/y = 居中）。
//!
//! TS 数字域以 f64 承载（NaN 哨兵与非法值同路径回落——TS isValidDimension/isValidCoordinate
//! 语义等价）；TS '300' 字符串形态用例为类型系统专属面，Rust 不可达跳过（登记）。

/// 现状默认窗口尺寸（Electron createWindow 原固定值——首启零回归锚点）。
pub const DEFAULT_WINDOW_WIDTH: f64 = 1280.0;
pub const DEFAULT_WINDOW_HEIGHT: f64 = 840.0;

/// 屏幕工作区形态（monitor workArea——{x, y, width, height} 结构子集）。
#[derive(Debug, Clone, Copy)]
pub struct WorkArea {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// 上次记录输入（x/y None = 坐标缺失省略；width/height 以 f64 承载 NaN/非正非法形态——
/// 与 TS unknown 数字域同构；config WindowBoundsRust u32 侧接入时 as f64 升档）。
#[derive(Debug, Clone, Copy, Default)]
pub struct WindowBoundsInput {
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub width: f64,
    pub height: f64,
}

/// 钳制结果（x/y None = 系统默认居中语义）。
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ClampedBounds {
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub width: f64,
    pub height: f64,
}

/// 尺寸钳制（合法 = 有限正数 → max(min, min(v, workAxisSize))；非法 → max(min, 默认)）。
fn clamp_dimension(value: f64, default: f64, min: f64, work_area_size: f64) -> f64 {
    if value.is_finite() && value > 0.0 {
        min.max(value.min(work_area_size))
    } else {
        min.max(default)
    }
}

/// 坐标钳制：窗口完整落在 workArea 内；workArea 不足以容纳窗口时贴原点（部分可见兜底）。
fn clamp_coordinate(value: f64, work_area_min: f64, work_area_size: f64, window_size: f64) -> f64 {
    let max = work_area_min + work_area_size - window_size;
    if max <= work_area_min {
        return work_area_min; // 窗口 ≥ workArea → 贴原点
    }
    value.clamp(work_area_min, max)
}

/// 钳制窗口边界（纯函数——TS clampWindowBounds 同构）。
pub fn clamp_window_bounds(
    bounds: Option<WindowBoundsInput>,
    work_area: &WorkArea,
    min_width: f64,
    min_height: f64,
) -> ClampedBounds {
    let width = clamp_dimension(
        bounds.map(|b| b.width).unwrap_or(f64::NAN),
        DEFAULT_WINDOW_WIDTH,
        min_width,
        work_area.width,
    );
    let height = clamp_dimension(
        bounds.map(|b| b.height).unwrap_or(f64::NAN),
        DEFAULT_WINDOW_HEIGHT,
        min_height,
        work_area.height,
    );
    // 坐标缺失/非法（非有限）→ None（系统默认居中——首启零回归口径）
    let x = bounds
        .and_then(|b| b.x)
        .filter(|v| v.is_finite())
        .map(|v| clamp_coordinate(v, work_area.x, work_area.width, width));
    let y = bounds
        .and_then(|b| b.y)
        .filter(|v| v.is_finite())
        .map(|v| clamp_coordinate(v, work_area.y, work_area.height, height));
    ClampedBounds { x, y, width, height }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 主屏 workArea 夹具（1920×1080 常见桌面）。
    fn primary() -> WorkArea {
        WorkArea { x: 0.0, y: 0.0, width: 1920.0, height: 1080.0 }
    }
    const MIN_W: f64 = 960.0;
    const MIN_H: f64 = 600.0;

    fn input(x: Option<f64>, y: Option<f64>, width: f64, height: f64) -> Option<WindowBoundsInput> {
        Some(WindowBoundsInput { x, y, width, height })
    }

    /// it1 常量锚点：现状默认 1280×840（createWindow 原固定值零回归）。
    #[test]
    fn constant_anchors() {
        assert_eq!(DEFAULT_WINDOW_WIDTH, 1280.0);
        assert_eq!(DEFAULT_WINDOW_HEIGHT, 840.0);
    }

    /// it2 无记录（None）→ 现状默认 1280×840 且无 x/y（系统默认居中——首启零回归）。
    #[test]
    fn no_record_falls_back_to_default() {
        let r = clamp_window_bounds(None, &primary(), MIN_W, MIN_H);
        assert_eq!(r, ClampedBounds { x: None, y: None, width: 1280.0, height: 840.0 });
    }

    /// it3 正常值（workArea 内完整落位）→ 原样透传。
    #[test]
    fn normal_values_passthrough() {
        let r = clamp_window_bounds(input(Some(100.0), Some(50.0), 1280.0, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r, ClampedBounds { x: Some(100.0), y: Some(50.0), width: 1280.0, height: 800.0 });
    }

    /// it4 超屏尺寸收窄至 workArea；下限优先（收窄后仍 ≥ minWidth/minHeight）。
    #[test]
    fn oversized_shrunk_and_min_wins() {
        // 宽 3000 > 1920 → 1920；高 2000 > 1080 → 1080
        let r = clamp_window_bounds(input(None, None, 3000.0, 2000.0), &primary(), MIN_W, MIN_H);
        assert_eq!((r.width, r.height), (1920.0, 1080.0));
        // 宽 500 < 960 → 下限 960
        let r2 = clamp_window_bounds(input(None, None, 500.0, 300.0), &primary(), MIN_W, MIN_H);
        assert_eq!((r2.width, r2.height), (960.0, 600.0));
    }

    /// it5 负坐标与越界坐标 → 钳制到「窗口完整落在 workArea 内」。
    #[test]
    fn negative_and_out_of_range_coordinates_clamped() {
        // x = -200 → 0（贴左缘）；y = -100 → 0
        let r = clamp_window_bounds(input(Some(-200.0), Some(-100.0), 1280.0, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r.x, Some(0.0));
        assert_eq!(r.y, Some(0.0));
        // x = 1800 → 1920-1280 = 640（贴右缘）
        let r2 = clamp_window_bounds(input(Some(1800.0), Some(0.0), 1280.0, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r2.x, Some(640.0));
        // 右下双越界 → 双贴缘（y = 1080-800 = 280）
        let r3 = clamp_window_bounds(input(Some(5000.0), Some(5000.0), 1280.0, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r3, ClampedBounds { x: Some(640.0), y: Some(280.0), width: 1280.0, height: 800.0 });
    }

    /// it6 多屏 workArea 偏移（副屏 x=1920）→ 坐标在偏移 workArea 内钳制。
    #[test]
    fn secondary_display_offset() {
        let secondary = WorkArea { x: 1920.0, y: 0.0, width: 1920.0, height: 1080.0 };
        let r = clamp_window_bounds(input(Some(1920.0), Some(0.0), 1280.0, 800.0), &secondary, MIN_W, MIN_H);
        assert_eq!(r, ClampedBounds { x: Some(1920.0), y: Some(0.0), width: 1280.0, height: 800.0 });
        // 主屏残留坐标 x=300 → 副屏贴左缘 1920
        let r2 = clamp_window_bounds(input(Some(300.0), Some(0.0), 1280.0, 800.0), &secondary, MIN_W, MIN_H);
        assert_eq!(r2.x, Some(1920.0));
    }

    /// it7 坐标缺失（仅 width/height）→ x/y None（系统默认居中语义保留）。
    #[test]
    fn missing_coordinates_omitted() {
        let r = clamp_window_bounds(input(None, None, 1000.0, 700.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r, ClampedBounds { x: None, y: None, width: 1000.0, height: 700.0 });
    }

    /// it8 非法值防御：width/height NaN/非正 → 回落现状默认；坐标 NaN/Infinity → 省略。
    /// （TS '300' 字符串形态为类型系统专属面——Rust 不可达，登记跳过。）
    #[test]
    fn invalid_values_defensive() {
        let r = clamp_window_bounds(input(None, None, f64::NAN, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!((r.width, r.height), (1280.0, 800.0)); // width 非法回落默认；height 合法透传
        let r2 = clamp_window_bounds(input(None, None, -100.0, 0.0), &primary(), MIN_W, MIN_H);
        assert_eq!((r2.width, r2.height), (1280.0, 840.0)); // 非正 → 双双回落默认
        let r3 = clamp_window_bounds(input(None, None, 500.5, 700.0), &primary(), MIN_W, MIN_H);
        assert_eq!((r3.width, r3.height), (960.0, 700.0)); // 小数宽容（正数即合法——下限钳制兜底）
        let r4 = clamp_window_bounds(input(Some(f64::NAN), Some(f64::INFINITY), 1200.0, 800.0), &primary(), MIN_W, MIN_H);
        assert_eq!(r4, ClampedBounds { x: None, y: None, width: 1200.0, height: 800.0 });
    }

    /// it9 workArea 小于窗口（最小尺寸下限场景）→ 坐标贴 workArea 原点（部分可见兜底）。
    #[test]
    fn tiny_work_area_snaps_to_origin() {
        let tiny = WorkArea { x: 10.0, y: 20.0, width: 800.0, height: 500.0 };
        let r = clamp_window_bounds(input(Some(500.0), Some(400.0), 960.0, 600.0), &tiny, MIN_W, MIN_H);
        assert_eq!(r, ClampedBounds { x: Some(10.0), y: Some(20.0), width: 960.0, height: 600.0 });
    }
}