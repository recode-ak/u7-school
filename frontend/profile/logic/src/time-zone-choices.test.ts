import { describe, expect, test } from 'bun:test';
import { TimeZoneVo } from '@u7-scl/kernel';
import * as v from 'valibot';
import { TimeZoneChoices } from './time-zone-choices';

// Список часовых поясов формы «Настройки»: значения — канонические имена
// `TimeZoneVo` (опечатка или псевдоним ловится здесь, а не при сохранении),
// метки — слова для человека; зона вне списка показывается своим именем.

describe('TimeZoneChoices — список зон', () => {
  test('каждое значение списка — канонический выход TimeZoneVo', () => {
    const zones = TimeZoneChoices.list();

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
});
