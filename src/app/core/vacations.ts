import { CalendarDay } from './calendar';
import { IsoDate } from './dates';

export interface AllowanceData {
  /** Pula urlopu wpisana dla danego roku. */
  allowance: Readonly<Record<string, number>>;
  /** Ręcznie wpisany zaległy urlop (nadpisuje wyliczenie). */
  carryOverride: Readonly<Record<string, number>>;
  /** Wszystkie dni urlopu (ze wszystkich lat). */
  selected: ReadonlySet<IsoDate>;
  defaultAllowance: number;
}

export function usedInYear(selected: ReadonlySet<IsoDate>, year: number): number {
  const prefix = `${year}-`;
  let count = 0;
  for (const iso of selected) if (iso.startsWith(prefix)) count++;
  return count;
}

const hasData = (data: AllowanceData, year: number) =>
  data.allowance[year] !== undefined || data.carryOverride[year] !== undefined || usedInYear(data.selected, year) > 0;

/**
 * Zaległy urlop przechodzący na `year`: ręczna wartość, a jeśli jej brak —
 * to, co zostało z poprzedniego roku (pula + jego zaległy − wykorzystane).
 * Lata bez żadnych danych traktujemy jako nieznane, czyli 0 zaległego.
 */
export function carryOver(data: AllowanceData, year: number, depth = 0): number {
  const manual = data.carryOverride[year];
  if (manual !== undefined) return manual;

  const prev = year - 1;
  if (depth > 50 || !hasData(data, prev)) return 0;

  const prevPool = (data.allowance[prev] ?? data.defaultAllowance) + carryOver(data, prev, depth + 1);
  return Math.max(0, prevPool - usedInYear(data.selected, prev));
}

export type VacationStatus = 'planned' | 'submitted' | 'mixed';

export interface VacationBlock {
  from: IsoDate;
  to: IsoDate;
  /** Dni urlopu w bloku (bez weekendów i świąt). */
  days: IsoDate[];
  status: VacationStatus;
}

/**
 * Grupuje dni urlopu w bloki: kolejne dni urlopu, między którymi są tylko
 * weekendy/święta, tworzą jeden wniosek urlopowy.
 */
export function vacationBlocks(
  days: readonly CalendarDay[],
  selected: ReadonlySet<IsoDate>,
  submitted: ReadonlySet<IsoDate>,
): VacationBlock[] {
  const blocks: VacationBlock[] = [];
  let current: IsoDate[] = [];

  const close = () => {
    if (!current.length) return;
    const done = current.filter((iso) => submitted.has(iso)).length;
    blocks.push({
      from: current[0],
      to: current[current.length - 1],
      days: current,
      status: done === 0 ? 'planned' : done === current.length ? 'submitted' : 'mixed',
    });
    current = [];
  };

  for (const day of days) {
    if (selected.has(day.iso)) current.push(day.iso);
    else if (day.kind === 'work') close();
  }
  close();
  return blocks;
}
