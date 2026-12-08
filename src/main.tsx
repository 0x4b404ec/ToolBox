import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { isDesktop } from './services/desktop';
import './styles/tokens.css';
import './styles/base.css';

// 桌面端窗口透明，body 不能画背景；标记打在 html 上，样式表按它切换
if (isDesktop()) {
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
