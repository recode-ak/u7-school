import { describe, expect, it } from 'bun:test';
import type { StreamProgressSummary } from './stream-progress.types';
import { StreamProgressSummaries } from './stream-progress-summary';

const summary = (
  over: Partial<StreamProgressSummary>,
): StreamProgressSummary => {
  const full = {
    total: 0,
    studying: 0,
    left: 0,
    passed: 0,
    notMastered: 0,
    unfinished: 0,
    awaitingOutcome: 0,
    ...over,
  };
  return full;
};

describe('StreamProgressSummaries.sum', () => {
  it('складывает поле за полем', () => {
    const total = StreamProgressSummaries.sum([
      summary({
        total: 6,
        studying: 3,
        left: 1,
        passed: 1,
        unfinished: 1,
        awaitingOutcome: 1,
      }),
      summary({ total: 3, studying: 1, passed: 1, notMastered: 1 }),
    ]);

    expect(total).toEqual({
      total: 9,
      studying: 4,
      left: 1,
      passed: 2,
      notMastered: 1,
      unfinished: 1,
      awaitingOutcome: 1,
    });
  });

  it('пустой список — все нули', () => {
    expect(StreamProgressSummaries.sum([])).toEqual(summary({}));
  });

  it('инварианты сохраняются: total — сумма исходов, awaitingOutcome — часть studying', () => {
    const parts = [
      summary({
        total: 4,
        studying: 2,
        left: 1,
        passed: 1,
        awaitingOutcome: 1,
      }),
      summary({ total: 3, studying: 2, notMastered: 1, awaitingOutcome: 2 }),
    ];

    const sum = StreamProgressSummaries.sum(parts);

    expect(sum.total).toBe(
      sum.studying + sum.left + sum.passed + sum.notMastered + sum.unfinished,
    );
    expect(sum.awaitingOutcome).toBeLessThanOrEqual(sum.studying);
  });

  it('входные сводки не меняются', () => {
    const first = summary({ total: 1, studying: 1 });
    StreamProgressSummaries.sum([first, summary({ total: 2, studying: 2 })]);
    expect(first).toEqual(summary({ total: 1, studying: 1 }));
  });
});
