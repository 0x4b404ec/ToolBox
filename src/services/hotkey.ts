/**
 * 全局热键的展示信息。
 *
 * 候选链在 Rust 侧（Alt+R → Alt+` → Ctrl+Alt+R → Alt+Shift+R），
 * 第一个被占用会自动顺延，所以界面不能写死常量。
 */
export const HOTKEY = 'Alt+R';

/**
 * 读取实际生效的全局快捷键。
 * 浏览器预览下没有全局热键，直接返回默认值。
 */
export async function getActiveHotkey(): Promise<string> {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return HOTKEY;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const value = await invoke<string>('active_hotkey');
    return value || HOTKEY;
  } catch {
    return HOTKEY;
  }
}
