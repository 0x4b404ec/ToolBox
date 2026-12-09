import { addDays, parseDay, toKey } from './date';

/**
 * 中国法定节假日与调休上班日。
 *
 * 数据来源：国务院办公厅节假日安排通知（2025、2026、2027）。
 * 只覆盖这三年；未来年份未公布前仅按周末处理，年底发布通知后再补。
 * 时间轴本身只做轻量标记，不引入日历库或在线接口。
 */
export type DayTagKind = 'holiday' | 'workday';

export interface DayTag {
  kind: DayTagKind;
  /** 例如「春节假期」「春节调休上班」 */
  label: string;
}

interface HolidayRange {
  from: string;
  to: string;
  label: string;
}

const HOLIDAY_RANGES: HolidayRange[] = [
  // 2025
  { from: '2025-01-01', to: '2025-01-01', label: '元旦假期' },
  { from: '2025-01-28', to: '2025-02-04', label: '春节假期' },
  { from: '2025-04-04', to: '2025-04-06', label: '清明节假期' },
  { from: '2025-05-01', to: '2025-05-05', label: '劳动节假期' },
  { from: '2025-05-31', to: '2025-06-02', label: '端午节假期' },
  { from: '2025-10-01', to: '2025-10-08', label: '国庆节 / 中秋节假期' },

  // 2026
  { from: '2026-01-01', to: '2026-01-03', label: '元旦假期' },
  { from: '2026-02-15', to: '2026-02-23', label: '春节假期' },
  { from: '2026-04-04', to: '2026-04-06', label: '清明节假期' },
  { from: '2026-05-01', to: '2026-05-05', label: '劳动节假期' },
  { from: '2026-06-19', to: '2026-06-21', label: '端午节假期' },
  { from: '2026-09-25', to: '2026-09-27', label: '中秋节假期' },
  { from: '2026-10-01', to: '2026-10-07', label: '国庆节假期' },

  // 2027
  { from: '2027-01-01', to: '2027-01-03', label: '元旦假期' },
  { from: '2027-02-05', to: '2027-02-13', label: '春节假期' },
  { from: '2027-04-03', to: '2027-04-05', label: '清明节假期' },
  { from: '2027-05-01', to: '2027-05-05', label: '劳动节假期' },
  { from: '2027-06-09', to: '2027-06-09', label: '端午节假期' },
  { from: '2027-09-15', to: '2027-09-15', label: '中秋节假期' },
  { from: '2027-10-01', to: '2027-10-07', label: '国庆节假期' },
];

const WORKDAYS: Array<{ date: string; label: string }> = [
  // 2025
  { date: '2025-01-26', label: '春节调休上班' },
  { date: '2025-02-08', label: '春节调休上班' },
  { date: '2025-04-27', label: '劳动节调休上班' },
  { date: '2025-09-28', label: '国庆节调休上班' },
  { date: '2025-10-11', label: '国庆节调休上班' },

  // 2026
  { date: '2026-01-04', label: '元旦调休上班' },
  { date: '2026-02-14', label: '春节调休上班' },
  { date: '2026-02-28', label: '春节调休上班' },
  { date: '2026-05-09', label: '劳动节调休上班' },
  { date: '2026-09-20', label: '国庆节调休上班' },
  { date: '2026-10-10', label: '国庆节调休上班' },

  // 2027
  { date: '2027-01-31', label: '春节调休上班' },
  { date: '2027-02-14', label: '春节调休上班' },
  { date: '2027-05-08', label: '劳动节调休上班' },
  { date: '2027-09-26', label: '国庆节调休上班' },
  { date: '2027-10-09', label: '国庆节调休上班' },
];

const TAGS = new Map<string, DayTag>();

for (const range of HOLIDAY_RANGES) {
  let cursor = parseDay(range.from);
  const end = parseDay(range.to);

  while (cursor <= end) {
    TAGS.set(toKey(cursor), { kind: 'holiday', label: range.label });
    cursor = addDays(cursor, 1);
  }
}

for (const entry of WORKDAYS) {
  TAGS.set(entry.date, { kind: 'workday', label: entry.label });
}

export function dayTag(key: string): DayTag | undefined {
  return TAGS.get(key);
}
