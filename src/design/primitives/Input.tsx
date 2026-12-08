import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Input as UiInput } from '@/components/ui/input';
import { cn } from '../cn';

export interface InputProps extends ComponentPropsWithRef<'input'> {
  /** 前置插槽，通常放图标 */
  leading?: ReactNode;
  /** 后置插槽，通常放清除/确认图标 */
  trailing?: ReactNode;
  invalid?: boolean;
}

/**
 * 适配层：组件本体是 shadcn 的 Input。
 * 有插槽时套一层 relative 容器做绝对定位，`className` 落在外层，
 * 这样工具页里按宽度/高度设置的类仍然作用在「整个输入框」上。
 */
export function Input({ leading, trailing, invalid = false, className, ...rest }: InputProps) {
  const field = (
    <UiInput
      aria-invalid={invalid || undefined}
      className={cn(leading && 'pl-9', trailing && 'pr-9', !leading && !trailing && className)}
      {...rest}
    />
  );

  if (!leading && !trailing) return field;

  return (
    <div className={cn('relative', className)}>
      {leading ? (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
          {leading}
        </span>
      ) : null}
      {field}
      {trailing ? (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}
