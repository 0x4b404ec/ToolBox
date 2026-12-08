import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** 取不到 git 信息时（例如在 CI 的浅克隆或打包环境里）用占位值，不让构建失败 */
function gitOutput(command: string, fallback: string): string {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || fallback;
  } catch {
    return fallback;
  }
}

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
  // 把版本与提交号编译进前端，运行时用来和 GitHub 上的最新提交做比较
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GIT_COMMIT__: JSON.stringify(gitOutput('git rev-parse --short HEAD', 'unknown')),
    __GIT_DATE__: JSON.stringify(gitOutput('git log -1 --format=%cI', '')),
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
