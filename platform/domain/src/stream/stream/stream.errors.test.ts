import { describe, expect, it } from 'bun:test';
import { StreamErrors } from './stream.errors';

// Тексты и виды ошибок правки и создания: их видит человек (ТЕКСТ-1, ТЕКСТ-5,
// ТЕКСТ-6), поэтому значение — дословно.
describe('StreamErrors — ошибки', () => {
  it.each([
    [
      'START_IN_PAST',
      'validation',
      'Время старта уже прошло — укажи дату и время позже текущих',
    ],
    [
      'ENROLLMENT_FIELDS_LOCKED',
      'conflict',
      'Набор закрыт — дату старта больше не поменять',
    ],
    [
      'ENROLLMENT_KEY_CLOSED',
      'conflict',
      'Поток завершён — кодовое слово больше не меняют',
    ],
    ['ARCHIVED_READONLY', 'conflict', 'Поток в архиве — его не меняют'],
    [
      'STUDENTS_IN_PROGRESS',
      'conflict',
      'Нельзя завершить поток: есть студенты без исхода или заявки без решения. Сначала укажите исход каждому и решите по заявкам.',
    ],
  ] as const)('%s: вид %s, текст дословно', (name, kind, label) => {
    expect(StreamErrors[name]).toMatchObject({ kind, label });
  });
});
