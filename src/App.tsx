import { AppShell } from './shell/AppShell';
import { GanttFloatLayer } from './tools/gantt/GanttFloat';
import { GanttPinWindow } from './tools/gantt/GanttPinWindow';
import { NoteFloatLayer } from './tools/notes/NoteFloat';
import { NotePinWindow } from './tools/notes/PinWindow';

/**
 * 同一份 bundle 承载两种入口：
 * - `index.html?float=note:<id>` / `index.html?float=gantt:board` → 独立浮窗，不加载外壳
 * - `index.html?new-note=1` → 直接进便签工具并新建一条（桌面右键菜单的落地方式）
 * - 其余 → 主窗口（三态外壳 + 浏览器预览用的浮层）
 */
const params = new URLSearchParams(window.location.search);
const [floatKind, floatId] = (params.get('float') ?? '').split(':');
const wantsNewNote = params.has('new-note');

export default function App() {
  if (floatKind === 'note' && floatId) return <NotePinWindow id={floatId} />;
  if (floatKind === 'gantt') return <GanttPinWindow />;

  return (
    <>
      <AppShell initialToolId={wantsNewNote ? 'notes' : undefined} />
      <NoteFloatLayer />
      <GanttFloatLayer />
    </>
  );
}
