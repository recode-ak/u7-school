import { describe, expect, it } from 'bun:test';
import { testUuid } from 'dmg-core/testing';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import type { StreamState } from './stream/stream.state';
import { StreamProgressDqs } from './stream-progress.dqs';
import { StudentAr } from './student/student.ar';
import { DAY, STREAM, stored, T0 } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { UserMentoringDqs } from './user-mentoring.dqs';

// Сводка человека «Менторство»: по потокам ментора и участникам этих
// потоков. Исход участия — `StudentAr.studyOutcome` (student.ar.test.ts), выбор
// записи человека в потоке — `OwnStudentDqs.inStream` (own-student.dqs.test.ts);
// здесь — раскладка по корзинам «статус + причина», счёт людей и `breakdown`
// (единый словарь исходов — как у шапки «Студентов»; считает `StreamProgressDqs`).

const SECOND_STREAM = testUuid(2, '22222222');
const UNKNOWN_STREAM = testUuid(9, '22222222');

const stream = (extra: Partial<StreamState> = {}) =>
  StreamAr.restore(streamStored('active', extra));

let counter = 0;
/** Запись человека `person` (1, 2, …) в потоке `streamId`. */
const record = (
  person: number,
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) => {
  counter += 1;
  return StudentAr.restore(
    stored(status, {
      uuid: testUuid(counter, 'a0000000'),
      userId: testUuid(person, 'b0000000'),
      streamId: STREAM,
      ...extra,
    }),
  );
};

const left = (cause: 'voluntary' | 'by_mentor' | 'inactivity') => ({
  abandonDetails: {
    who: cause === 'voluntary' ? ('self' as const) : ('mentor' as const),
    cause,
  },
});

const AT = T0 + 5 * DAY;
const ZERO = {
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};
const build = (streams: readonly StreamAr[], students: readonly StudentAr[]) =>
  new UserMentoringDqs(streams, students).build(AT);

describe('UserMentoringDqs.build — строка потока', () => {
  it('поток как есть: название, статус, старт, завершение; число людей и корзины исходов', () => {
    const completedStream = stream({
      status: 'completed',
      completedAt: T0 + 30 * DAY,
    });

    const [row] = build(
      [completedStream],
      [record(1, 'advanced'), record(2, 'unfinished')],
    ).streams;

    expect(row).toStrictEqual({
      streamId: STREAM,
      title: 'Поток JS-1',
      status: 'completed',
      startDate: completedStream.view().startDate,
      completedAt: T0 + 30 * DAY,
      students: 2,
      outcomes: [
        { status: 'advanced', count: 1 },
        { status: 'unfinished', count: 1 },
      ],
      breakdown: {
        total: 2,
        studying: 0,
        left: 0,
        passed: 1,
        notMastered: 0,
        unfinished: 1,
        awaitingOutcome: 0,
      },
    });
  });

  it('breakdown строки равен сводке StreamProgressDqs по записям того же потока (заявки и чужой поток не входят)', () => {
    const second = stream({ uuid: SECOND_STREAM });
    const mine = [
      record(1, 'active'),
      record(2, 'advanced'),
      record(3, 'abandoned', left('voluntary')),
      record(4, 'requested'),
    ];
    const foreign = record(5, 'active', { streamId: SECOND_STREAM });

    const { streams } = build([stream(), second], [...mine, foreign]);

    expect(streams.find((r) => r.streamId === STREAM)?.breakdown).toEqual(
      new StreamProgressDqs(stream(), mine).build(AT).summary,
    );
    expect(
      streams.find((r) => r.streamId === SECOND_STREAM)?.breakdown,
    ).toEqual(new StreamProgressDqs(second, [foreign]).build(AT).summary);
  });

  it('несколько потоков: у каждого свои участники и корзины', () => {
    const second = stream({ uuid: SECOND_STREAM, title: 'Поток JS-2' });

    const result = build(
      [stream(), second],
      [
        record(1, 'active'),
        record(2, 'active'),
        record(3, 'abandoned', {
          streamId: SECOND_STREAM,
          ...left('inactivity'),
        }),
      ],
    );
    const rowOf = (streamId: string) =>
      result.streams.find((row) => row.streamId === streamId);

    expect(rowOf(STREAM)).toMatchObject({
      students: 2,
      outcomes: [{ status: 'active', count: 2 }],
    });
    expect(rowOf(SECOND_STREAM)).toMatchObject({
      students: 1,
      outcomes: [{ status: 'abandoned', cause: 'inactivity', count: 1 }],
    });
  });

  it('порядок потоков — по startDate убыванию: свежие сверху, независимо от порядка входа', () => {
    const oldest = stream({ uuid: testUuid(3, '22222222'), startDate: T0 });
    const newest = stream({
      uuid: testUuid(4, '22222222'),
      startDate: T0 + 20 * DAY,
    });
    const middle = stream({
      uuid: testUuid(5, '22222222'),
      startDate: T0 + 10 * DAY,
    });

    const ids = build([oldest, newest, middle], []).streams.map(
      (row) => row.streamId,
    );

    expect(ids).toEqual([newest.uuid, middle.uuid, oldest.uuid]);
  });

  it('поток без участников — строка с students: 0 и пустыми корзинами; summary есть (people: 0)', () => {
    const result = build([stream()], []);

    expect(result.streams).toStrictEqual([
      {
        streamId: STREAM,
        title: 'Поток JS-1',
        status: 'active',
        startDate: stream().view().startDate,
        students: 0,
        outcomes: [],
        breakdown: ZERO,
      },
    ]);
    expect(result.summary).toStrictEqual({
      people: 0,
      outcomes: [],
      breakdown: ZERO,
    });
  });

  it('записи чужих потоков (не из списка потоков ментора) не считаются', () => {
    const [row] = build(
      [stream()],
      [record(1, 'active'), record(2, 'active', { streamId: UNKNOWN_STREAM })],
    ).streams;

    expect(row?.students).toBe(1);
  });
});

describe('UserMentoringDqs.build — корзины исходов «статус + причина»', () => {
  it('порядок корзин: статусы участника, у ушедших — без причины (старая запись), добровольно, снят ментором, за бездействие', () => {
    const result = build(
      [stream()],
      [
        record(9, 'abandoned'),
        record(1, 'unfinished'),
        record(2, 'abandoned', left('inactivity')),
        record(3, 'advanced'),
        record(4, 'abandoned', left('by_mentor')),
        record(5, 'not_advanced'),
        record(6, 'active'),
        record(7, 'abandoned', left('voluntary')),
        record(8, 'enrolled'),
      ],
    );

    expect(result.streams[0]?.outcomes).toStrictEqual([
      { status: 'enrolled', count: 1 },
      { status: 'active', count: 1 },
      { status: 'abandoned', count: 1 },
      { status: 'abandoned', cause: 'voluntary', count: 1 },
      { status: 'abandoned', cause: 'by_mentor', count: 1 },
      { status: 'abandoned', cause: 'inactivity', count: 1 },
      { status: 'advanced', count: 1 },
      { status: 'not_advanced', count: 1 },
      { status: 'unfinished', count: 1 },
    ]);
  });

  it('заявки и отклонённые не участники: ни в счёте людей, ни в корзинах', () => {
    const result = build(
      [stream()],
      [
        record(1, 'active'),
        record(2, 'requested'),
        record(3, 'declined', { declineReason: 'ПРИЧИНА-ОТКАЗА' }),
      ],
    );

    expect(result.streams[0]).toMatchObject({
      students: 1,
      outcomes: [{ status: 'active', count: 1 }],
    });
    expect(result.summary?.people).toBe(1);
    expect(JSON.stringify(result)).not.toContain('ПРИЧИНА-ОТКАЗА');
  });

  it('участник потока — самая новая запись человека: повтор потока не удваивает исход', () => {
    const result = build(
      [stream()],
      [
        record(1, 'abandoned', { enrolledAt: T0, ...left('voluntary') }),
        record(1, 'active', { enrolledAt: T0 + 10 * DAY }),
      ],
    );

    expect(result.streams[0]).toMatchObject({
      students: 1,
      outcomes: [{ status: 'active', count: 1 }],
    });
    expect(result.summary?.outcomes).toStrictEqual([
      { status: 'active', count: 1 },
    ]);
  });

  it.each(['requested', 'declined'] as const)(
    'поздняя %s при старой записи-участнике участие не стирает: человек считается по старой записи',
    (status) => {
      const result = build(
        [stream()],
        [
          record(1, 'advanced', { enrolledAt: T0 }),
          record(1, status, { enrolledAt: T0 + 10 * DAY }),
        ],
      );

      expect(result.streams[0]).toMatchObject({
        students: 1,
        outcomes: [{ status: 'advanced', count: 1 }],
      });
      expect(result.summary?.people).toBe(1);
    },
  );
});

describe('UserMentoringDqs.build — итоги summary', () => {
  it('потоков нет — пустой список и нет summary', () => {
    expect(build([], [])).toStrictEqual({ streams: [] });
    expect(build([], [record(1, 'active')])).toStrictEqual({ streams: [] });
  });

  it('people — различные люди по всем потокам; outcomes — суммы по участиям', () => {
    const second = stream({ uuid: SECOND_STREAM });

    const result = build(
      [stream(), second],
      [
        record(1, 'advanced'),
        record(2, 'active'),
        record(1, 'active', { streamId: SECOND_STREAM }),
      ],
    );

    expect(result.summary).toStrictEqual({
      people: 2,
      outcomes: [
        { status: 'active', count: 2 },
        { status: 'advanced', count: 1 },
      ],
      breakdown: {
        total: 3,
        studying: 2,
        left: 0,
        passed: 1,
        notMastered: 0,
        unfinished: 0,
        awaitingOutcome: 0,
      },
    });
  });

  it('summary.breakdown — сумма breakdown потоков: человек в двух потоках считается в каждом', () => {
    const second = stream({ uuid: SECOND_STREAM });

    const result = build(
      [stream(), second],
      [
        record(1, 'abandoned', left('voluntary')),
        record(2, 'active'),
        record(1, 'unfinished', { streamId: SECOND_STREAM }),
      ],
    );

    expect(result.summary?.breakdown).toEqual({
      total: 3,
      studying: 1,
      left: 1,
      passed: 0,
      notMastered: 0,
      unfinished: 1,
      awaitingOutcome: 0,
    });
    expect(result.summary?.people).toBe(2);
  });
});
