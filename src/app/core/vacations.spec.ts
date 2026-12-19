import { buildYear } from './calendar';
import { AllowanceData, carryOver, vacationBlocks } from './vacations';

const data = (over: Partial<AllowanceData> = {}): AllowanceData => ({
  allowance: {},
  carryOverride: {},
  selected: new Set(),
  defaultAllowance: 26,
  ...over,
});

describe('carryOver', () => {
  it('0, gdy poprzedni rok nie ma żadnych danych', () => {
    expect(carryOver(data(), 2027)).toBe(0);
  });

  it('pula poprzedniego roku minus wykorzystane', () => {
    const selected = new Set(['2026-03-02', '2026-03-03', '2026-03-04']);
    expect(carryOver(data({ allowance: { 2026: 20 }, selected }), 2027)).toBe(17);
  });

  it('kumuluje zaległy z wcześniejszych lat', () => {
    const d = data({ allowance: { 2025: 26, 2026: 26 }, selected: new Set(['2025-03-03', '2026-03-02']) });
    expect(carryOver(d, 2027)).toBe(25 + 25);
  });

  it('ręczna wartość nadpisuje wyliczenie i propaguje się dalej', () => {
    const d = data({ allowance: { 2026: 26 }, carryOverride: { 2026: 4 } });
    expect(carryOver(d, 2026)).toBe(4);
    expect(carryOver(d, 2027)).toBe(30);
  });

  it('nie schodzi poniżej zera', () => {
    const selected = new Set(Array.from({ length: 10 }, (_, i) => `2026-03-${String(i + 2).padStart(2, '0')}`));
    expect(carryOver(data({ allowance: { 2026: 5 }, selected }), 2027)).toBe(0);
  });
});

describe('vacationBlocks', () => {
  const days = buildYear(2026);

  it('łączy dni urlopu rozdzielone weekendem w jeden blok', () => {
    const blocks = vacationBlocks(days, new Set(['2026-03-06', '2026-03-09']), new Set());
    expect(blocks).toEqual([
      { from: '2026-03-06', to: '2026-03-09', days: ['2026-03-06', '2026-03-09'], status: 'planned' },
    ]);
  });

  it('dzieli bloki na dniu roboczym bez urlopu i liczy status', () => {
    const blocks = vacationBlocks(days, new Set(['2026-03-02', '2026-03-04', '2026-03-05']), new Set(['2026-03-04']));
    expect(blocks.map((b) => b.status)).toEqual(['planned', 'mixed']);
  });
});
