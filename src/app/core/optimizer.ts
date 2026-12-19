import { CalendarDay } from './calendar';
import { IsoDate } from './dates';

/** Propozycja „mostka”: dni robocze między wolnymi, które warto wziąć na urlop. */
export interface Bridge {
  /** Dni urlopu do wzięcia (kolejne dni robocze). */
  days: IsoDate[];
  /** Pierwszy i ostatni dzień całego ciągu wolnego po wzięciu urlopu. */
  from: IsoDate;
  to: IsoDate;
  /** Długość ciągu wolnego (w dniach kalendarzowych). */
  freeDays: number;
  /** Ile dni wolnego daje jeden dzień urlopu. */
  efficiency: number;
}

export interface FreeStreak {
  from: IsoDate;
  to: IsoDate;
  length: number;
  vacationDays: number;
  holidays: string[];
}

export interface BridgeOptions {
  /** Najdłuższa luka robocza, jaką rozważamy jako mostek. */
  maxGap?: number;
  /** Pomija luki zaczynające się przed tą datą (np. dni już minione). */
  notBefore?: IsoDate;
}

const isFree = (day: CalendarDay, selected: ReadonlySet<IsoDate>) =>
  day.kind !== 'work' || selected.has(day.iso);

/**
 * Szuka luk z dni roboczych otoczonych z obu stron dniami wolnymi
 * (weekend, święto albo już zaplanowany urlop) i liczy, jak długi ciąg
 * wolnego powstanie po ich wypełnieniu. Wynik posortowany od najbardziej
 * opłacalnych.
 */
export function findBridges(
  days: readonly CalendarDay[],
  selected: ReadonlySet<IsoDate>,
  { maxGap = 4, notBefore }: BridgeOptions = {},
): Bridge[] {
  const free = days.map((day) => isFree(day, selected));
  const bridges: Bridge[] = [];

  let i = 0;
  while (i < days.length) {
    if (free[i]) {
      i++;
      continue;
    }
    const start = i;
    while (i < days.length && !free[i]) i++;
    const end = i - 1;
    const gap = end - start + 1;

    if (start === 0 || end === days.length - 1 || gap > maxGap) continue;
    if (notBefore && days[start].iso < notBefore) continue;

    let left = start;
    while (left > 0 && free[left - 1]) left--;
    let right = end;
    while (right < days.length - 1 && free[right + 1]) right++;

    const freeDays = right - left + 1;
    bridges.push({
      days: days.slice(start, end + 1).map((d) => d.iso),
      from: days[left].iso,
      to: days[right].iso,
      freeDays,
      efficiency: freeDays / gap,
    });
  }

  return bridges.sort(
    (a, b) => b.efficiency - a.efficiency || b.freeDays - a.freeDays || a.from.localeCompare(b.from),
  );
}

export type BridgeTier = 'top' | 'great' | 'ok' | 'low';

/** Dni wolnego za 1 dzień urlopu, przy których wynik to 100%. */
const SCORE_FULL_RATIO = 5;

/** Opłacalność 0–100%: 4 dni wolnego za 1 dzień urlopu → 80%. */
export function bridgeScore(bridge: Pick<Bridge, 'efficiency'>): number {
  return Math.min(100, Math.round((bridge.efficiency / SCORE_FULL_RATIO) * 100));
}

export function bridgeTier(score: number): BridgeTier {
  if (score >= 80) return 'top';
  if (score >= 60) return 'great';
  if (score >= 40) return 'ok';
  return 'low';
}

/** Zachłannie wybiera najlepsze mostki mieszczące się w puli dni urlopu (od najlepszego). */
export function planBridges(bridges: readonly Bridge[], budget: number): Bridge[] {
  const plan: Bridge[] = [];
  let left = budget;
  for (const bridge of bridges) {
    if (bridge.days.length <= left) {
      plan.push(bridge);
      left -= bridge.days.length;
    }
  }
  return plan;
}

/** Ciągi wolnych dni o długości co najmniej `minLength` (domyślnie dłuższe niż zwykły weekend). */
export function freeStreaks(
  days: readonly CalendarDay[],
  selected: ReadonlySet<IsoDate>,
  minLength = 3,
): FreeStreak[] {
  const streaks: FreeStreak[] = [];
  let i = 0;
  while (i < days.length) {
    if (!isFree(days[i], selected)) {
      i++;
      continue;
    }
    const start = i;
    while (i < days.length && isFree(days[i], selected)) i++;
    const run = days.slice(start, i);
    if (run.length >= minLength) {
      streaks.push({
        from: run[0].iso,
        to: run[run.length - 1].iso,
        length: run.length,
        vacationDays: run.filter((d) => d.kind === 'work').length,
        holidays: run.flatMap((d) => (d.holidayName ? [d.holidayName] : [])),
      });
    }
  }
  return streaks;
}
