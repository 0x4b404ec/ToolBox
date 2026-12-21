import type { FloatingGeometry } from '../shell/floatingGeometry';
import { FLOATING_WINDOW_COLLAPSED_HEIGHT } from '../shell/floatingGeometry';
import { isDesktop } from './desktop';

/**
 * 浮在桌面的独立窗口（便签、甘特图共用）。
 *
 * label 固定为 `<kind>-<id>`，重复唤起只聚焦已有窗口，不会叠出同内容窗口。
 * 浏览器预览下全部是空操作：由各工具的 FloatLayer 用页面内浮层模拟。
 */

export type FloatingKind = 'note' | 'gantt';

export interface FloatingSpec {
  kind: FloatingKind;
  id: string;
  alwaysOnTop: boolean;
  collapsed: boolean;
  bounds: FloatingGeometry | null;
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  maxSize: { width: number; height: number };
}

function labelOf(kind: FloatingKind, id: string): string {
  return `${kind}-${id}`;
}

async function findWindow(kind: FloatingKind, id: string) {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
  return WebviewWindow.getByLabel(labelOf(kind, id));
}

export async function showFloatingWindow(spec: FloatingSpec): Promise<void> {
  if (!isDesktop()) return;

  const existing = await findWindow(spec.kind, spec.id);
  if (existing) {
    await existing.setFocus();
    return;
  }

  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');

  // 无边框 + 透明：窗口没有系统阴影，圆角由卡片自身裁出；
  // 不留透明外边距，否则重叠时前方窗口的透明区域会挡住下层的点击。
  // 折叠态必须按标题栏高度创建，否则窗口下面多出的透明区域会吃掉桌面点击。
  const width = spec.bounds?.width ?? spec.defaultSize.width;
  const height = spec.collapsed
    ? FLOATING_WINDOW_COLLAPSED_HEIGHT
    : (spec.bounds?.height ?? spec.defaultSize.height);

  const floatingWindow = new WebviewWindow(labelOf(spec.kind, spec.id), {
    url: `index.html?float=${spec.kind}:${encodeURIComponent(spec.id)}`,
    title: spec.kind === 'note' ? '便签' : '甘特图',
    width,
    height,
    x: spec.bounds?.x,
    y: spec.bounds?.y,
    minWidth: spec.minSize.width,
    // 折叠后只有标题栏高，minHeight 必须允许这个高度
    minHeight: Math.min(spec.minSize.height, FLOATING_WINDOW_COLLAPSED_HEIGHT),
    maxWidth: spec.maxSize.width,
    decorations: false,
    transparent: true,
    alwaysOnTop: spec.alwaysOnTop,
    skipTaskbar: true,
    resizable: true,
    shadow: false,
  });

  // Windows 创建带缩放边框的窗口时会把 34 抬到最小轨道高度（实测 39）；
  // 创建完成后再 setSize 一次才能落到精确的折叠高度。
  if (spec.collapsed) {
    void floatingWindow.once('tauri://created', async () => {
      try {
        const { LogicalSize } = await import('@tauri-apps/api/window');
        await floatingWindow.setSize(new LogicalSize(Math.round(width), height));
      } catch {
        // 窗口已被关闭时忽略
      }
    });
  }
}

export async function hideFloatingWindow(kind: FloatingKind, id: string): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(kind, id);
  if (win) await win.close();
}

export async function setFloatingOnTop(kind: FloatingKind, id: string, alwaysOnTop: boolean): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(kind, id);
  if (win) await win.setAlwaysOnTop(alwaysOnTop);
}

/**
 * 折叠只把窗口缩到标题栏高度，不隐藏。
 * 窗口是透明的：留着一整块透明区域会把底下桌面的点击全部吃掉。
 */
export async function setFloatingCollapsed(
  kind: FloatingKind,
  id: string,
  collapsed: boolean,
  bounds: FloatingGeometry | null,
  defaultSize: { width: number; height: number },
): Promise<void> {
  if (!isDesktop()) return;

  const win = await findWindow(kind, id);
  if (!win) return;

  const { LogicalSize } = await import('@tauri-apps/api/window');
  const width = bounds?.width ?? defaultSize.width;
  const height = collapsed ? FLOATING_WINDOW_COLLAPSED_HEIGHT : (bounds?.height ?? defaultSize.height);

  await win.setSize(new LogicalSize(Math.round(width), Math.round(height)));
}

/** 主窗口里选中一张已浮起的便签时，把它的窗口提到最前 */
export async function focusFloatingWindow(kind: FloatingKind, id: string): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(kind, id);
  if (win) await win.setFocus();
}

/** 把缩放交给系统：拖拽期间不再逐帧走 IPC，也不会出现窗口跟手不一致 */
export async function startFloatingResize(kind: FloatingKind, id: string): Promise<void> {
  if (!isDesktop()) return;
  const win = await findWindow(kind, id);
  if (!win) return;
  await win.startResizeDragging('SouthEast');
}

export async function restoreFloatingWindows(specs: FloatingSpec[]): Promise<void> {
  for (const spec of specs) {
    await showFloatingWindow(spec);
  }
}
