import type { HTMLAttributes } from 'react';
import { Card as UiCard } from '@/components/ui/card';
import { cn } from '../cn';

export type Elevation = 'raised-1' | 'raised-2' | 'inset' | 'flat';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevation?: Elevation;
  /** 去掉内边距：表格、图表、列表这类内容自带留白时用 */
  bare?: boolean;
}

/**
 * 适配层：内部用 shadcn 的 Card，保留 `tb-card` 作为布局钩子
 * （Showcase 等页面按这个 class 调内边距）。
 */
export function Card({ elevation = 'raised-1', bare = false, className, ...rest }: CardProps) {
  return (
    <UiCard
      className={cn(
        'tb-card shadow-none',
        `tb-elev-${elevation}`,
        bare && 'tb-card--bare',
        className,
      )}
      {...rest}
    />
  );
}
