import { describe, expect, test } from 'bun:test';
import type { ReviewDirection } from '@u7-scl/domain/peer-review/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { ScopeReviewsScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  campaignId,
  MENTOR,
  PEER_A,
  STREAM_1,
  SUBJECT,
  userOf,
} from '../peer-review-campaigns.test-kit';
import { ReviewReceivedNotificationCode } from './review-received.ncode';

// Код уведомления адресату о новом отзыве: имя автора читается от имени
// адресата одним запросом, роль автора («кем приходится») — из направления
// в payload, поток для ссылки — из `scopeId`. Нет профиля автора — данные
// без имени. Получателя (`recipientId`) выбирает описание.

const REVIEW = '00000000-0000-4000-8000-0000000e0001';

const payloadOf = (direction: ReviewDirection = 'student_student') =>
  ({
    reviewId: REVIEW,
    campaignId: campaignId(1),
    scopeId: STREAM_1,
    authorId: PEER_A,
    recipientId: SUBJECT,
    direction,
  }) as const;

const code = new ReviewReceivedNotificationCode();

const stubOf = () =>
  new ReadStub().answer(
    GetUsersByIdsUcDef,
    ok([userOf(PEER_A, 'Пётр Одногруппников')]),
  );

describe('reviewReceived — данные', () => {
  test.each([
    ['student_student', 'classmate'],
    ['student_mentor', 'student'],
    ['mentor_student', 'mentor'],
  ] as const)(
    'направление %s — relation %s, имя автора из getUsersByIds',
    async (direction, relation) => {
      const stub = stubOf();

      const result = await code.load({
        payload: payloadOf(direction),
        read: stub.read,
      });

      expect(result).toEqual(ok({ name: 'Пётр Одногруппников', relation }));
    },
  );

  test('вызов один — getUsersByIds по authorId', async () => {
    const stub = stubOf();

    await code.load({ payload: payloadOf(), read: stub.read });

    expect(stub.calls).toEqual([
      { uc: 'getUsersByIds', input: { userIds: [PEER_A] } },
    ]);
  });

  test('профиля автора нет (пустой ответ) — данные без имени, уведомление уходит', async () => {
    const stub = stubOf().answer(GetUsersByIdsUcDef, ok([]));

    const result = await code.load({
      payload: payloadOf('mentor_student'),
      read: stub.read,
    });

    expect(result).toStrictEqual(ok({ relation: 'mentor' }));
  });

  test('в ответе чужой профиль — имени автора нет', async () => {
    const stub = stubOf().answer(
      GetUsersByIdsUcDef,
      ok([userOf(MENTOR, 'Алексей Ментор')]),
    );

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toStrictEqual(ok({ relation: 'classmate' }));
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

describe('reviewReceived — ссылка', () => {
  test('карточка этого отзыва в отзывах потока из scopeId', () => {
    const data = {
      name: 'Пётр Одногруппников',
      relation: 'classmate',
    } as const;

    expect(code.links(data, payloadOf())).toEqual([
      ScopeReviewsScreenDef.at({
        streamId: STREAM_1,
        page: 0,
        reviewId: REVIEW,
      }),
    ]);
  });
});
