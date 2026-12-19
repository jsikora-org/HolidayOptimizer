import { computed, effect, Injectable, signal } from '@angular/core';
import { buildYear, groupByMonth } from './calendar';
import { IsoDate, toIso } from './dates';
import { findBridges, freeStreaks, planBridges } from './optimizer';

const STORAGE_KEY = 'holiday-optimizer:v2';
const LEGACY_KEY = 'localData';
export const DEFAULT_ALLOWANCE = 26;

interface PersistedState {
  year: number;
  allowance: Record<string, number>;
  selected: IsoDate[];
}

/** Stan planera: wybrany rok, pula urlopu per rok i zaznaczone dni urlopu. */
@Injectable({ providedIn: 'root' })
export class PlannerStore {
  private readonly initial = loadState();

  readonly today = toIso(new Date());
  readonly year = signal(this.initial.year);
  private readonly allowanceByYear = signal<Record<string, number>>(this.initial.allowance);
  private readonly selectedDates = signal<ReadonlySet<IsoDate>>(new Set(this.initial.selected));

  readonly days = computed(() => buildYear(this.year()));
  readonly months = computed(() => groupByMonth(this.days()));
  readonly selected = this.selectedDates.asReadonly();

  readonly allowance = computed(() => this.allowanceByYear()[this.year()] ?? DEFAULT_ALLOWANCE);
  readonly used = computed(() => {
    const prefix = `${this.year()}-`;
    let count = 0;
    for (const iso of this.selectedDates()) if (iso.startsWith(prefix)) count++;
    return count;
  });
  readonly remaining = computed(() => this.allowance() - this.used());
  readonly holidaysOnWorkdays = computed(
    () => this.days().filter((d) => d.kind === 'holiday' && d.weekday < 5).length,
  );

  /** Mostki od dziś (dla bieżącego roku) albo od początku roku (dla przyszłych). */
  readonly bridges = computed(() =>
    findBridges(this.days(), this.selectedDates(), {
      notBefore: this.year() === new Date().getFullYear() ? this.today : undefined,
    }),
  );
  readonly plan = computed(() => planBridges(this.bridges(), Math.max(this.remaining(), 0)));
  readonly suggested = computed(() => new Set(this.plan().flatMap((b) => b.days)));
  readonly streaks = computed(() => freeStreaks(this.days(), this.selectedDates()));

  constructor() {
    effect(() => {
      const state: PersistedState = {
        year: this.year(),
        allowance: this.allowanceByYear(),
        selected: [...this.selectedDates()].sort(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // brak localStorage (tryb prywatny) — stan po prostu nie przetrwa odświeżenia
      }
    });
  }

  shiftYear(delta: number): void {
    this.year.update((y) => y + delta);
  }

  setAllowance(value: number): void {
    if (!Number.isFinite(value) || value < 0) return;
    const year = String(this.year());
    this.allowanceByYear.update((all) => ({ ...all, [year]: Math.floor(value) }));
  }

  toggle(iso: IsoDate): void {
    const day = this.days().find((d) => d.iso === iso);
    if (!day || day.kind !== 'work') return;
    this.selectedDates.update((current) => {
      const next = new Set(current);
      if (!next.delete(iso)) next.add(iso);
      return next;
    });
  }

  addDays(dates: readonly IsoDate[]): void {
    this.selectedDates.update((current) => new Set([...current, ...dates]));
  }

  applyPlan(): void {
    this.addDays(this.plan().flatMap((b) => b.days));
  }

  clearYear(): void {
    const prefix = `${this.year()}-`;
    this.selectedDates.update((current) => new Set([...current].filter((iso) => !iso.startsWith(prefix))));
  }
}

function loadState(): PersistedState {
  // W grudniu planuje się już kolejny rok — nowym użytkownikom pokazujemy go od razu.
  const now = new Date();
  const defaultYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const fallback: PersistedState = { year: defaultYear, allowance: {}, selected: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        year: typeof parsed.year === 'number' ? parsed.year : fallback.year,
        allowance: parsed.allowance ?? {},
        selected: Array.isArray(parsed.selected) ? parsed.selected : [],
      };
    }
    return migrateLegacy(localStorage.getItem(LEGACY_KEY)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Dane z wersji 1 (Angular 15): `daysSelected` z polami day/month/year jako stringi. */
export function migrateLegacy(raw: string | null): PersistedState | null {
  if (!raw) return null;
  const legacy = JSON.parse(raw) as {
    lastSelectedYear?: number;
    daysSelected?: { day: string; month: string; year: string }[];
  };
  const selected = (legacy.daysSelected ?? [])
    .map((d) => toIso(new Date(Number(d.year), Number(d.month) - 1, Number(d.day))))
    .filter((iso) => !iso.includes('NaN'));
  return {
    year: legacy.lastSelectedYear ?? new Date().getFullYear(),
    allowance: {},
    selected: [...new Set(selected)],
  };
}
