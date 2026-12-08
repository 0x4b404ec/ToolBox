import type { ReactNode } from 'react';

export interface RadioProps {
  checked: boolean;
  onChange: () => void;
  /** 同组必须同名，否则键盘方向键无法在组内切换 */
  name: string;
  children?: ReactNode;
  disabled?: boolean;
}

export function Radio({ checked, onChange, name, children, disabled = false }: RadioProps) {
  return (
    <label className="tb-radio">
      <input
        type="radio"
        className="tb-sr-only"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <span className="tb-radio__dot" aria-hidden />
      {children ? <span>{children}</span> : null}
    </label>
  );
}
