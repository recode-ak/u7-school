import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { AlumniReviewDqs } from './alumni-review.dqs';
import type { AlumniCandidate } from './alumni-review.types';
import { SchoolDay } from './school-day';
import { StudentAr } from './student/student.ar';
import { DAY, STREAM, stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import type { GroupBasisFacts } from './student-group.types';

// Пересмотр выпускников (Ф7, В3, В4): кому пора и о ком спросить в этом
// прогоне. Основания считает `GroupBasesDqs` (их ветки — его тест), здесь — по
// одному случаю на ветку отбора и срока. Зона школы — Asia/Oral (UTC+5):
// полночь местного = 19:00 UTC накануне.

const SCHOOL_DAY = new SchoolDay(LocalZone.of('Asia/Oral'));
const MONTHS = 6;
const TERM = { day: SCHOOL_DAY, months: MONTHS };

/** Выпуск 10 января 2026 (15:00 по школе) и срок через 6 месяцев — начало 10 июля. */
const GRADUATED = Date.UTC(2026, 0, 10, 10);
const DUE = Date.UTC(2026, 6, 9, 19);

const OTHER_STREAM = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const USER_A = 'a0000000-0000-4000-8000-00000000000a';
const USER_B = 'b0000000-0000-4000-8000-00000000000b';
const USER_C = 'c0000000-0000-4000-8000-00000000000c';

type Choice = 'wants_next' | 'wants_repeat' | 'undecided';

const recordId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Запись-выпускник: `n` — отдельный uuid, остальное — поверх состояния. */
const graduate = (
  n: number,
  extra: Partial<StudentState> & { choice?: Choice } = {},
) => {
  const { choice = 'undecided', ...state } = extra;
  return StudentAr.restore(
    stored('advanced', {
      uuid: recordId(n),
      completedAt: GRADUATED,
      completionDetails: { nextPreference: choice },
      ...state,
    }),
  );
};

const studying = (n: number) =>
  StudentAr.restore(stored('active', { uuid: recordId(n) }));

const facts = (extra: Partial<GroupBasisFacts> = {}): GroupBasisFacts => ({
  schoolRoles: [],
  removedTopicStreamIds: new Set(),
  admittedByOrganizer: false,
  ...extra,
});

const candidate = (
  userId: string,
  records: readonly StudentAr[],
  extra: Partial<GroupBasisFacts> = {},
): AlumniCandidate => ({ userId, records, facts: facts(extra) });

const dqs = (...candidates: AlumniCandidate[]) =>
  new AlumniReviewDqs(candidates, TERM);

const ids = (list: readonly { userId: string }[]) =>
  list.map((one) => one.userId);

describe('AlumniReviewDqs.due — кому пора', () => {
  it('только graduate: срок вышел ровно в начале дня — в списке, с последним учебным моментом и сроком', () => {
    const result = dqs(candidate(USER_A, [graduate(1)])).due(DUE);

    expect(result).toEqual([
      { userId: USER_A, lastStudiedAt: GRADUATED, dueAt: DUE },
    ]);
  });

  it('срок не вышел — нет: за миллисекунду до начала дня', () => {
    expect(dqs(candidate(USER_A, [graduate(1)])).due(DUE - 1)).toEqual([]);
  });

  it('только wants_to_continue (тему потока удалили): в списке', () => {
    const result = dqs(
      candidate(USER_A, [graduate(1, { choice: 'wants_repeat' })], {
        removedTopicStreamIds: new Set([STREAM]),
      }),
    ).due(DUE);

    expect(ids(result)).toEqual([USER_A]);
  });

  it('оба основания (выбрал «дальше», тема жива): в списке', () => {
    const result = dqs(
      candidate(USER_A, [graduate(1, { choice: 'wants_next' })]),
    ).due(DUE);

    expect(ids(result)).toEqual([USER_A]);
  });

  it.each([
    ['живая запись', { records: [graduate(1), studying(2)], facts: {} }],
    [
      'роль школы',
      { records: [graduate(1)], facts: { schoolRoles: ['MENTOR' as const] } },
    ],
    [
      'решение организатора по заявке',
      { records: [graduate(1)], facts: { admittedByOrganizer: true } },
    ],
  ])('%s — основание не только от выпуска: не в списке', (_, one) => {
    expect(dqs(candidate(USER_A, one.records, one.facts)).due(DUE)).toEqual([]);
  });

  it('основания нет вовсе — не в списке: убранный организатором, выпускник с удалённой темой', () => {
    const removed = graduate(1, {
      alumniReview: { decision: 'removed', at: GRADUATED + 1 },
    });
    const topicGone = graduate(2, { streamId: OTHER_STREAM });

    const result = dqs(
      candidate(USER_A, [removed]),
      candidate(USER_B, [topicGone], {
        removedTopicStreamIds: new Set([OTHER_STREAM]),
      }),
    ).due(DUE + 400 * DAY);

    expect(result).toEqual([]);
  });

  it('«оставить» двигает срок: от момента решения, а последний учебный момент остаётся выпуском', () => {
    const kept = graduate(1, {
      alumniReview: { decision: 'kept', at: Date.UTC(2026, 3, 1, 10) },
    });
    // 2026-04-01 + 6 месяцев → начало 2026-10-01 по школе
    const keptDue = Date.UTC(2026, 8, 30, 19);
    const one = candidate(USER_A, [kept]);

    expect(dqs(one).due(DUE)).toEqual([]);
    expect(dqs(one).due(keptDue)).toEqual([
      { userId: USER_A, lastStudiedAt: GRADUATED, dueAt: keptDue },
    ]);
  });

  it('старая запись без completedAt берёт updatedAt', () => {
    const old = StudentAr.restore(
      stored('advanced', {
        uuid: recordId(1),
        completionDetails: { nextPreference: 'undecided' },
        updatedAt: GRADUATED,
      }),
    );

    expect(dqs(candidate(USER_A, [old])).due(DUE)).toEqual([
      { userId: USER_A, lastStudiedAt: GRADUATED, dueAt: DUE },
    ]);
  });

  it('несколько записей: последний учебный момент и срок — по последнему выпуску, убранная запись не считается', () => {
    const later = GRADUATED + 30 * DAY;
    const laterDue = SCHOOL_DAY.startOfDayAfterMonths(later, MONTHS);
    const removedLatest = graduate(3, {
      streamId: OTHER_STREAM,
      completedAt: GRADUATED + 90 * DAY,
      alumniReview: { decision: 'removed', at: GRADUATED + 91 * DAY },
    });

    const result = dqs(
      candidate(USER_A, [
        graduate(1),
        graduate(2, { completedAt: later }),
        removedLatest,
      ]),
    ).due(laterDue);

    expect(result).toEqual([
      { userId: USER_A, lastStudiedAt: later, dueAt: laterDue },
    ]);
  });

  it('порядок: срок по возрастанию, при равном сроке — по userId, как бы ни пришли кандидаты', () => {
    const early = graduate(1, { completedAt: GRADUATED - 20 * DAY });

    const result = dqs(
      candidate(USER_C, [graduate(2)]),
      candidate(USER_A, [graduate(3)]),
      candidate(USER_B, [early]),
    ).due(DUE + 400 * DAY);

    expect(ids(result)).toEqual([USER_B, USER_A, USER_C]);
  });
});

describe('AlumniReviewDqs.toAsk — о ком спросить в этом прогоне', () => {
  const one = () => candidate(USER_A, [graduate(1)]);
  /** Вопрос задали уже после наступления срока: 10 июля, 06:00 по школе. */
  const ASKED = DUE + 6 * 3_600_000;
  /** Через срок от вопроса: начало 10 января 2027 по школе. */
  const ASK_AGAIN = Date.UTC(2027, 0, 9, 19);

  it('раньше не спрашивали — все, кому пора', () => {
    const many = dqs(one(), candidate(USER_B, [graduate(2)]));

    expect(many.toAsk(DUE, undefined)).toEqual(many.due(DUE));
  });

  it('раньше не спрашивали, а срок не вышел — никого', () => {
    expect(dqs(one()).toAsk(DUE - 1, undefined)).toEqual([]);
  });

  it('срок наступил после прошлого вопроса — спрашиваем', () => {
    expect(ids(dqs(one()).toAsk(DUE, DUE - 10 * DAY))).toEqual([USER_A]);
  });

  it('в тот же день после вопроса — тишина', () => {
    expect(dqs(one()).toAsk(ASKED, ASKED)).toEqual([]);
  });

  it('не ответившие: пока срок от прошлого вопроса не вышел — тишина, в начале дня через срок — снова', () => {
    expect(dqs(one()).toAsk(ASK_AGAIN - 1, ASKED)).toEqual([]);
    expect(ids(dqs(one()).toAsk(ASK_AGAIN, ASKED))).toEqual([USER_A]);
  });

  it('в вопрос попадают только те, кому пора: один новый, второй уже спрошен', () => {
    const fresh = graduate(2, { completedAt: GRADUATED + 40 * DAY });
    const freshDue = SCHOOL_DAY.startOfDayAfterMonths(
      GRADUATED + 40 * DAY,
      MONTHS,
    );
    const both = dqs(one(), candidate(USER_B, [fresh]));

    expect(ids(both.toAsk(freshDue, ASKED))).toEqual([USER_B]);
  });

  it('«оставил» после вопроса: срок сдвинулся, через срок он снова новый — спрашиваем', () => {
    const keptAt = ASKED + 2 * DAY;
    const kept = candidate(USER_A, [
      graduate(1, { alumniReview: { decision: 'kept', at: keptAt } }),
    ]);
    const keptDue = SCHOOL_DAY.startOfDayAfterMonths(keptAt, MONTHS);

    expect(dqs(kept).toAsk(keptDue - 1, ASKED)).toEqual([]);
    expect(ids(dqs(kept).toAsk(keptDue, ASKED))).toEqual([USER_A]);
  });
});
