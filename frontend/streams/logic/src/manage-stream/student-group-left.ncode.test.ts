import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  CANDIDATE_NAME,
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentGroupLeftNotificationCode } from './student-group-left.ncode';

// Код уведомления ментору «Студент покинул группу»: данные и ссылка — из общей
// части ухода (`LeftStudentCard`) по payload своего события `leftGroup`.
// Общие ветки ухода («профиля нет», «отказ чтения») проверяются в
// `student-left.ncode.test.ts` — это тот же помощник.

const STREAM = streamId(1);

const payload = {
  streamId: STREAM,
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
} as const;

const code = new StudentGroupLeftNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

const sortedCalls = (stub: ReadStub) =>
  [...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc));

describe('studentGroupLeft — данные', () => {
  test('имя студента и название потока — из чтений; читаются getStream по streamId и getUsersByIds по userId', async () => {
    const stub = stubOf();

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(
      ok({ studentName: CANDIDATE_NAME, streamTitle: 'Поток 1' }),
    );
    expect(sortedCalls(stub)).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
      { uc: 'getUsersByIds', input: { userIds: [CANDIDATE_USER] } },
    ]);
  });
});

describe('studentGroupLeft — ссылка', () => {
  test('карточка потока из payload', () => {
    expect(
      code.links(
        { studentName: CANDIDATE_NAME, streamTitle: 'Поток 1' },
        payload,
      ),
    ).toEqual([StreamCardScreenDef.at({ streamId: STREAM })]);
  });
});
