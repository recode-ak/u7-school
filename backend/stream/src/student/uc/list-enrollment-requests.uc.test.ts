import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk, testUuid } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { ListEnrollmentRequestsUc } from './list-enrollment-requests.uc';
import {
  admin,
  DAY,
  makeEnv,
  mentor,
  OTHER_STREAM,
  otherMentor,
  owner,
  REQ,
  STREAM,
  streamOf,
  studentState,
  T0,
} from './student-uc.fixture';

// Ждущие заявки потока для ментора (решение 17): только `requested` этого
// потока, старые первыми; `requestedAt` — момент подачи (`enrolledAt`).
// Права — `StreamPolicy.canManage`: ментор потока или админ.

let env: ReturnType<typeof makeEnv>;
const list = (caller: Caller<StreamUser> = mentor, streamId: string = STREAM) =>
  new ListEnrollmentRequestsUc(env.deps, StreamModuleDef).handle(
    { streamId },
    caller,
    REQ,
  );

/** Запись `n` с отдельными uuid и userId, поданная через `days` дней после `T0`. */
const row = (
  n: number,
  status: Parameters<typeof studentState>[0],
  days: number,
  extra: Parameters<typeof studentState>[1] = {},
) =>
  studentState(status, {
    uuid: testUuid(n),
    userId: testUuid(100 + n),
    enrolledAt: T0 + days * DAY,
    ...extra,
  });

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(
    row(1, 'requested', 3),
    row(2, 'requested', 1),
    row(3, 'declined', 0),
    row(4, 'active', 0),
    row(5, 'abandoned', 0),
    row(6, 'requested', 0, { streamId: OTHER_STREAM }),
    row(7, 'requested', 2),
  );
});

describe('ListEnrollmentRequestsUc', () => {
  it('ментор: только ждущие заявки своего потока — без отклонённых, одобренных, ушедших и записей других потоков; старые первыми', async () => {
    expect(expectOk(await list())).toEqual({
      requests: [
        {
          studentId: testUuid(2),
          userId: testUuid(102),
          requestedAt: T0 + DAY,
        },
        {
          studentId: testUuid(7),
          userId: testUuid(107),
          requestedAt: T0 + 2 * DAY,
        },
        {
          studentId: testUuid(1),
          userId: testUuid(101),
          requestedAt: T0 + 3 * DAY,
        },
      ],
    });
  });

  it('админ, не ментор потока, видит тот же список', async () => {
    const res = expectOk(await list(admin));

    expect(res.requests.map((r) => r.studentId)).toEqual([
      testUuid(2),
      testUuid(7),
      testUuid(1),
    ]);
  });

  it('заявок нет — пустой список', async () => {
    env.students.findByStream = async () => [];

    expect(expectOk(await list())).toEqual({ requests: [] });
  });

  it.each([
    ['посторонний', otherMentor],
    ['студент потока', owner],
  ] as const)('%s — ACCESS_DENIED, список не отдаётся', async (_, caller) => {
    expectErr(await list(caller), 'ACCESS_DENIED');
  });

  it('потока нет — STREAM_NOT_FOUND', async () => {
    expectErr(
      await list(mentor, '99999999-9999-4999-8999-999999999997'),
      'STREAM_NOT_FOUND',
    );
  });
});
