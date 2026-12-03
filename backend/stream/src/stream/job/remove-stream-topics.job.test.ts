import { beforeEach, describe, expect, it } from 'bun:test';
import { RemoveStreamTopicsJobDef } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { ok } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import { refused } from '../../topics/stream-topics.fixture';
import { makeTopicEnv } from '../stream-topics-uc.fixture';
import { state, T0 } from '../uc/stream-uc.fixture';
import { RemoveStreamTopicsJob } from './remove-stream-topics.job';

// Job «удалить темы по сроку» (Ф6, В6): раз в сутки берёт потоки, чей срок
// `topic.removeAt` вышел, и просит порт удалить тему. Статус потока не
// смотрит: после завершения поток мог уйти в архив раньше срока. Только своя
// тема — ссылка из состояния потока. Выборка срока — контракт репозитория
// (`stream.json-repo.test.ts`); фейк отдаёт то же по предикату.

const NOW = Date.UTC(2026, 5, 9, 19);
const DUE = Date.UTC(2026, 5, 8, 19);
const LATER = Date.UTC(2026, 5, 10, 19);

const streamId = (n: number) => `00000000-0000-4000-8000-00000000010${n}`;
const handleOf = (n: number) => `-1001234567890:${n}`;

/** Завершённый (или в архиве) поток `n`: тема жива, срок вышел. */
const due = (n: number, status: 'completed' | 'archived' = 'completed') =>
  state(status, {
    uuid: streamId(n),
    completedAt: T0,
    topic: { handle: handleOf(n), removeAt: DUE },
  });

let env: ReturnType<typeof makeTopicEnv>;

/** Прогон Job в момент `NOW`; событие шины — в `env.ctx.published`. */
async function sweep() {
  env.ctx.setNow(NOW);
  const job = new RemoveStreamTopicsJob(env.deps, StreamModuleDef);
  return expectOk(await job.handle(Trace.forJob(RemoveStreamTopicsJobDef)));
}
const stored = (n: number) =>
  env.streams.restoredOrThrow(streamId(n)).snapshot();
const removed = (...numbers: number[]) =>
  numbers.map((n) => ({ op: 'remove' as const, topic: handleOf(n) }));
const eventsOf = () =>
  env.ctx.published.map((event) => [event.name, event.payload]);
const topicRemoved = (n: number) => [
  'stream.stream.topicRemoved',
  { streamId: streamId(n) },
];

beforeEach(() => {
  env = makeTopicEnv();
});

describe('RemoveStreamTopicsJob', () => {
  it('срок вышел: тема удалена, в потоке снята и отмечена удалённой, событие topicRemoved', async () => {
    env.streams.seed(due(1));

    expect(await sweep()).toEqual({ processed: 1, failed: 0 });

    expect(env.topics.calls).toEqual(removed(1));
    expect(stored(1)).not.toHaveProperty('topic');
    expect(stored(1)).toMatchObject({
      status: 'completed',
      topicRemovedAt: NOW,
    });
    expect(eventsOf()).toEqual([topicRemoved(1)]);
  });

  it('поток уже в архиве, срок вышел — тема тоже удаляется', async () => {
    env.streams.seed(due(1, 'archived'));

    await sweep();

    expect(env.topics.calls).toEqual(removed(1));
    expect(stored(1)).toMatchObject({
      status: 'archived',
      topicRemovedAt: NOW,
    });
  });

  it('срок не вышел, тема без срока (поток идёт), темы нет, тема уже удалена — поток не затронут', async () => {
    env.streams.seed(
      state('completed', {
        uuid: streamId(1),
        topic: { handle: handleOf(1), removeAt: LATER },
      }),
      state('active', {
        uuid: streamId(2),
        topic: { handle: handleOf(2) },
      }),
      state('completed', { uuid: streamId(3) }),
      state('completed', { uuid: streamId(4), topicRemovedAt: T0 }),
    );

    expect(await sweep()).toEqual({ processed: 0, failed: 0 });

    expect(env.topics.calls).toEqual([]);
    expect(env.streams.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('тема чужая (foreign, смена группы): привязка снята, удаления и события нет, отметки нет', async () => {
    env.streams.seed(due(1));
    env.topics.removeOutcome = () => refused('foreign');

    await sweep();

    expect(stored(1)).not.toHaveProperty('topic');
    expect(stored(1)).not.toHaveProperty('topicRemovedAt');
    expect(env.ctx.published).toEqual([]);
  });

  it.each(['rejected', 'unavailable'] as const)(
    'порт отказал (%s) одному потоку — остальные обработаны, у него привязка цела, следующий прогон повторит',
    async (reason) => {
      env.streams.seed(due(1), due(2), due(3));
      env.topics.removeOutcome = (topic) =>
        topic === handleOf(2) ? refused(reason) : ok();

      expect(await sweep()).toMatchObject({ failed: 0 });

      expect(env.topics.calls).toEqual(removed(1, 2, 3));
      expect(stored(1)).toHaveProperty('topicRemovedAt');
      expect(stored(3)).toHaveProperty('topicRemovedAt');
      expect(stored(2).topic?.handle).toBe(handleOf(2));
      expect(stored(2)).not.toHaveProperty('topicRemovedAt');
      expect(eventsOf()).toEqual([topicRemoved(1), topicRemoved(3)]);
      expect(env.ctx.logs.filter((l) => l.level === 'warn')).toEqual([
        expect.objectContaining({ source: 'removeStreamTopics' }),
      ]);
      expect(JSON.stringify(env.ctx.logs)).not.toContain(handleOf(2));

      env.topics.removeOutcome = () => ok();
      await sweep();
      expect(env.topics.calls.slice(3)).toEqual(removed(2));
      expect(stored(2)).toHaveProperty('topicRemovedAt');
    },
  );

  it('повторный прогон пуст: темы сняты, портов и событий больше нет', async () => {
    env.streams.seed(due(1), due(2));
    await sweep();
    const calls = env.topics.calls.length;
    const events = env.ctx.published.length;

    expect(await sweep()).toEqual({ processed: 0, failed: 0 });

    expect(env.topics.calls).toHaveLength(calls);
    expect(env.ctx.published).toHaveLength(events);
  });

  it('запись одного потока упала — failed: 1 и ошибка в логе, остальные обработаны', async () => {
    env.streams.seed(due(1), due(2));
    env.streams.failOn(streamId(1));

    expect(await sweep()).toEqual({ processed: 1, failed: 1 });

    expect(stored(1).topic?.handle).toBe(handleOf(1));
    expect(stored(2)).toHaveProperty('topicRemovedAt');
    expect(eventsOf()).toEqual([topicRemoved(2)]);
    expect(env.ctx.logs).toContainEqual(
      expect.objectContaining({
        level: 'error',
        source: 'removeStreamTopics',
      }),
    );
  });
});
