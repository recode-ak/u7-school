import { describe, expect, test } from 'bun:test';
import { StudyDuration } from './study-duration';

// Время на шаг словами: минуты, часы с минутами, нижняя граница в минуту.

describe('время на шаг', () => {
  test.each([
    [20 * 60 * 1000, '20 мин.'],
    [59 * 60 * 1000, '59 мин.'],
    [60 * 60 * 1000, '1 ч 00 мин.'],
    [(60 + 5) * 60 * 1000, '1 ч 05 мин.'],
    [(2 * 60 + 30) * 60 * 1000, '2 ч 30 мин.'],
  ])('%i мс — «%s»', (ms, expected) => {
    expect(StudyDuration.of(ms)).toBe(expected);
  });

  test('меньше минуты — не ноль, а одна минута', () => {
    expect(StudyDuration.of(0)).toBe('1 мин.');
    expect(StudyDuration.of(20 * 1000)).toBe('1 мин.');
  });
});
