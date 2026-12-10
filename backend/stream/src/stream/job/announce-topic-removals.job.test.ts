import { beforeEach, describe, expect, it } from 'bun:test';
import { AnnounceTopicRemovalsJobDef } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import { makeTopicEnv } from '../stream-topics-uc.fixture';
import { state, T0 } from '../uc/stream-uc.fixture';
import { AnnounceTopicRemovalsJob } from './announce-topic-removals.job';

// Job «напомнить об удалении тем»: раз в сутки (09:00 по школе) отмечает
// потоки, чья тема удалится в ближайшие двое суток, — событие
// `topicRemovalAnnounced` ведёт к личному напоминанию выпускникам. Окно и
// «раз на поток» — вопрос Ar (`platform/domain/src/stream/stream/stream.ar.test.ts`), выборка — контракт
// репозитория (`stream.json-repo.test.ts`); фейк отдаёт то же по предикату.
// Порт тем не трогает.

const DAY = 24 * 60 * 60 * 1000;
// 09.06 04:00 UTC = 09:00 по школе; тема удалится 11.06 (00:00 по школе).
const NOW = Date.UTC(2026, 5, 9, 4);
const REMOVE_AT = Date.UTC(2026, 5, 10, 19);

const streamId = (n: number) => `00000000-0000-4000-8000-00000000020${n}`;
const handleOf = (n: number) => `-1001234567890:${n}`;

/** Завершённый (или в архиве) поток `n`: тема жива, удалится в `removeAt`. */
const live = (
  n: number,
  removeAt = REMOVE_AT,
  status: 'completed' | 'archived' = 'completed',
) =>
  state(status, {
    uuid: streamId(n),
    completedAt: T0,
    topic: { handle: handleOf(n), removeAt },
  });

let env: ReturnType<typeof makeTopicEnv>;

async function sweep(at = NOW) {
  env.ctx.setNow(at);
  const job = new AnnounceTopicRemovalsJob(env.deps, StreamModuleDef);
  return expectOk(await job.handle(Trace.forJob(AnnounceTopicRemovalsJobDef)));
}
const stored = (n: number) =>
  env.streams.restoredOrThrow(streamId(n)).snapshot();
const eventsOf = () =>
  env.ctx.published.map((event) => [event.name, event.payload]);
const announced = (n: number) => [
  'stream.stream.topicRemovalAnnounced',
  { streamId: streamId(n) },
];

beforeEach(() => {
  env = makeTopicEnv();
});

describe('AnnounceTopicRemovalsJob', () => {
  it('тема удалится через двое суток: отметка announcedAt, событие topicRemovalAnnounced; поток в архиве — тоже; тема цела', async () => {
    env.streams.seed(live(1), live(2, REMOVE_AT, 'archived'));

    expect(await sweep()).toEqual({ processed: 2, failed: 0 });

    expect(stored(1).topic).toEqual({
      handle: handleOf(1),
      removeAt: REMOVE_AT,
      announcedAt: NOW,
    });
    expect(stored(2).topic?.announcedAt).toBe(NOW);
    expect(eventsOf()).toEqual([announced(1), announced(2)]);
    expect(env.topics.calls).toEqual([]);
  });

  it('до удаления больше двух суток, тема без срока, темы нет — поток не затронут', async () => {
    env.streams.seed(
      live(1, REMOVE_AT + DAY),
      state('active', { uuid: streamId(2), topic: { handle: handleOf(2) } }),
      state('completed', { uuid: streamId(3), topicRemovedAt: T0 }),
    );

    expect(await sweep()).toEqual({ processed: 0, failed: 0 });

    expect(env.streams.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('повторный прогон на следующее утро пуст: напоминание раз на поток', async () => {
    env.streams.seed(live(1));
    await sweep();

    expect(await sweep(NOW + DAY)).toEqual({ processed: 0, failed: 0 });

    expect(eventsOf()).toEqual([announced(1)]);
    expect(stored(1).topic?.announcedAt).toBe(NOW);
  });

  it('запись одного потока упала — failed: 1, остальные отмечены, следующий прогон повторит', async () => {
    env.streams.seed(live(1), live(2));
    env.streams.failOn(streamId(1));

    expect(await sweep()).toEqual({ processed: 1, failed: 1 });

    expect(stored(1).topic).not.toHaveProperty('announcedAt');
    expect(eventsOf()).toEqual([announced(2)]);
  });
});
