import { MonitorDown, MonitorUp, Plus, Trash2, Users } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { Button, Card, Checkbox, EmptyState, IconButton, Input, Modal, Select } from '../../design/primitives';
import { ToolLayout } from '../../shell/ToolLayout';
import { formatDay, todayKey } from './date';
import { Timeline } from './Timeline';
import {
  MEMBER_ROLE_LABEL,
  addMember,
  addTask,
  getSnapshot,
  memberRoleLabel,
  removeMember,
  removeTask,
  setFloating,
  subscribe,
  updateMember,
  updateTask,
  type GanttTask,
  type MemberRole,
} from './store';
import './gantt.css';

interface Draft {
  title: string;
  start: string;
  end: string;
  progress: number;
  assignees: string[];
}

function emptyDraft(): Draft {
  const today = todayKey();
  return { title: '', start: today, end: today, progress: 0, assignees: [] };
}

interface MemberDraft {
  /** null 表示新增 */
  id: string | null;
  name: string;
  role: MemberRole;
  customRole: string;
}

const EMPTY_MEMBER: MemberDraft = { id: null, name: '', role: 'implementer', customRole: '' };

export default function GanttView() {
  const state = useSyncExternalStore(subscribe, getSnapshot);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [memberForm, setMemberForm] = useState<MemberDraft>(EMPTY_MEMBER);

  const range = useMemo(() => {
    if (state.tasks.length === 0) return null;

    const starts = state.tasks.map((task) => task.start).sort();
    const ends = state.tasks.map((task) => task.end).sort();

    return { from: starts[0], to: ends.at(-1) ?? starts[0] };
  }, [state.tasks]);

  const invalid = draft ? !draft.title.trim() || draft.end < draft.start : false;

  // 项目经理只能有一位：这不是业务洁癖，两个项目经理等于没有项目经理
  const managerConflict =
    memberForm.role === 'manager' &&
    state.members.some((member) => member.id !== memberForm.id && member.role === 'manager');

  const openNew = () => {
    setEditingId(null);
    setDraft(emptyDraft());
  };

  const openEdit = (task: GanttTask) => {
    setEditingId(task.id);
    setDraft({
      title: task.title,
      start: task.start,
      end: task.end,
      progress: task.progress,
      assignees: task.assignees,
    });
  };

  const closeTask = () => {
    setDraft(null);
    setEditingId(null);
  };

  const saveTask = () => {
    if (!draft || invalid) return;

    const payload = {
      title: draft.title.trim(),
      start: draft.start,
      end: draft.end,
      progress: draft.progress,
      assignees: draft.assignees,
    };

    if (editingId) updateTask(editingId, payload);
    else addTask(payload);

    closeTask();
  };

  const deleteTask = () => {
    if (!editingId) return;
    removeTask(editingId);
    closeTask();
  };

  const saveMember = () => {
    if (!memberForm.name.trim() || managerConflict) return;

    const payload = {
      name: memberForm.name.trim(),
      role: memberForm.role,
      customRole: memberForm.role === 'custom' ? memberForm.customRole.trim() : '',
    };

    if (memberForm.id) updateMember(memberForm.id, payload);
    else addMember(payload);

    setMemberForm(EMPTY_MEMBER);
  };

  return (
    <ToolLayout
      title="甘特图"
      description={
        range
          ? `${state.tasks.length} 个任务 · ${state.members.length} 人 · ${formatDay(range.from)} – ${formatDay(range.to)}`
          : '还没有任务，先建一条试试'
      }
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setMembersOpen(true)}>
            <Users size={14} aria-hidden />
            人员
          </Button>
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
          <Timeline tasks={state.tasks} members={state.members} onSelect={openEdit} />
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
        onClose={closeTask}
        title={editingId ? '编辑任务' : '新建任务'}
        footer={
          <>
            {editingId ? (
              <Button variant="destructive" onClick={deleteTask}>
                删除
              </Button>
            ) : null}
            <Button variant="tertiary" onClick={closeTask}>
              取消
            </Button>
            <Button variant="primary" onClick={saveTask} disabled={invalid}>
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

            <div className="gantt-form__row">
              <span>负责人（可多选）</span>
              {state.members.length === 0 ? (
                <p className="gantt-form__hint">还没有人员，先在工具栏「人员」里添加。</p>
              ) : (
                <div className="gantt-assignees">
                  {state.members.map((member) => (
                    <Checkbox
                      key={member.id}
                      checked={draft.assignees.includes(member.id)}
                      onChange={(checked) =>
                        setDraft({
                          ...draft,
                          assignees: checked
                            ? [...draft.assignees, member.id]
                            : draft.assignees.filter((id) => id !== member.id),
                        })
                      }
                    >
                      {member.name} · {memberRoleLabel(member)}
                    </Checkbox>
                  ))}
                </div>
              )}
            </div>

            {invalid ? <p className="gantt-form__error">名称不能为空，且结束日期不能早于开始日期。</p> : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        title="项目人员"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setMembersOpen(false)}>
              关闭
            </Button>
          </>
        }
      >
        <div className="members">
          {state.members.length === 0 ? (
            <p className="members__empty">还没有人员。先在下面添加，任务里才能选负责人。</p>
          ) : (
            <ul className="members__list">
              {state.members.map((member) => (
                <li key={member.id} className="members__item">
                  <button
                    type="button"
                    className="members__row"
                    onClick={() =>
                      setMemberForm({
                        id: member.id,
                        name: member.name,
                        role: member.role,
                        customRole: member.customRole,
                      })
                    }
                  >
                    <span className="members__name">{member.name}</span>
                    <span className="members__role">{memberRoleLabel(member)}</span>
                  </button>
                  <IconButton label={`删除 ${member.name}`} size="sm" onClick={() => removeMember(member.id)}>
                    <Trash2 size={14} />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}

          <hr className="tb-divider" />

          <div className="members__form">
            <Input
              value={memberForm.name}
              onChange={(event) => setMemberForm({ ...memberForm, name: event.target.value })}
              placeholder="姓名"
              aria-label="人员姓名"
            />
            <Select
              value={memberForm.role}
              onValueChange={(value) => setMemberForm({ ...memberForm, role: value as MemberRole })}
              ariaLabel="角色"
              label="角色"
            >
              {(Object.keys(MEMBER_ROLE_LABEL) as MemberRole[]).map((role) => (
                <option key={role} value={role}>
                  {MEMBER_ROLE_LABEL[role]}
                </option>
              ))}
            </Select>
            {memberForm.role === 'custom' ? (
              <Input
                value={memberForm.customRole}
                onChange={(event) => setMemberForm({ ...memberForm, customRole: event.target.value })}
                placeholder="自定义角色，例如：监理"
                aria-label="自定义角色"
              />
            ) : null}

            <div className="members__actions">
              <Button
                variant="primary"
                size="sm"
                onClick={saveMember}
                disabled={!memberForm.name.trim() || managerConflict}
              >
                {memberForm.id ? '保存' : '添加'}
              </Button>
              {memberForm.id ? (
                <Button variant="tertiary" size="sm" onClick={() => setMemberForm(EMPTY_MEMBER)}>
                  取消
                </Button>
              ) : null}
            </div>

            {managerConflict ? (
              <p className="gantt-form__error">项目经理只能有一位，请先改掉原来那位的角色。</p>
            ) : null}
          </div>
        </div>
      </Modal>
    </ToolLayout>
  );
}
