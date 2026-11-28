import { beforeEach, describe, expect, it } from 'bun:test';
import {
  type StreamState,
  StudentAr,
  type StudentState,
} from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamFilter } from '../stream.repo';
import { AcceptGroupJoinUc } from './accept-group-join.uc';
import {
  makeEnv,
  mentor,
  OTHER_ID,
  REQ,
  SCHOOL,
  STEP_1,
  STREAM,
  state,
  system,
  T0,
} from './stream-uc.fixture';

// Вступление в группу студентов: команда сигнала сообщества. Ветки решения
// (студент или посторонний, статусы потоков, один поток на ментора) — в тесте
// `OutsiderWatchDcs`; здесь — сборка: что читается, что регистрируется в UoW,
// кто вызывает.

const OUTSIDER = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';
const S = (n: number) =>
  `0b6f2c1e-8a4d-4f3b-9c2e-${String(n).padStart(12, '0')}`;

const recordOf = (
  status: StudentState['status'],
  userId = OUTSIDER,
): StudentAr =>
  StudentAr.restore({
    uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    streamId: STREAM,
    userId,
    enrolledAt: T0,
    status,
    currentStepId: STEP_1,
    steps: [],
    createdAt: T0,
    updatedAt: T0,
    version: 0,
  });

let env: ReturnType<typeof makeEnv>;

/**
 * Потоки лежат в фейке (`seed`), выборка отвечает с учётом фильтра, как
 * JSON-репозиторий: запись идёт со сверкой версии.
 */
const answerStreams = (...states: StreamState[]) => {
  env.streams.seed(...states);
  env.streams.findAll = async (filter: StreamFilter = {}) => {
    env.asked.filter = filter;
    return states
      .filter((s) => filter.status === undefined || s.status === filter.status)
      .map((s) => env.streams.restoredOrThrow(s.uuid));
  };
};

/** Записи пользователя отвечают `records`, как `students.findByUser`. */
const answerRecords = (...records: StudentAr[]) => {
  env.students.findByUser = async (userId: string) =>
    records.filter((record) => record.isOwnedBy(userId));
};

const ask = (
  input: { userId?: string } = {},
  caller: typeof system | typeof mentor = system,
) =>
  new AcceptGroupJoinUc(env.deps, StreamModuleDef).handle(input, caller, REQ);

const events = () =>
  env.ctx.published.map((event) => [event.name, event.payload]);

beforeEach(() => {
  env = makeEnv();
});

describe('AcceptGroupJoinUc', () => {
  it('посторонний: событие на потоке и запись потока, version растёт', async () => {
    answerStreams(state('active'));
    answerRecords(recordOf('abandoned'));

    expect(expectOk(await ask({ userId: OUTSIDER }))).toEqual({});
    expect(events()).toEqual([
      [
        'stream.stream.outsiderJoinedGroup',
        { streamId: STREAM, userId: OUTSIDER },
      ],
    ]);
    expect(env.streams.restoredOrThrow(STREAM).view().version).toBe(1);
  });

  it('студент с живой записью: тишина, поток не записан', async () => {
    answerStreams(state('active'));
    answerRecords(recordOf('enrolled'));

    expect(expectOk(await ask({ userId: OUTSIDER }))).toEqual({});
    expect(events()).toEqual([]);
    expect(env.streams.saved).toEqual([]);
  });

  it('без userId записи не читаются, событие без userId', async () => {
    answerStreams(state('active'));
    let asked = false;
    env.students.findByUser = async () => {
      asked = true;
      return [];
    };

    expectOk(await ask());

    expect(asked).toBe(false);
    expect(events()).toEqual([
      ['stream.stream.outsiderJoinedGroup', { streamId: STREAM }],
    ]);
  });

  it('два ментора — два потока записаны одной UoW (D-15)', async () => {
    answerStreams(
      state('enrollment', { uuid: S(1) }),
      state('active', { uuid: S(2), mentorId: OTHER_ID }),
    );
    answerRecords();

    expectOk(await ask({ userId: OUTSIDER }));

    expect(events()).toEqual([
      [
        'stream.stream.outsiderJoinedGroup',
        { streamId: S(1), userId: OUTSIDER },
      ],
      [
        'stream.stream.outsiderJoinedGroup',
        { streamId: S(2), userId: OUTSIDER },
      ],
    ]);
    expect(env.streams.saved.map((s) => s.uuid)).toEqual([S(1), S(2)]);
  });

  it('потоки спрашиваются школой приложения', async () => {
    answerStreams(state('active'));
    answerRecords();

    expectOk(await ask({ userId: OUTSIDER }));

    expect(env.asked.filter).toEqual({ schoolId: SCHOOL });
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано', async () => {
    answerStreams(state('active'));
    answerRecords();

    const res = await ask({ userId: OUTSIDER }, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
    expect(env.streams.saved).toEqual([]);
  });
});
