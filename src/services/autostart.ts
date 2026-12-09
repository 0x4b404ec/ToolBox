import { isDesktop } from './desktop';

/**
 * 开机自启。
 *
 * 状态以系统为准，不以 localStorage 的 prefs 为准：
 * 用户可能在任务管理器里禁用，或安全软件删掉 Run 项。
 * 浏览器预览没有系统启动项，统一返回 null / false。
 */
export async function isAutostartEnabled(): Promise<boolean | null> {
  if (!isDesktop()) return null;

  try {
    const { isEnabled } = await import('@tauri-apps/plugin-autostart');
    return await isEnabled();
  } catch {
    return null;
  }
}

/** 返回是否成功提交给系统；调用方应再读一次 isAutostartEnabled 确认 */
export async function setAutostart(enabled: boolean): Promise<boolean> {
  if (!isDesktop()) return false;

  try {
    const { enable, disable } = await import('@tauri-apps/plugin-autostart');
    if (enabled) await enable();
    else await disable();
    return true;
  } catch {
    return false;
  }
}
