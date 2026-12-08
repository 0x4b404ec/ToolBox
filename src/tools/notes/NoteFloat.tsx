import { Pin, X } from 'lucide-react';
import { useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { Textarea } from '../../design/primitives';
import { formatUpdated } from './format';
import {
  cycleOpacity,
  getSnapshot,
  setAlwaysOnTop,
  setBounds,
  setFloating,
  subscribe,
  updateBody,
  type Note,
} from './store';
import './notes.css';

const WIDTH = 320;
const HEIGHT = 300;

/**
 * 浏览器预览下的「浮在桌面」便签。
 *
 * 真实运行时这些是 WebviewWindow，浏览器里没有多窗口可开，
 * 用页面内浮层模拟同一套交互（拖动、置顶标记、编辑、收回），
 * 这样 UI 与交互先在浏览器里定稿，接真实窗口时只换创建方式。
 */
export function NoteFloatLayer() {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const floating = notes.filter((note) => note.floating);
  if (floating.length === 0) return null;

  return (
    <>
      {floating.map((note, index) => (
        <NoteFloat key={note.id} note={note} index={index} />
      ))}
    </>
  );
}

function NoteFloat({ note, index }: { note: Note; index: number }) {
  const [position, setPosition] = useState(() => ({
    x: note.bounds?.x ?? 140 + index * 28,
    y: note.bounds?.y ?? 120 + index * 28,
  }));

  // pointerup 与最后一个 pointermove 可能在同一帧，此时 state 还没更新完，
  // 闭包里读到的是旧位置。用 ref 同步保存最新值，落盘才不会丢位移。
  const positionRef = useRef(position);

  const drag = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    // 指针已失效时 setPointerCapture 会抛错（自动化、触屏取消），不能让它中断拖动
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 忽略：没有指针捕获时仍然可以靠事件冒泡拖动
    }

    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: position.x,
      originY: position.y,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state) return;

    // 兜底：指针捕获失败时 pointerup 可能落在元素外收不到，
    // 之后鼠标再划过标题栏就会带着旧原点继续拖。这里按「没按键」直接结束。
    if (event.buttons === 0) {
      drag.current = null;
      return;
    }

    // 留出 80/60 的余量，避免拖到视口外就再也抓不到
    const maxX = Math.max(0, window.innerWidth - 80);
    const maxY = Math.max(0, window.innerHeight - 60);

    const next = {
      x: Math.min(maxX, Math.max(0, state.originX + (event.clientX - state.startX))),
      y: Math.min(maxY, Math.max(0, state.originY + (event.clientY - state.startY))),
    };

    positionRef.current = next;
    setPosition(next);
  };

  const handlePointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setBounds(note.id, { ...positionRef.current, width: WIDTH, height: HEIGHT });
  };

  return (
    <div className="note-float" style={{ left: position.x, top: position.y, width: WIDTH, height: HEIGHT }}>
      <div className="note-window__card" style={{ opacity: note.opacity }}>
        <header
          className="note-window__head note-window__head--draggable"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <button
            type="button"
            className="note-window__btn"
            data-on={note.alwaysOnTop || undefined}
            aria-pressed={note.alwaysOnTop}
            aria-label={note.alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
            title={note.alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setAlwaysOnTop(note.id, !note.alwaysOnTop)}
          >
            <Pin size={13} />
          </button>

          <span className="note-window__time">{formatUpdated(note.updatedAt)}</span>
          <span className="note-window__drag" />

          <button
            type="button"
            className="note-window__btn note-window__btn--text"
            aria-label={`透明度 ${Math.round(note.opacity * 100)}%，点击切换`}
            title={`透明度 ${Math.round(note.opacity * 100)}%，点击切换`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => cycleOpacity(note.id)}
          >
            {Math.round(note.opacity * 100)}%
          </button>

          <button
            type="button"
            className="note-window__btn"
            aria-label="收回便签"
            title="收回便签"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setFloating(note.id, false)}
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
