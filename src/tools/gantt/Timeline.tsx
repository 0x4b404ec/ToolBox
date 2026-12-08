import { useMemo } from 'react';
import { addDays, dayDiff, isWeekend, parseDay, toKey, todayKey } from './date';
import type { GanttTask, Member } from './store';
import './gantt.css';

const DAY_WIDTH = 26;
/** 行高要放下「任务名 + 负责人」两行，所以比单行表格高一些 */
const ROW_HEIGHT = 46;
const AXIS_HEIGHT = 28;
const BAR_HEIGHT = 18;
const PAD_DAYS = 3;
const MIN_DAYS = 21;

export interface TimelineProps {
  tasks: GanttTask[];
  members: Member[];
  onSelect?: (task: GanttTask) => void;
}

export function Timeline({ tasks, members, onSelect }: TimelineProps) {
  const nameById = useMemo(() => new Map(members.map((member) => [member.id, member.name])), [members]);

  const view = useMemo(() => {
    if (tasks.length === 0) return null;

    const first = tasks.map((task) => task.start).sort()[0];
    const last = tasks.map((task) => task.end).sort().at(-1) ?? first;

    // 前后各留几天，免得首尾任务贴着边缘
    const start = addDays(parseDay(first), -PAD_DAYS);
    const end = addDays(parseDay(last), PAD_DAYS);
    const total = Math.max(MIN_DAYS, dayDiff(toKey(start), toKey(end)) + 1);

    return {
      first: toKey(start),
      days: Array.from({ length: total }, (_, index) => addDays(start, index)),
      today: todayKey(),
    };
  }, [tasks]);

  if (!view) return null;

  const todayOffset = dayDiff(view.first, view.today);
  const showToday = todayOffset >= 0 && todayOffset < view.days.length;

  const assigneeText = (task: GanttTask) =>
    task.assignees
      .map((id) => nameById.get(id))
      .filter((name): name is string => Boolean(name))
      .join('、') || '未分配';

  return (
    <div className="gantt">
      <div className="gantt__names">
        <div className="gantt__names-head" style={{ height: AXIS_HEIGHT }} />
        {tasks.map((task) => (
          <button
            key={task.id}
            type="button"
            className="gantt__name"
            style={{ height: ROW_HEIGHT }}
            title={`${task.title} · ${assigneeText(task)}`}
            onClick={() => onSelect?.(task)}
          >
            <span className="gantt__name-title">{task.title}</span>
            <span className="gantt__name-sub">{assigneeText(task)}</span>
          </button>
        ))}
      </div>

      <div className="gantt__scroll">
        <div className="gantt__canvas" style={{ width: view.days.length * DAY_WIDTH }}>
          <div className="gantt__axis" style={{ height: AXIS_HEIGHT }}>
            {view.days.map((day) => (
              <div key={day.getTime()} className="gantt__day" data-weekend={isWeekend(day) || undefined}>
                {day.getDate()}
              </div>
            ))}
          </div>

          <div className="gantt__rows">
            {tasks.map((task) => {
              const offset = Math.max(0, dayDiff(view.first, task.start));
              const span = Math.max(1, dayDiff(task.start, task.end) + 1);

              return (
                <div key={task.id} className="gantt__row" style={{ height: ROW_HEIGHT }}>
                  <button
                    type="button"
                    className="gantt__bar"
                    style={{
                      left: offset * DAY_WIDTH,
                      width: Math.max(6, span * DAY_WIDTH - 4),
                      top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                      height: BAR_HEIGHT,
                    }}
                    title={`${task.title} · ${task.progress}% · ${assigneeText(task)}`}
                    aria-label={`${task.title}，${task.progress}%，${assigneeText(task)}`}
                    onClick={() => onSelect?.(task)}
                  >
                    <span className="gantt__fill" style={{ width: `${task.progress}%` }} />
                  </button>
                </div>
              );
            })}
          </div>

          {showToday ? (
            <div className="gantt__today" style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }} aria-hidden />
          ) : null}
        </div>
      </div>
    </div>
  );
}
