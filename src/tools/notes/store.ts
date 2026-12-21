import { isDesktop } from '../../services/desktop';
import {
  hideFloatingWindow,
  restoreFloatingWindows as restoreWindows,
  setFloatingCollapsed,
  setFloatingOnTop,
  showFloatingWindow,
  type FloatingSpec,
} from '../../services/floatingWindow';
import { readJson, writeJson } from '../../services/storage';
import type { FloatingGeometry } from '../../shell/floatingGeometry';
import { normalizeNoteColor } from './colors';

/**
 * 便签数据层。
 *
 * 为什么是模块级单例而不是组件 state：一张便签可能同时存在于主窗口列表、
 * 独立便签窗口两处，两边必须读写同一份数据。状态留在组件里就会出现
 * 「在主窗口改了，桌面上的便签还是旧内容」。
 */
export type NoteBounds = FloatingGeometry;

/** 便签浮窗的几何规格，与甘特图共用同一套 floatingWindow 服务 */
const NOTE_WINDOW: Omit<FloatingSpec, 'id' | 'alwaysOnTop' | 'bounds' | 'collapsed'> = {
  kind: 'note',
  defaultSize: { width: 320, height: 300 },
  minSize: { width: 220, height: 160 },
  maxSize: { width: 620, height: 620 },
};

export interface Note {
  id: string;
  body: string;
  /** 在列表里置顶排序 */
  pinned: boolean;
  /** 是否以独立窗口浮在桌面 */
  floating: boolean;
  /** 浮窗是否置顶于所有窗口之上 */
  alwaysOnTop: boolean;
  /** 浮窗不透明度，1 为完全不透明 */
  opacity: number;
  /** 标题栏背景色，#rrggbb；null 表示跟随主题默认表面色 */
  color: string | null;
  /** 折叠后只留标题栏，像 macOS 便签卷起来那样 */
  collapsed: boolean;
  /** 移到回收站的时间；null 表示还在正常列表 */
  deletedAt: number | null;
  /** 浮窗位置与尺寸，null 表示尚未定位 */
  bounds: NoteBounds | null;
  createdAt: number;
  updatedAt: number;
}

/**
 * 浮窗透明度档位。
 * 下限 55%：再低文字就压不住背后的内容，便签变成一团雾。
 * 用档位而不是滑杆，是因为便签窗口只有 320px 宽，滑杆在这里占地方且难对准。
 */
export const OPACITY_STEPS = [1, 0.85, 0.7, 0.55] as const;

const NOTES_KEY = 'notes';
const SAVE_DELAY = 400;
const CHANNEL = 'notes:changed';

/** 每个窗口一个标识，用于忽略自己广播出去的事件 */
const WINDOW_ID = Math.random().toString(36).slice(2, 10);

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeBounds(value: unknown): NoteBounds | null {
  if (typeof value !== 'object' || value === null) return null;

  const raw = value as Record<string, unknown>;
  const numbers = [raw.x, raw.y, raw.width, raw.height];
  if (!numbers.every((item) => typeof item === 'number' && Number.isFinite(item))) return null;

  return { x: raw.x as number, y: raw.y as number, width: raw.width as number, height: raw.height as number };
}

function normalizeOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0.45, value));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** 兼容旧数据：早期版本只有 id/body/pinned/createdAt/updatedAt */
function normalizeNotes(value: unknown): Note[] {
  if (!Array.isArray(value)) return [];
  const now = Date.now();

  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      body: typeof item.body === 'string' ? item.body : '',
      pinned: item.pinned === true,
      floating: item.floating === true,
      // 浮窗默认置顶：用户把便签钉到桌面，意图就是别被盖住
      alwaysOnTop: item.alwaysOnTop !== false,
      opacity: normalizeOpacity(item.opacity),
      color: normalizeNoteColor(item.color),
      collapsed: item.collapsed === true,
      deletedAt: typeof item.deletedAt === 'number' && Number.isFinite(item.deletedAt) ? item.deletedAt : null,
      bounds: normalizeBounds(item.bounds),
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
    }));
}

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

let state: Note[] = sortNotes(normalizeNotes(readJson<unknown>(NOTES_KEY, [])));
const listeners = new Set<() => void>();
let saveTimer: number | null = null;

function notify(): void {
  listeners.forEach((listener) => listener());
}

function persistLocal(): void {
  writeJson(NOTES_KEY, state);
}

function scheduleSave(): void {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    persistLocal();
  }, SAVE_DELAY);
}

/** 立即落盘。关闭窗口、切走工具前必须调，否则最后 400ms 的输入会丢 */
export function flush(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  persistLocal();
}

async function broadcast(notes: Note[]): Promise<void> {
  if (!isDesktop()) return;
  try {
    const { emit } = await import('@tauri-apps/api/event');
    await emit(CHANNEL, { source: WINDOW_ID, notes });
  } catch {
    // 通道不可用只是失去跨窗口同步，不影响本地编辑
  }
}

/** 收到别的窗口的改动：直接替换，不再写回也不再广播，否则会来回弹 */
function applyRemote(notes: unknown): void {
  state = sortNotes(normalizeNotes(notes));
  notify();
}

let syncing = false;

async function ensureCrossWindowSync(): Promise<void> {
  if (syncing) return;
  syncing = true;

  if (isDesktop()) {
    const { listen } = await import('@tauri-apps/api/event');
    await listen<{ source: string; notes: Note[] }>(CHANNEL, (event) => {
      if (event.payload.source === WINDOW_ID) return;
      applyRemote(event.payload.notes);
    });
  }

  // 浏览器多标签页兜底：storage 事件只在「别的」文档里触发，不会形成回路
  window.addEventListener('storage', (event) => {
    if (event.key !== `toolbox:${NOTES_KEY}` || !event.newValue) return;
    try {
      applyRemote(JSON.parse(event.newValue));
    } catch {
      // 脏数据忽略
    }
  });
}

void ensureCrossWindowSync();

window.addEventListener('pagehide', flush);
window.addEventListener('beforeunload', flush);

function commit(next: Note[]): void {
  state = sortNotes(next);
  scheduleSave();
  notify();
  void broadcast(state);
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): Note[] {
  return state;
}

/** 新建浮窗便签时与源窗口的错位，模仿原生便笺的层叠 */
const CASCADE_OFFSET = 28;

/**
 * 新建一张便签并立即浮到桌面。
 *
 * 主界面「新建」与浮窗加号共用：都不判断是否空白、不复用已有便签——
 * 连点就是要多张，复用会让用户觉得「点了没反应」。
 * origin 非空时从该窗口右下错开 28px（浮窗加号），null 时交给系统定位（主界面）。
 *
 * 时序不能反：新窗口挂载时会从 localStorage 初始化 store，
 * 所以必须先 flush() 再 showFloatingWindow()，否则它可能读到旧数据并显示「已被删除」。
 */
export function createFloatingNote(
  origin: NoteBounds | null,
  options: { alwaysOnTop?: boolean; color?: string | null } = {},
): string {
  const now = Date.now();
  const alwaysOnTop = options.alwaysOnTop ?? true;
  const bounds: NoteBounds | null = origin
    ? {
        x: origin.x + CASCADE_OFFSET,
        y: origin.y + CASCADE_OFFSET,
        width: clamp(origin.width, NOTE_WINDOW.minSize.width, NOTE_WINDOW.maxSize.width),
        height: clamp(origin.height, NOTE_WINDOW.minSize.height, NOTE_WINDOW.maxSize.height),
      }
    : null;

  const note: Note = {
    id: createId(),
    body: '',
    pinned: false,
    floating: true,
    alwaysOnTop,
    opacity: 1,
    color: normalizeNoteColor(options.color),
    collapsed: false,
    deletedAt: null,
    bounds,
    createdAt: now,
    updatedAt: now,
  };

  commit([note, ...state]);
  flush();
  void showFloatingWindow({
    ...NOTE_WINDOW,
    id: note.id,
    alwaysOnTop,
    collapsed: false,
    bounds,
  });

  return note.id;
}

export function updateBody(id: string, body: string): void {
  commit(state.map((note) => (note.id === id ? { ...note, body, updatedAt: Date.now() } : note)));
}

export function togglePinned(id: string): void {
  commit(state.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)));
}

export function setAlwaysOnTop(id: string, alwaysOnTop: boolean): void {
  commit(state.map((note) => (note.id === id ? { ...note, alwaysOnTop } : note)));
  void setFloatingOnTop('note', id, alwaysOnTop);
}

export function setBounds(id: string, bounds: NoteBounds): void {
  // 位置变化不算内容修改，不动 updatedAt，否则拖一下窗口便签就跳到列表第一位
  commit(state.map((note) => (note.id === id ? { ...note, bounds } : note)));
}

/** 循环切换透明度档位。透明度是显示偏好，同样不改 updatedAt */
export function cycleOpacity(id: string): void {
  const note = state.find((item) => item.id === id);
  if (!note) return;

  const index = OPACITY_STEPS.findIndex((step) => Math.abs(step - note.opacity) < 0.01);
  const next = OPACITY_STEPS[(index + 1) % OPACITY_STEPS.length];

  commit(state.map((item) => (item.id === id ? { ...item, opacity: next } : item)));
}

/** 标题栏颜色是显示偏好，不改 updatedAt，否则选个颜色便签就跳到列表第一位 */
export function setColor(id: string, color: string | null): void {
  const normalized = normalizeNoteColor(color);
  commit(state.map((note) => (note.id === id ? { ...note, color: normalized } : note)));
}

/**
 * 折叠 / 展开。
 * 桌面端必须同时把真实窗口缩到标题栏高度：窗口是透明的，
 * 留着原来那么大的透明区域会把底下桌面的点击全挡住。
 */
export function toggleCollapsed(id: string): void {
  const note = state.find((item) => item.id === id);
  if (!note) return;

  const collapsed = !note.collapsed;
  commit(state.map((item) => (item.id === id ? { ...item, collapsed } : item)));
  void setFloatingCollapsed('note', id, collapsed, note.bounds, NOTE_WINDOW.defaultSize);
}

export function setFloating(id: string, floating: boolean): void {
  const note = state.find((item) => item.id === id);
  if (!note) return;

  commit(state.map((item) => (item.id === id ? { ...item, floating } : item)));

  if (floating) {
    void showFloatingWindow({
      ...NOTE_WINDOW,
      id,
      alwaysOnTop: note.alwaysOnTop,
      collapsed: note.collapsed,
      bounds: note.bounds,
    });
  } else {
    void hideFloatingWindow('note', id);
  }
}

/** 软删除：进回收站，保留正文、颜色与置顶状态；浮窗立即关闭 */
export function trashNote(id: string): void {
  const note = state.find((item) => item.id === id);
  if (!note || note.deletedAt !== null) return;

  if (note.floating) void hideFloatingWindow('note', id);

  commit(
    state.map((item) =>
      item.id === id ? { ...item, deletedAt: Date.now(), floating: false } : item,
    ),
  );
}

/** 从回收站恢复；不自动重新浮出，避免恢复便签时突然弹窗 */
export function restoreNote(id: string): void {
  commit(
    state.map((item) =>
      item.id === id && item.deletedAt !== null ? { ...item, deletedAt: null } : item,
    ),
  );
}

/** 清空回收站：只删已标记 deletedAt 的便签，一次 commit 避免逐条广播 */
export function emptyTrash(): void {
  commit(state.filter((note) => note.deletedAt === null));
}

export function removeNote(id: string): void {
  const note = state.find((item) => item.id === id);
  if (note?.floating) void hideFloatingWindow('note', id);
  commit(state.filter((item) => item.id !== id));
}

/** 启动时把上次浮在桌面的便签重新拉起来；浏览器里由 NoteFloatLayer 按标记直接渲染 */
export function restoreFloatingWindows(): void {
  const floating = state.filter((note) => note.floating && note.deletedAt === null);
  if (floating.length === 0) return;

  void restoreWindows(
    floating.map((note) => ({
      ...NOTE_WINDOW,
      id: note.id,
      alwaysOnTop: note.alwaysOnTop,
      collapsed: note.collapsed,
      bounds: note.bounds,
    })),
  );
}
