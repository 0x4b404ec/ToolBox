import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
  disabled?: boolean;
}

/** 用原生 input + 视觉隐藏，保留键盘和读屏能力；外观由相邻的 span 承担。 */
export function Checkbox({ checked, onChange, children, disabled = false }: CheckboxProps) {
  return (
    <label className="tb-check">
      <input
        type="checkbox"
        className="tb-sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="tb-check__box" aria-hidden>
        <Check size={13} strokeWidth={3} />
      </span>
      {children ? <span>{children}</span> : null}
    </label>
  );
}
