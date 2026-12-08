import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  /** 可选的主行动，通常是「新建 / 导入」 */
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="tb-empty">
      {icon ? <div className="tb-empty__icon">{icon}</div> : null}
      <div className="tb-empty__title">{title}</div>
      {description ? <p className="tb-empty__desc">{description}</p> : null}
      {action}
    </div>
  );
}
