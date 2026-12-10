import { describe, expect, test } from 'bun:test';
import { ProgressBar } from './progress-bar';

// Полоса прогресса в беседе: ширина 10, закрашено round(completed/total*10),
// подпись «X/Y». Пустой итог и выход числа за границы не роняют показ
// (старая `String.repeat` падала при `completed > total`).

describe('полоса прогресса', () => {
  test('6 из 10: шесть закрашенных клеток и подпись', () => {
    expect(ProgressBar.of(6, 10).text).toBe('[██████░░░░] 6/10');
  });

  test('ничего не пройдено и всё пройдено — пустая и полная полоса', () => {
    expect(ProgressBar.of(0, 5).text).toBe('[░░░░░░░░░░] 0/5');
    expect(ProgressBar.of(5, 5).text).toBe('[██████████] 5/5');
  });

  test.each([
    [1, 3, '[███░░░░░░░] 1/3'],
    [2, 3, '[███████░░░] 2/3'],
    [3, 4, '[████████░░] 3/4'],
  ])('округление до целой клетки: %i из %i', (completed, total, text) => {
    expect(ProgressBar.of(completed, total).text).toBe(text);
  });

  test('итог 0 — пустая полоса без деления на ноль', () => {
    expect(ProgressBar.of(0, 0).text).toBe('[░░░░░░░░░░] 0/0');
  });

  test('пройдено больше итога — полоса полная, число ограничено итогом', () => {
    expect(ProgressBar.of(12, 10).text).toBe('[██████████] 10/10');
  });

  test('итог 0, а пройдено больше — пустая полоса 0/0', () => {
    expect(ProgressBar.of(3, 0).text).toBe('[░░░░░░░░░░] 0/0');
  });

  test('отрицательное число — как ноль', () => {
    expect(ProgressBar.of(-3, 10).text).toBe('[░░░░░░░░░░] 0/10');
  });

  test.each([
    [3, 5, 60],
    [2, 3, 67],
    [5, 5, 100],
    [0, 5, 0],
    [0, 0, 0],
    [12, 10, 100],
  ])('процент пройденного: %i из %i — %i%%', (completed, total, percent) => {
    expect(ProgressBar.of(completed, total).percent).toBe(percent);
  });
});
