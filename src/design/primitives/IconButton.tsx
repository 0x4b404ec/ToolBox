import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 必填：图标按钮没有可见文字，读屏和悬浮提示都靠它 */
  label: string;
  size?: 'sm' | 'md';
}

export function IconButton({ label, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('tb-icon-btn', size === 'sm' && 'tb-icon-btn--sm', className)}
      {...rest}
    />
  );
}
