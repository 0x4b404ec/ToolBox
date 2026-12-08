import type { ReactNode } from 'react';
import { Checkbox as UiCheckbox } from '@/components/ui/checkbox';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
  disabled?: boolean;
}

/** 适配层：对外是 checked/onChange，内部是 shadcn（Radix）的 Checkbox。 */
export function Checkbox({ checked, onChange, children, disabled = false }: CheckboxProps) {
  const control = (
    <UiCheckbox
      checked={checked}
      onCheckedChange={(next) => onChange(next === true)}
      disabled={disabled}
    />
  );

  if (!children) return control;

  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      {control}
      <span>{children}</span>
    </label>
  );
}
