import { isDesktop } from './desktop';

/**
 * 系统通知。
 *
 * 浏览器端用 Notification API；桌面端应当换成 Tauri 的 notification 插件，
 * 但那需要在 src-tauri 里注册插件，与托盘一起排到 M1b。
 * 在此之前桌面端调用会静默返回——不假装通知已发出。
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (isDesktop()) {
    // M1b: const { isPermissionGranted, requestPermission } = await import('@tauri-apps/plugin-notification');
    return true;
  }

  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;

  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function notify(title: string, body: string): void {
  if (isDesktop()) {
    // M1b: const { sendNotification } = await import('@tauri-apps/plugin-notification');
    return;
  }

  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  new Notification(title, { body });
}
