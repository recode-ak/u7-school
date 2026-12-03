import { describe, expect, test } from 'bun:test';
import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import { err, ok } from 'dmg-core';
import { MemoryLogger } from 'dmg-core/testing';
import { CommunityTopics } from 'dmg-ui/chat-ui';
import { TelegramMessenger } from 'dmg-ui/tg-bot';
import { MemoryBotApi } from 'dmg-ui/tg-bot/testing';
import { GroupStreamTopics } from './group-stream-topics';

// Адаптер порта тем потоков на `CommunityTopics` (Ф6, В10): группа студентов
// школы — единственная группа, где адаптер создаёт, переименовывает и удаляет
// темы. Исходы `Delivery` пакета → причины порта (`rejected`, `unavailable`);
// ссылка на тему из другой группы (после смены группы окружения) — `foreign`
// без вызова пакета (Ф3, часть B). Не бросает (ERR-01), сам не логирует
// (ERR-07: логи — у пакета).

const GROUP = '-1001234567890';
const HANDLE = `${GROUP}:42`;
const TITLE = 'Поток · 01.10.2026';

type Reason = 'window' | 'blocked' | 'rejected' | 'unavailable';

/**
 * Подставной `CommunityTopics`: вызовы записываются; без причины все операции
 * удаются, с причиной — отвечают этой недоставкой.
 */
const topicsStub = (reason?: Reason) => {
  const calls: string[][] = [];
  const done = <T>(value: T) =>
    reason === undefined ? ok(value) : err({ reason });
  const topics: Pick<CommunityTopics, 'create' | 'rename' | 'remove'> = {
    create: async (community, title) => {
      calls.push(['create', community, title]);
      return done(HANDLE);
    },
    rename: async (community, topic, title) => {
      calls.push(['rename', community, topic, title]);
      return done(undefined);
    },
    remove: async (community, topic) => {
      calls.push(['remove', community, topic]);
      return done(undefined);
    },
  };
  return { calls, topics };
};

describe('GroupStreamTopics: исходы пакета', () => {
  test('create, rename и remove своей темы — вызовы пакета с ключом группы студентов, успех — ссылка или пусто', async () => {
    const { calls, topics } = topicsStub();
    const adapter = new GroupStreamTopics(topics, GROUP);

    expect(await adapter.create(TITLE)).toEqual(ok(HANDLE));
    expect(await adapter.rename(HANDLE, TITLE)).toEqual(ok());
    expect(await adapter.remove(HANDLE)).toEqual(ok());

    expect(calls).toEqual([
      ['create', STUDENT_GROUP_KEY, TITLE],
      ['rename', STUDENT_GROUP_KEY, HANDLE, TITLE],
      ['remove', STUDENT_GROUP_KEY, HANDLE],
    ]);
  });

  test.each([
    ['rejected', 'rejected'],
    ['window', 'rejected'],
    ['blocked', 'rejected'],
    ['unavailable', 'unavailable'],
  ] as const)(
    'недоставка %s — причина порта %s у всех трёх операций',
    async (reason, expected) => {
      const { topics } = topicsStub(reason);
      const adapter = new GroupStreamTopics(topics, GROUP);

      expect(await adapter.create(TITLE)).toEqual(err({ reason: expected }));
      expect(await adapter.rename(HANDLE, TITLE)).toEqual(
        err({ reason: expected }),
      );
      expect(await adapter.remove(HANDLE)).toEqual(err({ reason: expected }));
    },
  );
});

describe('GroupStreamTopics: чужая группа', () => {
  test.each([
    ['тема другой группы', '-1009999999999:42'],
    ['группа, чей id начинается так же', `${GROUP}1:42`],
    ['ссылка без номера темы', GROUP],
    ['пустая ссылка', ''],
  ])(
    '%s — foreign без вызова пакета: переименовать и удалить нельзя',
    async (_, handle) => {
      const { calls, topics } = topicsStub();
      const adapter = new GroupStreamTopics(topics, GROUP);

      expect(await adapter.rename(handle, TITLE)).toEqual(
        err({ reason: 'foreign' }),
      );
      expect(await adapter.remove(handle)).toEqual(err({ reason: 'foreign' }));
      expect(calls).toEqual([]);
    },
  );
});

describe('GroupStreamTopics: на пакете и Bot API в памяти', () => {
  const world = () => {
    const logger = new MemoryLogger();
    const api = new MemoryBotApi();
    const messenger = new TelegramMessenger({ api, logger });
    const topics = new CommunityTopics({
      messenger,
      handles: async (key) => (key === STUDENT_GROUP_KEY ? GROUP : undefined),
      logger,
    });
    return { api, logger, adapter: new GroupStreamTopics(topics, GROUP) };
  };

  test('create → rename → remove: тема в группе появляется, переименовывается и исчезает', async () => {
    const { api, adapter } = world();

    const created = await adapter.create(TITLE);
    if (!created.ok) throw new Error('тема не создана');
    expect(created.value).toBe(`${GROUP}:2`);
    expect(await adapter.rename(created.value, `🏁 ${TITLE}`)).toEqual(ok());
    expect(api.topics(Number(GROUP)).map((one) => one.name)).toEqual([
      `🏁 ${TITLE}`,
    ]);
    expect(await adapter.remove(created.value)).toEqual(ok());

    expect(api.topics(Number(GROUP))).toEqual([]);
  });

  test('чужая тема: Bot API не вызван, лог пуст', async () => {
    const { api, logger, adapter } = world();

    await adapter.remove('-1009999999999:42');

    expect(api.journal).toEqual([]);
    expect(logger.records).toEqual([]);
  });
});
