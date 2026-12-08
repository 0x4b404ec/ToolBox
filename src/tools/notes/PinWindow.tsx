import { ChevronDown, ChevronUp, Pin, X } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { Textarea } from '../../design/primitives';
import { isDesktop } from '../../services/desktop';
import { startNoteResize } from '../../services/noteWindow';
import { closeCurrentWindow } from '../../services/windowControl';
import { formatUpdated, noteTitle } from './format';
import {
  cycleOpacity,
  getSnapshot,
  setAlwaysOnTop,
  setBounds,
  setFloating,
  subscribe,
  toggleCollapsed,
  updateBody,
} from './store';
import './notes.css';

/**
 * 独立便签窗口的内容视图。
 *
 * 由 `index.html?pin=<id>` 进入，不加载外壳（没有侧栏、标题栏、唤出面板）。
 * 真实窗口由 services/noteWindow.ts 用 WebviewWindow 创建，这里只管卡片本身。
 */
export function NotePinWindow({ id }: { id: string }) {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const note = notes.find((item) => item.id === id);

  // 系统拖动改尺寸后把结果写回。折叠态的高度是程序设的，不能写回，
  // 否则展开时会变成「标题栏那么高」。
  useEffect(() => {
    if (!isDesktop()) return;

    let disposed = false;
    let unlisten: (() => void) | undefined;
    let timer: number | null = null;

    void (async () => {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();

      const stop = await win.onResized(({ payload }) => {
        const current = getSnapshot().find((item) => item.id === id);
        if (!current || current.collapsed || !current.bounds) return;

        // 拖动时会连续触发，攒 250ms 再写一次，避免每帧都广播
        if (timer !== null) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          const latest = getSnapshot().find((item) => item.id === id);
          if (!latest || !latest.bounds || latest.collapsed) return;

          const scale = window.devicePixelRatio || 1;
          setBounds(id, {
            ...latest.bounds,
            width: Math.round(payload.width / scale),
            height: Math.round(payload.height / scale),
          });
        }, 250);
      });

      if (disposed) stop();
      else unlisten = stop;
    })();

    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
      unlisten?.();
    };
  }, [id]);

  if (!note) {
    return (
      <div className="note-window">
        <div className="note-window__card note-window__card--missing">
          <p>这张便签已被删除</p>
        </div>
      </div>
    );
  }

  const title = noteTitle(note);

  const handleClose = () => {
    setFloating(note.id, false);

    if (isDesktop()) {
      void closeCurrentWindow();
      return;
    }

    // 浏览器里没有真实窗口可关，回到主界面，避免留下一个关不掉的预览页
    window.location.href = '/';
  };

  return (
    <div className="note-window">
      <div className="note-window__card" style={{ opacity: note.opacity }}>
        <header className="note-window__head">
          <button
            type="button"
            className="note-window__btn"
            data-on={note.alwaysOnTop || undefined}
            aria-pressed={note.alwaysOnTop}
            aria-label={note.alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
            title={note.alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
            onClick={() => setAlwaysOnTop(note.id, !note.alwaysOnTop)}
          >
            <Pin size={13} />
          </button>

          {/* 标题就是拖动区：标题占满剩余宽度，随便拖 */}
          <span
            className="note-window__title"
            title={`${title} · 更新于 ${formatUpdated(note.updatedAt)}`}
            data-tauri-drag-region
          >
            {title}
          </span>

          <button
            type="button"
            className="note-window__btn note-window__btn--text"
            aria-label={`透明度 ${Math.round(note.opacity * 100)}%，点击切换`}
            title={`透明度 ${Math.round(note.opacity * 100)}%，点击切换`}
            onClick={() => cycleOpacity(note.id)}
          >
            {Math.round(note.opacity * 100)}%
          </button>

          <button
            type="button"
            className="note-window__btn"
            aria-label={note.collapsed ? '展开便签' : '收起便签'}
            title={note.collapsed ? '展开便签' : '收起便签'}
            onClick={() => toggleCollapsed(note.id)}
          >
            {note.collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>

          <button
            type="button"
            className="note-window__btn"
            aria-label="收回便签"
            title="收回便签"
            onClick={handleClose}
          >
            <X size={13} />
          </button>
        </header>

        {note.collapsed ? null : (
          <Textarea
            className="note-window__body"
            value={note.body}
            onChange={(event) => updateBody(note.id, event.target.value)}
            placeholder="写点什么…"
            aria-label="便签内容"
            spellCheck={false}
          />
        )}

        {isDesktop() && !note.collapsed ? (
          <div
            className="note-window__resize"
            aria-hidden
            onPointerDown={() => void startNoteResize(note.id)}
          />
        ) : null}
      </div>
    </div>
  );
}
