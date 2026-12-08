import { useSyncExternalStore } from 'react';
import { Textarea } from '../../design/primitives';
import { isDesktop } from '../../services/desktop';
import { startFloatingResize } from '../../services/floatingWindow';
import { closeCurrentWindow } from '../../services/windowControl';
import { FloatingCard } from '../../shell/FloatingCard';
import { useFloatingResizePersist } from '../../shell/useFloatingResizePersist';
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

const NOTE_MIN = { width: 220, height: 160 };
const NOTE_MAX = { width: 620, height: 620 };

/**
 * 独立便签窗口的内容视图。
 *
 * 由 `index.html?float=note:<id>` 进入，不加载外壳。
 * 窗口外观与交互全部来自 FloatingCard，与甘特图共用同一份实现。
 */
export function NotePinWindow({ id }: { id: string }) {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const note = notes.find((item) => item.id === id);

  useFloatingResizePersist(
    () => {
      const current = getSnapshot().find((item) => item.id === id);
      return current ? { collapsed: current.collapsed, bounds: current.bounds } : null;
    },
    (bounds) => setBounds(id, bounds),
  );

  if (!note) {
    return (
      <div className="fc-window">
        <div className="fc__card fc__card--missing">这张便签已被删除</div>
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
    <FloatingCard
      desktop={isDesktop()}
      host="window"
      title={noteTitle(note)}
      meta={`更新于 ${formatUpdated(note.updatedAt)}`}
      opacity={note.opacity}
      collapsed={note.collapsed}
      alwaysOnTop={note.alwaysOnTop}
      geometry={note.bounds}
      minSize={NOTE_MIN}
      maxSize={NOTE_MAX}
      onTogglePin={() => setAlwaysOnTop(note.id, !note.alwaysOnTop)}
      onCycleOpacity={() => cycleOpacity(note.id)}
      onToggleCollapse={() => toggleCollapsed(note.id)}
      onClose={handleClose}
      onStartResize={() => void startFloatingResize('note', note.id)}
    >
      <Textarea
        className="note-window__body"
        value={note.body}
        onChange={(event) => updateBody(note.id, event.target.value)}
        placeholder="写点什么…"
        aria-label="便签内容"
        spellCheck={false}
      />
    </FloatingCard>
  );
}
