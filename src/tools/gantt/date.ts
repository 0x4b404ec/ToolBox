/**
 * 甘特图的日期工具。
 *
 * 全部按「本地日」处理，不碰时区偏移：任务排期只关心哪一天，
 * 用 Date 的 UTC 方法会因为时区把日期整体偏移一天。
 */

export function parseDay(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function toKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** b 比 a 晚多少天 */
export function dayDiff(a: string, b: string): number {
  const from = parseDay(a);
  const to = parseDay(b);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function formatDay(value: string): string {
  const date = parseDay(value);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function isWeekend(date: Date): boolean {
  const weekday = date.getDay();
  return weekday === 0 || weekday === 6;
}
