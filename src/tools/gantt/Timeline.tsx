import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { addDays, dayDiff, isWeekend, parseDay, toKey, todayKey } from './date';
import { dayTag } from './holidays';
import { memberRoleLabel, updateTask, type GanttTask, type Member } from './store';
import './gantt.css';

const DAY_WIDTH = 26;
/** 行高要放下「任务名 + 负责人」两行，所以比单行表格高一些 */
const ROW_HEIGHT = 46;
const AXIS_HEIGHT = 28;
const MONTH_HEIGHT = 18;
const BAR_HEIGHT = 18;
const PAD_DAYS = 3;
const MIN_DAYS = 21;
/** 条太窄时写字只会露出一两个字，不如不写，改由左栏兜底 */
const LABEL_MIN_WIDTH = 64;
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

type ResizeEdge = 'start' | 'end';

interface ResizeState {
  task: GanttTask;
  edge: ResizeEdge;
  startX: number;
  lower: number;
  upper: number;
}

export interface TimelineProps {
  tasks: GanttTask[];
  members: Member[];
  onSelect?: (task: GanttTask) => void;
}

export function Timeline({ tasks, members, onSelect }: TimelineProps) {
  const membersById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members]);
  const [drag, setDrag] = useState<{ taskId: string; edge: ResizeEdge; days: number } | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);

  const assigneesOf = (task: GanttTask): Member[] =>
    task.assignees
      .map((id) => membersById.get(id))
      .filter((member): member is Member => member !== undefined);

  /** 项目经理排最前：一眼能看出这条是谁负责 */
  const assigneeNames = (task: GanttTask): string =>
    [...assigneesOf(task)]
      .sort((a, b) => Number(b.role === 'manager') - Number(a.role === 'manager'))
      .map((member) => member.name)
      .join('、');

  const assigneeDetail = (task: GanttTask): string =>
    assigneesOf(task)
      .map((member) => `${member.name}（${memberRoleLabel(member)}）`)
      .join('、') || '未分配';

  const view = useMemo(() => {
    if (tasks.length === 0) return null;

    const first = tasks.map((task) => task.start).sort()[0];
    const last = tasks.map((task) => task.end).sort().at(-1) ?? first;

    // 前后各留几天，免得首尾任务贴着边缘
    const start = addDays(parseDay(first), -PAD_DAYS);
    const end = addDays(parseDay(last), PAD_DAYS);
    const total = Math.max(MIN_DAYS, dayDiff(toKey(start), toKey(end)) + 1);

    const days = Array.from({ length: total }, (_, index) => addDays(start, index));

    // 月份分组：跨月时给出「2026年12月」这样的标签，跨年再带上新年份
    const months: { key: string; label: string; full: string; days: number }[] = [];
    let previousYear: number | null = null;

    for (const day of days) {
      const year = day.getFullYear();
      const month = day.getMonth() + 1;
      const key = `${year}-${month}`;
      const last = months.at(-1);

      if (last?.key === key) {
        last.days += 1;
        continue;
      }

      months.push({
        key,
        label: previousYear === year ? `${month}月` : `${year}年${month}月`,
        full: `${year}年${month}月`,
        days: 1,
      });
      previousYear = year;
    }

    return {
      first: toKey(start),
      days,
      months,
      today: todayKey(),
    };
  }, [tasks]);

  if (!view) return null;

  const lastDayKey = toKey(view.days[view.days.length - 1]);

  const beginResize = (
    event: ReactPointerEvent<HTMLElement>,
    task: GanttTask,
    edge: ResizeEdge,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const lower =
      edge === 'start' ? dayDiff(task.start, view.first) : dayDiff(task.end, task.start);
    const upper =
      edge === 'start' ? dayDiff(task.start, task.end) : dayDiff(task.end, lastDayKey);

    resizeRef.current = { task, edge, startX: event.clientX, lower, upper };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 合成事件或指针已失效时忽略；后续 move/up 直接派发到 handle 也能工作
    }

    setDrag({ taskId: task.id, edge, days: 0 });
  };

  const moveResize = (event: ReactPointerEvent<HTMLElement>) => {
    const state = resizeRef.current;
    if (!state) return;

    const raw = Math.round((event.clientX - state.startX) / DAY_WIDTH);
    const days = Math.min(state.upper, Math.max(state.lower, raw));
    setDrag({ taskId: state.task.id, edge: state.edge, days });
  };

  const endResize = (event: ReactPointerEvent<HTMLElement>) => {
    const state = resizeRef.current;
    if (!state) return;

    const raw = Math.round((event.clientX - state.startX) / DAY_WIDTH);
    const days = Math.min(state.upper, Math.max(state.lower, raw));

    resizeRef.current = null;
    setDrag(null);

    if (days === 0) return;

    updateTask(state.task.id, {
      start:
        state.edge === 'start'
          ? toKey(addDays(parseDay(state.task.start), days))
          : state.task.start,
      end:
        state.edge === 'end'
          ? toKey(addDays(parseDay(state.task.end), days))
          : state.task.end,
    });
  };

  const cancelResize = () => {
    resizeRef.current = null;
    setDrag(null);
  };

  const todayOffset = dayDiff(view.first, view.today);
  const showToday = todayOffset >= 0 && todayOffset < view.days.length;

  // 每条任务算一次几何，名字位置只决定一次：写在条上，或者退回左栏。
  // 两处都写会让人在同一行看到两遍同样的名字。
  const rows = tasks.map((task) => {
    const previewStart =
      drag?.taskId === task.id && drag.edge === 'start'
        ? toKey(addDays(parseDay(task.start), drag.days))
        : task.start;
    const previewEnd =
      drag?.taskId === task.id && drag.edge === 'end'
        ? toKey(addDays(parseDay(task.end), drag.days))
        : task.end;

    const offset = Math.max(0, dayDiff(view.first, previewStart));
    const span = Math.max(1, dayDiff(previewStart, previewEnd) + 1);
    const barWidth = Math.max(6, span * DAY_WIDTH - 4);
    const names = assigneeNames(task);

    return { task, offset, barWidth, names, showLabel: names.length > 0 && barWidth >= LABEL_MIN_WIDTH };
  });

  return (
    <div className="gantt">
      <div className="gantt__names">
        <div className="gantt__names-head" style={{ height: MONTH_HEIGHT + AXIS_HEIGHT }} />
        {rows.map(({ task, names, showLabel }) => (
          <button
            key={task.id}
            type="button"
            className="gantt__name"
            style={{ height: ROW_HEIGHT }}
            title={`${task.title} · ${assigneeDetail(task)}`}
            onClick={() => onSelect?.(task)}
          >
            <span className="gantt__name-title">{task.title}</span>
            {showLabel ? null : <span className="gantt__name-sub">{names || '未分配'}</span>}
          </button>
        ))}
      </div>

      <div className="gantt__scroll">
        <div className="gantt__canvas" style={{ width: view.days.length * DAY_WIDTH }}>
          <div className="gantt__months" style={{ height: MONTH_HEIGHT }}>
            {view.months.map((month) => (
              <div
                key={month.key}
                className="gantt__month"
                style={{ width: month.days * DAY_WIDTH }}
                title={month.full}
              >
                {month.label}
              </div>
            ))}
          </div>

          <div className="gantt__axis" style={{ height: AXIS_HEIGHT }}>
            {view.days.map((day) => {
              const key = toKey(day);
              const tag = dayTag(key);
              const weekend = isWeekend(day);
              const workday = tag?.kind === 'workday';
              const status = tag?.label ?? (weekend ? '周末' : '工作日');

              return (
                <div
                  key={day.getTime()}
                  className="gantt__day"
                  data-weekend={weekend && !workday ? true : undefined}
                  data-holiday={tag?.kind === 'holiday' ? true : undefined}
                  data-workday={workday ? true : undefined}
                  title={`${day.getFullYear()}年${day.getMonth() + 1}月${day.getDate()}日 ${WEEKDAYS[day.getDay()]} · ${status}`}
                >
                  {day.getDate()}
                </div>
              );
            })}
          </div>

          <div className="gantt__rows">
            {rows.map(({ task, offset, barWidth, names, showLabel }) => (
              <div key={task.id} className="gantt__row" style={{ height: ROW_HEIGHT }}>
                <button
                  type="button"
                  className="gantt__bar"
                  data-resizing={drag?.taskId === task.id || undefined}
                  style={{
                    left: offset * DAY_WIDTH,
                    width: barWidth,
                    top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                    height: BAR_HEIGHT,
                  }}
                  title={`${task.title} · ${task.progress}% · ${assigneeDetail(task)}`}
                  aria-label={`${task.title}，${task.progress}%，${assigneeDetail(task)}`}
                  onClick={() => onSelect?.(task)}
                >
                  <span className="gantt__fill" style={{ width: `${task.progress}%` }} />

                  {showLabel ? (
                    <>
                      {/* 两层同名文字：底层深色压在浅色底槽上，上层白色用 clip-path
                          裁到已完成的宽度里，这样不管进度多少字都保持可读 */}
                      <span className="gantt__bar-label">{names}</span>
                      <span
                        className="gantt__bar-label gantt__bar-label--on-fill"
                        style={{ clipPath: `inset(0 ${100 - task.progress}% 0 0)` }}
                      >
                        {names}
                      </span>
                    </>
                  ) : null}

                  <span
                    className="gantt__handle gantt__handle--start"
                    title="拖动调整开始日期"
                    onPointerDown={(event) => beginResize(event, task, 'start')}
                    onPointerMove={moveResize}
                    onPointerUp={endResize}
                    onPointerCancel={cancelResize}
                    onClick={(event) => event.stopPropagation()}
                  />
                  <span
                    className="gantt__handle gantt__handle--end"
                    title="拖动调整结束日期"
                    onPointerDown={(event) => beginResize(event, task, 'end')}
                    onPointerMove={moveResize}
                    onPointerUp={endResize}
                    onPointerCancel={cancelResize}
                    onClick={(event) => event.stopPropagation()}
                  />
                </button>
              </div>
            ))}
          </div>

          {showToday ? (
            <div className="gantt__today" style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }} aria-hidden />
          ) : null}
        </div>
      </div>
    </div>
  );
}
