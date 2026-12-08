import { Command, Settings } from 'lucide-react';
import type { WindowMode } from '../services/windowControl';
import { CATEGORY_LABEL, CATEGORY_ORDER, TOOLS } from './registry';

export interface SidebarProps {
  mode: WindowMode;
  activeToolId: string | null;
  /** 实际生效的全局快捷键，由 Rust 侧注册结果决定 */
  hotkey: string;
  onOpenTool: (id: string) => void;
  onOpenLauncher: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  mode,
  activeToolId,
  hotkey,
  onOpenTool,
  onOpenLauncher,
  onOpenSettings,
}: SidebarProps) {
  // 只渲染有工具的分类：没有实现的分类不该留一个空标题
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    tools: TOOLS.filter((tool) => tool.category === category),
  })).filter((group) => group.tools.length > 0);

  return (
    <nav className="sidebar" aria-label="工具导航">
      <div className="sidebar__scroll">
        {groups.map((group) => (
          <div className="sidebar__group" key={group.category}>
            <p className="sidebar__label">{CATEGORY_LABEL[group.category]}</p>
            {group.tools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className="sidebar__item"
                aria-current={mode === 'tool' && activeToolId === tool.id ? 'page' : undefined}
                onClick={() => onOpenTool(tool.id)}
              >
                <tool.icon size={16} aria-hidden />
                <span className="sidebar__name">{tool.title}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="sidebar__foot">
        <button type="button" className="sidebar__item" onClick={onOpenLauncher}>
          <Command size={16} aria-hidden />
          <span className="sidebar__name">搜索</span>
          <kbd className="sidebar__kbd">{hotkey}</kbd>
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
