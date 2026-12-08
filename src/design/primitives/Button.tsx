import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = 渐变实心（一屏最多一个）；secondary = 新拟态凸起；tertiary = 纯文字 */
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn('tb-btn', `tb-btn--${variant}`, size === 'sm' && 'tb-btn--sm', className)}
      {...rest}
    />
  );
}
