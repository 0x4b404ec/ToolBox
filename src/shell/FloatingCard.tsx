import { Check, ChevronDown, ChevronUp, Palette, Pin, Plus, RotateCcw, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { headerToneFor } from './colorTone';
import { FLOATING_COLLAPSED_HEIGHT, FLOATING_HEADER_HEIGHT, type FloatingGeometry } from './floatingGeometry';
import './floating-card.css';

/**
 * 浮在桌面上的卡片外壳：标题栏 + 图钉 + 透明度 + 折叠 + 关闭 + 右下角缩放。
 *
 * 便签与甘特图共用这一份，保证「窗口功能一样」不是靠两份代码碰巧同步。
 * 两种宿主：
 * - desktop=true：真实无边框窗口，拖动交给 data-tauri-drag-region，缩放交给系统
 * - desktop=false：浏览器里用指针事件模拟同样的一套交互
 */

export interface HeaderColorOption {
  value: string;
  label: string;
}

export interface FloatingHeaderAction {
  icon: ReactNode;
  label: string;
  /** 显示在图标右上角的小数字，例如归档数量 */
  badge?: number;
  onClick: () => void;
}

export interface FloatingCardProps {
  desktop: boolean;
  /** window：铺满宿主窗口（便签窗口 / 甘特图窗口）；fixed：按几何定位（浏览器模拟） */
  host: 'window' | 'fixed';
  title: string;
  /** 追加到标题的悬停提示，例如更新时间 */
  meta?: string;
  opacity: number;
  collapsed: boolean;
  alwaysOnTop: boolean;
  minSize?: { width: number; height: number };
  maxSize?: { width: number; height: number };
  defaultSize?: { width: number; height: number };
  /** 浏览器模拟用的初始几何，通常来自 store 里的 bounds */
  geometry?: FloatingGeometry | null;
  /** 浏览器浮层的堆叠顺序；真实窗口由系统焦点决定，不需要这个值 */
  zIndex?: number;
  /** 指针按下时触发：浏览器用于置顶，桌面用于兜底聚焦 */
  onActivate?: () => void;
  /** 标题栏里的自定义操作，例如甘特图的人员 / 归档 / 新建任务 */
  headerActions?: readonly FloatingHeaderAction[];
  onTogglePin: () => void;
  onCycleOpacity: () => void;
  onToggleCollapse: () => void;
  onClose: () => void;
  /** 提供时在标题栏最左侧显示加号；只有便签用，甘特图不传 */
  onCreateNew?: () => void;
  /** 加号的无障碍标签，例如「新建便签」 */
  createNewLabel?: string;
  /** 标题栏背景色；null 为默认表面色。只在提供 onColorChange 时生效 */
  headerColor?: string | null;
  /** 预设颜色；由调用方给，外壳不关心具体色板 */
  colorOptions?: readonly HeaderColorOption[];
  /** 提供时显示调色板按钮；null 表示恢复默认 */
  onColorChange?: (color: string | null) => void;
  /** 浏览器模拟：拖动或缩放结束时回写几何 */
  onCommitGeometry?: (next: FloatingGeometry) => void;
  /** 桌面端：请求系统开始缩放 */
  onStartResize?: () => void;
  children: ReactNode;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function FloatingCard({
  desktop,
  host,
  title,
  meta,
  opacity,
  collapsed,
  alwaysOnTop,
  minSize = { width: 220, height: 160 },
  maxSize = { width: 900, height: 800 },
  defaultSize = { width: 320, height: 300 },
  geometry,
  zIndex,
  onActivate,
  headerActions,
  onTogglePin,
  onCycleOpacity,
  onToggleCollapse,
  onClose,
  onCreateNew,
  createNewLabel = '新建',
  headerColor,
  colorOptions,
  onColorChange,
  onCommitGeometry,
  onStartResize,
  children,
}: FloatingCardProps) {
  const [position, setPosition] = useState(() => ({ x: geometry?.x ?? 140, y: geometry?.y ?? 120 }));
  const [size, setSize] = useState(() => ({
    width: geometry?.width ?? defaultSize.width,
    height: geometry?.height ?? defaultSize.height,
  }));

  // pointerup 与最后一个 pointermove 常在同一帧，闭包里读到的还是旧 state，
  // 用 ref 同步保存最新值，落盘才不会丢位移和尺寸
  const positionRef = useRef(position);
  const sizeRef = useRef(size);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; originW: number; originH: number } | null>(null);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);

  // 折叠后窗口只有标题栏高，颜色条会被裁掉；从别的窗口同步到折叠态时直接收起
  useEffect(() => {
    if (collapsed) setColorPickerOpen(false);
  }, [collapsed]);

  // Esc 关闭颜色条。监听 window 而不是标题栏：点色块后焦点不一定在头部，
  // 只挂 onKeyDown 会出现「按 Esc 没反应」。
  useEffect(() => {
    if (!colorPickerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setColorPickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [colorPickerOpen]);

  // 外部几何变了（另一个窗口改了尺寸/位置）时同步回来
  useEffect(() => {
    if (host !== 'fixed' || !geometry) return;
    if (dragRef.current || resizeRef.current) return;

    const nextPosition = { x: geometry.x, y: geometry.y };
    const nextSize = { width: geometry.width, height: geometry.height };

    positionRef.current = nextPosition;
    sizeRef.current = nextSize;
    setPosition(nextPosition);
    setSize(nextSize);
  }, [geometry, host]);

  const commitGeometry = () => {
    onCommitGeometry?.({
      x: positionRef.current.x,
      y: positionRef.current.y,
      width: sizeRef.current.width,
      height: sizeRef.current.height,
    });
  };

  const handleDragDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (desktop) return;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 指针已失效时忽略：没有捕获也能靠事件冒泡继续拖
    }

    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: positionRef.current.x,
      originY: positionRef.current.y,
    };
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (desktop) return;

    const state = dragRef.current;
    if (!state) return;

    // 兜底：捕获失败时 pointerup 可能落在元素外收不到，鼠标再划过标题栏
    // 就会带着旧原点继续拖。没按键就当作拖动结束。
    if (event.buttons === 0) {
      dragRef.current = null;
      return;
    }

    const next = {
      x: clamp(state.originX + (event.clientX - state.startX), 0, Math.max(0, window.innerWidth - 80)),
      y: clamp(state.originY + (event.clientY - state.startY), 0, Math.max(0, window.innerHeight - 60)),
    };

    positionRef.current = next;
    setPosition(next);
  };

  const handleDragUp = () => {
    if (desktop || !dragRef.current) return;
    dragRef.current = null;
    commitGeometry();
  };

  const handleResizeDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (desktop) return;
    event.stopPropagation();

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 同上
    }

    resizeRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originW: sizeRef.current.width,
      originH: sizeRef.current.height,
    };
  };

  const handleResizeMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (desktop) return;

    const state = resizeRef.current;
    if (!state) return;

    if (event.buttons === 0) {
      resizeRef.current = null;
      return;
    }

    const next = {
      width: clamp(state.originW + (event.clientX - state.startX), minSize.width, maxSize.width),
      height: clamp(state.originH + (event.clientY - state.startY), minSize.height, maxSize.height),
    };

    sizeRef.current = next;
    setSize(next);
  };

  const handleResizeUp = () => {
    if (desktop || !resizeRef.current) return;
    resizeRef.current = null;
    commitGeometry();
  };

  const outerStyle =
    host === 'fixed'
      ? {
          left: position.x,
          top: position.y,
          width: size.width,
          height: collapsed ? FLOATING_COLLAPSED_HEIGHT : size.height,
          zIndex,
        }
      : undefined;

  const cardStyle: CSSProperties = {
    opacity,
    height: host === 'window' && collapsed ? FLOATING_HEADER_HEIGHT : undefined,
  };

  const tone = headerToneFor(headerColor);
  const headerStyle =
    headerColor && tone
      ? ({
          '--fc-head-bg': headerColor,
          '--fc-head-fg': tone.foreground,
          '--fc-head-hover': tone.hover,
          '--fc-head-active': tone.active,
          '--fc-head-line': tone.line,
        } as CSSProperties)
      : undefined;

  const colorPickerAvailable = Boolean(onColorChange && colorOptions && colorOptions.length > 0);

  return (
    <div
      className={host === 'window' ? 'fc-window' : 'fc-float'}
      style={outerStyle}
      onPointerDownCapture={onActivate}
    >
      <div className="fc__card" style={cardStyle}>
        <header
          className="fc__head"
          data-picking={colorPickerOpen ? '' : undefined}
          style={headerStyle}
          data-tauri-drag-region={desktop ? 'deep' : undefined}
          onPointerDown={handleDragDown}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragUp}
          onPointerCancel={handleDragUp}
        >
          {colorPickerOpen && colorPickerAvailable ? (
            <>
              <div className="fc__colors" role="group" aria-label="便签颜色">
                {colorOptions?.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="fc__swatch"
                    style={{ background: option.value }}
                    aria-label={option.label}
                    title={option.label}
                    aria-pressed={headerColor?.toLowerCase() === option.value.toLowerCase()}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => {
                      onColorChange?.(option.value);
                      setColorPickerOpen(false);
                    }}
                  />
                ))}

                <button
                  type="button"
                  className="fc__btn"
                  aria-label="恢复默认颜色"
                  title="恢复默认颜色"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    onColorChange?.(null);
                    setColorPickerOpen(false);
                  }}
                >
                  <RotateCcw size={12} />
                </button>
              </div>

              <button
                type="button"
                className="fc__btn"
                aria-label="完成颜色选择"
                title="完成颜色选择"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setColorPickerOpen(false)}
              >
                <Check size={13} />
              </button>
            </>
          ) : (
            <>
              {onCreateNew ? (
                <button
                  type="button"
                  className="fc__btn"
                  aria-label={createNewLabel}
                  title={createNewLabel}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={onCreateNew}
                >
                  <Plus size={13} />
                </button>
              ) : null}

              <button
                type="button"
                className="fc__btn"
                data-on={alwaysOnTop || undefined}
                aria-pressed={alwaysOnTop}
                aria-label={alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
                title={alwaysOnTop ? '取消置顶' : '置顶于所有窗口'}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onTogglePin}
              >
                <Pin size={13} />
              </button>

              <span
                className="fc__title"
                title={meta ? `${title} · ${meta}` : title}
              >
                {title}
              </span>

              {headerActions?.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="fc__btn fc__btn--action"
                  aria-label={action.label}
                  title={action.label}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={action.onClick}
                >
                  {action.icon}
                  {action.badge ? <span className="fc__badge">{action.badge}</span> : null}
                </button>
              ))}

              {colorPickerAvailable && !collapsed ? (
                <button
                  type="button"
                  className="fc__btn fc__hover-only"
                  data-on={headerColor ? '' : undefined}
                  aria-label="便签颜色"
                  title="便签颜色"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => setColorPickerOpen(true)}
                >
                  <Palette size={13} />
                </button>
              ) : null}

              <button
                type="button"
                className="fc__btn fc__btn--text fc__hover-only"
                aria-label={`透明度 ${Math.round(opacity * 100)}%，点击切换`}
                title={`透明度 ${Math.round(opacity * 100)}%，点击切换`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onCycleOpacity}
              >
                {Math.round(opacity * 100)}%
              </button>

              <button
                type="button"
                className="fc__btn"
                aria-label={collapsed ? '展开' : '收起'}
                title={collapsed ? '展开' : '收起'}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onToggleCollapse}
              >
                {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>

              <button
                type="button"
                className="fc__btn"
                aria-label="收回"
                title="收回"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onClose}
              >
                <X size={13} />
              </button>
            </>
          )}
        </header>

        {collapsed ? null : <div className="fc__body">{children}</div>}

        {collapsed ? null : (
          <div
            className="fc__resize"
            aria-hidden
            onPointerDown={desktop ? () => onStartResize?.() : handleResizeDown}
            onPointerMove={desktop ? undefined : handleResizeMove}
            onPointerUp={desktop ? undefined : handleResizeUp}
            onPointerCancel={desktop ? undefined : handleResizeUp}
          />
        )}
      </div>
    </div>
  );
}
