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

/** 不要用 Alt+Space：被 Windows 系统窗口菜单占用，注册必然失败 */
export const HOTKEY = 'Alt+R';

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
