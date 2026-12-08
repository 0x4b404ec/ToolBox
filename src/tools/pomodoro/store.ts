import { notify } from '../../services/notify';
import { readJson, writeJson } from '../../services/storage';

/**
 * 番茄钟状态。
 *
 * 为什么放在组件外：计时器必须能跨工具切换存活。如果状态在 View 里，
 * 用户切到别的工具就卸载，计时中断——这正是同类工具最常见的失败点。
 * 放在模块级单例里，View 只是它的一个订阅者，卸载不影响 ticker。
 */
export type Phase = 'focus' | 'short' | 'long';

export const PHASE_LABEL: Record<Phase, string> = {
  focus: '专注',
  short: '短休息',
  long: '长休息',
};

export const PHASE_ORDER: Phase[] = ['focus', 'short', 'long'];

export interface Durations {
  focus: number;
  short: number;
  long: number;
}

export interface PomodoroState {
  phase: Phase;
  running: boolean;
  remainingMs: number;
  /** 结束时间戳，仅 running 时有值。用时间戳而不是自减，避免定时器漂移累积 */
  endsAt: number | null;
  durations: Durations;
  autoStart: boolean;
  /** 今日完成的专注轮次 */
  completedFocus: number;
  dayKey: string;
}

const STORAGE_KEY = 'pomodoro';
const DEFAULT_DURATIONS: Durations = { focus: 25, short: 5, long: 15 };
const TICK_MS = 250;

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

interface Persisted {
  phase: Phase;
  durations: Durations;
  autoStart: boolean;
  completedFocus: number;
  dayKey: string;
}

function loadState(): PomodoroState {
  const saved = readJson<Partial<Persisted>>(STORAGE_KEY, {});
  const durations: Durations = { ...DEFAULT_DURATIONS, ...(saved.durations ?? {}) };
  const phase: Phase = saved.phase ?? 'focus';
  const sameDay = saved.dayKey === todayKey();

  return {
    phase,
    running: false,
    remainingMs: durations[phase] * 60_000,
    endsAt: null,
    durations,
    autoStart: saved.autoStart ?? false,
    // 跨天归零：这个数字按「今日」语义展示，留着昨天的数会误导
    completedFocus: sameDay ? (saved.completedFocus ?? 0) : 0,
    dayKey: todayKey(),
  };
}

let state: PomodoroState = loadState();
const listeners = new Set<() => void>();
let ticker: number | null = null;

function persist(): void {
  writeJson<Persisted>(STORAGE_KEY, {
    phase: state.phase,
    durations: state.durations,
    autoStart: state.autoStart,
    completedFocus: state.completedFocus,
    dayKey: state.dayKey,
  });
}

function emit(patch: Partial<PomodoroState>, shouldPersist = true): void {
  state = { ...state, ...patch };
  if (shouldPersist) persist();
  listeners.forEach((listener) => listener());
}

function startTicker(): void {
  if (ticker !== null) return;
  ticker = window.setInterval(tick, TICK_MS);
}

function stopTicker(): void {
  if (ticker === null) return;
  window.clearInterval(ticker);
  ticker = null;
}

function tick(): void {
  if (!state.running || state.endsAt === null) {
    stopTicker();
    return;
  }

  const remaining = state.endsAt - Date.now();
  if (remaining > 0) {
    // 只更新剩余时间、不写存储：localStorage 是同步 IO，不能塞进 250ms 的定时器里
    emit({ remainingMs: remaining }, false);
    return;
  }

  advance(true);
}

function advance(countAsCompleted: boolean): void {
  const completedFocus =
    state.phase === 'focus' && countAsCompleted ? state.completedFocus + 1 : state.completedFocus;

  // 每完成 4 轮专注换一次长休息
  const nextPhase: Phase =
    state.phase === 'focus' ? (completedFocus > 0 && completedFocus % 4 === 0 ? 'long' : 'short') : 'focus';

  const remainingMs = state.durations[nextPhase] * 60_000;

  if (countAsCompleted) {
    notify(
      `${PHASE_LABEL[state.phase]}结束`,
      nextPhase === 'focus' ? '休息结束，开始下一轮' : `已完成 ${completedFocus} 轮，休息一下`,
    );
  }

  stopTicker();
  emit({
    phase: nextPhase,
    completedFocus,
    remainingMs,
    running: state.autoStart,
    endsAt: state.autoStart ? Date.now() + remainingMs : null,
  });

  if (state.running) startTicker();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): PomodoroState {
  return state;
}

export function toggle(): void {
  if (state.running) {
    const remainingMs = state.endsAt === null ? state.remainingMs : Math.max(0, state.endsAt - Date.now());
    stopTicker();
    emit({ running: false, endsAt: null, remainingMs });
    return;
  }

  // 剩余为 0 时（刚跳过来）用当前阶段时长兜底，否则会立刻触发一次完成
  const remainingMs = state.remainingMs > 0 ? state.remainingMs : state.durations[state.phase] * 60_000;
  emit({ running: true, endsAt: Date.now() + remainingMs });
  startTicker();
  tick();
}

export function reset(): void {
  stopTicker();
  emit({ running: false, endsAt: null, remainingMs: state.durations[state.phase] * 60_000 });
}

/** 手动跳过不算完成一轮，也不发通知 */
export function skip(): void {
  advance(false);
}

export function selectPhase(phase: Phase): void {
  stopTicker();
  emit({ phase, running: false, endsAt: null, remainingMs: state.durations[phase] * 60_000 });
}

export function setDurations(patch: Partial<Durations>): void {
  const durations: Durations = { ...state.durations, ...patch };
  const next: Partial<PomodoroState> = { durations };
  // 计时中不改剩余时间，否则用户调个数字计时器就归零
  if (!state.running) next.remainingMs = durations[state.phase] * 60_000;
  emit(next);
}

export function setAutoStart(autoStart: boolean): void {
  emit({ autoStart });
}
