import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';
import { cn } from '../cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

/** 原生 select 套一层凹陷容器。用原生控件是为了保住键盘操作和读屏，不自己造下拉。 */
export function Select({ invalid = false, disabled, className, children, ...rest }: SelectProps) {
  return (
    <div
      className={cn(
        'tb-field',
        'tb-select',
        invalid && 'tb-field--invalid',
        disabled && 'tb-field--disabled',
        className,
      )}
    >
      <select className="tb-field__input tb-select__native" disabled={disabled} {...rest}>
        {children}
      </select>
      <ChevronDown size={16} className="tb-select__chevron" aria-hidden />
    </div>
  );
}
