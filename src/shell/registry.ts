import type { ComponentType } from 'react';
import { Braces, ChartGantt, Layers, StickyNote, Timer } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * 工具注册表。
 *
 * 一份元数据同时驱动三处：侧栏、命令面板、路由渲染。
 * 不允许任何一处自己维护工具列表——三份列表一定会不同步，
 * 表现为「搜索能搜到但侧栏没有」这类难查的 bug。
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
  /** 匹配用关键词：别名、英文名、缩写。中文输入法拼音暂未支持，M3 再接 */
  keywords: string[];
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
    keywords: ['json', 'format', '格式化', '校验', '压缩'],
    icon: Braces,
    load: () => import('../tools/json-format/View'),
  },
  {
    id: 'design-system',
    title: '设计系统',
    category: 'dev',
    keywords: ['design', 'ui', 'style', '规范', '组件', '令牌'],
    icon: Layers,
    load: () => import('../pages/Showcase'),
  },
  {
    id: 'gantt',
    title: '甘特图',
    category: 'manage',
    keywords: ['gantt', '甘特图', '排期', '计划', '进度', 'timeline', '任务', '人员'],
    icon: ChartGantt,
    load: () => import('../tools/gantt/View'),
  },
  {
    id: 'notes',
    title: '快捷便签',
    category: 'manage',
    keywords: ['note', '便签', '记事', '备忘', 'todo'],
    icon: StickyNote,
    load: () => import('../tools/notes/View'),
  },
  {
    id: 'pomodoro',
    title: '番茄钟',
    category: 'life',
    keywords: ['pomodoro', '番茄', '计时', '专注', '休息'],
    icon: Timer,
    load: () => import('../tools/pomodoro/View'),
  },
];

export function findTool(id: string): ToolModule | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

function scoreTool(tool: ToolModule, query: string): number {
  const title = tool.title.toLowerCase();
  if (title === query) return 100;
  if (title.startsWith(query)) return 80;
  if (title.includes(query)) return 60;

  const keywordHit = tool.keywords.some((keyword) => keyword.toLowerCase().includes(query));
  if (keywordHit) return 40;

  const categoryHit = CATEGORY_LABEL[tool.category].includes(query);
  return categoryHit ? 20 : 0;
}

/**
 * 搜索：空查询时把「最近使用」提到最前，其余按注册顺序。
 * 不做模糊匹配和拼音，先保证行为可预测；命中排序异常比搜不到更难解释。
 */
export function searchTools(query: string, recentIds: string[]): ToolModule[] {
  const trimmed = query.trim().toLowerCase();

  if (!trimmed) {
    const recent = recentIds
      .map(findTool)
      .filter((tool): tool is ToolModule => tool !== undefined);
    const rest = TOOLS.filter((tool) => !recentIds.includes(tool.id));
    return [...recent, ...rest];
  }

  return TOOLS.map((tool) => ({ tool, score: scoreTool(tool, trimmed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}
