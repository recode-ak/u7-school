import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  CANDIDATE_NAME,
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { StudentLeftNotificationCode } from './student-left.ncode';

// Код уведомления ментору «Студент покинул учёбу»: название потока и имя
// ушедшего читаются от имени ментора. Получателя и пропуск по причине решает
// `listAbandonmentRecipients`. Нет профиля — данные без имени (представление
// пишет «Студент»). Ссылка — карточка потока из payload.

const STREAM = streamId(1);

const payload = {
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  who: 'self',
  cause: 'voluntary',
} as const;

const code = new StudentLeftNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

const sortedCalls = (stub: ReadStub) =>
  [...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc));

describe('studentLeft — данные', () => {
  test('имя ушедшего и название потока — из чтений; читаются getStream по streamId и getUsersByIds по userId', async () => {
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

  test('профиля нет (пустой ответ) — данные без имени, уведомление уходит', async () => {
    const stub = stubOf().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toStrictEqual(ok({ streamTitle: 'Поток 1' }));
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM });
    const stub = stubOf().answer(GetStreamUcDef, err(refused));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(err(refused));
  });

  test('отказ getUsersByIds — отказ загрузки, уведомления нет', async () => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = stubOf().answer(GetUsersByIdsUcDef, err(refused));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(err(refused));
  });
});

describe('studentLeft — ссылка', () => {
  test('карточка потока из payload', () => {
    expect(
      code.links(
        { studentName: CANDIDATE_NAME, streamTitle: 'Поток 1' },
        payload,
      ),
    ).toEqual([StreamCardScreenDef.at({ streamId: STREAM })]);
  });
});
