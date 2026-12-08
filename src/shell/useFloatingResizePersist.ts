import { useEffect, useRef } from 'react';
import { isDesktop } from '../services/desktop';
import type { FloatingGeometry } from './floatingGeometry';

export interface FloatingWindowSnapshot {
  collapsed: boolean;
  bounds: FloatingGeometry | null;
}

/**
 * 把系统拖拽产生的窗口尺寸写回 store。
 *
 * 折叠态的高度是程序设的，必须跳过，否则展开时会变成「标题栏那么高」。
 * 拖动会连续触发 onResized，攒 250ms 再写一次，避免每帧都广播。
 *
 * 用 ref 持有最新的读取函数和提交函数，这样订阅只建立一次，
 * 不会因为组件重渲染反复退订重订。
 */
export function useFloatingResizePersist(
  read: () => FloatingWindowSnapshot | null,
  commit: (bounds: FloatingGeometry) => void,
): void {
  const readRef = useRef(read);
  const commitRef = useRef(commit);
  readRef.current = read;
  commitRef.current = commit;

  useEffect(() => {
    if (!isDesktop()) return;

    let disposed = false;
    let unlisten: (() => void) | undefined;
    let timer: number | null = null;

    void (async () => {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();

      const stop = await win.onResized(({ payload }) => {
        if (timer !== null) window.clearTimeout(timer);

        timer = window.setTimeout(() => {
          const latest = readRef.current();
          if (!latest || latest.collapsed || !latest.bounds) return;

          const scale = window.devicePixelRatio || 1;
          commitRef.current({
            ...latest.bounds,
            width: Math.round(payload.width / scale),
            height: Math.round(payload.height / scale),
          });
        }, 250);
      });

      if (disposed) stop();
      else unlisten = stop;
    })();

    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
      unlisten?.();
    };
  }, []);
}
