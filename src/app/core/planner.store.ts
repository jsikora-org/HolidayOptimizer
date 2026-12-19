import { computed, effect, Injectable, signal } from '@angular/core';
import { buildYear, groupByMonth } from './calendar';
import { IsoDate, toIso } from './dates';
import { BridgeTier, bridgeScore, bridgeTier, findBridges, freeStreaks, planBridges } from './optimizer';
import { carryOver, usedInYear, vacationBlocks } from './vacations';

const STORAGE_KEY = 'holiday-optimizer:v2';
const LEGACY_KEY = 'localData';
export const DEFAULT_ALLOWANCE = 26;

interface PersistedState {
  year: number;
  allowance: Record<string, number>;
  carryOverride: Record<string, number>;
  selected: IsoDate[];
  /** Dni urlopu już zgłoszone (podzbiór `selected`). */
  submitted: IsoDate[];
}

/** Stan planera: rok, pula i zaległy urlop per rok, dni urlopu i ich status. */
@Injectable({ providedIn: 'root' })
export class PlannerStore {
  private readonly initial = loadState();

  readonly today = toIso(new Date());
  readonly year = signal(this.initial.year);
  private readonly allowanceByYear = signal<Record<string, number>>(this.initial.allowance);
  private readonly carryByYear = signal<Record<string, number>>(this.initial.carryOverride);
  private readonly selectedDates = signal<ReadonlySet<IsoDate>>(new Set(this.initial.selected));
  private readonly submittedDates = signal<ReadonlySet<IsoDate>>(new Set(this.initial.submitted));

  readonly days = computed(() => buildYear(this.year()));
  readonly months = computed(() => groupByMonth(this.days()));
  readonly selected = this.selectedDates.asReadonly();
  readonly submitted = this.submittedDates.asReadonly();

  readonly allowance = computed(() => this.allowanceByYear()[this.year()] ?? DEFAULT_ALLOWANCE);
  readonly carryIsManual = computed(() => this.carryByYear()[this.year()] !== undefined);
  readonly carry = computed(() =>
    carryOver(
      {
        allowance: this.allowanceByYear(),
        carryOverride: this.carryByYear(),
        selected: this.selectedDates(),
        defaultAllowance: DEFAULT_ALLOWANCE,
      },
      this.year(),
    ),
  );
  readonly pool = computed(() => this.allowance() + this.carry());
  readonly used = computed(() => usedInYear(this.selectedDates(), this.year()));
  readonly remaining = computed(() => this.pool() - this.used());

  readonly blocks = computed(() => vacationBlocks(this.days(), this.selectedDates(), this.submittedDates()));
  readonly toSubmit = computed(() =>
    this.blocks().reduce((sum, b) => sum + b.days.filter((d) => !this.submittedDates().has(d)).length, 0),
  );

  /** Mostki w całym wybranym roku (także w bieżącym, żeby dało się odtworzyć/zaplanować cały rok). */
  readonly bridges = computed(() => findBridges(this.days(), this.selectedDates()));
  readonly plan = computed(() => planBridges(this.bridges(), Math.max(this.remaining(), 0)));
  readonly scoredPlan = computed(() =>
    this.plan().map((bridge) => {
      const score = bridgeScore(bridge);
      return { ...bridge, score, tier: bridgeTier(score) };
    }),
  );
  /** Dzień → poziom propozycji, do wyróżnienia w kalendarzu. */
  readonly suggested = computed(() => {
    const map = new Map<IsoDate, BridgeTier>();
    for (const bridge of this.scoredPlan()) for (const iso of bridge.days) map.set(iso, bridge.tier);
    return map;
  });
  readonly streaks = computed(() => freeStreaks(this.days(), this.selectedDates()));

  constructor() {
    effect(() => {
      const state: PersistedState = {
        year: this.year(),
        allowance: this.allowanceByYear(),
        carryOverride: this.carryByYear(),
        selected: [...this.selectedDates()].sort(),
        submitted: [...this.submittedDates()].sort(),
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

  setCarry(value: number): void {
    if (!Number.isFinite(value) || value < 0) return;
    const year = String(this.year());
    this.carryByYear.update((all) => ({ ...all, [year]: Math.floor(value) }));
  }

  /** Wraca do automatycznego wyliczania zaległego urlopu z poprzedniego roku. */
  resetCarry(): void {
    const year = String(this.year());
    this.carryByYear.update(({ [year]: _, ...rest }) => rest);
  }

  toggle(iso: IsoDate): void {
    const day = this.days().find((d) => d.iso === iso);
    if (!day || day.kind !== 'work') return;
    if (this.selectedDates().has(iso)) {
      this.removeDates([iso]);
    } else {
      this.addDays([iso]);
    }
  }

  addDays(dates: readonly IsoDate[]): void {
    this.selectedDates.update((current) => new Set([...current, ...dates]));
  }

  applyPlan(): void {
    this.addDays(this.plan().flatMap((b) => b.days));
  }

  /** Oznacza dni jako zgłoszone albo cofa zgłoszenie. */
  setSubmitted(dates: readonly IsoDate[], submitted: boolean): void {
    this.submittedDates.update((current) => {
      const next = new Set(current);
      for (const iso of dates) {
        if (submitted) next.add(iso);
        else next.delete(iso);
      }
      return next;
    });
  }

  clearYear(): void {
    const prefix = `${this.year()}-`;
    this.removeDates([...this.selectedDates()].filter((iso) => iso.startsWith(prefix)));
  }

  private removeDates(dates: readonly IsoDate[]): void {
    const drop = new Set(dates);
    this.selectedDates.update((current) => new Set([...current].filter((iso) => !drop.has(iso))));
    this.submittedDates.update((current) => new Set([...current].filter((iso) => !drop.has(iso))));
  }
}

function loadState(): PersistedState {
  // W grudniu planuje się już kolejny rok — nowym użytkownikom pokazujemy go od razu.
  const now = new Date();
  const defaultYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const fallback: PersistedState = { year: defaultYear, allowance: {}, carryOverride: {}, selected: [], submitted: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        year: typeof parsed.year === 'number' ? parsed.year : fallback.year,
        allowance: parsed.allowance ?? {},
        carryOverride: parsed.carryOverride ?? {},
        selected: Array.isArray(parsed.selected) ? parsed.selected : [],
        submitted: Array.isArray(parsed.submitted) ? parsed.submitted : [],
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
    carryOverride: {},
    selected: [...new Set(selected)],
    submitted: [],
  };
}
