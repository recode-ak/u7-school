import { describe, expect, test } from 'bun:test';
import { CountedNoun } from './counted-noun';

describe('склонение счётного существительного', () => {
  test.each([
    [0, 'модулей'],
    [1, 'модуль'],
    [2, 'модуля'],
    [5, 'модулей'],
    [11, 'модулей'],
    [14, 'модулей'],
    [21, 'модуль'],
    [22, 'модуля'],
    [25, 'модулей'],
    [111, 'модулей'],
  ])('%i — форма «%s»', (count, word) => {
    expect(CountedNoun.MODULES.text(count)).toBe(`${count} ${word}`);
  });

  test('уроки и шаги программы — те же формы', () => {
    expect(CountedNoun.LESSONS.text(2)).toBe('2 урока');
    expect(CountedNoun.STEPS.text(5)).toBe('5 шагов');
  });
});
