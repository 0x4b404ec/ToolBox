import type { ComponentPropsWithRef } from 'react';
import { cn } from '../cn';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  /** 等宽字体，用于 JSON / 代码类输入 */
  mono?: boolean;
}

export function Textarea({ mono = false, className, ref, ...rest }: TextareaProps) {
  return <textarea ref={ref} className={cn('tb-textarea', mono && 'tb-textarea--mono', className)} {...rest} />;
}
