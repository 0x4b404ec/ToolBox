import { Minus, Sparkles, X } from 'lucide-react';
import { Suspense, lazy, useEffect, useState, type CSSProperties, type LazyExoticComponent } from 'react';
import { isDesktop } from '../services/desktop';
import { HOTKEY, getActiveHotkey } from '../services/hotkey';
import { readJson, writeJson } from '../services/storage';
import { WINDOW_GEOMETRY, applyWindowMode, hideToTray, type WindowMode } from '../services/windowControl';
import { SettingsView } from '../tools/settings/SettingsView';
import { Sidebar } from './Sidebar';
import { findTool, TOOLS, type ToolComponent, type ToolModule } from './registry';
import './shell.css';

const LAST_TOOL_KEY = 'last-tool';

/**
 * 懒加载组件缓存。
 * React.lazy 每次调用都会生成新的组件类型，如果放在 render 里直接调用，
 * 每次重渲染都会卸载重挂载工具视图——输入框内容会被清空。必须按 id 缓存。
 */
const lazyCache = new Map<string, LazyExoticComponent<ToolComponent>>();

function toolComponent(tool: ToolModule): LazyExoticComponent<ToolComponent> {
  const cached = lazyCache.get(tool.id);
  if (cached) return cached;

  const created = lazy(tool.load);
  lazyCache.set(tool.id, created);
  return created;
}

function TitleBar({ desktop }: { desktop: boolean }) {
  return (
    <header className="titlebar" data-tauri-drag-region="deep">
      <div className="titlebar__brand">
        <span className="titlebar__mark">
          <Sparkles size={12} />
        </span>
        <span>ToolBox</span>
        {!desktop ? <span className="titlebar__badge">浏览器预览</span> : null}
      </div>

      <div className="titlebar__actions">
        <button
          type="button"
          className="win-btn"
          aria-label="最小化到托盘"
          title="最小化到托盘"
          onClick={() => void hideToTray()}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="win-btn win-btn--close"
          aria-label="关闭到托盘"
          title="关闭到托盘"
          onClick={() => void hideToTray()}
        >
          <X size={14} />
        </button>
      </div>
    </header>
  );
}

export interface AppShellProps {
  /** 启动时直接进入某个工具，供外部唤起使用（例如桌面右键「新建便签」） */
  initialToolId?: string;
}

/**
 * 外壳：单窗口 + 侧栏切换工具。
 *
 * 启动即进工具页，没有独立的搜索面板；全局热键只负责显示与聚焦这个窗口。
 * Esc 隐藏到托盘，与关闭按钮一致。
 */
export function AppShell({ initialToolId }: AppShellProps) {
  const [mode, setMode] = useState<WindowMode>('tool');
  const [activeToolId, setActiveToolId] = useState<string | null>(() => {
    if (initialToolId) return initialToolId;
    const remembered = readJson<string | null>(LAST_TOOL_KEY, null);
    return remembered && findTool(remembered) ? remembered : (TOOLS[0]?.id ?? null);
  });
  const [hotkey, setHotkey] = useState(HOTKEY);

  const desktop = isDesktop();
  const activeTool = activeToolId ? findTool(activeToolId) : undefined;

  useEffect(() => {
    void applyWindowMode(mode);
  }, [mode]);

  // Rust 侧按候选链注册，实际生效的键可能不是 Alt+R（被占用时会顺延）
  useEffect(() => {
    let disposed = false;

    void getActiveHotkey().then((value) => {
      if (!disposed) setHotkey(value);
    });

    return () => {
      disposed = true;
    };
  }, []);

  // 托盘右键「设置」：Rust 侧 emit，前端切到设置页
  useEffect(() => {
    if (!isDesktop()) return;

    let unlisten: (() => void) | undefined;
    let disposed = false;

    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      const stop = await listen('tray:open-settings', () => setMode('settings'));
      if (disposed) stop();
      else unlisten = stop;
    })();

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  // Esc 隐藏到托盘。设置页里先退回工具页，避免一键把界面藏掉。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (mode === 'settings') {
        setMode('tool');
        return;
      }
      void hideToTray();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  const openTool = (id: string) => {
    setActiveToolId(id);
    setMode('tool');
    writeJson(LAST_TOOL_KEY, id);
  };

  const stage = WINDOW_GEOMETRY[mode];
  const stageStyle = {
    '--stage-w': `${stage.width}px`,
    '--stage-h': `${stage.height}px`,
  } as CSSProperties;

  const ToolView = activeTool ? toolComponent(activeTool) : null;

  return (
    <div className="app" data-mode={mode}>
      {/* 浏览器预览时用暗背景模拟桌面 */}
      {desktop ? null : <div className="app__backdrop" aria-hidden />}

      <div className="app__stage" style={stageStyle}>
        <div className="frame">
          <div className="frame__surface">
            <div className="shell">
              <TitleBar desktop={desktop} />
              <div className="shell__body">
                <Sidebar
                  mode={mode}
                  activeToolId={activeToolId}
                  hotkey={hotkey}
                  onOpenTool={openTool}
                  onOpenSettings={() => setMode('settings')}
                />

                <main className="shell__content">
                  {mode === 'settings' ? (
                    <SettingsView hotkey={hotkey} desktop={desktop} onOpenTool={openTool} />
                  ) : ToolView && activeTool ? (
                    <Suspense fallback={<div className="shell__loading">正在加载…</div>}>
                      <ToolView toolId={activeTool.id} title={activeTool.title} />
                    </Suspense>
                  ) : (
                    <div className="shell__loading">没有选中的工具</div>
                  )}
                </main>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
