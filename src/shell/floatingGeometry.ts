/**
 * 浮窗几何常量。
 *
 * FloatingCard（渲染）与 floatingWindow（真实窗口尺寸）必须用同一组数值，
 * 否则折叠后在浏览器预览里对得上、在桌面上差一截。
 * FLOATING_PADDING 同时对应 floating-card.css 里 .fc-window / .fc-float 的 padding。
 */
export const FLOATING_HEADER_HEIGHT = 34;
export const FLOATING_PADDING = 18;
export const FLOATING_COLLAPSED_HEIGHT = FLOATING_HEADER_HEIGHT + FLOATING_PADDING * 2;

export interface FloatingGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}
