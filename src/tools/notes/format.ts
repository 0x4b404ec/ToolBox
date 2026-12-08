import type { Note } from './store';

const TITLE_MAX = 40;

/** 标题取正文第一行，不给单独的标题输入框——便签要的是「打开就能写」 */
export function noteTitle(note: Note): string {
  const firstLine = note.body.split('\n').find((line) => line.trim().length > 0);
  if (!firstLine) return '无标题便签';

  const trimmed = firstLine.trim();
  return trimmed.length > TITLE_MAX ? `${trimmed.slice(0, TITLE_MAX)}…` : trimmed;
}

export function notePreview(note: Note): string {
  const lines = note.body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.slice(1).join(' ').slice(0, 60);
}

export function formatUpdated(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
