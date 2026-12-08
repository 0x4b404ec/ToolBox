import { isDesktop } from '../../services/desktop';
import { restoreFloatingWindows } from './store';

/**
 * 启动自恢复：上次浮在桌面上的甘特图要重新拉起来。
 * 只在主窗口里跑，浮窗自身不能做这件事，否则会自己再开一遍。
 */
const isFloatWindow = new URLSearchParams(window.location.search).has('float');

if (isDesktop() && !isFloatWindow) {
  restoreFloatingWindows();
}
