import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { BotDispatcher } from './bot-dispatcher';
import { ChatWrites } from './chat-writes';
import { Handoffs } from './handoffs';

// Развод апдейтов групп по id на диспетчере: группа сообщества и группа
// студентов — беседе `dmg-ui`, остальные группы — старому. Общие сценарии
// диспетчера — в `bot-dispatcher.test.ts`.

const PERSON = 1001;
const OTHER = 2002;
const DEV = 999_111;
const COMMUNITY = -100_123_456_789;
const STUDENT_GROUP = -100_555_000_111;
const FOREIGN = -1_007_777_777_777;

const updates = new TestUpdates();

/** Диспетчер на подставных ветках; всё, что они делают, — в `journal`. */
const rig = (options: { readonly substitute?: boolean } = {}) => {
  const journal: string[] = [];
  const received: unknown[] = [];
  const substituted: unknown[] = [];
  const handoffs = new Handoffs();
  const dispatcher = new BotDispatcher({
    legacy: {
      dialogOf: () => undefined,
      open: async () => {
        journal.push('open');
      },
    },
    openSchool: {
      receive: async (update: unknown) => {
        received.push(update);
        journal.push('openSchool');
      },
      enter: async () => {
        journal.push('enter');
      },
      open: async () => {
        journal.push('openSchool.open');
      },
    },
    handoffs,
    writes: new ChatWrites(),
    logger: new MemoryLogger(),
    communityChat: String(COMMUNITY),
    studentChat: String(STUDENT_GROUP),
    ...(options.substitute
      ? {
          substitute: (u: unknown) => {
            substituted.push(u);
            return u;
          },
        }
      : {}),
  });
  const legacy = async () => {
    journal.push('legacy');
  };
  return { dispatcher, journal, received, substituted, legacy };
};

const kindsOf = (group: number) =>
  [
    ['вступил (chat_member)', () => updates.joined(group, PERSON, PERSON)],
    ['вышел (chat_member)', () => updates.left(group, PERSON, PERSON)],
    ['бота добавили (my_chat_member)', () => updates.botAdded(group, PERSON)],
    ['бота убрали (my_chat_member)', () => updates.botRemoved(group, PERSON)],
    ['заявка (chat_join_request)', () => updates.joinRequest(group, PERSON)],
  ] as const;

describe('BotDispatcher: группа сообщества', () => {
  const kinds = kindsOf(COMMUNITY);

  test.each(kinds)(
    '%s — беседе исходный апдейт, старая ветка не вызвана',
    async (_, make) => {
      const { dispatcher, journal, received, legacy } = rig();
      const update = make();

      await dispatcher.receive(update, legacy);

      expect(journal).toEqual(['openSchool']);
      expect(received[0]).toBe(update);
    },
  );

  test('подмена dev не вызвана, передач нет', async () => {
    const { dispatcher, journal, substituted, legacy } = rig({
      substitute: true,
    });

    for (const [, make] of kinds) await dispatcher.receive(make(), legacy);

    expect(substituted).toEqual([]);
    expect(journal).toEqual(kinds.map(() => 'openSchool'));
  });

  test('от dev в группе — тоже без подмены', async () => {
    const { dispatcher, received, substituted, legacy } = rig({
      substitute: true,
    });
    const update = updates.joined(COMMUNITY, DEV, DEV);

    await dispatcher.receive(update, legacy);

    expect(substituted).toEqual([]);
    expect(received[0]).toBe(update);
  });

  test('текст в группе — старому, как раньше', async () => {
    const { dispatcher, journal, legacy } = rig();

    await dispatcher.receive(
      updates.groupText(COMMUNITY, PERSON, 'привет'),
      legacy,
    );

    expect(journal).toEqual(['legacy']);
  });

  test('нажатие в группе решает форма данных, как раньше', async () => {
    const { dispatcher, journal, legacy } = rig();
    const press = (data: string) => {
      const update = updates.press(PERSON, data, 1);
      const message = {
        ...update.callback_query.message,
        chat: { id: COMMUNITY, type: 'supergroup', title: 'Группа' },
      };
      return {
        ...update,
        callback_query: { ...update.callback_query, message },
      };
    };

    await dispatcher.receive(press('k3f9a1'), legacy);
    await dispatcher.receive(press('school:hub:open:~1'), legacy);

    expect(journal).toEqual(['openSchool', 'legacy']);
  });
});

describe('BotDispatcher: группа студентов', () => {
  test('участник группы студентов — беседе исходный апдейт, старая ветка не вызвана', async () => {
    const { dispatcher, journal, received, legacy } = rig();
    const update = updates.joined(STUDENT_GROUP, PERSON, PERSON);

    await dispatcher.receive(update, legacy);

    expect(journal).toEqual(['openSchool']);
    expect(received[0]).toBe(update);
  });
});

describe('BotDispatcher: прочие группы идут старому', () => {
  test('чужая группа: участники, бот, заявка — старой ветке, беседе не отдано', async () => {
    const { dispatcher, journal, received, legacy } = rig();

    await dispatcher.receive(updates.joined(FOREIGN, OTHER, OTHER), legacy);
    await dispatcher.receive(updates.left(FOREIGN, OTHER, OTHER), legacy);
    await dispatcher.receive(updates.botAdded(FOREIGN, PERSON), legacy);
    await dispatcher.receive(updates.botRemoved(FOREIGN, PERSON), legacy);
    await dispatcher.receive(updates.joinRequest(FOREIGN, OTHER), legacy);

    expect(journal).toEqual(Array(5).fill('legacy'));
    expect(received).toEqual([]);
  });
});

/** Диспетчер с беседой, которая держит очередь, пока тест не отпустит. */
const heldRig = () => {
  const journal: string[] = [];
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let started: () => void = () => undefined;
  const firstStarted = new Promise<void>((resolve) => {
    started = resolve;
  });
  let calls = 0;
  const dispatcher = new BotDispatcher({
    legacy: { dialogOf: () => undefined, open: async () => undefined },
    openSchool: {
      receive: async () => {
        calls += 1;
        if (calls === 1) {
          journal.push('первый:начало');
          started();
          await held;
          journal.push('первый:конец');
        } else {
          journal.push('второй');
        }
      },
      enter: async () => undefined,
      open: async () => undefined,
    },
    handoffs: new Handoffs(),
    writes: new ChatWrites(),
    logger: new MemoryLogger(),
    communityChat: String(COMMUNITY),
    studentChat: String(STUDENT_GROUP),
  });
  return { dispatcher, journal, firstStarted, release };
};

describe('BotDispatcher: очередь группы школы', () => {
  test('второй апдейт группы сообщества ждёт, пока первый держит ветку беседы', async () => {
    const { dispatcher, journal, firstStarted, release } = heldRig();

    const first = dispatcher.receive(
      updates.joined(COMMUNITY, PERSON, PERSON),
      async () => undefined,
    );
    await firstStarted;
    const second = dispatcher.receive(
      updates.left(COMMUNITY, PERSON, PERSON),
      async () => undefined,
    );
    await new Promise((resolve) => setImmediate(resolve));
    expect(journal).toEqual(['первый:начало']);

    release();
    await Promise.all([first, second]);
    expect(journal).toEqual(['первый:начало', 'первый:конец', 'второй']);
  });

  test('апдейт прочей группы очередь сообщества не ждёт', async () => {
    const { dispatcher, journal, firstStarted, release } = heldRig();

    const first = dispatcher.receive(
      updates.joined(COMMUNITY, PERSON, PERSON),
      async () => undefined,
    );
    await firstStarted;
    await dispatcher.receive(
      updates.joined(FOREIGN, OTHER, OTHER),
      async () => {
        journal.push('чужая');
      },
    );

    expect(journal).toEqual(['первый:начало', 'чужая']);
    release();
    await first;
  });

  test('очереди групп сообщества и студентов независимы: апдейт группы студентов школьную не ждёт', async () => {
    const { dispatcher, journal, firstStarted, release } = heldRig();

    const first = dispatcher.receive(
      updates.joined(COMMUNITY, PERSON, PERSON),
      async () => undefined,
    );
    await firstStarted;
    await dispatcher.receive(
      updates.joined(STUDENT_GROUP, OTHER, OTHER),
      async () => undefined,
    );

    expect(journal).toEqual(['первый:начало', 'второй']);
    release();
    await first;
  });
});
