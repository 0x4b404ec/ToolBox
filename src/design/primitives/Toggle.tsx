import type { ReactNode } from 'react';
import { Switch } from '@/components/ui/switch';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 标签文字。整块可点击，点文字也能切换 */
  children?: ReactNode;
  disabled?: boolean;
}

/** 适配层：对外是 Toggle/onChange，内部是 shadcn 的 Switch。 */
export function Toggle({ checked, onChange, children, disabled = false }: ToggleProps) {
  const control = <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />;

  if (!children) return control;

  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      {control}
      <span>{children}</span>
    </label>
  );
}
