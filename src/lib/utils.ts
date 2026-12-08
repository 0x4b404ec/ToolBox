import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * shadcn 约定的类名合并工具：
 * clsx 处理条件类，twMerge 处理同属性冲突（后写的赢）。
 * 我们自己的组件一律走这里，不要再手写 join。
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
