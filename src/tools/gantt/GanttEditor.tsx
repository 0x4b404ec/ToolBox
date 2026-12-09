import { Archive, Plus, Trash2, Users } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Button, Checkbox, EmptyState, IconButton, Input, Modal, Select } from '../../design/primitives';
import type { FloatingHeaderAction } from '../../shell/FloatingCard';
import { formatDay, todayKey } from './date';
import { Timeline } from './Timeline';
import {
  MEMBER_ROLE_LABEL,
  addMember,
  addTask,
  archiveTask,
  getSnapshot,
  memberRoleLabel,
  removeMember,
  removeTask,
  restoreTask,
  subscribe,
  updateMember,
  updateTask,
  type GanttState,
  type GanttTask,
  type MemberRole,
} from './store';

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

/** 归档列表里的日期：跨年也看得清是哪一年 */
function formatArchived(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

/**
 * 任务与人员编辑器的共享状态。
 *
 * 主页面和浮窗必须用同一套表单、校验和删除联动，
 * 各写一份迟早会出现「浮窗能选的项目经理，主页说冲突」这种漂移。
 */
export interface GanttEditor {
  state: GanttState;
  activeTasks: GanttTask[];
  archivedTasks: GanttTask[];
  invalid: boolean;
  managerConflict: boolean;
  openNewTask: () => void;
  openTask: (task: GanttTask) => void;
  openMembers: () => void;
  openArchive: () => void;
  draft: Draft | null;
  editingId: string | null;
  setDraftTitle: (value: string) => void;
  setDraftStart: (value: string) => void;
  setDraftEnd: (value: string) => void;
  setDraftProgress: (value: number) => void;
  toggleDraftAssignee: (id: string, checked: boolean) => void;
  closeTask: () => void;
  saveTask: () => void;
  deleteTask: () => void;
  archiveCurrentTask: () => void;
  membersOpen: boolean;
  setMembersOpen: (open: boolean) => void;
  memberForm: MemberDraft;
  setMemberForm: (form: MemberDraft) => void;
  saveMember: () => void;
  archiveOpen: boolean;
  closeArchive: () => void;
  archivePurgeTarget: string | null;
  setArchivePurgeTarget: (id: string | null) => void;
}

export function useGanttEditor(): GanttEditor {
  const state = useSyncExternalStore(subscribe, getSnapshot);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [memberForm, setMemberForm] = useState<MemberDraft>(EMPTY_MEMBER);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivePurgeTarget, setArchivePurgeTarget] = useState<string | null>(null);

  const activeTasks = state.tasks.filter((task) => task.archivedAt === null);
  const archivedTasks = state.tasks
    .filter((task) => task.archivedAt !== null)
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));

  const invalid = draft ? !draft.title.trim() || draft.end < draft.start : false;

  // 项目经理只能有一位：这不是业务洁癖，两个项目经理等于没有项目经理
  const managerConflict =
    memberForm.role === 'manager' &&
    state.members.some((member) => member.id !== memberForm.id && member.role === 'manager');

  const openNewTask = () => {
    setEditingId(null);
    setDraft(emptyDraft());
  };

  const openTask = (task: GanttTask) => {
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

  const setDraftTitle = (value: string) => {
    setDraft((previous) => (previous ? { ...previous, title: value } : previous));
  };

  const setDraftStart = (value: string) => {
    setDraft((previous) => (previous ? { ...previous, start: value } : previous));
  };

  const setDraftEnd = (value: string) => {
    setDraft((previous) => (previous ? { ...previous, end: value } : previous));
  };

  const setDraftProgress = (value: number) => {
    setDraft((previous) => (previous ? { ...previous, progress: value } : previous));
  };

  const toggleDraftAssignee = (id: string, checked: boolean) => {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            assignees: checked
              ? [...previous.assignees, id]
              : previous.assignees.filter((assignee) => assignee !== id),
          }
        : previous,
    );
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

  const archiveCurrentTask = () => {
    if (!editingId) return;
    archiveTask(editingId);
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

  const openMembers = () => setMembersOpen(true);

  const openArchive = () => {
    setArchivePurgeTarget(null);
    setArchiveOpen(true);
  };

  const closeArchive = () => {
    setArchiveOpen(false);
    setArchivePurgeTarget(null);
  };

  return {
    state,
    activeTasks,
    archivedTasks,
    invalid,
    managerConflict,
    openNewTask,
    openTask,
    openMembers,
    openArchive,
    draft,
    editingId,
    setDraftTitle,
    setDraftStart,
    setDraftEnd,
    setDraftProgress,
    toggleDraftAssignee,
    closeTask,
    saveTask,
    deleteTask,
    archiveCurrentTask,
    membersOpen,
    setMembersOpen,
    memberForm,
    setMemberForm,
    saveMember,
    archiveOpen,
    closeArchive,
    archivePurgeTarget,
    setArchivePurgeTarget,
  };
}

/** 主页面与浮窗共用的两个表单弹窗，必须放在编辑器所在组件树里 */
export function GanttEditorModals({ editor }: { editor: GanttEditor }) {
  const { state, draft, editingId, memberForm, managerConflict, invalid } = editor;

  return (
    <>
      <Modal
        open={draft !== null}
        onClose={editor.closeTask}
        title={editingId ? '编辑任务' : '新建任务'}
        footer={
          <>
            {editingId ? (
              <>
                <Button variant="secondary" onClick={editor.archiveCurrentTask}>
                  <Archive size={14} aria-hidden />
                  归档
                </Button>
                <Button variant="destructive" onClick={editor.deleteTask}>
                  删除
                </Button>
              </>
            ) : null}
            <Button variant="tertiary" onClick={editor.closeTask}>
              取消
            </Button>
            <Button variant="primary" onClick={editor.saveTask} disabled={invalid}>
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
                onChange={(event) => editor.setDraftTitle(event.target.value)}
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
                  onChange={(event) => editor.setDraftStart(event.target.value)}
                  aria-label="开始日期"
                />
              </label>
              <label className="gantt-form__row">
                <span>结束</span>
                <Input
                  type="date"
                  value={draft.end}
                  onChange={(event) => editor.setDraftEnd(event.target.value)}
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
                onChange={(event) => editor.setDraftProgress(Number(event.target.value))}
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
                        editor.toggleDraftAssignee(member.id, checked)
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
        open={editor.membersOpen}
        onClose={() => editor.setMembersOpen(false)}
        title="项目人员"
        footer={
          <Button variant="tertiary" onClick={() => editor.setMembersOpen(false)}>
            关闭
          </Button>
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
                      editor.setMemberForm({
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
                  <IconButton
                    label={`删除 ${member.name}`}
                    size="sm"
                    onClick={() => removeMember(member.id)}
                  >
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
              onChange={(event) => editor.setMemberForm({ ...memberForm, name: event.target.value })}
              placeholder="姓名"
              aria-label="人员姓名"
            />
            <Select
              value={memberForm.role}
              onValueChange={(value) =>
                editor.setMemberForm({ ...memberForm, role: value as MemberRole })
              }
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
                onChange={(event) =>
                  editor.setMemberForm({ ...memberForm, customRole: event.target.value })
                }
                placeholder="自定义角色，例如：监理"
                aria-label="自定义角色"
              />
            ) : null}

            <div className="members__actions">
              <Button
                variant="primary"
                size="sm"
                onClick={editor.saveMember}
                disabled={!memberForm.name.trim() || managerConflict}
              >
                {memberForm.id ? '保存' : '添加'}
              </Button>
              {memberForm.id ? (
                <Button variant="tertiary" size="sm" onClick={() => editor.setMemberForm(EMPTY_MEMBER)}>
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

      <Modal
        open={editor.archiveOpen}
        onClose={editor.closeArchive}
        title={`任务归档${editor.archivedTasks.length > 0 ? `（${editor.archivedTasks.length}）` : ''}`}
        footer={
          <Button variant="tertiary" onClick={editor.closeArchive}>
            关闭
          </Button>
        }
      >
        {editor.archivedTasks.length === 0 ? (
          <p className="members__empty">还没有归档任务。编辑任务时可以把它归档。</p>
        ) : (
          <ul className="gantt-archive">
            {editor.archivedTasks.map((task) => (
              <li key={task.id} className="gantt-archive__item">
                <div className="gantt-archive__info">
                  <strong>{task.title}</strong>
                  <span
                    title={`${formatDay(task.start)} – ${formatDay(task.end)} · 归档于 ${formatArchived(task.archivedAt ?? Date.now())}`}
                  >
                    {formatDay(task.start)} – {formatDay(task.end)} · 归档于{' '}
                    {formatArchived(task.archivedAt ?? Date.now())}
                  </span>
                </div>

                {editor.archivePurgeTarget === task.id ? (
                  <div className="gantt-archive__actions">
                    <span className="gantt-form__error">永久删除？</span>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        removeTask(task.id);
                        editor.setArchivePurgeTarget(null);
                      }}
                    >
                      确认
                    </Button>
                    <Button variant="tertiary" size="sm" onClick={() => editor.setArchivePurgeTarget(null)}>
                      取消
                    </Button>
                  </div>
                ) : (
                  <div className="gantt-archive__actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => restoreTask(task.id)}
                    >
                      恢复
                    </Button>
                    <IconButton
                      label="永久删除"
                      size="sm"
                      onClick={() => editor.setArchivePurgeTarget(task.id)}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}

/** 浮窗标题栏的三个操作，和编辑器共用同一组回调 */
export function ganttHeaderActions(editor: GanttEditor): FloatingHeaderAction[] {
  const count = editor.archivedTasks.length;

  return [
    {
      icon: <Users size={13} aria-hidden />,
      label: '人员',
      onClick: editor.openMembers,
    },
    {
      icon: <Archive size={13} aria-hidden />,
      label: count > 0 ? `归档（${count}）` : '归档',
      badge: count,
      onClick: editor.openArchive,
    },
    {
      icon: <Plus size={13} aria-hidden />,
      label: '新建任务',
      onClick: editor.openNewTask,
    },
  ];
}

/** 浮窗里的甘特图主体：时间轴 + 表单弹窗 */
export function GanttFloatingBody({ editor }: { editor: GanttEditor }) {
  const { state, activeTasks } = editor;

  return (
    <>
      <div className="gantt-card">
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
      </div>

      <GanttEditorModals editor={editor} />
    </>
  );
}
