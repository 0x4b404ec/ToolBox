import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('#root 缺失：index.html 被改动过');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
