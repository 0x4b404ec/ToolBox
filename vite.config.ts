import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// 端口固定 + strictPort：Tauri 的 devUrl 写死 1420，端口漂移会让 npm run tauri dev 连不上。
// clearScreen: false 保留 Rust 编译输出，否则日志被清掉。
// build.target 跟随 Windows WebView2 的下限（Chromium 105），不要用默认的 esnext。
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // shadcn 生成的组件用 @/ 前缀导入
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: 'chrome105',
    minify: 'esbuild',
    sourcemap: false,
  },
});
