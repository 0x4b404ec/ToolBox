/**
 * 构建与更新信息的时间格式化。
 *
 * 更新检查本身走 tauri-plugin-updater（见 services/appUpdater.ts），
 * 这里只保留展示层共用的格式化函数，避免设置页各处自己拼日期。
 */
export function formatBuildDate(iso: string): string {
  if (!iso) return '未知';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
}
