import type { ButtonHTMLAttributes } from 'react';
import { Button as UiButton } from '@/components/ui/button';
import { cn } from '../cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * primary = 主色实心；secondary = 浅灰填充；tertiary = 纯文字；
   * destructive = 浅红底 + 红字（不是 shadcn 默认的实心红）
   */
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT = {
  primary: 'default',
  secondary: 'secondary',
  tertiary: 'ghost',
  destructive: 'destructive',
} as const satisfies Record<ButtonVariant, string>;

/**
 * destructive 的浅色版：shadcn 默认是实心红底白字，这里用 10% 红底 + 红字，
 * 删除这类动作不该比主操作还抢眼。
 */
const DESTRUCTIVE_SOFT = 'bg-destructive/10 text-destructive hover:bg-destructive/20';

export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <UiButton
      type={type}
      variant={VARIANT[variant]}
      size={size === 'sm' ? 'sm' : 'default'}
      className={cn(
        'rounded-full',
        size === 'md' ? 'h-10 px-5' : 'h-8 px-4',
        variant === 'destructive' && DESTRUCTIVE_SOFT,
        className,
      )}
      {...rest}
    />
  );
}
