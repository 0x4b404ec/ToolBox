import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import {
  Select as UiSelect,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '../cn';

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 传 `<option value="x">标签</option>`，适配层会转成 shadcn 的 SelectItem */
  children: ReactNode;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  /** 下拉里的分组标题，例如「选择分类」 */
  label?: string;
}

interface OptionElementProps {
  value?: string | number;
  children?: ReactNode;
  disabled?: boolean;
}

/**
 * 适配层：组件本体是 shadcn 的 Select（Radix listbox）。
 * 保留 `<option>` 写法，省得每个调用点都拼 Trigger/Content/Item 三件套；
 * 回调改成 onValueChange，不再伪装成原生 change 事件。
 */
export function Select({
  value,
  defaultValue,
  onValueChange,
  children,
  className,
  placeholder,
  disabled,
  ariaLabel,
  label,
}: SelectProps) {
  const options = Children.toArray(children).filter(isValidElement) as ReactElement<OptionElementProps>[];

  return (
    <UiSelect value={value} defaultValue={defaultValue} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger className={cn('h-10 w-full rounded-full px-4', className)} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {label ? <SelectLabel>{label}</SelectLabel> : null}
          {options.map((option, index) => {
            const optionValue = String(option.props.value ?? index);
            return (
              <SelectItem key={optionValue} value={optionValue} disabled={option.props.disabled}>
                {option.props.children}
              </SelectItem>
            );
          })}
        </SelectGroup>
      </SelectContent>
    </UiSelect>
  );
}
