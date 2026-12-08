import { AppShell } from './shell/AppShell';
import { NoteFloatLayer } from './tools/notes/NoteFloat';
import { NotePinWindow } from './tools/notes/PinWindow';

/**
 * 两个入口共用这一份 bundle：
 * - `index.html?pin=<id>` → 一张浮在桌面的独立便签窗口
 * - 其余 → 主窗口（三态外壳 + 浏览器预览用的浮层）
 */
const pinId = new URLSearchParams(window.location.search).get('pin');

export default function App() {
  if (pinId) return <NotePinWindow id={pinId} />;

  return (
    <>
      <AppShell />
      <NoteFloatLayer />
    </>
  );
}
