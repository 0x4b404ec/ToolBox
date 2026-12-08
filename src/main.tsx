import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { isDesktop } from './services/desktop';
import { bootstrapAccent } from './services/theme';
// 副作用导入：拉起上次浮在桌面的便签与甘特图窗口（仅桌面端、仅主窗口）
import './tools/notes/bootstrap';
import './tools/gantt/bootstrap';
import './styles/app.css';
import './styles/tokens.css';
import './styles/base.css';

// 首帧前打上主题色，避免先闪一下默认绿再跳成用户选的颜色
bootstrapAccent();

if (isDesktop()) {
  // 桌面端窗口透明，body 不能画背景；标记打在 html 上，样式表按它切换
  document.documentElement.dataset.shell = 'desktop';
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('#root 缺失：index.html 被改动过');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
