import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Card } from './Card';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  /** 环比文案，如「+12.5% vs last month」 */
  delta?: string;
  deltaTone?: 'up' | 'down' | 'none';
  /** 图表区，放在数字下方 */
  children?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, icon, delta, deltaTone = 'none', children, className }: StatCardProps) {
  return (
    <Card className={cn('tb-stat', className)}>
      <div className="tb-stat__head">
        {icon ? <span className="tb-stat__icon">{icon}</span> : null}
        <span>{label}</span>
      </div>
      <div className="tb-stat__value">{value}</div>
      {delta ? (
        <div className={cn('tb-stat__delta', deltaTone !== 'none' && `tb-stat__delta--${deltaTone}`)}>{delta}</div>
      ) : null}
      {children ? <div className="tb-stat__foot">{children}</div> : null}
    </Card>
  );
}
