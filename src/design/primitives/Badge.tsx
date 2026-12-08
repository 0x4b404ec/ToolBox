import type { ReactNode } from 'react';
import { Badge as UiBadge } from '@/components/ui/badge';
import { cn } from '../cn';

export type BadgeTone = 'neutral' | 'brand' | 'ok' | 'danger';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const VARIANT = {
  neutral: 'secondary',
  brand: 'default',
  ok: 'outline',
  danger: 'destructive',
} as const satisfies Record<BadgeTone, string>;

const TONE_CLASS: Partial<Record<BadgeTone, string>> = {
  // 成功态在 shadcn 里没有语义色，用主题色系的浅底
  ok: 'border-transparent bg-[var(--brand-soft)] text-[var(--brand)]',
};

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <UiBadge variant={VARIANT[tone]} className={cn(TONE_CLASS[tone], className)}>
      {children}
    </UiBadge>
  );
}
