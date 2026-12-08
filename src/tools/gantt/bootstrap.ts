import { isDesktop } from '../../services/desktop';
import { restoreFloatingWindows } from './store';

const params = new URLSearchParams(window.location.search);
const isFloatWindow = params.has('float');

if (isDesktop() && !isFloatWindow) {
  // 正常启动：恢复上次浮在桌面的甘特图
  restoreFloatingWindows();
}
