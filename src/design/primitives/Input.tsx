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
 * 设计稿是胶囊形输入框：圆角拉满、高度 40、左右内边距加大；
 * 聚焦时由 shadcn 的 ring 提供柔和描边，不额外改色。
 */
const FIELD_CLASS = 'h-10 rounded-full px-4';

export function Input({ leading, trailing, invalid = false, className, ...rest }: InputProps) {
  const field = (
    <UiInput
      aria-invalid={invalid || undefined}
      className={cn(FIELD_CLASS, leading && 'pl-10', trailing && 'pr-10', !leading && !trailing && className)}
      {...rest}
    />
  );

  if (!leading && !trailing) return field;

  return (
    <div className={cn('relative', className)}>
      {leading ? (
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
          {leading}
        </span>
      ) : null}
      {field}
      {trailing ? (
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}
