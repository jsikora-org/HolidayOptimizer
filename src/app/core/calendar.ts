import { addDays, IsoDate, toIso, weekdayMondayFirst } from './dates';
import { polishHolidays } from './polish-holidays';

export type DayKind = 'work' | 'weekend' | 'holiday';

export interface CalendarDay {
  iso: IsoDate;
  day: number;
  /** 0–11 */
  month: number;
  /** 0 = poniedziałek … 6 = niedziela */
  weekday: number;
  kind: DayKind;
  holidayName?: string;
}

export interface CalendarMonth {
  index: number;
  /** Ile pustych pól przed 1. dniem miesiąca (tydzień od poniedziałku). */
  offset: number;
  days: CalendarDay[];
}

/** Wszystkie dni roku po kolei, z oznaczeniem weekendów i świąt. */
export function buildYear(year: number): CalendarDay[] {
  const holidays = polishHolidays(year);
  const days: CalendarDay[] = [];

  for (let date = new Date(year, 0, 1); date.getFullYear() === year; date = addDays(date, 1)) {
    const iso = toIso(date);
    const weekday = weekdayMondayFirst(date);
    const holidayName = holidays.get(iso);
    days.push({
      iso,
      day: date.getDate(),
      month: date.getMonth(),
      weekday,
      kind: holidayName ? 'holiday' : weekday >= 5 ? 'weekend' : 'work',
      holidayName,
    });
  }
  return days;
}

export function groupByMonth(days: CalendarDay[]): CalendarMonth[] {
  const months: CalendarMonth[] = Array.from({ length: 12 }, (_, index) => ({ index, offset: 0, days: [] }));
  for (const day of days) {
    months[day.month].days.push(day);
  }
  for (const month of months) {
    month.offset = month.days[0]?.weekday ?? 0;
  }
  return months;
}
