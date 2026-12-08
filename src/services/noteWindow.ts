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

const DEFAULT_WIDTH = 320;
const DEFAULT_HEIGHT = 300;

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
    width: target.bounds?.width ?? DEFAULT_WIDTH,
    height: target.bounds?.height ?? DEFAULT_HEIGHT,
    x: target.bounds?.x,
    y: target.bounds?.y,
    minWidth: 220,
    minHeight: 160,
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

export async function restoreNoteWindows(targets: NoteWindowTarget[]): Promise<void> {
  for (const target of targets) {
    await showNoteWindow(target);
  }
}
