import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { MessageAr } from './message.ar';
import { MessageEvents } from './message.events';
import { AT, stored, TEXT, U } from './message.fixture';

// Время — аргументом `at`, uuid — на входе (без Date.now и crypto).

const input = (over: Record<string, unknown> = {}) => ({
  uuid: U.message,
  fromUserId: U.alice,
  toUserId: U.bob,
  text: TEXT,
  ...over,
});

const sent = () =>
  MessageEvents.sent.make({
    messageId: U.message,
    fromUserId: U.alice,
    toUserId: U.bob,
  });

describe('MessageAr.create', () => {
  it('без ответа: state из входа и `at`, ключа replyTo нет; событие sent — только id, единожды', () => {
    const ar = expectOk(MessageAr.create(input(), AT));

    expect(ar.snapshot()).toEqual(stored());
    expect(ar.snapshot()).not.toHaveProperty('replyTo');
    expect(ar.pullEvents()).toEqual([sent()]);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('с ответом: replyTo сохраняется, событие то же — без текста и replyTo', () => {
    const ar = expectOk(MessageAr.create(input({ replyTo: U.other }), AT));

    expect(ar.snapshot()).toEqual(stored({ replyTo: U.other }));
    expect(ar.pullEvents()).toEqual([sent()]);
  });
});
