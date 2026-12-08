import { AppShell } from './shell/AppShell';
import { GanttFloatLayer } from './tools/gantt/GanttFloat';
import { GanttPinWindow } from './tools/gantt/GanttPinWindow';
import { NoteFloatLayer } from './tools/notes/NoteFloat';
import { NotePinWindow } from './tools/notes/PinWindow';

/**
 * 同一份 bundle 承载多种入口：
 * - `index.html?float=note:<id>` / `index.html?float=gantt:board` → 独立浮窗，不加载外壳
 * - 其余 → 主窗口（浏览器预览用的浮层仍会挂上）
 */
const params = new URLSearchParams(window.location.search);
const [floatKind, floatId] = (params.get('float') ?? '').split(':');

export default function App() {
  if (floatKind === 'note' && floatId) return <NotePinWindow id={floatId} />;
  if (floatKind === 'gantt') return <GanttPinWindow />;

  return (
    <>
      <AppShell />
      <NoteFloatLayer />
      <GanttFloatLayer />
    </>
  );
}
