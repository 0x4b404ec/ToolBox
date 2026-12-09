import { isDesktop } from './desktop';

/**
 * 窗口两种状态：工具页与设置页。
 *
 * 唤出面板（640×420 的搜索窗口）已删除，窗口从启动起就是完整的主界面，
 * 全局热键只负责「显示 / 聚焦」这个窗口，不再切换尺寸。
 */
export type WindowMode = 'tool' | 'settings';

export interface WindowGeometry {
  width: number;
  height: number;
  resizable: boolean;
  alwaysOnTop: boolean;
  /** 启动后不再有 launcher 态，窗口始终出现在任务栏 */
  skipTaskbar: boolean;
}

export const WINDOW_GEOMETRY: Record<WindowMode, WindowGeometry> = {
  // 主窗口固定尺寸：这是工具箱，不是编辑器，拖大拖小只会让布局错位
  tool: { width: 1040, height: 660, resizable: false, alwaysOnTop: false, skipTaskbar: false },
  settings: { width: 1040, height: 660, resizable: false, alwaysOnTop: false, skipTaskbar: false },
};

async function currentWindow() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

/**
 * 把窗口调整到目标状态的几何参数。
 *
 * 只在启动时调用一次。不要在工具/设置切换时重复调用：
 * 用户已经把窗口拖到别处，再改尺寸或居中会把位置重置。
 * 顺序有讲究：先解锁可缩放再改尺寸。部分 Windows 版本在不可缩放状态下
 * 会拒绝 setSize，窗口会卡在旧大小。最后按目标状态重新锁死。
 */
export async function applyWindowMode(mode: WindowMode): Promise<void> {
  if (!isDesktop()) return;

  const [{ LogicalSize }, win] = await Promise.all([import('@tauri-apps/api/window'), currentWindow()]);
  const geometry = WINDOW_GEOMETRY[mode];

  await win.setResizable(true);
  await win.setAlwaysOnTop(geometry.alwaysOnTop);
  await win.setSkipTaskbar(geometry.skipTaskbar);
  await win.setSize(new LogicalSize(geometry.width, geometry.height));
  await win.setResizable(geometry.resizable);
}

/** 关闭按钮不退出进程：隐藏到托盘，避免误关导致「工具不见了」 */
export async function hideToTray(): Promise<void> {
  if (!isDesktop()) return;
  const win = await currentWindow();
  await win.hide();
}

/**
 * 关闭当前窗口本身。
 * 只给独立便签窗口用——主窗口的关闭按钮必须走 hideToTray，否则会把托盘一起关掉。
 */
export async function closeCurrentWindow(): Promise<void> {
  if (!isDesktop()) return;
  const win = await currentWindow();
  await win.close();
}

/**
 * 把当前浮窗提升为前台窗口。
 * 点击通常由系统自动激活，这里兜底无边框/透明窗口偶发不抢焦点的情况。
 */
export async function focusCurrentWindow(): Promise<void> {
  if (!isDesktop()) return;
  const win = await currentWindow();
  await win.setFocus();
}
