import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectIdempotentReaction, expectOk } from 'dmg-core/testing';
import { HANDLE, refused } from '../../topics/stream-topics.fixture';
import { created, makeTopicEnv } from '../stream-topics-uc.fixture';
import { STREAM, state, T0 } from '../uc/stream-uc.fixture';
import { CreateStreamTopicEr } from './create-stream-topic.er';

// ER «тема нового потока» (Ф6, В5): на `stream.created` просит порт создать
// тему и записывает её ссылку в поток. Название строит `StreamTopicTitle`
// (его ветки — в домене); здесь — что и когда уходит в порт и что пишется.
// Сбой порта — поток без темы (Р-12): реакция `ok`, запись не нужна.

let env: ReturnType<typeof makeTopicEnv>;
const er = () => new CreateStreamTopicEr(env.deps, StreamModuleDef);
const warnings = () => env.ctx.logs.filter((l) => l.level === 'warn');
const stored = () => env.streams.restoredOrThrow(STREAM).snapshot();

beforeEach(() => {
  env = makeTopicEnv();
});

describe('CreateStreamTopicEr', () => {
  it('поток в наборе без темы: тема создана, ссылка записана в поток, событий нет', async () => {
    env.streams.seed(state('enrollment'));

    expectOk(await er().handle(created()));

    expect(env.topics.calls).toEqual([
      { op: 'create', title: 'Поток JS-1 · 01.06.2026' },
    ]);
    expect(stored().topic).toEqual({ handle: HANDLE });
    expect(env.ctx.published).toEqual([]);
  });

  it('день в названии — день школы, а не UTC: 20:00 UTC уже следующий день школы', async () => {
    env.streams.seed(
      state('enrollment', { startDate: Date.UTC(2026, 5, 1, 20) }),
    );

    expectOk(await er().handle(created()));

    expect(env.topics.calls).toEqual([
      { op: 'create', title: 'Поток JS-1 · 02.06.2026' },
    ]);
  });

  it.each([
    ['тема уже привязана', state('active', { topic: { handle: HANDLE } })],
    ['тему уже удалили', state('active', { topicRemovedAt: T0 })],
    ['поток к доставке уже завершён', state('completed')],
  ])('%s — порт не зовётся, запись не нужна', async (_, seeded) => {
    env.streams.seed(seeded);

    expectOk(await er().handle(created()));

    expect(env.topics.calls).toEqual([]);
    expect(env.streams.saved).toEqual([]);
  });

  it('потока нет в базе — реакция ok без вызовов и без предупреждения', async () => {
    expectOk(await er().handle(created()));

    expect(env.topics.calls).toEqual([]);
    expect(warnings()).toEqual([]);
  });

  it.each(['rejected', 'unavailable'] as const)(
    'порт отказал (%s) — ok, поток остаётся без темы, предупреждение в лог',
    async (reason) => {
      env.streams.seed(state('enrollment'));
      env.topics.createOutcome = () => refused(reason);

      expectOk(await er().handle(created()));

      expect(env.streams.saved).toEqual([]);
      expect(warnings()).toEqual([
        expect.objectContaining({ source: 'createStreamTopic' }),
      ]);
    },
  );

  it('повторное stream.created с новым eventId: тема не создаётся второй раз, запись не меняется', async () => {
    env.streams.seed(state('enrollment'));
    const reaction = er();

    await expectIdempotentReaction({
      event: created(),
      deliver: (event) => reaction.handle(event),
      published: env.ctx.published,
      state: () => structuredClone(env.streams.saved),
    });

    expect(env.topics.calls).toHaveLength(1);
  });
});
