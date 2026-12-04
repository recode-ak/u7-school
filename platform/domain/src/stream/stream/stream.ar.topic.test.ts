import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { STUDENT_GROUP_KEY } from '../student-group.const';
import { StreamAr, TOPIC_ANNOUNCE_LEAD_MS } from './stream.ar';
import { StreamEvents } from './stream.events';
import { STREAM, stored, T1 } from './stream.fixture';
import type { StreamState } from './stream.state';

// Тема потока в группе студентов (–): Ar только хранит факт и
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
});

describe('StreamAr — вопросы о теме', () => {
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

  it('isTopicDue: срок наступил — пора (статус не смотрим); не записан — нет', () => {
    expect(restore('archived', live(REMOVE_AT)).isTopicDue(REMOVE_AT)).toBe(
      true,
    );
    expect(restore('archived', live(REMOVE_AT)).isTopicDue(REMOVE_AT - 1)).toBe(
      false,
    );
    expect(restore('active', live()).isTopicDue(Number.MAX_SAFE_INTEGER)).toBe(
      false,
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
  it('темы нет: attached, handle записан, version и updatedAt растут, событие topicAttached — повод приветствия', () => {
    const ar = restore('enrollment');

    expect(expectOk(ar.attachTopic(HANDLE, T1))).toBe('attached');

    expect(ar.snapshot()).toEqual({
      ...stored('enrollment', live()),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toMatchObject([
      { name: 'stream.stream.topicAttached', payload: { streamId: STREAM } },
    ]);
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

// Напоминание «тема скоро удалится»: за 2 суток до `removeAt` выпускникам без
// другого основания (получателей решает query). Окно — [removeAt − 2 сут,
// removeAt); раз на поток — отметка `topic.announcedAt`.
describe('StreamAr — напоминание об удалении темы', () => {
  const OPENS = REMOVE_AT - TOPIC_ANNOUNCE_LEAD_MS;

  it('TOPIC_ANNOUNCE_LEAD_MS — двое суток', () => {
    expect(TOPIC_ANNOUNCE_LEAD_MS).toBe(2 * 24 * 60 * 60 * 1000);
  });

  it('isTopicAnnounceDue: окно [removeAt − 2 сут, removeAt), статус не смотрим', () => {
    const ar = restore('archived', live(REMOVE_AT));

    expect(ar.isTopicAnnounceDue(OPENS - 1)).toBe(false);
    expect(ar.isTopicAnnounceDue(OPENS)).toBe(true);
    expect(ar.isTopicAnnounceDue(REMOVE_AT - 1)).toBe(true);
    expect(ar.isTopicAnnounceDue(REMOVE_AT)).toBe(false);
  });

  it('isTopicAnnounceDue: срока нет, темы нет, уже напомнили — нет', () => {
    expect(restore('active', live()).isTopicAnnounceDue(OPENS)).toBe(false);
    expect(restore('completed').isTopicAnnounceDue(OPENS)).toBe(false);
    expect(
      restore('completed', {
        topic: { handle: HANDLE, removeAt: REMOVE_AT, announcedAt: OPENS },
      }).isTopicAnnounceDue(OPENS + 1),
    ).toBe(false);
  });

  it('announceTopicRemoval в окне: announced, announcedAt = at, событие topicRemovalAnnounced', () => {
    const ar = restore('completed', live(REMOVE_AT));

    expect(expectOk(ar.announceTopicRemoval(OPENS))).toBe('announced');

    expect(ar.snapshot()).toEqual({
      ...stored('completed', {
        topic: { handle: HANDLE, removeAt: REMOVE_AT, announcedAt: OPENS },
      }),
      updatedAt: OPENS,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([
      StreamEvents.topicRemovalAnnounced.make({ streamId: STREAM }),
    ]);
  });

  it('announceTopicRemoval вне окна или повтор — unchanged без записи и события', () => {
    const early = restore('completed', live(REMOVE_AT));
    const again = restore('completed', {
      topic: { handle: HANDLE, removeAt: REMOVE_AT, announcedAt: OPENS },
    });

    expect(expectOk(early.announceTopicRemoval(OPENS - 1))).toBe('unchanged');
    expect(expectOk(again.announceTopicRemoval(OPENS + 1))).toBe('unchanged');

    expect(early.snapshot()).toEqual(stored('completed', live(REMOVE_AT)));
    expect(again.pullEvents()).toEqual([]);
    expect(early.pullEvents()).toEqual([]);
  });

  it('view: момент напоминания наружу не отдаётся', () => {
    const view = restore('completed', {
      topic: { handle: HANDLE, removeAt: REMOVE_AT, announcedAt: REMOVE_AT },
    }).view();

    expect(JSON.stringify(view)).not.toContain('announcedAt');
  });
});
