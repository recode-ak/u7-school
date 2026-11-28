import { describe, expect, test } from 'bun:test';
import { InactivityTexts } from './inactivity-texts';

// Склонение дней в сообщениях о бездействии: форму решают две последние
// цифры — 11–14 множества, иначе 1 — «один», 2–4 — «два», 0 и 5–9 — множества.

describe('InactivityTexts.days', () => {
  test.each([
    [1, '1 день'],
    [2, '2 дня'],
    [4, '4 дня'],
    [5, '5 дней'],
    [11, '11 дней'],
    [21, '21 день'],
    [22, '22 дня'],
    [111, '111 дней'],
  ])('%i → «%s»', (days, words) => {
    expect(InactivityTexts.days(days)).toBe(words);
  });
});
