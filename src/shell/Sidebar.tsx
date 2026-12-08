import { Command, Settings } from 'lucide-react';
import { HOTKEY } from '../services/hotkey';
import type { WindowMode } from '../services/windowControl';
import { CATEGORY_LABEL, CATEGORY_ORDER, TOOLS } from './registry';

export interface SidebarProps {
  mode: WindowMode;
  activeToolId: string | null;
  onOpenTool: (id: string) => void;
  onOpenLauncher: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({ mode, activeToolId, onOpenTool, onOpenLauncher, onOpenSettings }: SidebarProps) {
  return (
    <nav className="sidebar" aria-label="工具导航">
      <div className="sidebar__scroll">
        {CATEGORY_ORDER.map((category) => (
          <div className="sidebar__group" key={category}>
            <p className="sidebar__label">{CATEGORY_LABEL[category]}</p>
            {TOOLS.filter((tool) => tool.category === category).map((tool) => (
              <button
                key={tool.id}
                type="button"
                className="sidebar__item"
                aria-current={mode === 'tool' && activeToolId === tool.id ? 'page' : undefined}
                onClick={() => onOpenTool(tool.id)}
              >
                <tool.icon size={16} aria-hidden />
                <span className="sidebar__name">{tool.title}</span>
                {tool.status === 'wip' ? <span className="sidebar__dot" title="待实现" /> : null}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="sidebar__foot">
        <button type="button" className="sidebar__item" onClick={onOpenLauncher}>
          <Command size={16} aria-hidden />
          <span className="sidebar__name">搜索</span>
          <kbd className="sidebar__kbd">{HOTKEY}</kbd>
        </button>
        <button
          type="button"
          className="sidebar__item"
          aria-current={mode === 'settings' ? 'page' : undefined}
          onClick={onOpenSettings}
        >
          <Settings size={16} aria-hidden />
          <span className="sidebar__name">设置</span>
        </button>
      </div>
    </nav>
  );
}
