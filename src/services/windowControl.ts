import { isDesktop } from './desktop';

/**
 * 窗口三态。
 *
 * 一个窗口承载三种尺寸，而不是开三个窗口：多窗口要同步状态、同步路由、
 * 同步焦点，成本远高于在同一个窗口里切换几何参数。
 */
export type WindowMode = 'launcher' | 'tool' | 'settings';

export interface WindowGeometry {
  width: number;
  height: number;
  resizable: boolean;
  /** launcher 需要置顶，否则唤出后被别的窗口盖住就失去意义 */
  alwaysOnTop: boolean;
  /** launcher 不应出现在任务栏，否则任务栏会多出一个空窗口 */
  skipTaskbar: boolean;
}

export const WINDOW_GEOMETRY: Record<WindowMode, WindowGeometry> = {
  launcher: { width: 640, height: 420, resizable: false, alwaysOnTop: true, skipTaskbar: true },
  // 900 宽时内容区只有 606px，双栏工具（如 JSON 格式化）会挤成一团；
  // 高度保持 660 是为了在 1366×768 的笔记本上不顶到任务栏。
  tool: { width: 1040, height: 660, resizable: true, alwaysOnTop: false, skipTaskbar: false },
  settings: { width: 1040, height: 660, resizable: true, alwaysOnTop: false, skipTaskbar: false },
};

async function currentWindow() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

/**
 * 把窗口调整到目标状态的几何参数。
 *
 * 顺序有讲究：先解锁可缩放再改尺寸。从 launcher（固定尺寸）切到 tool 时，
 * 如果窗口还是不可缩放状态，部分 Windows 版本会拒绝 setSize，窗口卡在 640×420。
 * 最后才按目标状态重新锁死可缩放。
 */
export async function applyWindowMode(mode: WindowMode): Promise<void> {
  if (!isDesktop()) return;

  const [{ LogicalSize }, win] = await Promise.all([import('@tauri-apps/api/window'), currentWindow()]);
  const geometry = WINDOW_GEOMETRY[mode];

  await win.setResizable(true);
  await win.setAlwaysOnTop(geometry.alwaysOnTop);
  await win.setSkipTaskbar(geometry.skipTaskbar);
  await win.setSize(new LogicalSize(geometry.width, geometry.height));
  await win.center();
  await win.setResizable(geometry.resizable);
}

export async function minimizeWindow(): Promise<void> {
  if (!isDesktop()) return;
  const win = await currentWindow();
  await win.minimize();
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
