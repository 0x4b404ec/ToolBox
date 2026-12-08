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
import { addDays, toKey } from './date';

/**
 * 甘特图数据层。
 *
 * 和便签一样是模块级单例：主窗口与浮窗同时读同一份数据，
 * 状态留在组件里就会出现「浮窗改了，工具页还是旧的」。
 */
export interface GanttTask {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  start: string;
  /** YYYY-MM-DD（含当天） */
  end: string;
  /** 0-100 */
  progress: number;
}

export interface GanttState {
  name: string;
  tasks: GanttTask[];
  floating: boolean;
  alwaysOnTop: boolean;
  opacity: number;
  collapsed: boolean;
  bounds: FloatingGeometry | null;
}

const KEY = 'gantt';
const CHANNEL = 'gantt:changed';
const BOARD_ID = 'board';
const SAVE_DELAY = 400;

const WINDOW: Omit<FloatingSpec, 'id' | 'alwaysOnTop' | 'bounds'> = {
  kind: 'gantt',
  defaultSize: { width: 620, height: 420 },
  minSize: { width: 380, height: 260 },
  maxSize: { width: 1000, height: 800 },
};

export const GANTT_OPACITY_STEPS = [1, 0.85, 0.7, 0.55] as const;

const WINDOW_ID = Math.random().toString(36).slice(2, 10);

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0.45, value));
}

function normalizeBounds(value: unknown): FloatingGeometry | null {
  if (typeof value !== 'object' || value === null) return null;

  const raw = value as Record<string, unknown>;
  const numbers = [raw.x, raw.y, raw.width, raw.height];
  if (!numbers.every((item) => typeof item === 'number' && Number.isFinite(item))) return null;

  return { x: raw.x as number, y: raw.y as number, width: raw.width as number, height: raw.height as number };
}

function normalizeTasks(value: unknown): GanttTask[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .filter((item) => typeof item.start === 'string' && typeof item.end === 'string')
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      title: typeof item.title === 'string' && item.title ? item.title : '未命名任务',
      start: item.start as string,
      end: item.end as string,
      progress: typeof item.progress === 'number' ? Math.min(100, Math.max(0, item.progress)) : 0,
    }));
}

/** 首次打开给三条示例，空着进来只看到一块空白很难理解这个工具在干什么 */
function seedTasks(): GanttTask[] {
  const today = new Date();
  const make = (title: string, from: number, to: number, progress: number): GanttTask => ({
    id: createId(),
    title,
    start: toKey(addDays(today, from)),
    end: toKey(addDays(today, to)),
    progress,
  });

  return [make('需求梳理', -8, -3, 100), make('界面设计', -5, 3, 55), make('开发实现', 1, 12, 10)];
}

function emptyState(): GanttState {
  return {
    name: '项目排期',
    tasks: [],
    floating: false,
    alwaysOnTop: true,
    opacity: 1,
    collapsed: false,
    bounds: null,
  };
}

function normalizeState(value: unknown): GanttState {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;

  return {
    name: typeof raw.name === 'string' && raw.name ? raw.name : '项目排期',
    tasks: normalizeTasks(raw.tasks),
    floating: raw.floating === true,
    alwaysOnTop: raw.alwaysOnTop !== false,
    opacity: normalizeOpacity(raw.opacity),
    collapsed: raw.collapsed === true,
    bounds: normalizeBounds(raw.bounds),
  };
}

function loadState(): GanttState {
  const saved = readJson<unknown>(KEY, null);
  if (saved === null) return { ...emptyState(), tasks: seedTasks() };
  return normalizeState(saved);
}

let state: GanttState = loadState();
const listeners = new Set<() => void>();
let saveTimer: number | null = null;

function notify(): void {
  listeners.forEach((listener) => listener());
}

function persistLocal(): void {
  writeJson(KEY, state);
}

function scheduleSave(): void {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    persistLocal();
  }, SAVE_DELAY);
}

export function flush(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  persistLocal();
}

async function broadcast(): Promise<void> {
  if (!isDesktop()) return;
  try {
    const { emit } = await import('@tauri-apps/api/event');
    await emit(CHANNEL, { source: WINDOW_ID, state });
  } catch {
    // 通道不可用只是失去跨窗口同步，不影响本地编辑
  }
}

function applyRemote(value: unknown): void {
  state = normalizeState(value);
  notify();
}

let syncing = false;

async function ensureCrossWindowSync(): Promise<void> {
  if (syncing) return;
  syncing = true;

  if (isDesktop()) {
    const { listen } = await import('@tauri-apps/api/event');
    await listen<{ source: string; state: unknown }>(CHANNEL, (event) => {
      if (event.payload.source === WINDOW_ID) return;
      applyRemote(event.payload.state);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== `toolbox:${KEY}` || !event.newValue) return;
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

function commit(next: GanttState): void {
  state = next;
  scheduleSave();
  notify();
  void broadcast();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): GanttState {
  return state;
}

export function addTask(input: Omit<GanttTask, 'id'>): void {
  commit({ ...state, tasks: [...state.tasks, { id: createId(), ...input }] });
}

export function updateTask(id: string, patch: Partial<Omit<GanttTask, 'id'>>): void {
  commit({ ...state, tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)) });
}

export function removeTask(id: string): void {
  commit({ ...state, tasks: state.tasks.filter((task) => task.id !== id) });
}

export function setFloating(floating: boolean): void {
  commit({ ...state, floating });

  if (floating) {
    void showFloatingWindow({ ...WINDOW, id: BOARD_ID, alwaysOnTop: state.alwaysOnTop, bounds: state.bounds });
  } else {
    void hideFloatingWindow('gantt', BOARD_ID);
  }
}

export function setAlwaysOnTop(alwaysOnTop: boolean): void {
  commit({ ...state, alwaysOnTop });
  void setFloatingOnTop('gantt', BOARD_ID, alwaysOnTop);
}

export function cycleOpacity(): void {
  const index = GANTT_OPACITY_STEPS.findIndex((step) => Math.abs(step - state.opacity) < 0.01);
  commit({ ...state, opacity: GANTT_OPACITY_STEPS[(index + 1) % GANTT_OPACITY_STEPS.length] });
}

export function toggleCollapsed(): void {
  const collapsed = !state.collapsed;
  commit({ ...state, collapsed });
  void setFloatingCollapsed('gantt', BOARD_ID, collapsed, state.bounds, WINDOW.defaultSize);
}

export function setBounds(bounds: FloatingGeometry): void {
  commit({ ...state, bounds });
}

/** 启动时恢复浮窗；浏览器里由 GanttFloatLayer 按标记直接渲染 */
export function restoreFloatingWindows(): void {
  if (!state.floating) return;
  void restoreWindows([{ ...WINDOW, id: BOARD_ID, alwaysOnTop: state.alwaysOnTop, bounds: state.bounds }]);
}
