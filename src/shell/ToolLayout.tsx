import type { ReactNode } from 'react';

export interface ToolLayoutProps {
  title: string;
  /** 一句话说明这个工具干什么，不要写成功能罗列 */
  description?: string;
  /** 右上角动作区 */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * 所有工具的页面骨架。
 *
 * 统一标题层级、内边距与动作区位置，避免每个工具各写一套 header 导致
 * 切换工具时标题字号和间距跳变。工具只负责 body 内容。
 */
export function ToolLayout({ title, description, actions, children }: ToolLayoutProps) {
  return (
    <div className="toolpage">
      <header className="toolpage__head">
        <div className="toolpage__titles">
          <h1 className="toolpage__title">{title}</h1>
          {description ? <p className="toolpage__desc">{description}</p> : null}
        </div>
        {actions ? <div className="toolpage__actions">{actions}</div> : null}
      </header>
      <div className="toolpage__body">{children}</div>
    </div>
  );
}
