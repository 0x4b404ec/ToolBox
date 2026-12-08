import { MonitorDown, MonitorUp, Plus } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { Button, Card, EmptyState, Input, Modal } from '../../design/primitives';
import { ToolLayout } from '../../shell/ToolLayout';
import { formatDay, todayKey } from './date';
import { Timeline } from './Timeline';
import {
  addTask,
  getSnapshot,
  removeTask,
  setFloating,
  subscribe,
  updateTask,
  type GanttTask,
} from './store';
import './gantt.css';

interface Draft {
  title: string;
  start: string;
  end: string;
  progress: number;
}

function emptyDraft(): Draft {
  const today = todayKey();
  return { title: '', start: today, end: today, progress: 0 };
}

export default function GanttView() {
  const state = useSyncExternalStore(subscribe, getSnapshot);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const range = useMemo(() => {
    if (state.tasks.length === 0) return null;

    const starts = state.tasks.map((task) => task.start).sort();
    const ends = state.tasks.map((task) => task.end).sort();

    return { from: starts[0], to: ends.at(-1) ?? starts[0] };
  }, [state.tasks]);

  const invalid = draft ? !draft.title.trim() || draft.end < draft.start : false;

  const openNew = () => {
    setEditingId(null);
    setDraft(emptyDraft());
  };

  const openEdit = (task: GanttTask) => {
    setEditingId(task.id);
    setDraft({ title: task.title, start: task.start, end: task.end, progress: task.progress });
  };

  const close = () => {
    setDraft(null);
    setEditingId(null);
  };

  const save = () => {
    if (!draft || invalid) return;

    const payload = {
      title: draft.title.trim(),
      start: draft.start,
      end: draft.end,
      progress: draft.progress,
    };

    if (editingId) updateTask(editingId, payload);
    else addTask(payload);

    close();
  };

  const remove = () => {
    if (!editingId) return;
    removeTask(editingId);
    close();
  };

  return (
    <ToolLayout
      title="甘特图"
      description={
        range
          ? `${state.tasks.length} 个任务 · ${formatDay(range.from)} – ${formatDay(range.to)}`
          : '还没有任务，先建一条试试'
      }
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setFloating(!state.floating)}>
            {state.floating ? <MonitorDown size={14} aria-hidden /> : <MonitorUp size={14} aria-hidden />}
            {state.floating ? '收回桌面' : '浮到桌面'}
          </Button>
          <Button variant="primary" size="sm" onClick={openNew}>
            <Plus size={14} aria-hidden />
            新建任务
          </Button>
        </>
      }
    >
      <Card className="gantt-card gantt-card--page">
        {state.tasks.length > 0 ? (
          <Timeline tasks={state.tasks} onSelect={openEdit} />
        ) : (
          <EmptyState
            icon={<Plus size={20} />}
            title="还没有任务"
            description="新建一条任务，时间轴会按日期范围自动展开。"
            action={
              <Button variant="secondary" size="sm" onClick={openNew}>
                新建任务
              </Button>
            }
          />
        )}
      </Card>

      <Modal
        open={draft !== null}
        onClose={close}
        title={editingId ? '编辑任务' : '新建任务'}
        footer={
          <>
            {editingId ? (
              <Button variant="tertiary" onClick={remove}>
                删除
              </Button>
            ) : null}
            <Button variant="tertiary" onClick={close}>
              取消
            </Button>
            <Button variant="primary" onClick={save} disabled={invalid}>
              保存
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="gantt-form">
            <label className="gantt-form__row">
              <span>任务名称</span>
              <Input
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="例如：接口联调"
                aria-label="任务名称"
              />
            </label>

            <div className="gantt-form__grid">
              <label className="gantt-form__row">
                <span>开始</span>
                <Input
                  type="date"
                  value={draft.start}
                  onChange={(event) => setDraft({ ...draft, start: event.target.value })}
                  aria-label="开始日期"
                />
              </label>
              <label className="gantt-form__row">
                <span>结束</span>
                <Input
                  type="date"
                  value={draft.end}
                  onChange={(event) => setDraft({ ...draft, end: event.target.value })}
                  aria-label="结束日期"
                />
              </label>
            </div>

            <label className="gantt-form__row">
              <span>进度 {draft.progress}%</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={draft.progress}
                onChange={(event) => setDraft({ ...draft, progress: Number(event.target.value) })}
                className="gantt-form__range"
                aria-label="进度"
              />
            </label>

            {invalid ? <p className="gantt-form__error">名称不能为空，且结束日期不能早于开始日期。</p> : null}
          </div>
        ) : null}
      </Modal>
    </ToolLayout>
  );
}
