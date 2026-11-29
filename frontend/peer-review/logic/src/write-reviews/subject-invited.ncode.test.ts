import { describe, expect, test } from 'bun:test';
import type { StudentOutcome } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef, StreamErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { ReviewCampaignScreenDef } from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  campaignId,
  MENTOR,
  STREAM_1,
  STREAM_TITLE,
  SUBJECT,
  streamOf,
} from '../peer-review-campaigns.test-kit';
import { SubjectInvitedNotificationCode } from './subject-invited.ncode';

// Код уведомления субъекту окна судьбы: название потока читается от имени
// получателя (`getStream` по `scopeId`), контекст и исход берутся из payload.
// Получателя (`subjectId`) выбирает описание, доставку — оболочка: их
// проверяют сквозные сценарии. Ссылка — кампания из payload.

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

const code = new SubjectInvitedNotificationCode();

const stubOf = () =>
  new ReadStub().answer(GetStreamUcDef, ok(streamOf(STREAM_1, STREAM_TITLE)));

describe('subjectInvited — данные', () => {
  test.each([
    'completed_passed',
    'completed_not_passed',
    'dropped',
    'never_started',
  ] as const)(
    'исход %s: контекст и исход из payload, название потока из getStream',
    async (outcome) => {
      const stub = stubOf();

      const result = await code.load({
        payload: payloadOf(outcome),
        read: stub.read,
      });

      expect(result).toEqual(
        ok({ context: 'stream_fate', title: STREAM_TITLE, outcome }),
      );
    },
  );

  test('вызовы — ровно getStream по scopeId из payload', async () => {
    const stub = stubOf();

    await code.load({ payload: payloadOf(), read: stub.read });

    expect(stub.calls).toEqual([
      { uc: 'getStream', input: { streamId: STREAM_1 } },
    ]);
  });

  test('отказ getStream — отказ загрузки, уведомления нет', async () => {
    const refused = StreamErrors.NOT_FOUND.make({ streamId: STREAM_1 });
    const stub = stubOf().answer(GetStreamUcDef, err(refused));

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toEqual(err(refused));
  });
});

describe('subjectInvited — ссылка', () => {
  test('экран кампании с кампанией из payload', () => {
    const data = {
      context: 'stream_fate',
      title: STREAM_TITLE,
      outcome: 'completed_passed',
    } as const;

    expect(code.links(data, payloadOf())).toEqual([
      ReviewCampaignScreenDef.at({ campaignId: CAMPAIGN }),
    ]);
  });
});
