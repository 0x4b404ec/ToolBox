import type { ButtonHTMLAttributes } from 'react';
import { Button as UiButton } from '@/components/ui/button';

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
 * 内部用 shadcn 的 Button。这样所有调用点不用改。
 */
export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <UiButton
      type={type}
      variant={VARIANT[variant]}
      size={size === 'sm' ? 'sm' : 'default'}
      className={className}
      {...rest}
    />
  );
}
