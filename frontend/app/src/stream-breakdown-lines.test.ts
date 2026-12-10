import { describe, expect, test } from 'bun:test';
import { StreamBreakdownLines } from './stream-breakdown-lines';

// Строки разбивки студентов потока: те же слова, что в шапке «Студентов»
// (итоги — `ModuleOutcomeWords`), порядок — учатся, итоги, выбыли; нулевые
// строки скрыты. «Студентов — N» и статус потока в блок не входят: это
// шапка экрана, а не разбивка. Слова — зона этого класса, поэтому литералы здесь.

const ZERO = {
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};

describe('строки разбивки потока', () => {
  test('все нули — строк нет', () => {
    expect(StreamBreakdownLines.of(ZERO)).toEqual([]);
  });

  test('сводка потока без студентов не придумывает строк: total сам по себе строки не даёт', () => {
    expect(StreamBreakdownLines.of({ ...ZERO, total: 5 })).toEqual([]);
  });

  test('все поля заполнены — порядок: учатся, пройден, не освоен, не пройден, выбыли', () => {
    expect(
      StreamBreakdownLines.of({
        total: 20,
        studying: 6,
        passed: 5,
        notMastered: 4,
        unfinished: 3,
        left: 2,
        awaitingOutcome: 0,
      }),
    ).toEqual([
      '📚 учатся: 6',
      '✅ пройден: 5',
      '🟡 пройден, но не освоен: 4',
      '❌ не пройден: 3',
      '🚪 выбыли: 2',
    ]);
  });

  test('нулевые строки скрыты, остальные сохраняют порядок', () => {
    expect(
      StreamBreakdownLines.of({
        ...ZERO,
        total: 9,
        passed: 8,
        unfinished: 1,
      }),
    ).toEqual(['✅ пройден: 8', '❌ не пройден: 1']);
  });

  test('ждущие итога названы в строке «учатся», а не отдельной строкой', () => {
    expect(
      StreamBreakdownLines.of({
        ...ZERO,
        total: 3,
        studying: 3,
        awaitingOutcome: 2,
      }),
    ).toEqual(['📚 учатся: 3 (из них ⏳ ждут итога: 2)']);
  });

  test('ждущих итога нет — скобок нет', () => {
    expect(StreamBreakdownLines.of({ ...ZERO, total: 1, studying: 1 })).toEqual(
      ['📚 учатся: 1'],
    );
  });

  test('входная сводка не меняется', () => {
    const summary = { ...ZERO, total: 2, studying: 1, left: 1 };
    const before = { ...summary };

    StreamBreakdownLines.of(summary);

    expect(summary).toEqual(before);
  });
});
