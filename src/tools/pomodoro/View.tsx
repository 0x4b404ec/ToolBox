import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button, Card, Input, Tabs, Toggle } from '../../design/primitives';
import { ensureNotificationPermission } from '../../services/notify';
import { ToolLayout } from '../../shell/ToolLayout';
import {
  PHASE_LABEL,
  PHASE_ORDER,
  getSnapshot,
  reset,
  selectPhase,
  setAutoStart,
  setDurations,
  skip,
  subscribe,
  toggle,
  type Phase,
} from './store';
import './pomodoro.css';

const RING_RADIUS = 78;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function DurationField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="pomo__duration">
      <span>{label}</span>
      <Input
        type="number"
        min={1}
        max={120}
        value={value}
        className="pomo__num"
        aria-label={`${label}时长，分钟`}
        onChange={(event) => onChange(clamp(Number(event.target.value), 1, 120))}
      />
    </label>
  );
}

export default function PomodoroView() {
  const state = useSyncExternalStore(subscribe, getSnapshot);

  const totalMs = state.durations[state.phase] * 60_000;
  const progress = totalMs > 0 ? Math.min(1, 1 - state.remainingMs / totalMs) : 0;

  const handleToggle = () => {
    // 通知权限必须挂在用户手势上申请，浏览器会拒绝后台自动申请
    if (!state.running) void ensureNotificationPermission();
    toggle();
  };

  return (
    <ToolLayout
      title="番茄钟"
      description="计时挂在组件外，切到别的工具也会继续走。"
    >
      <div className="pomo">
        <Card className="pomo__dial-card">
          <Tabs
            items={PHASE_ORDER.map((phase) => ({ id: phase, label: PHASE_LABEL[phase] }))}
            value={state.phase}
            onChange={(id) => selectPhase(id as Phase)}
          />

          <div className="pomo__dial">
            <svg viewBox="0 0 200 200" className="pomo__ring" aria-hidden>
              <defs>
                <linearGradient id="pomo-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" />
                  <stop offset="100%" stopColor="var(--accent-hover)" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="100" r={RING_RADIUS} fill="none" stroke="var(--surface-3)" strokeWidth="10" />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#pomo-ring)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${progress * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                transform="rotate(-90 100 100)"
              />
            </svg>

            <div className="pomo__center">
              <span className="pomo__time">{formatClock(state.remainingMs)}</span>
              <span className="pomo__phase" aria-live="polite">
                {state.running ? '进行中' : PHASE_LABEL[state.phase]}
              </span>
            </div>
          </div>

          <div className="pomo__controls">
            <Button variant="primary" onClick={handleToggle}>
              {state.running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
              {state.running ? '暂停' : '开始'}
            </Button>
            <Button variant="secondary" onClick={skip}>
              <SkipForward size={16} aria-hidden />
              跳过
            </Button>
            <Button variant="tertiary" onClick={reset}>
              <RotateCcw size={16} aria-hidden />
              重置
            </Button>
          </div>
        </Card>

        <div className="pomo__side">
          <Card className="pomo__card">
            <h2 className="pomo__heading">今日</h2>
            <div className="pomo__stats">
              <div>
                <strong>{state.completedFocus}</strong>
                <span>完成轮次</span>
              </div>
              <div>
                <strong>{state.completedFocus * state.durations.focus}</strong>
                <span>专注分钟</span>
              </div>
            </div>
          </Card>

          <Card className="pomo__card">
            <h2 className="pomo__heading">时长（分钟）</h2>
            <div className="pomo__durations">
              <DurationField
                label="专注"
                value={state.durations.focus}
                onChange={(value) => setDurations({ focus: value })}
              />
              <DurationField
                label="短休"
                value={state.durations.short}
                onChange={(value) => setDurations({ short: value })}
              />
              <DurationField
                label="长休"
                value={state.durations.long}
                onChange={(value) => setDurations({ long: value })}
              />
            </div>

            <div className="pomo__row">
              <span>自动开始下一段</span>
              <Toggle checked={state.autoStart} onChange={setAutoStart} />
            </div>
          </Card>
        </div>
      </div>
    </ToolLayout>
  );
}
