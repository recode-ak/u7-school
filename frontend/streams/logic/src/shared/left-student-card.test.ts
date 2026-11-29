import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  CANDIDATE_NAME,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { LeftStudentCard } from './left-student-card';

// Общая часть двух уведомлений об уходе: название потока и имя ушедшего
// читаются от имени ментора по `streamId` и `userId` события, ссылка ведёт на
// карточку потока.

const STREAM = streamId(1);

const payload = { streamId: STREAM, userId: CANDIDATE_USER } as const;

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

const sortedCalls = (stub: ReadStub) =>
  [...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc));

describe('leftStudentCard — данные', () => {
  test('имя ушедшего и название потока — из чтений; читаются getStream по streamId и getUsersByIds по userId', async () => {
    const stub = stubOf();

    const result = await LeftStudentCard.data(stub.read, payload);

    expect(result).toEqual(
      ok({ studentName: CANDIDATE_NAME, streamTitle: 'Поток 1' }),
    );
    expect(sortedCalls(stub)).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
      { uc: 'getUsersByIds', input: { userIds: [CANDIDATE_USER] } },
    ]);
  });
});

describe('leftStudentCard — ссылка', () => {
  test('карточка потока из payload', () => {
    expect(LeftStudentCard.links(payload)).toEqual([
      StreamCardScreenDef.at({ streamId: STREAM }),
    ]);
  });
});
