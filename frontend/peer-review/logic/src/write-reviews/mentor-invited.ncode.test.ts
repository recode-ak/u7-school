import { describe, expect, test } from 'bun:test';
import type { StudentOutcome } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { ReviewCampaignScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  campaignId,
  MENTOR,
  STREAM_1,
  STREAM_TITLE,
  SUBJECT,
  streamOf,
  userOf,
} from '../peer-review-campaigns.test-kit';
import { MentorInvitedNotificationCode } from './mentor-invited.ncode';

// Код уведомления ментору потока: название потока и имя подопечного читаются
// от имени получателя, контекст и исход — из payload. Нет профиля подопечного
// — данные без имени (представление подставит запасное слово). Ссылка —
// кампания из payload.

const CAMPAIGN = campaignId(1);

const payloadOf = (subjectOutcome: StudentOutcome = 'completed_passed') =>
  ({
    campaignId: CAMPAIGN,
    context: 'stream_fate',
    scopeId: STREAM_1,
    subjectId: SUBJECT,
    mentorId: MENTOR,
    subjectOutcome,
  }) as const;

const code = new MentorInvitedNotificationCode();

const stubOf = () =>
  new ReadStub()
    .answer(GetStreamUcDef, ok(streamOf(STREAM_1, STREAM_TITLE)))
    .answer(GetUsersByIdsUcDef, ok([userOf(SUBJECT, 'Иван Студентов')]));

/** Вызовы по имени UC: порядок чтений коду не навязываем. */
const sortedCalls = (stub: ReadStub) =>
  [...stub.calls].sort((a, b) => a.uc.localeCompare(b.uc));

describe('mentorInvited — данные', () => {
  test.each([
    'completed_passed',
    'completed_not_passed',
    'dropped',
    'never_started',
  ] as const)(
    'исход %s: контекст и исход из payload, название и имя из чтений',
    async (outcome) => {
      const stub = stubOf();

      const result = await code.load({
        payload: payloadOf(outcome),
        read: stub.read,
      });

      expect(result).toEqual(
        ok({
          context: 'stream_fate',
          title: STREAM_TITLE,
          outcome,
          name: 'Иван Студентов',
        }),
      );
    },
  );

  test('вызовы — ровно getStream по scopeId и getUsersByIds по subjectId', async () => {
    const stub = stubOf();

    await code.load({ payload: payloadOf(), read: stub.read });

    expect(sortedCalls(stub)).toEqual([
      { uc: 'getStream', input: { streamId: STREAM_1 } },
      { uc: 'getUsersByIds', input: { userIds: [SUBJECT] } },
    ]);
  });

  test('профиля подопечного нет (пустой ответ) — данные без имени, уведомление уходит', async () => {
    const stub = stubOf().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toStrictEqual(
      ok({
        context: 'stream_fate',
        title: STREAM_TITLE,
        outcome: 'completed_passed',
      }),
    );
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM_1 });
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

describe('mentorInvited — ссылка', () => {
  test('экран кампании с кампанией из payload', () => {
    const data = {
      context: 'stream_fate',
      title: STREAM_TITLE,
      outcome: 'dropped',
      name: 'Иван Студентов',
    } as const;

    expect(code.links(data, payloadOf('dropped'))).toEqual([
      ReviewCampaignScreenDef.at({ campaignId: CAMPAIGN }),
    ]);
  });
});
