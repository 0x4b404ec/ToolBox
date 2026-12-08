import { MonitorDown, MonitorUp, Pin, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Card, EmptyState, IconButton, Input, Modal, Textarea } from '../../design/primitives';
import { focusFloatingWindow } from '../../services/floatingWindow';
import { ToolLayout } from '../../shell/ToolLayout';
import { formatUpdated, notePreview, noteTitle } from './format';
import {
  createFloatingNote,
  emptyTrash,
  getSnapshot,
  removeNote,
  restoreNote,
  setFloating,
  subscribe,
  togglePinned,
  trashNote,
  updateBody,
} from './store';
import './notes.css';

export default function NotesView() {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const first = notes.find((note) => note.deletedAt === null);
    return first?.id ?? null;
  });
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<string | null>(null);
  const [emptyConfirm, setEmptyConfirm] = useState(false);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const focusPending = useRef(false);

  const activeNotes = useMemo(() => notes.filter((note) => note.deletedAt === null), [notes]);
  const deletedNotes = useMemo(
    () =>
      notes
        .filter((note) => note.deletedAt !== null)
        .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0)),
    [notes],
  );

  const selected = activeNotes.find((note) => note.id === selectedId) ?? null;
  const deleteNote = deleteTarget ? (notes.find((note) => note.id === deleteTarget) ?? null) : null;

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    editorRef.current?.focus();
  }, [selectedId]);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return activeNotes;
    return activeNotes.filter((note) => note.body.toLowerCase().includes(keyword));
  }, [activeNotes, query]);

  const selectNote = (id: string) => {
    setSelectedId(id);
    // 浮着的便签可能被别的便签盖住：从列表选中时把它提到最前
    const note = notes.find((item) => item.id === id);
    if (note?.floating) void focusFloatingWindow('note', id);
  };

  const handleCreate = () => {
    // 主界面的新建与浮窗加号一致：不判断空白、不复用，直接建一张并浮到桌面
    const id = createFloatingNote(null);
    selectNote(id);
    focusPending.current = true;
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;

    const remaining = activeNotes.filter((note) => note.id !== deleteTarget);
    trashNote(deleteTarget);
    if (selectedId === deleteTarget) setSelectedId(remaining[0]?.id ?? null);
    setDeleteTarget(null);
  };

  const closeTrash = () => {
    setTrashOpen(false);
    setPurgeTarget(null);
    setEmptyConfirm(false);
  };

  const handleRestore = (id: string) => {
    restoreNote(id);
    setSelectedId(id);
  };

  const handlePurge = (id: string) => {
    removeNote(id);
    setPurgeTarget(null);
  };

  const handleEmptyTrash = () => {
    emptyTrash();
    setEmptyConfirm(false);
  };

  return (
    <ToolLayout
      title="快捷便签"
      description="第一行自动成为标题，输入即保存。浮到桌面后可独立成窗，长期贴在屏幕上。"
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPurgeTarget(null);
              setEmptyConfirm(false);
              setTrashOpen(true);
            }}
          >
            <Trash2 size={14} aria-hidden />
            回收站{deletedNotes.length > 0 ? `（${deletedNotes.length}）` : ''}
          </Button>
          <Button variant="primary" size="sm" onClick={handleCreate}>
            <Plus size={14} aria-hidden />
            新建
          </Button>
        </>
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
                    onClick={() => selectNote(note.id)}
                  >
                    <span className="note-item__top">
                      {note.color ? (
                        <span
                          className="note-item__color"
                          style={{ background: note.color }}
                          title="标题栏颜色"
                          aria-hidden
                        />
                      ) : null}
                      {note.pinned ? (
                        <span className="note-item__pin" title="列表置顶">
                          <Pin size={11} aria-hidden />
                        </span>
                      ) : null}
                      <span className="note-item__title">{noteTitle(note)}</span>
                      <span className="note-item__time">{formatUpdated(note.updatedAt)}</span>
                    </span>
                    <span className="note-item__preview">
                      {note.floating ? (
                        <span className="note-item__float" title="已浮到桌面">
                          <MonitorUp size={11} aria-hidden />
                        </span>
                      ) : null}
                      {notePreview(note) || '空白便签'}
                    </span>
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
                  label={selected.floating ? '收回桌面便签' : '浮到桌面'}
                  size="sm"
                  onClick={() => setFloating(selected.id, !selected.floating)}
                >
                  {selected.floating ? <MonitorDown size={15} /> : <MonitorUp size={15} />}
                </IconButton>
                <IconButton
                  label={selected.pinned ? '取消列表置顶' : '在列表里置顶'}
                  size="sm"
                  onClick={() => togglePinned(selected.id)}
                >
                  <Pin size={15} />
                </IconButton>
                <IconButton label="删除便签" size="sm" onClick={() => setDeleteTarget(selected.id)}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
            </div>

            <Textarea
              ref={editorRef}
              className="notes__body"
              value={selected.body}
              onChange={(event) => updateBody(selected.id, event.target.value)}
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
              description="便签只存在本机，不联网。浮到桌面后会以独立窗口常驻。"
              action={
                <Button variant="secondary" size="sm" onClick={handleCreate}>
                  新建便签
                </Button>
              }
            />
          </Card>
        )}
      </div>

      <Modal
        open={deleteNote !== null}
        onClose={() => setDeleteTarget(null)}
        title="删除便签"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              移到回收站
            </Button>
          </>
        }
      >
        <p className="notes__confirm">
          「{deleteNote ? noteTitle(deleteNote) : ''}」将移到回收站，可以随时恢复。
          {deleteNote?.floating ? ' 桌面上的浮窗会一起关闭。' : ''}
        </p>
      </Modal>

      <Modal
        open={trashOpen}
        onClose={closeTrash}
        title={`回收站${deletedNotes.length > 0 ? `（${deletedNotes.length}）` : ''}`}
        footer={
          deletedNotes.length === 0 ? (
            <Button variant="tertiary" onClick={closeTrash}>
              关闭
            </Button>
          ) : emptyConfirm ? (
            <>
              <span className="notes__trash-ask">确认清空 {deletedNotes.length} 张便签？</span>
              <Button variant="tertiary" onClick={() => setEmptyConfirm(false)}>
                取消
              </Button>
              <Button variant="destructive" onClick={handleEmptyTrash}>
                确认清空
              </Button>
            </>
          ) : (
            <>
              <Button variant="tertiary" onClick={closeTrash}>
                关闭
              </Button>
              <Button variant="destructive" onClick={() => setEmptyConfirm(true)}>
                清空回收站
              </Button>
            </>
          )
        }
      >
        {deletedNotes.length === 0 ? (
          <p className="notes__trash-empty">回收站是空的。</p>
        ) : (
          <ul className="notes__trash">
            {deletedNotes.map((note) => (
              <li key={note.id} className="notes__trash-item">
                <div className="notes__trash-info">
                  <strong>{noteTitle(note)}</strong>
                  <span>
                    删除于 {formatUpdated(note.deletedAt ?? note.updatedAt)} ·{' '}
                    {notePreview(note) || '空白便签'}
                  </span>
                </div>

                {purgeTarget === note.id ? (
                  <div className="notes__trash-actions">
                    <span className="notes__trash-ask">永久删除？</span>
                    <Button variant="destructive" size="sm" onClick={() => handlePurge(note.id)}>
                      确认
                    </Button>
                    <Button variant="tertiary" size="sm" onClick={() => setPurgeTarget(null)}>
                      取消
                    </Button>
                  </div>
                ) : (
                  <div className="notes__trash-actions">
                    <Button variant="secondary" size="sm" onClick={() => handleRestore(note.id)}>
                      <RotateCcw size={13} aria-hidden />
                      恢复
                    </Button>
                    <IconButton
                      label="永久删除"
                      size="sm"
                      onClick={() => setPurgeTarget(note.id)}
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
    </ToolLayout>
  );
}
