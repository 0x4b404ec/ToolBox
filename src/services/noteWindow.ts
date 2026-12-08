import { isDesktop } from './desktop';

/**
 * 独立便签窗口。
 *
 * 每张「浮在桌面」的便签对应一个 WebviewWindow，label 固定为 `note-<id>`，
 * 这样重复点击只会聚焦已有窗口，不会叠出一堆同内容窗口。
 *
 * 浏览器预览下这里全部是空操作：由 NoteFloatLayer 用页面内浮层模拟，
 * 交互与真实窗口尽量保持一致，等 src-tauri 就位后无需改 UI。
 */

export interface NoteWindowTarget {
  id: string;
  alwaysOnTop: boolean;
  bounds: { x: number; y: number; width: number; height: number } | null;
}

/** 以下几何值必须与 notes.css 里 .note-window 的 padding、.note-window__head 的高度一致 */
export const NOTE_WINDOW_PADDING = 18;
export const NOTE_HEADER_HEIGHT = 34;
export const NOTE_COLLAPSED_HEIGHT = NOTE_HEADER_HEIGHT + NOTE_WINDOW_PADDING * 2;

export const NOTE_DEFAULT_SIZE = { width: 320, height: 300 };
export const NOTE_MIN_SIZE = { width: 220, height: 160 };
export const NOTE_MAX_SIZE = { width: 620, height: 620 };

function labelOf(id: string): string {
  return `note-${id}`;
}

async function findWindow(id: string) {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
  return WebviewWindow.getByLabel(labelOf(id));
}

export async function showNoteWindow(target: NoteWindowTarget): Promise<void> {
  if (!isDesktop()) return;

  const existing = await findWindow(target.id);
  if (existing) {
    await existing.setFocus();
    return;
  }

  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');

  // 无边框 + 透明：窗口本身没有阴影，靠 CSS 在 18px 内边距里画
  new WebviewWindow(labelOf(target.id), {
    url: `index.html?pin=${encodeURIComponent(target.id)}`,
    title: '便签',
    width: target.bounds?.width ?? NOTE_DEFAULT_SIZE.width,
    height: target.bounds?.height ?? NOTE_DEFAULT_SIZE.height,
    x: target.bounds?.x,
    y: target.bounds?.y,
    minWidth: NOTE_MIN_SIZE.width,
    // 折叠后高度只有标题栏那么高，minHeight 必须同时允许这个高度
    minHeight: NOTE_COLLAPSED_HEIGHT,
    maxWidth: NOTE_MAX_SIZE.width,
    decorations: false,
    transparent: true,
    alwaysOnTop: target.alwaysOnTop,
    skipTaskbar: true,
    resizable: true,
    shadow: false,
  });
}

export async function hideNoteWindow(id: string): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(id);
  if (win) await win.close();
}

export async function setNoteWindowOnTop(id: string, alwaysOnTop: boolean): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(id);
  if (win) await win.setAlwaysOnTop(alwaysOnTop);
}

/**
 * 折叠只把窗口缩到标题栏高度，不隐藏。
 * 窗口是透明的：留着一整块透明区域会把底下桌面的点击全部吃掉。
 */
export async function setNoteWindowCollapsed(
  id: string,
  collapsed: boolean,
  bounds: { width: number; height: number } | null,
): Promise<void> {
  if (!isDesktop()) return;

  const win = await findWindow(id);
  if (!win) return;

  const { LogicalSize } = await import('@tauri-apps/api/window');
  const width = bounds?.width ?? NOTE_DEFAULT_SIZE.width;
  const height = collapsed ? NOTE_COLLAPSED_HEIGHT : (bounds?.height ?? NOTE_DEFAULT_SIZE.height);

  await win.setSize(new LogicalSize(Math.round(width), Math.round(height)));
}

/** 把缩放交给系统处理：拖拽期间不再逐帧走 IPC，也不会出现窗口跟手不一致 */
export async function startNoteResize(id: string): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(id);
  if (!win) return;
  await win.startResizeDragging('SouthEast');
}

export async function restoreNoteWindows(targets: NoteWindowTarget[]): Promise<void> {
  for (const target of targets) {
    await showNoteWindow(target);
  }
}
