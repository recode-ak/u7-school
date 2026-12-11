import { describe, expect, test } from 'bun:test';
import { TimeZoneVo } from '@u7-scl/kernel';
import * as v from 'valibot';
import { TimeZoneChoices } from './time-zone-choices';

// Список часовых поясов экрана «Часовой пояс»: строки выбора
// `{timeZone, city, line, current}`. Имена — канонические значения `TimeZoneVo`
// (опечатка или псевдоним ловится здесь, а не при сохранении), строка
// описания — «город (смещение от UTC на момент): имя зоны» с учётом летнего
// времени, отмечена текущая зона; зона вне списка показывается своим именем.

/** Зима и лето 2026 года: у Берлина смещение разное. */
const WINTER = Date.UTC(2026, 0, 15, 12);
const SUMMER = Date.UTC(2026, 6, 15, 12);

describe('TimeZoneChoices — строки выбора', () => {
  test('каждая зона списка — канонический выход TimeZoneVo', () => {
    const rows = TimeZoneChoices.rows(WINTER, undefined);

    expect(rows.length).toBeGreaterThan(0);
    for (const { timeZone } of rows) {
      expect(v.parse(TimeZoneVo, timeZone)).toBe(timeZone);
    }
  });

  test('первая строка — зона школы: город, описание, зона не отмечена', () => {
    expect(TimeZoneChoices.rows(WINTER, undefined)[0]).toEqual({
      timeZone: 'Asia/Oral',
      city: 'Уральск',
      line: 'Уральск (UTC+5): Asia/Oral',
      current: false,
    });
  });

  test('отмечена только текущая зона; нет зоны или она вне списка — ни одной', () => {
    const marked = (current: string | undefined) =>
      TimeZoneChoices.rows(WINTER, current)
        .filter((row) => row.current)
        .map((row) => row.timeZone);

    expect(marked('Europe/Berlin')).toEqual(['Europe/Berlin']);
    expect(marked(undefined)).toEqual([]);
    expect(marked('Asia/Dubai')).toEqual([]);
  });

  test('UTC — строка без смещения и имени зоны: название и есть зона', () => {
    const utc = TimeZoneChoices.rows(WINTER, undefined).find(
      (row) => row.timeZone === 'UTC',
    );

    expect(utc).toEqual({
      timeZone: 'UTC',
      city: 'UTC',
      line: 'UTC',
      current: false,
    });
  });

  test('метка известной зоны — слово из списка', () => {
    expect(TimeZoneChoices.labelOf('Asia/Oral')).toBe('Уральск');
    expect(TimeZoneChoices.labelOf('Asia/Almaty')).toBe('Астана, Алматы');
  });

  test('зоны вне списка метки нет — имя как есть', () => {
    expect(TimeZoneChoices.labelOf('Asia/Dubai')).toBe('Asia/Dubai');
  });

  test.each([
    ['Europe/Berlin', WINTER, 'Берлин (UTC+1): Europe/Berlin'],
    ['Europe/Berlin', SUMMER, 'Берлин (UTC+2): Europe/Berlin'],
  ] as const)('описание %s на момент %p — «%s»', (zone, at, line) => {
    expect(
      TimeZoneChoices.rows(at, undefined).find((row) => row.timeZone === zone)
        ?.line,
    ).toBe(line);
  });

  test('зона школы — город по списку и смещение на момент, школа не первая в списке', () => {
    expect(TimeZoneChoices.school('Asia/Tashkent', WINTER)).toEqual({
      city: 'Ташкент',
      offset: 'UTC+5',
    });
  });

  test('зона школы вне списка — город её именем', () => {
    expect(TimeZoneChoices.school('Asia/Dubai', WINTER)).toEqual({
      city: 'Asia/Dubai',
      offset: 'UTC+4',
    });
  });

  test('смещение зоны на момент — подпись ядра', () => {
    expect(TimeZoneChoices.offsetOf('Asia/Dubai', SUMMER)).toBe('UTC+4');
  });
});
