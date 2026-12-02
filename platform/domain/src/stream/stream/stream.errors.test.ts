import { describe, expect, it } from 'bun:test';
import { StreamErrors } from './stream.errors';

// Тексты и виды ошибок правки и создания: их видит человек (ТЕКСТ-1, ТЕКСТ-5,
// ТЕКСТ-6), поэтому значение — дословно.
describe('StreamErrors — ошибки Ф2', () => {
  it.each([
    [
      'START_IN_PAST',
      'validation',
      'Дата старта уже прошла — выбери сегодняшний или более поздний день',
    ],
    [
      'ENROLLMENT_FIELDS_LOCKED',
      'conflict',
      'Набор закрыт — дату старта и кодовое слово больше не поменять',
    ],
    ['ARCHIVED_READONLY', 'conflict', 'Поток в архиве — его не меняют'],
  ] as const)('%s: вид %s, текст дословно', (name, kind, label) => {
    expect(StreamErrors[name]).toMatchObject({ kind, label });
  });
});
