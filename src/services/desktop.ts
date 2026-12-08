/**
 * 运行时判定。
 *
 * 唯一依据是 Tauri 注入的全局对象，不用 UA、不用 NODE_ENV。
 * 每个桌面能力调用前都要过这一关：浏览器里跑 `npm run dev` 时静默降级，
 * 这样视觉验收不必每次启动桌面壳。反过来，任何桌面专属逻辑也绝不能在
 * 没有这一层保护的情况下直接执行——否则浏览器预览会整页崩掉。
 */
export function isDesktop(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}
