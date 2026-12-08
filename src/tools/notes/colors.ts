/**
 * 便签标题栏颜色。
 *
 * 预设对齐 Windows 原生便笺的六色，全部是浅色，保证深色文字可读。
 * 旧版本选过的自定义色仍按 #rrggbb 校验并渲染，只是不再提供取色入口；
 * 文字明暗统一由 shell/colorTone.ts 计算。
 *
 * 颜色只染标题栏，正文仍用 surface 白底——整张染色会压正文对比度，
 * 便签的主要任务是读字，不是装饰。
 */
export interface NoteColorOption {
  value: string;
  label: string;
}

export const NOTE_COLOR_OPTIONS: readonly NoteColorOption[] = [
  { value: '#fbf0b2', label: '黄色' },
  { value: '#d6efd0', label: '绿色' },
  { value: '#f9d9e5', label: '粉色' },
  { value: '#e6dcf7', label: '紫色' },
  { value: '#d6e8f8', label: '蓝色' },
  { value: '#e7e7e7', label: '灰色' },
];

/**
 * 只接受 #rrggbb。颜色会进内联样式，必须挡掉 `red; background:...` 这类注入；
 * 系统取色器与预设都产出该格式，不需要更宽松的解析。
 */
export function normalizeNoteColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : null;
}
