import { isDesktop } from '../../services/desktop';
import { FloatingCard } from '../../shell/FloatingCard';
import { GanttFloatingBody, ganttHeaderActions, useGanttEditor } from './GanttEditor';
import {
  cycleOpacity,
  setAlwaysOnTop,
  setBounds,
  setFloating,
  toggleCollapsed,
} from './store';
import './gantt.css';

const SIZE = { width: 620, height: 420 };
const MIN = { width: 380, height: 260 };
const MAX = { width: 1000, height: 800 };

/** 浏览器预览下的甘特图浮窗，与便签用的是同一个 FloatingCard */
export function GanttFloatLayer() {
  const editor = useGanttEditor();
  const state = editor.state;

  if (isDesktop() || !state.floating) return null;

  return (
    <FloatingCard
      desktop={false}
      host="fixed"
      title="甘特图"
      meta={`${editor.activeTasks.length} 个任务`}
      opacity={state.opacity}
      collapsed={state.collapsed}
      alwaysOnTop={state.alwaysOnTop}
      defaultSize={SIZE}
      minSize={MIN}
      maxSize={MAX}
      geometry={state.bounds ?? { x: 160, y: 140, ...SIZE }}
      headerActions={ganttHeaderActions(editor)}
      onTogglePin={() => setAlwaysOnTop(!state.alwaysOnTop)}
      onCycleOpacity={cycleOpacity}
      onToggleCollapse={toggleCollapsed}
      onClose={() => setFloating(false)}
      onCommitGeometry={(next) => setBounds(next)}
    >
      <GanttFloatingBody editor={editor} />
    </FloatingCard>
  );
}
