import { useSyncExternalStore } from 'react';
import { isDesktop } from '../../services/desktop';
import { startFloatingResize } from '../../services/floatingWindow';
import { closeCurrentWindow } from '../../services/windowControl';
import { FloatingCard } from '../../shell/FloatingCard';
import { useFloatingResizePersist } from '../../shell/useFloatingResizePersist';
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

const MIN = { width: 380, height: 260 };
const MAX = { width: 1000, height: 800 };

/** 独立甘特图窗口，入口 `index.html?float=gantt:board` */
export function GanttPinWindow() {
  const state = useSyncExternalStore(subscribe, getSnapshot);

  useFloatingResizePersist(
    () => {
      const current = getSnapshot();
      return { collapsed: current.collapsed, bounds: current.bounds };
    },
    (bounds) => setBounds(bounds),
  );

  const handleClose = () => {
    setFloating(false);

    if (isDesktop()) {
      void closeCurrentWindow();
      return;
    }

    window.location.href = '/';
  };

  return (
    <FloatingCard
      desktop={isDesktop()}
      host="window"
      title="甘特图"
      meta={`${state.tasks.length} 个任务`}
      opacity={state.opacity}
      collapsed={state.collapsed}
      alwaysOnTop={state.alwaysOnTop}
      geometry={state.bounds}
      minSize={MIN}
      maxSize={MAX}
      onTogglePin={() => setAlwaysOnTop(!state.alwaysOnTop)}
      onCycleOpacity={cycleOpacity}
      onToggleCollapse={toggleCollapsed}
      onClose={handleClose}
      onStartResize={() => void startFloatingResize('gantt', 'board')}
    >
      <div className="gantt-card">
        <Timeline tasks={state.tasks} members={state.members} />
      </div>
    </FloatingCard>
  );
}
