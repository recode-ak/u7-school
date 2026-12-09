import { describe, expect, test } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import * as v from 'valibot';
import { StreamCardFields } from './stream-data';

// Метка данных экрана `sensitive` у `enrollmentKey` — в снимок экранов UI
// (`docs/state/openSchoolUi`) она не попадает, ничем кроме этого теста не
// держится. Остальные поля карточки открыты (умолчание, D-124 `dmg-core`).

describe('данные карточки потока: метки', () => {
  test('enrollmentKey помечен sensitive', () => {
    const schema = toJsonSchema(v.object(StreamCardFields)) as {
      properties: Record<string, { sensitive?: true }>;
    };
    expect(schema.properties.enrollmentKey?.sensitive).toBe(true);
  });
});
