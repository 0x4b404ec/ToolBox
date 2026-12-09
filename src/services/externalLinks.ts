import { isDesktop } from './desktop';

/**
 * 项目与作者链接。
 *
 * 全部集中在这里，设置页只引用常量；opener 只允许打开白名单里的地址，
 * 避免运行时拼出一个任意 URL 交给系统默认浏览器。
 */
export const AUTHOR_PROFILE = 'https://github.com/0x4b404ec';
export const PROJECT_REPO = 'https://github.com/0x4b404ec/ToolBox';
export const PROJECT_README = `${PROJECT_REPO}#readme`;
export const PROJECT_ISSUES = `${PROJECT_REPO}/issues/new`;
export const PROJECT_RELEASES = `${PROJECT_REPO}/releases/latest`;

const ALLOWED = new Set([
  AUTHOR_PROFILE,
  PROJECT_REPO,
  PROJECT_README,
  PROJECT_ISSUES,
  PROJECT_RELEASES,
]);

export async function openExternal(url: string): Promise<void> {
  if (!ALLOWED.has(url)) return;

  if (!isDesktop()) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  try {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  } catch {
    // opener 不可用时退回浏览器同页打开；桌面端至少不至于完全没反应
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
