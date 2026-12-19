import { addDays, IsoDate, toIso } from './dates';

/**
 * Niedziela Wielkanocna — algorytm Meeusa/Jonesa/Butchera (kalendarz gregoriański).
 */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Ustawowe dni wolne od pracy w Polsce (ustawa z 18.01.1951 z późn. zm.):
 * - Trzech Króli wolne od 2011,
 * - Wigilia wolna od 2025.
 * Zwraca mapę data ISO → nazwa święta.
 */
export function polishHolidays(year: number): Map<IsoDate, string> {
  const holidays = new Map<IsoDate, string>();
  const fixed = (month: number, day: number, name: string) =>
    holidays.set(toIso(new Date(year, month - 1, day)), name);

  const easter = easterSunday(year);

  fixed(1, 1, 'Nowy Rok');
  if (year >= 2011) fixed(1, 6, 'Trzech Króli');
  holidays.set(toIso(easter), 'Wielkanoc');
  holidays.set(toIso(addDays(easter, 1)), 'Poniedziałek Wielkanocny');
  fixed(5, 1, 'Święto Pracy');
  fixed(5, 3, 'Święto Konstytucji 3 Maja');
  holidays.set(toIso(addDays(easter, 49)), 'Zielone Świątki');
  holidays.set(toIso(addDays(easter, 60)), 'Boże Ciało');
  fixed(8, 15, 'Wniebowzięcie NMP');
  fixed(11, 1, 'Wszystkich Świętych');
  fixed(11, 11, 'Święto Niepodległości');
  if (year >= 2025) fixed(12, 24, 'Wigilia');
  fixed(12, 25, 'Boże Narodzenie');
  fixed(12, 26, 'Drugi dzień Bożego Narodzenia');

  return holidays;
}
