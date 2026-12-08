import type { ReactNode } from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 标签文字。整块可点击，点文字也能切换 */
  children?: ReactNode;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, children, disabled = false }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className="tb-toggle"
      onClick={() => onChange(!checked)}
    >
      <span className="tb-toggle__track" aria-hidden>
        <span className="tb-toggle__knob" />
      </span>
      {children ? <span>{children}</span> : null}
    </button>
  );
}
