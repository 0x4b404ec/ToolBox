import type { HTMLAttributes } from 'react';
import { cn } from '../cn';

/**
 * 高度档位。全程序只用这四档，对应 primitives.css 顶部定义。
 * 列表场景请改用 `tb-elev-list`，不要为了「看起来更软」给列表项套 raised。
 */
export type Elevation = 'raised-1' | 'raised-2' | 'inset' | 'flat';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevation?: Elevation;
  /** 去掉内边距：表格、图表、列表这类内容自带留白时用 */
  bare?: boolean;
}

export function Card({ elevation = 'raised-1', bare = false, className, ...rest }: CardProps) {
  return <div className={cn('tb-card', `tb-elev-${elevation}`, bare && 'tb-card--bare', className)} {...rest} />;
}
