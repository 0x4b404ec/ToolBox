import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '../cn';

export interface InputProps extends ComponentPropsWithRef<'input'> {
  /** 前置插槽，通常放图标 */
  leading?: ReactNode;
  /** 后置插槽，通常放清除/确认图标 */
  trailing?: ReactNode;
  invalid?: boolean;
}

/**
 * 注意：`className` 作用于外层凹陷容器而不是 input 本身，
 * 因为高度、圆角、阴影都由容器承担。要精确控制输入框宽度请用外层 style/width。
 */
export function Input({ leading, trailing, invalid = false, disabled, className, ref, ...rest }: InputProps) {
  return (
    <div
      className={cn(
        'tb-field',
        invalid && 'tb-field--invalid',
        disabled && 'tb-field--disabled',
        className,
      )}
    >
      {leading}
      <input ref={ref} className="tb-field__input" disabled={disabled} aria-invalid={invalid || undefined} {...rest} />
      {trailing}
    </div>
  );
}
