import type { ReactNode } from 'react';
import { cn } from '../cn';

export type BadgeTone = 'neutral' | 'brand' | 'ok' | 'danger';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return <span className={cn('tb-badge', tone !== 'neutral' && `tb-badge--${tone}`, className)}>{children}</span>;
}
