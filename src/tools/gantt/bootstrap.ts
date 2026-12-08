import { isDesktop } from '../../services/desktop';
import { restoreFloatingWindows, setFloating } from './store';

const params = new URLSearchParams(window.location.search);
const isFloatWindow = params.has('float');
/** 桌面右键「打开甘特图」启动时带 --gantt，Rust 侧应把它转成 ?open=gantt */
const wantsGantt = params.get('open') === 'gantt';

if (wantsGantt) {
  // 直接把甘特图浮窗拉起来。主窗口要不要一起隐藏，等托盘做完再定——
  // 现在没有托盘，隐藏主窗口会让程序「消失」且无处唤回。
  setFloating(true);
} else if (isDesktop() && !isFloatWindow) {
  // 正常启动：恢复上次浮在桌面的甘特图
  restoreFloatingWindows();
}
