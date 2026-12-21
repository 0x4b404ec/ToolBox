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
export type MemberRole = 'manager' | 'implementer' | 'member' | 'custom';

export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = {
  manager: '项目经理',
  implementer: '实施人员',
  member: '项目人员',
  custom: '自定义',
};

export interface Member {
  id: string;
  name: string;
  role: MemberRole;
  /** role === 'custom' 时显示的角色名 */
  customRole: string;
}

export function memberRoleLabel(member: Member): string {
  if (member.role !== 'custom') return MEMBER_ROLE_LABEL[member.role];
  return member.customRole.trim() || '自定义';
}

export interface GanttTask {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  start: string;
  /** YYYY-MM-DD（含当天） */
  end: string;
  /** 0-100 */
  progress: number;
  /** 负责人，指向 members 的 id，可多选 */
  assignees: string[];
  /** 归档时间；null 表示仍在时间轴上 */
  archivedAt: number | null;
}

export interface GanttState {
  name: string;
  members: Member[];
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

const WINDOW: Omit<FloatingSpec, 'id' | 'alwaysOnTop' | 'bounds' | 'collapsed'> = {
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
      assignees: Array.isArray(item.assignees)
        ? item.assignees.filter((id): id is string => typeof id === 'string')
        : [],
      archivedAt:
        typeof item.archivedAt === 'number' && Number.isFinite(item.archivedAt)
          ? item.archivedAt
          : null,
    }));
}

const MEMBER_ROLES: MemberRole[] = ['manager', 'implementer', 'member', 'custom'];

function normalizeMembers(value: unknown): Member[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .filter((item) => typeof item.name === 'string' && item.name.trim().length > 0)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      name: (item.name as string).trim(),
      role: MEMBER_ROLES.includes(item.role as MemberRole) ? (item.role as MemberRole) : 'member',
      customRole: typeof item.customRole === 'string' ? item.customRole : '',
    }));
}

/** 首次打开给一份最小的人员名单，否则「负责人」选择器是空的，看着像坏了 */
function seedMembers(): Member[] {
  return [
    { id: createId(), name: '张伟', role: 'manager', customRole: '' },
    { id: createId(), name: '李娜', role: 'implementer', customRole: '' },
    { id: createId(), name: '王强', role: 'implementer', customRole: '' },
  ];
}

/** 首次打开给三条示例，空着进来只看到一块空白很难理解这个工具在干什么 */
function seedTasks(members: Member[]): GanttTask[] {
  const today = new Date();
  const [manager, implA, implB] = members.map((member) => member.id);

  const make = (title: string, from: number, to: number, progress: number, assignees: Array<string | undefined>): GanttTask => ({
    id: createId(),
    title,
    start: toKey(addDays(today, from)),
    end: toKey(addDays(today, to)),
    progress,
    assignees: assignees.filter((id): id is string => Boolean(id)),
    archivedAt: null,
  });

  return [
    make('需求梳理', -8, -3, 100, [manager]),
    make('界面设计', -5, 3, 55, [manager, implA]),
    make('开发实现', 1, 12, 10, [implA, implB]),
  ];
}

function emptyState(): GanttState {
  return {
    name: '项目排期',
    members: [],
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
    // 老数据没有 members：补一份示例名单，否则负责人选择器是空的
    members: Array.isArray(raw.members) ? normalizeMembers(raw.members) : seedMembers(),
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
  if (saved === null) {
    const members = seedMembers();
    return { ...emptyState(), members, tasks: seedTasks(members) };
  }
  return normalizeState(saved);
}

let state: GanttState = loadState();
const listeners = new Set<() => void>();
let saveTimer: number | null = null;

// 把归一化补齐的数据（例如给老数据补的人员名单）立刻写回去，
// 否则每次启动都要重新补一遍，多窗口看到的名单还可能不一致。
persistLocal();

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

export function addTask(input: Omit<GanttTask, 'id' | 'archivedAt'>): void {
  commit({ ...state, tasks: [...state.tasks, { id: createId(), archivedAt: null, ...input }] });
}

export function updateTask(id: string, patch: Partial<Omit<GanttTask, 'id'>>): void {
  commit({ ...state, tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)) });
}

/** 归档不是删除：任务离开时间轴，但仍保留在归档列表里，可随时恢复 */
export function archiveTask(id: string): void {
  commit({
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === id ? { ...task, archivedAt: Date.now() } : task,
    ),
  });
}

export function restoreTask(id: string): void {
  commit({
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === id && task.archivedAt !== null ? { ...task, archivedAt: null } : task,
    ),
  });
}

export function removeTask(id: string): void {
  commit({ ...state, tasks: state.tasks.filter((task) => task.id !== id) });
}

export function addMember(input: Omit<Member, 'id'>): void {
  commit({ ...state, members: [...state.members, { id: createId(), ...input }] });
}

export function updateMember(id: string, patch: Partial<Omit<Member, 'id'>>): void {
  commit({ ...state, members: state.members.map((member) => (member.id === id ? { ...member, ...patch } : member)) });
}

/** 删人时必须同时从任务里摘掉，否则任务会挂在不存在的人身上 */
export function removeMember(id: string): void {
  commit({
    ...state,
    members: state.members.filter((member) => member.id !== id),
    tasks: state.tasks.map((task) => ({
      ...task,
      assignees: task.assignees.filter((assignee) => assignee !== id),
    })),
  });
}

export function setFloating(floating: boolean): void {
  commit({ ...state, floating });

  if (floating) {
    void showFloatingWindow({
      ...WINDOW,
      id: BOARD_ID,
      alwaysOnTop: state.alwaysOnTop,
      collapsed: state.collapsed,
      bounds: state.bounds,
    });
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
  void restoreWindows([
    {
      ...WINDOW,
      id: BOARD_ID,
      alwaysOnTop: state.alwaysOnTop,
      collapsed: state.collapsed,
      bounds: state.bounds,
    },
  ]);
}
