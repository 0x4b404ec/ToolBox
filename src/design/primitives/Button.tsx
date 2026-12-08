import type { ButtonHTMLAttributes } from 'react';
import { Button as UiButton } from '@/components/ui/button';
import { cn } from '../cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = 主题色实心；secondary = 白底描边；tertiary = 纯文字 */
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT = {
  primary: 'default',
  secondary: 'outline',
  tertiary: 'ghost',
} as const satisfies Record<ButtonVariant, string>;

/**
 * 适配层：对外保持我们原有的 API（primary/secondary/tertiary），
 * 内部用 shadcn 的 Button。形状按设计稿统一成胶囊形。
 */
export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <UiButton
      type={type}
      variant={VARIANT[variant]}
      size={size === 'sm' ? 'sm' : 'default'}
      className={cn(
        'rounded-full',
        size === 'md' ? 'h-10 px-5' : 'h-8 px-4',
        // Tailwind v4 的 border 默认用 currentColor，不显式指定会和文字一样黑
        variant === 'secondary' && 'border-border',
        className,
      )}
      {...rest}
    />
  );
}
