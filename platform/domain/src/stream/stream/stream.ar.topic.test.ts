import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { STUDENT_GROUP_KEY } from '../student-group.const';
import { StreamAr } from './stream.ar';
import { StreamEvents } from './stream.events';
import { STREAM, stored, T0, T1 } from './stream.fixture';
import type { StreamState } from './stream.state';

// Тема потока в группе студентов (Ф6, В1–В2, П-2): Ar только хранит факт и
// отвечает на вопросы — тему создаёт и удаляет внешний порт, его зовут ER и Job.
// Время — аргумент (DOM-14); срок удаления приходит готовым моментом: день
// школы считает UC (`SchoolDay`), Ar зон не знает.

const HANDLE = '-1001234567890:42';
const REMOVE_AT = Date.UTC(2026, 5, 8, 19);
const T2 = Date.UTC(2026, 5, 9, 19);

const restore = (
  status: StreamState['status'],
  extra: Partial<StreamState> = {},
) => StreamAr.restore(stored(status, extra));

const live = (removeAt?: number): Partial<StreamState> => ({
  topic:
    removeAt === undefined ? { handle: HANDLE } : { handle: HANDLE, removeAt },
});

describe('StreamAr.complete — тема и срок удаления', () => {
  it('поток без темы: completedAt = at, ключей темы нет, событие completed только с streamId', () => {
    const ar = restore('active');

    expectOk(ar.complete(T1, REMOVE_AT));

    const state = ar.snapshot();
    expect(state.status).toBe('completed');
    expect(state.completedAt).toBe(T1);
    expect('topic' in state).toBe(false);
    expect(ar.pullEvents()).toEqual([
      StreamEvents.completed.make({ streamId: STREAM }),
    ]);
  });

  it('тема жива: срок удаления записывается в topic.removeAt, handle прежний', () => {
    const ar = restore('active', live());

    expectOk(ar.complete(T1, REMOVE_AT));

    expect(ar.snapshot()).toEqual({
      ...stored('completed', {
        completedAt: T1,
        topic: { handle: HANDLE, removeAt: REMOVE_AT },
      }),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([
      StreamEvents.completed.make({ streamId: STREAM }),
    ]);
  });

  it('отказ (поток в наборе): ни completedAt, ни события', () => {
    const ar = restore('enrollment', live());

    expectErr(ar.complete(T1, REMOVE_AT), 'STREAM_NOT_ACTIVE');

    expect(ar.snapshot()).toEqual(stored('enrollment', live()));
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StreamAr — вопросы о теме', () => {
  it.each([
    ['набор, темы нет', 'enrollment', {}, true],
    ['идёт, темы нет', 'active', {}, true],
    ['завершён, темы нет: тема уже не нужна', 'completed', {}, false],
    ['в архиве, темы нет', 'archived', {}, false],
    ['идёт, тема есть', 'active', live(), false],
    ['идёт, тему уже удалили', 'active', { topicRemovedAt: T0 }, false],
  ] as const)('wantsTopic: %s → %s', (_, status, extra, expected) => {
    expect(restore(status, extra).wantsTopic()).toBe(expected);
  });

  it('hasLiveTopic / topicHandle: тема есть — handle из состояния; нет — undefined', () => {
    const withTopic = restore('active', live());
    const without = restore('active');

    expect(withTopic.hasLiveTopic()).toBe(true);
    expect(withTopic.topicHandle()).toBe(HANDLE);
    expect(without.hasLiveTopic()).toBe(false);
    expect(without.topicHandle()).toBeUndefined();
  });

  it('удалённая тема: isTopicRemoved, живой темы и handle нет', () => {
    const ar = restore('completed', { topicRemovedAt: T1 });

    expect(ar.isTopicRemoved()).toBe(true);
    expect(ar.hasLiveTopic()).toBe(false);
    expect(ar.topicHandle()).toBeUndefined();
  });

  it('isTopicRemoved: живая тема и поток без темы — false', () => {
    expect(restore('completed', live(REMOVE_AT)).isTopicRemoved()).toBe(false);
    expect(restore('completed').isTopicRemoved()).toBe(false);
  });

  it.each([
    ['до срока', REMOVE_AT - 1, false],
    ['ровно в срок', REMOVE_AT, true],
    ['после срока', REMOVE_AT + 1, true],
  ])('isTopicDue: %s', (_, at, expected) => {
    expect(restore('completed', live(REMOVE_AT)).isTopicDue(at)).toBe(expected);
  });

  it.each([
    ['срок не записан (поток не завершён)', 'active', live()],
    ['темы нет', 'completed', {}],
    ['тема уже удалена', 'completed', { topicRemovedAt: T0 }],
  ] as const)('isTopicDue: %s — false при любом at', (_, status, extra) => {
    expect(restore(status, extra).isTopicDue(Number.MAX_SAFE_INTEGER)).toBe(
      false,
    );
  });

  it('isTopicDue не смотрит на статус: поток уже в архиве, срок вышел — пора', () => {
    expect(restore('archived', live(REMOVE_AT)).isTopicDue(REMOVE_AT)).toBe(
      true,
    );
  });

  it('topicPlace: место темы в группе студентов; нет живой темы — undefined', () => {
    expect(restore('active', live()).topicPlace()).toEqual({
      community: STUDENT_GROUP_KEY,
      topic: HANDLE,
    });
    expect(restore('active').topicPlace()).toBeUndefined();
    expect(
      restore('completed', { topicRemovedAt: T1 }).topicPlace(),
    ).toBeUndefined();
  });
});

describe('StreamAr.attachTopic', () => {
  it('темы нет: attached, handle записан, version и updatedAt растут, событий нет', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.attachTopic(HANDLE, T1))).toBe('attached');

    expect(ar.snapshot()).toEqual({
      ...stored('enrollment', live()),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('тема уже привязана тем же handle: unchanged, без записи', () => {
    const ar = restore('enrollment', live());

    expect(expectOk(ar.attachTopic(HANDLE, T1))).toBe('unchanged');

    expect(ar.snapshot()).toEqual(stored('enrollment', live()));
  });
});

describe('StreamAr.releaseTopic — привязка снята без удаления (чужая тема)', () => {
  it('topic стирается, topicRemovedAt не ставится, события нет', () => {
    const ar = restore('completed', live(REMOVE_AT));

    expectOk(ar.releaseTopic(T2));

    const state = ar.snapshot();
    expect('topic' in state).toBe(false);
    expect('topicRemovedAt' in state).toBe(false);
    expect(state).toMatchObject({ updatedAt: T2, version: 1 });
    expect(ar.pullEvents()).toEqual([]);
    expect(ar.isTopicRemoved()).toBe(false);
  });
});

describe('StreamAr.markTopicRemoved — тему удалил бот', () => {
  it('живая тема: removed, topic стирается, topicRemovedAt = at, событие topicRemoved', () => {
    const ar = restore('completed', {
      completedAt: T1,
      ...live(REMOVE_AT),
    });

    expect(expectOk(ar.markTopicRemoved(T2))).toBe('removed');

    const state = ar.snapshot();
    expect('topic' in state).toBe(false);
    expect(state).toMatchObject({
      topicRemovedAt: T2,
      updatedAt: T2,
      version: 1,
    });
    expect(ar.isTopicRemoved()).toBe(true);
    expect(ar.hasLiveTopic()).toBe(false);
    expect(ar.pullEvents()).toEqual([
      StreamEvents.topicRemoved.make({ streamId: STREAM }),
    ]);
  });

  it('повтор: тема уже удалена — unchanged, topicRemovedAt прежний, события нет', () => {
    const ar = restore('completed', { topicRemovedAt: T1 });

    expect(expectOk(ar.markTopicRemoved(T2))).toBe('unchanged');

    expect(ar.snapshot()).toEqual(stored('completed', { topicRemovedAt: T1 }));
    expect(ar.pullEvents()).toEqual([]);
  });

  it('темы не было вовсе (или привязку сняли): unchanged — «удалённой» поток не становится', () => {
    const ar = restore('completed');

    expect(expectOk(ar.markTopicRemoved(T2))).toBe('unchanged');

    expect(ar.isTopicRemoved()).toBe(false);
    expect('topicRemovedAt' in ar.snapshot()).toBe(false);
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StreamAr.view — тема наружу не отдаётся', () => {
  it('живая тема: ни topic, ни handle в виде нет; completedAt отдаётся', () => {
    const view = restore('completed', {
      completedAt: T1,
      ...live(REMOVE_AT),
    }).view();

    expect('topic' in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain(HANDLE);
    expect(view.completedAt).toBe(T1);
  });

  it('удалённая тема: topicRemovedAt в виде нет', () => {
    const view = restore('completed', {
      completedAt: T1,
      topicRemovedAt: T2,
    }).view();

    expect('topicRemovedAt' in view).toBe(false);
  });
});
