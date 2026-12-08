import { AppShell } from './shell/AppShell';
import { GanttFloatLayer } from './tools/gantt/GanttFloat';
import { GanttPinWindow } from './tools/gantt/GanttPinWindow';
import { NoteFloatLayer } from './tools/notes/NoteFloat';
import { NotePinWindow } from './tools/notes/PinWindow';

/**
 * 同一份 bundle 承载多种入口：
 * - `index.html?float=note:<id>` / `index.html?float=gantt:board` → 独立浮窗，不加载外壳
 * - `index.html?new-note=1` → 直接进便签工具并新建一条（桌面右键菜单的落地方式）
 * - `index.html?open=gantt` → 启动即停在甘特图（右键「打开甘特图」）
 * - 其余 → 主窗口（浏览器预览用的浮层仍会挂上）
 */
const params = new URLSearchParams(window.location.search);
const [floatKind, floatId] = (params.get('float') ?? '').split(':');
const wantsNewNote = params.has('new-note');
const wantsGantt = params.get('open') === 'gantt';

export default function App() {
  if (floatKind === 'note' && floatId) return <NotePinWindow id={floatId} />;
  if (floatKind === 'gantt') return <GanttPinWindow />;

  const initialToolId = wantsNewNote ? 'notes' : wantsGantt ? 'gantt' : undefined;

  return (
    <>
      <AppShell initialToolId={initialToolId} />
      <NoteFloatLayer />
      <GanttFloatLayer />
    </>
  );
}
