/**
 * 主题色。
 *
 * 默认不设 data-accent —— 保持 shadcn 的中性主题（黑主色）。
 * 用户显式选彩色时，app.css 里对应的 `html[data-accent='xxx']` 会覆盖 --primary，
 * shadcn 组件因为都用 bg-primary / text-primary，会自动跟着变色。
 */
import { readJson, writeJson } from './storage';

export type AccentTheme = 'neutral' | 'green' | 'blue' | 'violet' | 'amber' | 'rose';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  /** 仅用于设置页的小色块 */
  swatch: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'neutral', label: '默认', swatch: '#171717' },
  { id: 'green', label: '绿', swatch: '#16a34a' },
  { id: 'blue', label: '蓝', swatch: '#2563eb' },
  { id: 'violet', label: '紫', swatch: '#7c3aed' },
  { id: 'amber', label: '琥珀', swatch: '#d97706' },
  { id: 'rose', label: '玫红', swatch: '#e11d48' },
];

const STORAGE_KEY = 'accent';
const DEFAULT_ACCENT: AccentTheme = 'neutral';

function isAccent(value: unknown): value is AccentTheme {
  return ACCENT_OPTIONS.some((option) => option.id === value);
}

export function loadAccent(): AccentTheme {
  const saved = readJson<unknown>(STORAGE_KEY, null);
  return isAccent(saved) ? saved : DEFAULT_ACCENT;
}

export function applyAccent(theme: AccentTheme): void {
  // neutral 时不打属性，让 app.css 的默认主题生效
  if (theme === 'neutral') {
    delete document.documentElement.dataset.accent;
    return;
  }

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
