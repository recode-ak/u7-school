import { describe, expect, test } from 'bun:test';
import { SessionPlural } from './session-plural';

// Склонение числительных в текстах занятия: форму слова решают две последние
// цифры — 11–14 множественное, иначе последняя: 1, 2–4, 0 и 5–9.

describe('склонение часов (после «в течение»)', () => {
  test.each([
    [1, '1 часа'],
    [2, '2 часов'],
    [5, '5 часов'],
    [11, '11 часов'],
    [21, '21 часа'],
    [22, '22 часов'],
  ])('%i → «%s»', (count, text) => {
    expect(SessionPlural.hours(count)).toBe(text);
  });
});

describe('склонение минут (после «через» и в «N минут без действий»)', () => {
  test.each([
    [1, '1 минуту'],
    [2, '2 минуты'],
    [5, '5 минут'],
  ])('%i → «%s»', (count, text) => {
    expect(SessionPlural.minutes(count)).toBe(text);
  });
});
