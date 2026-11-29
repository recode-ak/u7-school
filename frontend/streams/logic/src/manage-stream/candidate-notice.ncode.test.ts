import { describe, expect, test } from 'bun:test';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { RemoveCandidateScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  CANDIDATE_NAME,
  CANDIDATE_RECORD,
  CANDIDATE_USER,
  candidateProfile,
  streamId,
  streamOf,
} from '../streams-world.test-kit';
import { CandidateNoticeNotificationCode } from './candidate-notice.ncode';

// Код уведомления ментору «Кандидат на снятие»: название потока и имя
// студента читаются от имени ментора, дни и `wasWarned` — из payload. Нет
// профиля студента — данные без имени (представление пишет «Студент»).
// Получателя (ментора потока) выбирает `listStreamMentors`. Ссылка — экран
// кандидата с потоком и записью из payload.

const STREAM = streamId(1);

const payloadOf = (extra: { days?: number; wasWarned?: boolean } = {}) => ({
  studentId: CANDIDATE_RECORD,
  userId: CANDIDATE_USER,
  streamId: STREAM,
  days: 7,
  wasWarned: false,
  ...extra,
});

const code = new CandidateNoticeNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(1)))
    .answer(GetUsersByIdsUcDef, ok([candidateProfile()]));

/** Вызовы по имени UC: порядок чтений коду не навязываем. */
const sortedCalls = (stub: ReadStub) =>
  [...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc));

describe('candidateNotice — данные', () => {
  test('имя и название — из чтений, дни и wasWarned — из payload', async () => {
    const stub = stubOf();

    const result = await code.load({
      payload: payloadOf({ days: 9, wasWarned: true }),
      read: stub.read,
    });

    expect(result).toEqual(
      ok({
        studentName: CANDIDATE_NAME,
        streamTitle: 'Поток 1',
        days: 9,
        wasWarned: true,
      }),
    );
  });

  test('вызовы — ровно getStream по streamId и getUsersByIds по userId студента', async () => {
    const stub = stubOf();

    await code.load({ payload: payloadOf(), read: stub.read });

    expect(sortedCalls(stub)).toEqual([
      { uc: 'getStream', input: { streamId: STREAM } },
      { uc: 'getUsersByIds', input: { userIds: [CANDIDATE_USER] } },
    ]);
  });

  test('профиля студента нет (пустой ответ) — данные без имени, уведомление уходит', async () => {
    const stub = stubOf().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toStrictEqual(
      ok({ streamTitle: 'Поток 1', days: 7, wasWarned: false }),
    );
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM });
    const stub = stubOf().answer(GetStreamUcDef, err(refused));

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toEqual(err(refused));
  });

  test('отказ getUsersByIds — отказ загрузки, уведомления нет', async () => {
    const refused = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Нет',
    });
    const stub = stubOf().answer(GetUsersByIdsUcDef, err(refused));

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toEqual(err(refused));
  });
});

describe('candidateNotice — ссылка', () => {
  test('экран кандидата с потоком и записью студента из payload', () => {
    const data = {
      studentName: CANDIDATE_NAME,
      streamTitle: 'Поток 1',
      days: 7,
      wasWarned: false,
    };

    expect(code.links(data, payloadOf())).toEqual([
      RemoveCandidateScreenDef.at({
        streamId: STREAM,
        studentId: CANDIDATE_RECORD,
      }),
    ]);
  });
});
