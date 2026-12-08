/**
 * 主题色。
 *
 * 只用一组 CSS 变量换色：写 data-accent 到 html 上，
 * tokens.css 里对应档位的覆盖块就生效。不重渲染任何组件。
 * 选择结果存本地，启动时在首帧前打上，避免闪一下默认色。
 */
import { readJson, writeJson } from './storage';

export type AccentTheme = 'green' | 'blue' | 'violet' | 'amber' | 'rose';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  /** 仅用于设置页的小色块，与 tokens.css 里的 --accent 保持一致 */
  swatch: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'green', label: '绿', swatch: '#12b76a' },
  { id: 'blue', label: '蓝', swatch: '#2563eb' },
  { id: 'violet', label: '紫', swatch: '#7c3aed' },
  { id: 'amber', label: '琥珀', swatch: '#d97706' },
  { id: 'rose', label: '玫红', swatch: '#e11d48' },
];

const STORAGE_KEY = 'accent';
const DEFAULT_ACCENT: AccentTheme = 'green';

function isAccent(value: unknown): value is AccentTheme {
  return ACCENT_OPTIONS.some((option) => option.id === value);
}

export function loadAccent(): AccentTheme {
  const saved = readJson<unknown>(STORAGE_KEY, null);
  return isAccent(saved) ? saved : DEFAULT_ACCENT;
}

export function applyAccent(theme: AccentTheme): void {
  document.documentElement.dataset.accent = theme;
}

export function saveAccent(theme: AccentTheme): void {
  writeJson(STORAGE_KEY, theme);
  applyAccent(theme);
}

/** 启动时调用：首帧之前把主题打上，避免颜色闪一下 */
export function bootstrapAccent(): void {
  applyAccent(loadAccent());
}
