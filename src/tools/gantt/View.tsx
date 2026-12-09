import { Archive, MonitorDown, MonitorUp, Plus, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Button, Card, EmptyState } from '../../design/primitives';
import { ToolLayout } from '../../shell/ToolLayout';
import { formatDay } from './date';
import { GanttEditorModals, useGanttEditor } from './GanttEditor';
import { Timeline } from './Timeline';
import { setFloating } from './store';
import './gantt.css';

export default function GanttView() {
  const editor = useGanttEditor();
  const { state, activeTasks } = editor;

  const range = useMemo(() => {
    if (activeTasks.length === 0) return null;

    const starts = activeTasks.map((task) => task.start).sort();
    const ends = activeTasks.map((task) => task.end).sort();

    return { from: starts[0], to: ends.at(-1) ?? starts[0] };
  }, [activeTasks]);

  return (
    <ToolLayout
      title="甘特图"
      description={
        range
          ? `${activeTasks.length} 个任务 · ${state.members.length} 人 · ${formatDay(range.from)} – ${formatDay(range.to)}`
          : '还没有进行中的任务，先建一条试试'
      }
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={editor.openMembers}>
            <Users size={14} aria-hidden />
            人员
          </Button>
          <Button variant="secondary" size="sm" onClick={editor.openArchive}>
            <Archive size={14} aria-hidden />
            归档{editor.archivedTasks.length > 0 ? `（${editor.archivedTasks.length}）` : ''}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setFloating(!state.floating)}>
            {state.floating ? <MonitorDown size={14} aria-hidden /> : <MonitorUp size={14} aria-hidden />}
            {state.floating ? '收回桌面' : '浮到桌面'}
          </Button>
          <Button variant="primary" size="sm" onClick={editor.openNewTask}>
            <Plus size={14} aria-hidden />
            新建任务
          </Button>
        </>
      }
    >
      <Card className="gantt-card gantt-card--page">
        {activeTasks.length > 0 ? (
          <Timeline tasks={activeTasks} members={state.members} onSelect={editor.openTask} />
        ) : (
          <EmptyState
            icon={<Plus size={20} />}
            title="还没有任务"
            description="新建一条任务，时间轴会按日期范围自动展开。"
            action={
              <Button variant="secondary" size="sm" onClick={editor.openNewTask}>
                新建任务
              </Button>
            }
          />
        )}
      </Card>

      <GanttEditorModals editor={editor} />
    </ToolLayout>
  );
}
