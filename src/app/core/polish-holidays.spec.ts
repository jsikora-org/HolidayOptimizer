import { toIso } from './dates';
import { easterSunday, polishHolidays } from './polish-holidays';

describe('easterSunday', () => {
  it.each([
    [2019, '2019-04-21'],
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2038, '2038-04-25'],
  ])('%i → %s', (year, expected) => {
    expect(toIso(easterSunday(year))).toBe(expected);
  });
});

describe('polishHolidays', () => {
  it('liczy święta ruchome od Wielkanocy (2026)', () => {
    const h = polishHolidays(2026);
    expect(h.get('2026-04-06')).toBe('Poniedziałek Wielkanocny');
    expect(h.get('2026-05-24')).toBe('Zielone Świątki');
    expect(h.get('2026-06-04')).toBe('Boże Ciało');
  });

  it('Wigilia wolna dopiero od 2025', () => {
    expect(polishHolidays(2024).has('2024-12-24')).toBe(false);
    expect(polishHolidays(2025).get('2025-12-24')).toBe('Wigilia');
  });

  it('Trzech Króli wolne dopiero od 2011', () => {
    expect(polishHolidays(2010).has('2010-01-06')).toBe(false);
    expect(polishHolidays(2011).has('2011-01-06')).toBe(true);
  });

  it('ma 14 dni wolnych od 2025', () => {
    expect(polishHolidays(2026).size).toBe(14);
  });
});
