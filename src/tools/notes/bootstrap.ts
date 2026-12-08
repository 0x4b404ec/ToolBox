import { isDesktop } from '../../services/desktop';
import { restoreFloatingWindows } from './store';

/**
 * 启动自恢复：上次浮在桌面的便签要重新拉起来。
 *
 * 只在主窗口里跑。便签窗口（?pin=）自己不能做这件事，
 * 否则每开一个便签，它就会把其他所有便签再开一遍。
 */
const isFloatWindow = new URLSearchParams(window.location.search).has('float');

if (isDesktop() && !isFloatWindow) {
  restoreFloatingWindows();
}
