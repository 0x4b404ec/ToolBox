import { Pin, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Textarea } from '../../design/primitives';
import { isDesktop } from '../../services/desktop';
import { closeCurrentWindow } from '../../services/windowControl';
import { formatUpdated } from './format';
import { cycleOpacity, getSnapshot, setAlwaysOnTop, setFloating, subscribe, updateBody } from './store';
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

  if (!note) {
    return (
      <div className="note-window">
        <div className="note-window__card note-window__card--missing">
          <p>这张便签已被删除</p>
        </div>
      </div>
    );
  }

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

          <span className="note-window__time">{formatUpdated(note.updatedAt)}</span>
          {/* 单独留一条拖动带：放在按钮容器上会吞掉点击 */}
          <span className="note-window__drag" data-tauri-drag-region />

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
            aria-label="收回便签"
            title="收回便签"
            onClick={handleClose}
          >
            <X size={13} />
          </button>
        </header>

        <Textarea
          className="note-window__body"
          value={note.body}
          onChange={(event) => updateBody(note.id, event.target.value)}
          placeholder="写点什么…"
          aria-label="便签内容"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
