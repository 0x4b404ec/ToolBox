import type { TextareaHTMLAttributes } from 'react';
import { cn } from '../cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 等宽字体，用于 JSON / 代码类输入 */
  mono?: boolean;
}

export function Textarea({ mono = false, className, ...rest }: TextareaProps) {
  return <textarea className={cn('tb-textarea', mono && 'tb-textarea--mono', className)} {...rest} />;
}
