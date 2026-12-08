/**
 * 键值存储。
 *
 * 目前用 localStorage：浏览器与桌面（WebView2）都可用，零依赖。
 * 将来切到 Tauri 的 store 插件时，只改这两个函数，调用方不动。
 * 注意 localStorage 是同步的，别在热路径上频繁读写大对象。
 */
const PREFIX = 'toolbox:';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    // 存储被禁用或内容损坏时返回默认值：设置丢失不该阻断启动
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 配额满或被禁用时静默失败，由调用方决定是否需要提示
  }
}
