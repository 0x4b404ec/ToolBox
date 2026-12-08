import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Input } from '../design/primitives';
import { CATEGORY_LABEL, searchTools } from './registry';

export interface LauncherProps {
  /** 最近打开过的工具 id，用于空查询时置顶 */
  recent: string[];
  onOpenTool: (id: string) => void;
}

/**
 * 唤出面板，同时承担命令面板职责。
 *
 * 扇出方向只有一个：查询由 registry 统一完成，本组件只管键盘与渲染。
 * 键盘模型固定为 ↑↓ 选择 / ⏎ 打开 / Esc 收起，不要再加 Ctrl+N 之类的别名，
 * 快捷键越多越记不住，最终等于没有。
 */
export function Launcher({ recent, onOpenTool }: LauncherProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => searchTools(query, recent), [query, recent]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // 查询变化后选中项归零，否则会出现「搜完只剩 1 条但选中项还停在第 3 条」的空选中
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const item = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      const picked = results[activeIndex];
      if (picked) onOpenTool(picked.id);
    }
  };

  return (
    <div className="launcher">
      {/* 无边框窗口需要可拖动区域，否则用户无法移动这个小面板 */}
      <div className="launcher__drag" data-tauri-drag-region />

      <Input
        ref={inputRef}
        className="launcher__search"
        placeholder="搜索工具、命令…"
        aria-label="搜索工具"
        leading={<Search size={18} aria-hidden />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
      />

      <p className="launcher__hint">↑↓ 选择 · ⏎ 打开 · Esc 收起</p>

      {results.length > 0 ? (
        <ul className="launcher__list" role="listbox" aria-label="工具列表" ref={listRef}>
          {results.map((tool, index) => (
            <li
              key={tool.id}
              role="option"
              aria-selected={index === activeIndex}
              className="launcher__item"
              onMouseMove={() => setActiveIndex(index)}
              onClick={() => onOpenTool(tool.id)}
            >
              <span className="launcher__icon">
                <tool.icon size={17} aria-hidden />
              </span>
              <span className="launcher__text">
                <strong>{tool.title}</strong>
                <small>
                  {CATEGORY_LABEL[tool.category]}
                  {tool.status === 'wip' ? ' · 待实现' : ''}
                </small>
              </span>
              {tool.status === 'wip' ? <span className="launcher__tag">草稿</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="launcher__empty">没有匹配的工具，试试「json」或「截图」</div>
      )}
    </div>
  );
}
