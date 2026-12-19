import { buildYear } from './calendar';
import { bridgeScore, bridgeTier, findBridges, freeStreaks, planBridges } from './optimizer';
import { migrateLegacy } from './planner.store';

describe('findBridges (2026)', () => {
  const days = buildYear(2026);
  const bridges = findBridges(days, new Set());

  it('Trzech Króli we wtorek → poniedziałek 5.01 daje 4 dni wolnego', () => {
    const bridge = bridges.find((b) => b.days.includes('2026-01-05'));
    expect(bridge).toMatchObject({ days: ['2026-01-05'], from: '2026-01-03', to: '2026-01-06', freeDays: 4 });
  });

  it('Boże Ciało w czwartek → piątek 5.06 daje 4 dni', () => {
    const bridge = bridges.find((b) => b.days.includes('2026-06-05'));
    expect(bridge?.freeDays).toBe(4);
    expect(bridge?.days).toEqual(['2026-06-05']);
  });

  it('sortuje od najbardziej opłacalnych', () => {
    for (let i = 1; i < bridges.length; i++) {
      expect(bridges[i - 1].efficiency).toBeGreaterThanOrEqual(bridges[i].efficiency);
    }
  });

  it('pomija luki przed datą notBefore', () => {
    const later = findBridges(days, new Set(), { notBefore: '2026-07-01' });
    expect(later.every((b) => b.days[0] >= '2026-07-01')).toBe(true);
  });

  it('nie rozważa luk dłuższych niż maxGap', () => {
    expect(bridges.every((b) => b.days.length <= 4)).toBe(true);
  });
});

describe('planBridges', () => {
  it('mieści się w puli urlopu', () => {
    const bridges = findBridges(buildYear(2026), new Set());
    const plan = planBridges(bridges, 3);
    expect(plan.reduce((sum, b) => sum + b.days.length, 0)).toBeLessThanOrEqual(3);
    expect(plan.length).toBeGreaterThan(0);
  });
});

describe('freeStreaks', () => {
  it('liczy dni urlopu w ciągu', () => {
    const streaks = freeStreaks(buildYear(2026), new Set(['2026-01-05']));
    expect(streaks[0]).toMatchObject({ from: '2026-01-03', to: '2026-01-06', length: 4, vacationDays: 1 });
  });
});

describe('migrateLegacy', () => {
  it('przenosi zaznaczone dni z wersji 1', () => {
    const raw = JSON.stringify({
      lastSelectedYear: 2023,
      daysSelected: [{ day: '2', month: '5', year: '2023' }],
      vacationDays: {},
    });
    expect(migrateLegacy(raw)).toEqual({ year: 2023, allowance: {}, carryOverride: {}, selected: ['2023-05-02'], submitted: [] });
  });
});

describe('bridgeScore', () => {
  it.each([
    [4, 80, 'top'],
    [3, 60, 'great'],
    [2.25, 45, 'ok'],
    [1.8, 36, 'low'],
    [7, 100, 'top'],
  ])('%f dni za 1 → %i%% (%s)', (efficiency, score, tier) => {
    expect(bridgeScore({ efficiency })).toBe(score);
    expect(bridgeTier(score)).toBe(tier);
  });
});
