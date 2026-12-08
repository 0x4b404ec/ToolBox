/**
 * 拼接 className，过滤掉 false / null / undefined。
 * 只做这一件事：不引入 clsx/tailwind-merge，避免为一行逻辑加依赖。
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
