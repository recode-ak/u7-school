import { describe, expect, test } from 'bun:test';
import type { StudyRecordStateName } from '@u7-scl/ui';
import { StudyStatus } from './study-status';

// Положение учёбы живой записи по её состоянию и карточке прогресса: «ждёт
// итога» важнее отставания; у итога, выбывшего и не начавшего учёбу статуса
// нет; причину отставания (пауза или темп) называет домен, порогов здесь нет;
// последнее занятие — только при учёбе и только если активность была.

type Card = Parameters<typeof StudyStatus.of>[1];

const card = (extra: Partial<Card> = {}): Card => ({
  lagLevel: 'on_track',
  hasActivity: true,
  hoursSinceLastActivity: 72,
  ...extra,
});

describe('статус учёбы', () => {
  test.each([
    ['в темпе', card(), { kind: 'onTrack' }, { hours: 72 }],
    [
      'пауза по причине домена: дни округлены',
      card({
        lagLevel: 'lagging',
        lagReason: 'pause',
        hoursSinceLastActivity: 100,
      }),
      { kind: 'pause', days: 4 },
      { hours: 100 },
    ],
    [
      'темп ниже группы: дней нет',
      card({
        lagLevel: 'lagging',
        lagReason: 'pace',
        hoursSinceLastActivity: 60,
      }),
      { kind: 'slowPace' },
      { hours: 60 },
    ],
    [
      'отстающий без причины — темп ниже группы',
      card({ lagLevel: 'lagging', hoursSinceLastActivity: 60 }),
      { kind: 'slowPace' },
      { hours: 60 },
    ],
    [
      'долгая пауза',
      card({ lagLevel: 'critical', hoursSinceLastActivity: 216 }),
      { kind: 'longPause', days: 9 },
      { hours: 216 },
    ],
  ] as const)('учится, %s', (_title, input, status, lastActivity) => {
    expect(StudyStatus.of('studying', input)).toEqual({ status, lastActivity });
  });

  test('активности не было — последнего занятия нет, статус остаётся', () => {
    const data = StudyStatus.of(
      'studying',
      card({ hasActivity: false, hoursSinceLastActivity: 0 }),
    );

    expect(data).toEqual({ status: { kind: 'onTrack' } });
  });

  test('программа пройдена: «ждёт итога» важнее отставания, последнее занятие остаётся', () => {
    const data = StudyStatus.of(
      'programDone',
      card({ lagLevel: 'critical', hoursSinceLastActivity: 216 }),
    );

    expect(data).toEqual({
      status: { kind: 'awaitsOutcome' },
      lastActivity: { hours: 216 },
    });
  });

  const NO_STATUS: StudyRecordStateName[] = [
    'waiting',
    'advanced',
    'notAdvanced',
    'unfinished',
    'left',
    'requested',
    'declined',
  ];

  test.each(NO_STATUS)(
    'запись %s: статуса и последнего занятия нет, как бы давно ни была активность',
    (state) => {
      const data = StudyStatus.of(
        state,
        card({ lagLevel: 'critical', hoursSinceLastActivity: 216 }),
      );

      expect(data).toEqual({});
    },
  );
});
