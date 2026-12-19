/** Data w formacie ISO `YYYY-MM-DD` liczona w czasie lokalnym (bez przesunięć UTC). */
export type IsoDate = string;

export function toIso(date: Date): IsoDate {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromIso(iso: IsoDate): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Dzień tygodnia z poniedziałkiem jako 0 (polski kalendarz). */
export function weekdayMondayFirst(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export const MONTH_NAMES = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
] as const;

export const WEEKDAY_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'] as const;

const shortFormatter = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'short' });
const weekdayFormatter = new Intl.DateTimeFormat('pl-PL', { weekday: 'short' });

/** Np. „1 maj (pt)”. */
export function formatShort(iso: IsoDate): string {
  const date = fromIso(iso);
  return `${shortFormatter.format(date)} (${weekdayFormatter.format(date)})`;
}
