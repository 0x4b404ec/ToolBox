import { AppShell } from './shell/AppShell';
import { NoteFloatLayer } from './tools/notes/NoteFloat';
import { NotePinWindow } from './tools/notes/PinWindow';

/**
 * 两个入口共用这一份 bundle：
 * - `index.html?pin=<id>` → 一张浮在桌面的独立便签窗口
 * - `index.html?new-note=1` → 直接进便签工具并新建一条（桌面右键菜单的落地方式）
 * - 其余 → 主窗口（三态外壳 + 浏览器预览用的浮层）
 */
const params = new URLSearchParams(window.location.search);
const pinId = params.get('pin');
const wantsNewNote = params.has('new-note');

export default function App() {
  if (pinId) return <NotePinWindow id={pinId} />;

  return (
    <>
      <AppShell initialToolId={wantsNewNote ? 'notes' : undefined} />
      <NoteFloatLayer />
    </>
  );
}
