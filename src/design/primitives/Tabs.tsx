import { Tabs as UiTabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

/** 适配层：对外是 items/value/onChange，内部映射成 shadcn 的 Tabs 三件套。 */
export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <UiTabs value={value} onValueChange={onChange} className={cn('gap-0', className)}>
      <TabsList>
        {items.map((item) => (
          <TabsTrigger key={item.id} value={item.id}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </UiTabs>
  );
}
