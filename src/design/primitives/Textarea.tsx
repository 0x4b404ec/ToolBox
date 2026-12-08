import type { ComponentPropsWithRef } from 'react';
import { Textarea as UiTextarea } from '@/components/ui/textarea';
import { cn } from '../cn';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  /** 等宽字体，用于 JSON / 代码类输入 */
  mono?: boolean;
}

/** 适配层：组件本体是 shadcn 的 Textarea，只多一个等宽字体开关。 */
export function Textarea({ mono = false, className, ...rest }: TextareaProps) {
  return <UiTextarea className={cn('rounded-2xl px-4 py-3', mono && 'font-mono text-sm', className)} {...rest} />;
}
