import { describe, expect, test } from 'bun:test';
import { TimeZoneVo } from '@u7-scl/kernel';
import * as v from 'valibot';
import { TimeZoneChoices } from './time-zone-choices';

// Список часовых поясов формы «Настройки»: значения — канонические имена
// `TimeZoneVo` (опечатка или псевдоним ловится здесь, а не при сохранении),
// метки — город и смещение от UTC на момент (летнее время учтено); зона вне
// списка показывается своим именем.

/** Зима и лето 2026 года: у Берлина смещение разное. */
const WINTER = Date.UTC(2026, 0, 15, 12);
const SUMMER = Date.UTC(2026, 6, 15, 12);

describe('TimeZoneChoices — список зон', () => {
  test('каждое значение списка — канонический выход TimeZoneVo', () => {
    const zones = TimeZoneChoices.list(WINTER);

    expect(zones.length).toBeGreaterThan(0);
    for (const { value } of zones) {
      expect(v.parse(TimeZoneVo, value)).toBe(value);
    }
  });

  test('метка известной зоны — слово из списка', () => {
    expect(TimeZoneChoices.labelOf('Asia/Oral')).toBe('Уральск');
    expect(TimeZoneChoices.labelOf('Asia/Almaty')).toBe('Астана, Алматы');
  });

  test('зоны вне списка метки нет — имя как есть', () => {
    expect(TimeZoneChoices.labelOf('Asia/Dubai')).toBe('Asia/Dubai');
  });

  test.each([
    ['Asia/Oral', WINTER, 'Уральск (UTC+5)'],
    ['Europe/Berlin', WINTER, 'Берлин (UTC+1)'],
    ['Europe/Berlin', SUMMER, 'Берлин (UTC+2)'],
    ['UTC', SUMMER, 'UTC'],
  ] as const)('вариант %s на момент %p — «%s»', (zone, at, label) => {
    expect(
      TimeZoneChoices.list(at).find((choice) => choice.value === zone)?.label,
    ).toBe(label);
  });

  test('смещение зоны на момент — подпись ядра', () => {
    expect(TimeZoneChoices.offsetOf('Asia/Dubai', SUMMER)).toBe('UTC+4');
  });
});
