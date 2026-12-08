/**
 * 浮窗几何常量。
 *
 * FloatingCard（渲染）与 floatingWindow（真实窗口尺寸）必须用同一组数值，
 * 否则折叠后在浏览器预览里对得上、在桌面上差一截。
 */

export const FLOATING_HEADER_HEIGHT = 34;

/** 浏览器模拟浮层的外边距：给页面内浮层留出视觉间距 */
export const FLOATING_PADDING = 18;

/** 浏览器模拟浮层的折叠高度：标题栏 + 上下外边距 */
export const FLOATING_COLLAPSED_HEIGHT = FLOATING_HEADER_HEIGHT + FLOATING_PADDING * 2;

/**
 * 桌面真实窗口的折叠高度。
 *
 * 桌面端没有外边距（透明边会吃掉下层便签的点击），窗口边界就是卡片边界，
 * 所以折叠高度就是标题栏高度，不能再套用浏览器那 18px 间距。
 */
export const FLOATING_WINDOW_COLLAPSED_HEIGHT = FLOATING_HEADER_HEIGHT;

export interface FloatingGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}
