import { cn } from '../cn';

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

/** 分段切换器。选中态用凸起表达，容器是凹陷，和 Toggle 同一套语言。 */
export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div className={cn('tb-tabs', className)} role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          className="tb-tabs__item"
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
