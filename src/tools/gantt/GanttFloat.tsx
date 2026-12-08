import { useSyncExternalStore } from 'react';
import { isDesktop } from '../../services/desktop';
import { FloatingCard } from '../../shell/FloatingCard';
import { Timeline } from './Timeline';
import {
  cycleOpacity,
  getSnapshot,
  setAlwaysOnTop,
  setBounds,
  setFloating,
  subscribe,
  toggleCollapsed,
} from './store';
import './gantt.css';

const SIZE = { width: 620, height: 420 };
const MIN = { width: 380, height: 260 };
const MAX = { width: 1000, height: 800 };

/** 浏览器预览下的甘特图浮窗，与便签用的是同一个 FloatingCard */
export function GanttFloatLayer() {
  const state = useSyncExternalStore(subscribe, getSnapshot);

  if (isDesktop() || !state.floating) return null;

  return (
    <FloatingCard
      desktop={false}
      host="fixed"
      title="甘特图"
      meta={`${state.tasks.length} 个任务`}
      opacity={state.opacity}
      collapsed={state.collapsed}
      alwaysOnTop={state.alwaysOnTop}
      defaultSize={SIZE}
      minSize={MIN}
      maxSize={MAX}
      geometry={state.bounds ?? { x: 160, y: 140, ...SIZE }}
      onTogglePin={() => setAlwaysOnTop(!state.alwaysOnTop)}
      onCycleOpacity={cycleOpacity}
      onToggleCollapse={toggleCollapsed}
      onClose={() => setFloating(false)}
      onCommitGeometry={(next) => setBounds(next)}
    >
      <div className="gantt-card">
        <Timeline tasks={state.tasks} members={state.members} />
      </div>
    </FloatingCard>
  );
}
