import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * 适配层：对外是 open/onClose/title，内部是 shadcn 的 Dialog。
 * Radix 负责焦点陷阱、Esc、点击遮罩关闭，这些以前是我们自己实现的。
 * 去掉了 shadcn 默认的投影与右上角关闭按钮，改用我们的头部布局。
 */
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="gap-0 max-h-[calc(100vh-2rem)] overflow-y-auto bg-card p-0 shadow-none sm:max-w-[520px]"
      >
        <DialogHeader className="flex-row items-center justify-between border-b px-6 py-4 text-left">
          <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
          <DialogClose asChild>
            <IconButton label="关闭" size="sm">
              <X size={16} />
            </IconButton>
          </DialogClose>
        </DialogHeader>

        <div className="px-6 py-4">{children}</div>

        {footer ? (
          <DialogFooter className="border-t bg-[var(--surface-2)] px-6 py-4 sm:justify-end">
            {footer}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
