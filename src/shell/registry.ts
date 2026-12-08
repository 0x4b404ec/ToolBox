import type { ComponentType } from 'react';
import { Braces, ChartGantt, Layers, StickyNote, Timer } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * 工具注册表。
 *
 * 一份元数据同时驱动侧栏与路由渲染。
 * 不允许任何一处自己维护工具列表——两份列表一定会不同步，
 * 表现为「侧栏有但点了打不开」这类难查的 bug。
 *
 * 只登记已经能用的工具。没实现的不要占位，
 * 用户点进去看到「待实现」比看不到这个入口更糟。
 */

export type ToolCategory = 'dev' | 'manage' | 'system' | 'life';

export interface ToolProps {
  toolId: string;
  title: string;
}

export type ToolComponent = ComponentType<ToolProps>;

export interface ToolModule {
  id: string;
  title: string;
  category: ToolCategory;
  icon: LucideIcon;
  /** 懒加载入口：点开才拉取，首屏只加载壳 */
  load: () => Promise<{ default: ToolComponent }>;
}

export const CATEGORY_LABEL: Record<ToolCategory, string> = {
  dev: '开发',
  manage: '管理',
  system: '系统',
  life: '生活',
};

export const CATEGORY_ORDER: ToolCategory[] = ['dev', 'manage', 'system', 'life'];

export const TOOLS: ToolModule[] = [
  {
    id: 'json-format',
    title: 'JSON 格式化',
    category: 'dev',
    icon: Braces,
    load: () => import('../tools/json-format/View'),
  },
  {
    id: 'design-system',
    title: '设计系统',
    category: 'dev',
    icon: Layers,
    load: () => import('../pages/Showcase'),
  },
  {
    id: 'gantt',
    title: '甘特图',
    category: 'manage',
    icon: ChartGantt,
    load: () => import('../tools/gantt/View'),
  },
  {
    id: 'notes',
    title: '快捷便签',
    category: 'manage',
    icon: StickyNote,
    load: () => import('../tools/notes/View'),
  },
  {
    id: 'pomodoro',
    title: '番茄钟',
    category: 'life',
    icon: Timer,
    load: () => import('../tools/pomodoro/View'),
  },
];

export function findTool(id: string): ToolModule | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
