import { MonitorDown, MonitorUp, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Card, EmptyState, IconButton, Input, Modal, Textarea } from '../../design/primitives';
import { focusFloatingWindow } from '../../services/floatingWindow';
import { ToolLayout } from '../../shell/ToolLayout';
import { formatUpdated, notePreview, noteTitle } from './format';
import {
  createNote,
  getSnapshot,
  removeNote,
  setFloating,
  subscribe,
  togglePinned,
  updateBody,
} from './store';
import './notes.css';

export default function NotesView() {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const [selectedId, setSelectedId] = useState<string | null>(() => notes[0]?.id ?? null);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const focusPending = useRef(false);
  const [focusTick, setFocusTick] = useState(0);

  const selected = notes.find((note) => note.id === selectedId) ?? null;
  const deleteNote = deleteTarget ? (notes.find((note) => note.id === deleteTarget) ?? null) : null;

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    editorRef.current?.focus();
    // focusTick 是为了「复用已有空白便签」这种 selectedId 没变化的情况也能重新聚焦
  }, [selectedId, focusTick]);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return notes;
    return notes.filter((note) => note.body.toLowerCase().includes(keyword));
  }, [notes, query]);

  const selectNote = (id: string) => {
    setSelectedId(id);
    // 浮着的便签可能被别的便签盖住：从列表选中时把它提到最前
    const note = notes.find((item) => item.id === id);
    if (note?.floating) void focusFloatingWindow('note', id);
  };

  const handleCreate = () => {
    const id = createNote();
    selectNote(id);
    focusPending.current = true;
    setFocusTick((tick) => tick + 1);
  };

  /**
   * 外部唤起：桌面右键菜单用 `ToolBox.exe --new-note` 启动，
   * Rust 侧把它转成 `?new-note=1` 加载前端（见 docs/design/app-shell.md）。
   * 浏览器里直接访问 `?new-note=1` 即可验证。
   */
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('new-note')) return;

    // 处理完立刻摘掉参数，否则刷新一次就多建一条
    url.searchParams.delete('new-note');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);

    handleCreate();
    // 只在挂载时执行一次
  }, []);

  const confirmDelete = () => {
    if (!deleteTarget) return;

    const remaining = notes.filter((note) => note.id !== deleteTarget);
    removeNote(deleteTarget);
    if (selectedId === deleteTarget) setSelectedId(remaining[0]?.id ?? null);
    setDeleteTarget(null);
  };

  return (
    <ToolLayout
      title="快捷便签"
      description="第一行自动成为标题，输入即保存。浮到桌面后可独立成窗，长期贴在屏幕上。"
      actions={
        <Button variant="primary" size="sm" onClick={handleCreate}>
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
              删除
            </Button>
          </>
        }
      >
        <p className="notes__confirm">
          「{deleteNote ? noteTitle(deleteNote) : ''}」将被永久删除，本工具没有回收站。
          {deleteNote?.floating ? ' 桌面上的浮窗会一起关闭。' : ''}
        </p>
      </Modal>
    </ToolLayout>
  );
}
