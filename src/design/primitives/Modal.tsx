import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * 渲染到 body 的浮层。Esc 与点击遮罩关闭。
 * 这里刻意不做焦点陷阱：工具类弹窗内容很少，焦点陷阱的复杂度大于收益；
 * 但保留 aria-modal，读屏仍会正确限制上下文。
 */
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="tb-modal" role="presentation" onClick={onClose}>
      <div
        className="tb-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="tb-modal__head">
          <h2 className="tb-modal__title">{title}</h2>
          <IconButton label="关闭" size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="tb-modal__body">{children}</div>
        {footer ? <div className="tb-modal__foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
