import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectIdempotentReaction, expectOk } from 'dmg-core/testing';
import { HANDLE, refused } from '../../topics/stream-topics.fixture';
import { completed, makeTopicEnv } from '../stream-topics-uc.fixture';
import { STREAM, state, T0 } from '../uc/stream-uc.fixture';
import { MarkStreamTopicFinishedEr } from './mark-stream-topic-finished.er';

// ER «тема завершённого потока» (Ф6, В5): на `stream.completed` переименовывает
// тему с «🏁 » в начале. Только свою тему: ссылку берёт из состояния потока.
// Чужая тема (`foreign`, смена группы) — привязка снимается без события;
// сбой порта — тема остаётся прежней, реакция `ok`.

const LIVE = state('completed', {
  completedAt: T0,
  topic: { handle: HANDLE, removeAt: T0 + 7 * 86_400_000 },
});

let env: ReturnType<typeof makeTopicEnv>;
const er = () => new MarkStreamTopicFinishedEr(env.deps, StreamModuleDef);
const warnings = () => env.ctx.logs.filter((l) => l.level === 'warn');

beforeEach(() => {
  env = makeTopicEnv();
});

describe('MarkStreamTopicFinishedEr', () => {
  it('тема жива: переименована с «🏁 » в начале, поток не пишется', async () => {
    env.streams.seed(LIVE);

    expectOk(await er().handle(completed()));

    expect(env.topics.calls).toEqual([
      {
        op: 'rename',
        topic: HANDLE,
        title: '🏁 Поток JS-1 · 01.06.2026',
      },
    ]);
    expect(env.streams.saved).toEqual([]);
  });

  it('темы нет — порт не зовётся, запись не нужна', async () => {
    env.streams.seed(state('completed', { completedAt: T0 }));

    expectOk(await er().handle(completed()));

    expect(env.topics.calls).toEqual([]);
    expect(env.streams.saved).toEqual([]);
  });

  it('потока нет в базе — реакция ok без вызовов и без предупреждения', async () => {
    expectOk(await er().handle(completed()));

    expect(env.topics.calls).toEqual([]);
    expect(warnings()).toEqual([]);
  });

  it('тема чужая (foreign): привязка снята, события и отметки об удалении нет', async () => {
    env.streams.seed(LIVE);
    env.topics.renameOutcome = () => refused('foreign');

    expectOk(await er().handle(completed()));

    const stored = env.streams.restoredOrThrow(STREAM).snapshot();
    expect(stored).not.toHaveProperty('topic');
    expect(stored).not.toHaveProperty('topicRemovedAt');
    expect(env.ctx.published).toEqual([]);
  });

  it.each(['rejected', 'unavailable'] as const)(
    'порт отказал (%s) — ok, привязка цела, предупреждение без ссылки на тему',
    async (reason) => {
      env.streams.seed(LIVE);
      env.topics.renameOutcome = () => refused(reason);

      expectOk(await er().handle(completed()));

      expect(env.streams.saved).toEqual([]);
      expect(warnings()).toEqual([
        expect.objectContaining({ source: 'markStreamTopicFinished' }),
      ]);
      expect(JSON.stringify(env.ctx.logs)).not.toContain(HANDLE);
    },
  );

  it('повторное stream.completed с новым eventId: то же название, запись и события не меняются', async () => {
    env.streams.seed(LIVE);
    const reaction = er();

    await expectIdempotentReaction({
      event: completed(),
      deliver: (event) => reaction.handle(event),
      published: env.ctx.published,
      state: () => structuredClone(env.streams.saved),
    });

    const [first, second] = env.topics.calls;
    expect(env.topics.calls).toHaveLength(2);
    expect(first).toEqual(second);
  });
});
