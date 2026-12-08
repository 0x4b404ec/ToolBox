import { useEffect, useState, useSyncExternalStore } from 'react';
import { Textarea } from '../../design/primitives';
import { isDesktop } from '../../services/desktop';
import { FloatingCard } from '../../shell/FloatingCard';
import { NOTE_COLOR_OPTIONS } from './colors';
import { formatUpdated, noteTitle } from './format';
import {
  createFloatingNote,
  cycleOpacity,
  getSnapshot,
  setAlwaysOnTop,
  setBounds,
  setColor,
  setFloating,
  subscribe,
  toggleCollapsed,
  updateBody,
  type Note,
} from './store';
import './notes.css';

const NOTE_SIZE = { width: 320, height: 300 };
const NOTE_MIN = { width: 220, height: 160 };
const NOTE_MAX = { width: 620, height: 620 };

/**
 * 浏览器预览下的「浮在桌面」便签。
 *
 * 真实运行时这些是 WebviewWindow，浏览器里没有多窗口可开，
 * 用页面内浮层模拟同一套交互。外壳由 FloatingCard 提供，
 * 与真实窗口用的是同一个组件，所以行为不会漂移。
 */
export function NoteFloatLayer() {
  const notes = useSyncExternalStore(subscribe, getSnapshot);
  const floating = notes.filter((note) => note.floating && note.deletedAt === null);
  const ids = floating.map((note) => note.id);
  const idKey = ids.join('|');
  const [stack, setStack] = useState<string[]>([]);

  // 层级栈：保留已有顺序，把新出现的便签放到最上层。
  // 用 idKey 而不是 ids 做依赖，避免每次渲染生成新数组就 setState。
  useEffect(() => {
    setStack((previous) => {
      const kept = previous.filter((id) => ids.includes(id));
      const added = ids.filter((id) => !kept.includes(id)).reverse();
      return [...kept, ...added];
    });
  }, [idKey]);

  // 桌面端每张便签都有真实窗口，这里再渲染一份就会看到两个便签
  if (isDesktop()) return null;
  if (floating.length === 0) return null;

  const order = stack.length > 0 ? stack : [...ids].reverse();
  const raise = (id: string) => {
    setStack((previous) => [...previous.filter((item) => item !== id), id]);
  };

  return (
    <>
      {floating.map((note, index) => (
        <NoteFloat
          key={note.id}
          note={note}
          index={index}
          zIndex={100 + Math.max(0, order.indexOf(note.id))}
          onActivate={() => raise(note.id)}
        />
      ))}
    </>
  );
}

function NoteFloat({
  note,
  index,
  zIndex,
  onActivate,
}: {
  note: Note;
  index: number;
  zIndex: number;
  onActivate: () => void;
}) {
  const geometry = note.bounds ?? {
    x: 140 + index * 28,
    y: 120 + index * 28,
    width: NOTE_SIZE.width,
    height: NOTE_SIZE.height,
  };

  // 没落过位置的浮窗按 index 排布。新增一张便签会改变所有后续 index，
  // 已有浮窗就会突然跳位并与新便签重叠；首次渲染后把当前位置固定下来。
  useEffect(() => {
    if (note.bounds) return;
    setBounds(note.id, geometry);
    // geometry 只由 bounds 或首次 index 推导，固定一次即可
  }, [note.id, note.bounds]);

  const handleCreateNew = () => {
    createFloatingNote(geometry, { alwaysOnTop: note.alwaysOnTop, color: note.color });
  };

  return (
    <FloatingCard
      desktop={false}
      host="fixed"
      title={noteTitle(note)}
      meta={`更新于 ${formatUpdated(note.updatedAt)}`}
      opacity={note.opacity}
      collapsed={note.collapsed}
      alwaysOnTop={note.alwaysOnTop}
      defaultSize={NOTE_SIZE}
      minSize={NOTE_MIN}
      maxSize={NOTE_MAX}
      geometry={geometry}
      zIndex={zIndex}
      onActivate={onActivate}
      onTogglePin={() => setAlwaysOnTop(note.id, !note.alwaysOnTop)}
      onCycleOpacity={() => cycleOpacity(note.id)}
      onToggleCollapse={() => toggleCollapsed(note.id)}
      onClose={() => setFloating(note.id, false)}
      onCreateNew={handleCreateNew}
      createNewLabel="新建便签"
      headerColor={note.color}
      colorOptions={NOTE_COLOR_OPTIONS}
      onColorChange={(color) => setColor(note.id, color)}
      onCommitGeometry={(next) => setBounds(note.id, next)}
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
