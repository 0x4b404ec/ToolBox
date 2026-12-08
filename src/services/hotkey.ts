/**
 * 唤出快捷键。
 *
 * 浏览器里只能监听本窗口内的按键，窗口失焦就收不到——这是浏览器限制，不是缺陷。
 * 桌面端必须换成 Tauri 全局热键插件（跨焦点生效），届时把 bindSummonKeys 换成：
 *
 *   const { register } = await import('@tauri-apps/plugin-global-shortcut');
 *   await register(HOTKEY, (event) => {
 *     if (event.state === 'Pressed') onSummon();
 *   });
 *
 * 该插件需要在 src-tauri 里同时声明，所以和托盘一起留到 M1.1。
 */

/** 默认值。Rust 侧注册成功后会通过 active_hotkey 命令返回真正生效的那个键。 */
export const HOTKEY = 'Alt+R';

/**
 * 读取实际生效的全局快捷键。
 *
 * 候选链在 Rust 侧（Alt+R → Alt+` → Ctrl+Alt+R → Alt+Shift+R）：
 * 第一个被别的程序占用时自动往后试，所以界面不能写死常量。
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

export function bindSummonKeys(onSummon: () => void): () => void {
  // 同时比对 code 与 key：非 QWERTY 布局下 code 更准，
  // 但远程桌面、部分输入法层和自动化环境不会填 code，只靠 code 会静默失配。
  const isKey = (event: KeyboardEvent, code: string, letter: string) =>
    event.code === code || event.key.toLowerCase() === letter;

  const onKeyDown = (event: KeyboardEvent) => {
    const isSummon =
      (event.altKey && isKey(event, 'KeyR', 'r')) || (event.ctrlKey && isKey(event, 'KeyK', 'k'));
    if (!isSummon) return;
    event.preventDefault();
    onSummon();
  };

  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
