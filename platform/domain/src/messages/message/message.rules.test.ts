import { describe, expect, it } from 'bun:test';
import { userSubject } from '@u7-scl/domain/user/testing';
import { expectErr, expectOk } from 'dmg-core/testing';
import { MessageAr } from './message.ar';
import { stored, U } from './message.fixture';
import { MessageRules } from './message.rules';

const { recipientIsNotSelf, replyMatches, recipientReachable } =
  MessageRules.rules;

describe('MessageRules.recipientIsNotSelf', () => {
  it('разные люди — ok', () => {
    expectOk(
      recipientIsNotSelf.check({ fromUserId: U.alice, toUserId: U.bob }),
    );
  });

  it('отправитель и адресат совпадают — MESSAGE_RECIPIENT_IS_SELF (conflict) с payload', () => {
    const error = expectErr(
      recipientIsNotSelf.check({ fromUserId: U.alice, toUserId: U.alice }),
      'MESSAGE_RECIPIENT_IS_SELF',
    );
    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({ userId: U.alice });
  });
});

describe('MessageRules.replyMatches', () => {
  // Алиса отвечает Бобу: корректная цель — сообщение Боба Алисе.
  const base = { fromUserId: U.alice, toUserId: U.bob };
  const target = (over: Parameters<typeof stored>[0] = {}) =>
    MessageAr.restore(
      stored({ uuid: U.other, fromUserId: U.bob, toUserId: U.alice, ...over }),
    );

  it('ответа нет — ok', () => {
    expectOk(
      replyMatches.check({ ...base, replyTo: undefined, target: undefined }),
    );
  });

  it('цель — сообщение адресата мне — ok', () => {
    expectOk(
      replyMatches.check({ ...base, replyTo: U.other, target: target() }),
    );
  });

  it.each([
    { name: 'цели нет', found: undefined },
    { name: 'цель адресована не мне', found: target({ toUserId: U.carol }) },
    { name: 'цель написал не адресат', found: target({ fromUserId: U.carol }) },
  ])(
    '$name — MESSAGE_REPLY_TARGET_INVALID (conflict) с payload',
    ({ found }) => {
      const error = expectErr(
        replyMatches.check({ ...base, replyTo: U.other, target: found }),
        'MESSAGE_REPLY_TARGET_INVALID',
      );
      expect(error.kind).toBe('conflict');
      expect(error.payload).toEqual({ replyTo: U.other });
    },
  );
});

describe('MessageRules.recipientReachable', () => {
  const recipient = (directChannel?: 'blocked') =>
    userSubject({
      uuid: U.bob,
      roles: ['SUBSCRIBER'],
      ...(directChannel ? { directChannel } : {}),
    });

  it('адресат заблокировал бота — MESSAGE_RECIPIENT_UNREACHABLE (conflict) с toUserId', () => {
    const error = expectErr(
      recipientReachable.check({ recipient: recipient('blocked') }),
      'MESSAGE_RECIPIENT_UNREACHABLE',
    );
    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({ toUserId: U.bob });
  });

  it('запись без признака канала — ok', () => {
    expectOk(recipientReachable.check({ recipient: recipient() }));
  });
});
