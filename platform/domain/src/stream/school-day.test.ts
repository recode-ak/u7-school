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

  it('зона школы — не зона процесса: Токио (UTC+9) даёт другой момент', () => {
    expect(TOKYO.startOf('2026-06-01')).toBe(Date.UTC(2026, 4, 31, 15));
  });

  it('граница года', () => {
    expect(ORAL.startOf('2099-01-01')).toBe(Date.UTC(2098, 11, 31, 19));
  });

  it.each([
    ['несуществующий день', '2026-02-31'],
    ['месяц 13', '2026-13-01'],
    ['29 февраля в невисокосный год', '2026-02-29'],
    ['не дата', 'завтра'],
    ['дата со временем', '2026-06-01T10:00'],
    ['пустая строка', ''],
  ])('%s «%s» — undefined', (_, day) => {
    expect(ORAL.startOf(day)).toBeUndefined();
  });

  it('29 февраля в високосный год — существует', () => {
    expect(ORAL.startOf('2028-02-29')).toBe(Date.UTC(2028, 1, 28, 19));
  });

  it.each([
    ['America/Santiago', '2026-09-06', Date.UTC(2026, 8, 6, 4)],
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
  it('начало дня школы → этот день', () => {
    expect(ORAL.dayOf(Date.UTC(2026, 4, 31, 19))).toBe('2026-06-01');
  });

  it('23:59:59.999 местного → ещё тот же день', () => {
    expect(ORAL.dayOf(Date.UTC(2026, 5, 1, 18, 59, 59, 999))).toBe(
      '2026-06-01',
    );
  });

  it('00:00 местного → уже следующий день', () => {
    expect(ORAL.dayOf(Date.UTC(2026, 5, 1, 19))).toBe('2026-06-02');
  });

  it('старый поток со временем (12:00 UTC = 17:00 местного) → его день', () => {
    expect(ORAL.dayOf(Date.UTC(2026, 5, 1, 12))).toBe('2026-06-01');
  });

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

  it('0 дней — начало дня самого момента', () => {
    expect(ORAL.startOfDayAfter(Date.UTC(2026, 5, 1, 10), 0)).toBe(
      Date.UTC(2026, 4, 31, 19),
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
  it('день момента + N месяцев → полночь местного времени того дня', () => {
    // 2026-06-01 10:00 UTC = 15:00 по Уральску → 2026-12-01 → 2026-11-30 19:00 UTC
    expect(ORAL.startOfDayAfterMonths(Date.UTC(2026, 5, 1, 10), 6)).toBe(
      Date.UTC(2026, 10, 30, 19),
    );
  });

  it.each([0, -1, 1.5, Number.NaN])(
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

// Номер дня и недели школы: ключи для подсчёта «дней занятий» и «недель» (Р-7).
// Считает зона школы, а не UTC. Неделя — с понедельника; 2026-06-01 — понедельник.

const DAY_MS = 24 * 3_600_000;

describe('SchoolDay.dayNumber — номер дня школы', () => {
  it('число суток от 1970-01-01 по дню школы', () => {
    expect(ORAL.dayNumber(Date.UTC(2026, 5, 1, 12))).toBe(
      Date.UTC(2026, 5, 1) / DAY_MS,
    );
    expect(ORAL.dayNumber(Date.UTC(1970, 0, 1, 12))).toBe(0);
  });

  it('любой момент дня даёт один номер: от полуночи до 23:59:59.999 местного', () => {
    const first = ORAL.dayNumber(Date.UTC(2026, 4, 31, 19));
    const last = ORAL.dayNumber(Date.UTC(2026, 5, 1, 18, 59, 59, 999));

    expect(last).toBe(first);
  });

  it('соседние сутки — соседние номера', () => {
    const monday = ORAL.dayNumber(Date.UTC(2026, 5, 1, 12));
    const tuesday = ORAL.dayNumber(Date.UTC(2026, 5, 2, 12));

    expect(tuesday).toBe(monday + 1);
  });

  it('день школы, а не UTC: 18:30 и 19:30 UTC одних UTC-суток — разные дни по Уральску', () => {
    const before = ORAL.dayNumber(Date.UTC(2026, 5, 1, 18, 30));
    const after = ORAL.dayNumber(Date.UTC(2026, 5, 1, 19, 30));

    expect(after).toBe(before + 1);
  });

  it('граница года: 31 декабря → 1 января — соседние номера', () => {
    const lastDay = ORAL.dayNumber(Date.UTC(2026, 11, 31, 12));
    const firstDay = ORAL.dayNumber(Date.UTC(2027, 0, 1, 12));

    expect(firstDay).toBe(lastDay + 1);
  });

  it('зона школы решает: один момент — разные номера в Орале и Токио', () => {
    const at = Date.UTC(2026, 5, 1, 16);

    expect(TOKYO.dayNumber(at)).toBe(ORAL.dayNumber(at) + 1);
  });
});

describe('SchoolDay.weekNumber — номер недели школы', () => {
  it('понедельник 00:00 и воскресенье 23:59:59.999 местного — одна неделя', () => {
    const monday = ORAL.weekNumber(Date.UTC(2026, 4, 31, 19));
    const sunday = ORAL.weekNumber(Date.UTC(2026, 5, 7, 18, 59, 59, 999));

    expect(sunday).toBe(monday);
  });

  it('пара «воскресенье → понедельник» даёт соседние недели', () => {
    const sunday = ORAL.weekNumber(Date.UTC(2026, 5, 7, 12));
    const monday = ORAL.weekNumber(Date.UTC(2026, 5, 8, 12));

    expect(monday).toBe(sunday + 1);
  });

  it('неделя начинается с понедельника: среда и вторник следующей недели — соседние недели', () => {
    const wednesday = ORAL.weekNumber(Date.UTC(2026, 5, 3, 12));
    const nextTuesday = ORAL.weekNumber(Date.UTC(2026, 5, 9, 12));

    expect(nextTuesday).toBe(wednesday + 1);
  });

  it('граница года: четверг 31.12.2026 и пятница 01.01.2027 — одна неделя, понедельник 04.01 — следующая', () => {
    const thursday = ORAL.weekNumber(Date.UTC(2026, 11, 31, 12));
    const friday = ORAL.weekNumber(Date.UTC(2027, 0, 1, 12));
    const monday = ORAL.weekNumber(Date.UTC(2027, 0, 4, 12));

    expect(friday).toBe(thursday);
    expect(monday).toBe(thursday + 1);
  });

  it('день школы, а не UTC: воскресенье 20:00 UTC — уже понедельник по Уральску, следующая неделя', () => {
    const sundayEvening = ORAL.weekNumber(Date.UTC(2026, 5, 7, 18));
    const mondayNight = ORAL.weekNumber(Date.UTC(2026, 5, 7, 20));

    expect(mondayNight).toBe(sundayEvening + 1);
  });

  it('зона школы решает: один момент — разные недели в Орале и Токио', () => {
    // Воскресенье 21:00 в Орале, понедельник 01:00 в Токио.
    const at = Date.UTC(2026, 5, 7, 16);

    expect(TOKYO.weekNumber(at)).toBe(ORAL.weekNumber(at) + 1);
  });
});
