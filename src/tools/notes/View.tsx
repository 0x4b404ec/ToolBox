import { Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, EmptyState, IconButton, Input, Modal, Textarea } from '../../design/primitives';
import { readJson, writeJson } from '../../services/storage';
import { ToolLayout } from '../../shell/ToolLayout';
import './notes.css';

interface Note {
  id: string;
  body: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

const NOTES_KEY = 'notes';
/** 输入停顿 400ms 才落盘；改每个字符都写 localStorage 会在长便签上卡顿 */
const SAVE_DELAY = 400;
const TITLE_MAX = 40;

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** 标题取正文第一行，不给单独的标题输入框——便签要的是「打开就能写」 */
function noteTitle(note: Note): string {
  const firstLine = note.body.split('\n').find((line) => line.trim().length > 0);
  if (!firstLine) return '无标题便签';

  const trimmed = firstLine.trim();
  return trimmed.length > TITLE_MAX ? `${trimmed.slice(0, TITLE_MAX)}…` : trimmed;
}

function notePreview(note: Note): string {
  const lines = note.body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.slice(1).join(' ').slice(0, 60);
}

function formatUpdated(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export default function NotesView() {
  const [notes, setNotes] = useState<Note[]>(() => sortNotes(readJson<Note[]>(NOTES_KEY, [])));
  const [selectedId, setSelectedId] = useState<string | null>(() => notes[0]?.id ?? null);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const focusPending = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const pendingNotes = useRef<Note[] | null>(null);

  const flush = () => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (pendingNotes.current) {
      writeJson(NOTES_KEY, pendingNotes.current);
      pendingNotes.current = null;
    }
  };

  // 卸载（切到别的工具、关窗）时把未落盘的改动写掉，否则最后 400ms 的输入会丢
  useEffect(() => flush, []);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    editorRef.current?.focus();
  }, [selectedId]);

  const commit = (next: Note[]) => {
    const sorted = sortNotes(next);
    setNotes(sorted);
    pendingNotes.current = sorted;

    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      if (pendingNotes.current) writeJson(NOTES_KEY, pendingNotes.current);
      pendingNotes.current = null;
      saveTimer.current = null;
    }, SAVE_DELAY);
  };

  const selected = notes.find((note) => note.id === selectedId) ?? null;

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return notes;
    return notes.filter((note) => note.body.toLowerCase().includes(keyword));
  }, [notes, query]);

  const updateBody = (body: string) => {
    if (!selected) return;
    commit(notes.map((note) => (note.id === selected.id ? { ...note, body, updatedAt: Date.now() } : note)));
  };

  const togglePin = (id: string) => {
    commit(notes.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)));
  };

  const createNote = () => {
    // 已经有一条空白便签就复用它，否则连点几次「新建」会堆出一串空壳
    const blank = notes.find((note) => note.body.trim() === '');
    if (blank) {
      setSelectedId(blank.id);
      focusPending.current = true;
      return;
    }

    const now = Date.now();
    const note: Note = { id: createId(), body: '', pinned: false, createdAt: now, updatedAt: now };
    commit([note, ...notes]);
    setSelectedId(note.id);
    focusPending.current = true;
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;

    const remaining = notes.filter((note) => note.id !== deleteTarget.id);
    commit(remaining);
    if (selectedId === deleteTarget.id) setSelectedId(remaining[0]?.id ?? null);
    setDeleteTarget(null);
  };

  return (
    <ToolLayout
      title="快捷便签"
      description="第一行自动成为标题，输入即保存，不需要点保存按钮。"
      actions={
        <Button variant="primary" size="sm" onClick={createNote}>
          <Plus size={14} aria-hidden />
          新建
        </Button>
      }
    >
      <div className="notes">
        <Card className="notes__side">
          <Input
            placeholder="搜索便签…"
            aria-label="搜索便签"
            leading={<Search size={15} aria-hidden />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="notes__search"
          />

          {visible.length > 0 ? (
            <ul className="notes__list">
              {visible.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    className="note-item"
                    aria-current={note.id === selectedId ? 'true' : undefined}
                    onClick={() => setSelectedId(note.id)}
                  >
                    <span className="note-item__top">
                      {note.pinned ? <Pin size={11} className="note-item__pin" aria-label="已置顶" /> : null}
                      <span className="note-item__title">{noteTitle(note)}</span>
                      <span className="note-item__time">{formatUpdated(note.updatedAt)}</span>
                    </span>
                    <span className="note-item__preview">{notePreview(note) || '空白便签'}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="notes__hint">{query.trim() ? '没有匹配的便签' : '还没有便签'}</p>
          )}
        </Card>

        {selected ? (
          <Card className="notes__editor">
            <div className="notes__editor-head">
              <span className="notes__meta">
                {selected.pinned ? (
                  <>
                    <Pin size={12} aria-hidden />
                    已置顶
                  </>
                ) : (
                  `更新于 ${formatUpdated(selected.updatedAt)}`
                )}
              </span>
              <div className="notes__actions">
                <IconButton
                  label={selected.pinned ? '取消置顶' : '置顶'}
                  size="sm"
                  onClick={() => togglePin(selected.id)}
                >
                  <Pin size={15} />
                </IconButton>
                <IconButton label="删除便签" size="sm" onClick={() => setDeleteTarget(selected)}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
            </div>

            <Textarea
              ref={editorRef}
              className="notes__body"
              value={selected.body}
              onChange={(event) => updateBody(event.target.value)}
              placeholder="写点什么…第一行会自动成为标题"
              aria-label="便签内容"
              spellCheck={false}
            />

            <span className="notes__foot">{selected.body.length} 字符</span>
          </Card>
        ) : (
          <Card className="notes__editor">
            <EmptyState
              icon={<Plus size={20} />}
              title="选一条便签，或新建"
              description="便签只存在本机浏览器存储里，不联网。"
              action={
                <Button variant="secondary" size="sm" onClick={createNote}>
                  新建便签
                </Button>
              }
            />
          </Card>
        )}
      </div>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="删除便签"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="primary" onClick={confirmDelete}>
              删除
            </Button>
          </>
        }
      >
        <p className="notes__confirm">
          「{deleteTarget ? noteTitle(deleteTarget) : ''}」将被永久删除，本工具没有回收站。
        </p>
      </Modal>
    </ToolLayout>
  );
}
