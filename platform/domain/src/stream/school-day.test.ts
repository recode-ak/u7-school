import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolDay } from './school-day';

// День школы: пара «календарный день `YYYY-MM-DD` ↔ момент» в зоне школы.
// Домен часов не читает — «сегодня» получает аргументом `at`.
// Asia/Oral — UTC+5 круглый год: полночь местного = 19:00 UTC накануне.

const ORAL = new SchoolDay(LocalZone.of('Asia/Oral'));
const TOKYO = new SchoolDay(LocalZone.of('Asia/Tokyo'));

describe('SchoolDay.startOf — начало дня школы', () => {
  it('день → полночь местного времени зоны школы', () => {
    expect(ORAL.startOf('2026-06-01')).toBe(Date.UTC(2026, 4, 31, 19));
  });

  it.each([
    ['несуществующий день', '2026-02-31'],
    ['месяц 13', '2026-13-01'],
    ['29 февраля в невисокосный год', '2026-02-29'],
    ['дата со временем', '2026-06-01T10:00'],
  ])('%s «%s» — undefined', (_, day) => {
    expect(ORAL.startOf(day)).toBeUndefined();
  });

  it('29 февраля в високосный год — существует', () => {
    expect(ORAL.startOf('2028-02-29')).toBe(Date.UTC(2028, 1, 28, 19));
  });

  it.each([
    ['America/Havana', '2026-03-08', Date.UTC(2026, 2, 8, 5)],
    ['Asia/Beirut', '2026-03-29', Date.UTC(2026, 2, 28, 22)],
  ] as const)(
    '%s: переход на летнее время съел полночь %s — начало дня, а не отказ',
    (zone, day, expected) => {
      const schoolDay = new SchoolDay(LocalZone.of(zone));

      expect(schoolDay.startOf(day)).toBe(expected);
      expect(schoolDay.dayOf(schoolDay.startOf(day) ?? Number.NaN)).toBe(day);
    },
  );

  it('дня в зоне нет вовсе (Pacific/Apia пропустила 30.12.2011) — undefined', () => {
    const apia = new SchoolDay(LocalZone.of('Pacific/Apia'));

    expect(apia.startOf('2011-12-30')).toBeUndefined();
  });
});

describe('SchoolDay.dayOf — день школы по моменту', () => {
  it('20:00 UTC (01:00 местного) — день школы уже следующий, хотя по UTC сутки те же', () => {
    expect(ORAL.dayOf(Date.UTC(2026, 5, 1, 20))).toBe('2026-06-02');
  });

  it('зона школы решает день: один момент — разные дни в Орале и Токио', () => {
    const at = Date.UTC(2026, 5, 1, 16);
    expect(ORAL.dayOf(at)).toBe('2026-06-01');
    expect(TOKYO.dayOf(at)).toBe('2026-06-02');
  });

  it('круг: день → начало → тот же день', () => {
    expect(ORAL.dayOf(ORAL.startOf('2026-12-31') ?? Number.NaN)).toBe(
      '2026-12-31',
    );
  });
});

// Срок удаления темы потока: день завершения + N дней, начало того
// дня по зоне школы. День считает домен, а не UTC: «сегодня» — по `at`.
describe('SchoolDay.startOfDayAfter — начало дня школы через N дней от момента', () => {
  it('день момента + N дней → полночь местного времени того дня', () => {
    // 2026-06-01 10:00 UTC = 15:00 по Уральску → 2026-06-08 → 2026-06-07 19:00 UTC
    expect(ORAL.startOfDayAfter(Date.UTC(2026, 5, 1, 10), 7)).toBe(
      Date.UTC(2026, 5, 7, 19),
    );
  });

  it('день школы, а не UTC: 20:00 UTC — это уже следующий день по Уральску', () => {
    // 2026-06-01 20:00 UTC = 01:00 2026-06-02 → +7 → 2026-06-09
    expect(ORAL.startOfDayAfter(Date.UTC(2026, 5, 1, 20), 7)).toBe(
      Date.UTC(2026, 5, 8, 19),
    );
  });
});

// Срок пересмотра выпускников: день момента + N календарных месяцев,
// начало того дня по зоне школы. Последнее число месяца подрезается.
describe('SchoolDay.startOfDayAfterMonths — начало дня школы через N месяцев от момента', () => {
  it.each([0, 1.5])(
    'срок %p — не положительное целое число месяцев: ошибка, а не молчаливая подмена',
    (months) => {
      expect(() =>
        ORAL.startOfDayAfterMonths(Date.UTC(2026, 5, 1, 10), months),
      ).toThrow();
    },
  );

  it('переход через границу года', () => {
    // 2026-11-15 + 3 → 2027-02-15
    expect(ORAL.startOfDayAfterMonths(Date.UTC(2026, 10, 15, 10), 3)).toBe(
      Date.UTC(2027, 1, 14, 19),
    );
  });

  it('конец месяца подрезается: 31 августа + 6 месяцев → 28 февраля невисокосного года', () => {
    expect(ORAL.startOfDayAfterMonths(Date.UTC(2026, 7, 31, 10), 6)).toBe(
      Date.UTC(2027, 1, 27, 19),
    );
  });

  it('високосный февраль: 31 августа + 6 месяцев → 29 февраля', () => {
    expect(ORAL.startOfDayAfterMonths(Date.UTC(2027, 7, 31, 10), 6)).toBe(
      Date.UTC(2028, 1, 28, 19),
    );
  });

  it('день школы, а не UTC: 20:00 UTC 31 августа — уже 1 сентября по Уральску', () => {
    // 2026-08-31 20:00 UTC = 01:00 2026-09-01 → +6 → 2027-03-01 → 2027-02-28 19:00 UTC
    expect(ORAL.startOfDayAfterMonths(Date.UTC(2026, 7, 31, 20), 6)).toBe(
      Date.UTC(2027, 1, 28, 19),
    );
  });

  it('зона школы решает момент: Токио (UTC+9) — другая полночь того же дня', () => {
    expect(TOKYO.startOfDayAfterMonths(Date.UTC(2026, 5, 1, 10), 6)).toBe(
      Date.UTC(2026, 10, 30, 15),
    );
  });
});
