/**
 * 自定义标题栏颜色下的文字明暗。
 *
 * 便签允许任取颜色，深色底必须自动切白字，否则标题和图标直接看不见。
 * 用 WCAG 的相对亮度判断，比肉眼估「够不够深」稳定，也覆盖中间灰。
 */
export interface HeaderTone {
  foreground: string;
  hover: string;
  active: string;
  line: string;
}

function parseHex(value: string | null | undefined): [number, number, number] | null {
  if (!value) return null;
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value.trim());
  if (!match) return null;
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function channel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

/** 相对亮度阈值：高于它用深色字，低于它用白字（黑/白对比度的交点附近） */
const DARK_TEXT_THRESHOLD = 0.18;

export function headerToneFor(color: string | null | undefined): HeaderTone | null {
  const rgb = parseHex(color);
  if (!rgb) return null;

  const luminance = 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);

  if (luminance > DARK_TEXT_THRESHOLD) {
    return {
      foreground: '#1f1f1f',
      hover: 'rgba(0, 0, 0, 0.08)',
      active: 'rgba(0, 0, 0, 0.14)',
      line: 'rgba(0, 0, 0, 0.12)',
    };
  }

  return {
    foreground: '#ffffff',
    hover: 'rgba(255, 255, 255, 0.16)',
    active: 'rgba(255, 255, 255, 0.24)',
    line: 'rgba(255, 255, 255, 0.22)',
  };
}
