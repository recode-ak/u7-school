import { describe, expect, test } from 'bun:test';
import type { Standing } from '@u7-scl/domain/stream/contract';
import { StandingMarks } from './standing-marks';

// Значок положения студента в списке потока и легенда к показанным значкам.
// Положение приходит из домена как есть, класс только подбирает значок и
// значки легенды; слова легенды — в представлении канала.

const ALL: readonly Standing[] = [
  'critical',
  'awaiting_outcome',
  'lagging',
  'on_track',
  'passed',
  'not_mastered',
  'unfinished',
  'left',
];

describe('StandingMarks — значок положения', () => {
  test.each([
    ['critical', '🛑'],
    ['awaiting_outcome', '⏳'],
    ['lagging', '⚠️'],
    ['on_track', '🏃'],
    ['passed', '✅'],
    ['not_mastered', '🟡'],
    ['unfinished', '❌'],
    ['left', '🚫'],
  ] as const)('положение %s — значок %s', (standing, mark) => {
    expect(StandingMarks.mark(standing)).toBe(mark);
  });
});

describe('StandingMarks — положение записи без списка потока', () => {
  test.each([
    ['advanced', 'on_track', 'passed'],
    ['notAdvanced', 'on_track', 'not_mastered'],
    ['unfinished', 'critical', 'unfinished'],
    ['left', 'critical', 'left'],
    ['programDone', 'lagging', 'awaiting_outcome'],
    ['waiting', 'on_track', 'on_track'],
    ['studying', 'on_track', 'on_track'],
    ['studying', 'lagging', 'lagging'],
    ['studying', 'critical', 'critical'],
  ] as const)(
    'состояние %s, отставание %s — положение %s',
    (state, lag, standing) => {
      expect(StandingMarks.standingOf(state, lag)).toBe(standing);
    },
  );
});

describe('StandingMarks — значки легенды', () => {
  test('все положения — по одному значку в порядке таблицы', () => {
    expect(StandingMarks.legend(ALL)).toEqual(
      ALL.map((standing) => ({ mark: StandingMarks.mark(standing), standing })),
    );
  });

  test('только показанные положения, повторы не удваивают; порядок — как у таблицы, не как у показа', () => {
    expect(
      StandingMarks.legend(['on_track', 'on_track', 'critical', 'on_track']),
    ).toEqual([
      { mark: '🛑', standing: 'critical' },
      { mark: '🏃', standing: 'on_track' },
    ]);
  });
});
