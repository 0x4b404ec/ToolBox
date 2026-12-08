import type { ButtonHTMLAttributes } from 'react';
import { Button as UiButton } from '@/components/ui/button';
import { cn } from '../cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 必填：图标按钮没有可见文字，读屏和悬浮提示都靠它 */
  label: string;
  size?: 'sm' | 'md';
}

/**
 * 适配层：内部用 shadcn 的 Button（outline + icon 尺寸）。
 * 设计稿里图标按钮是带描边的圆角方块，不是纯透明按钮。
 */
export function IconButton({ label, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <UiButton
      type={type}
      variant="outline"
      size={size === 'sm' ? 'icon-sm' : 'icon'}
      aria-label={label}
      title={label}
      className={cn('rounded-2xl border-border bg-transparent', className)}
      {...rest}
    />
  );
}
