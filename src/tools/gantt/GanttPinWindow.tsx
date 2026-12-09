import { isDesktop } from '../../services/desktop';
import { startFloatingResize } from '../../services/floatingWindow';
import { closeCurrentWindow } from '../../services/windowControl';
import { FloatingCard } from '../../shell/FloatingCard';
import { useFloatingResizePersist } from '../../shell/useFloatingResizePersist';
import { GanttFloatingBody, ganttHeaderActions, useGanttEditor } from './GanttEditor';
import {
  cycleOpacity,
  getSnapshot,
  setAlwaysOnTop,
  setBounds,
  setFloating,
  toggleCollapsed,
} from './store';
import './gantt.css';

const MIN = { width: 380, height: 260 };
const MAX = { width: 1000, height: 800 };

/** 独立甘特图窗口，入口 `index.html?float=gantt:board` */
export function GanttPinWindow() {
  const editor = useGanttEditor();
  const state = editor.state;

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
      meta={`${editor.activeTasks.length} 个任务`}
      opacity={state.opacity}
      collapsed={state.collapsed}
      alwaysOnTop={state.alwaysOnTop}
      geometry={state.bounds}
      minSize={MIN}
      maxSize={MAX}
      headerActions={ganttHeaderActions(editor)}
      onTogglePin={() => setAlwaysOnTop(!state.alwaysOnTop)}
      onCycleOpacity={cycleOpacity}
      onToggleCollapse={toggleCollapsed}
      onClose={handleClose}
      onStartResize={() => void startFloatingResize('gantt', 'board')}
    >
      <GanttFloatingBody editor={editor} />
    </FloatingCard>
  );
}
