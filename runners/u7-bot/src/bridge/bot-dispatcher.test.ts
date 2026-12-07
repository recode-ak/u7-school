import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import type { DialogState } from '../legacy-ui';
import { BotDispatcher } from './bot-dispatcher';
import { ChatWrites } from './chat-writes';
import { Handoffs } from './handoffs';

// Диспетчер на подставных ветках с журналом: кому апдейт, исполнение
// передач после ветки (в том числе в беседу с адресом), якорь старой сессии
// по показу экрана беседы (запись в чат собеседника), сбой передачи, общая
// очередь чата.

const PERSON = 1001;
const OTHER = 2002;
const DEV = 999_111;
const GROUP = -100123;
/** Группа сообщества: не `GROUP`, чтобы прежние проверки групп не менялись. */
const COMMUNITY = '-100999';
const STUDENT_CHAT = '-100888';
const ANCHOR: DialogState = { path: 'school/bridge', seq: 3 };
const COURSE_ANCHOR: DialogState = { path: 'course/bridge', seq: 3 };
const PEER_REVIEW_ANCHOR: DialogState = { path: 'peer-review/bridge', seq: 3 };
const STREAM_ANCHOR: DialogState = { path: 'stream/bridge', seq: 3 };
const MENU: DialogState = { path: 'app/menu', seq: 2 };
const HOLD = 'school:bridge:hold';
const ADDRESS = {
  screen: 'moduleWish',
  params: { moduleId: 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0' },
};

type RigOptions = {
  readonly dialogs?: ReadonlyMap<number, DialogState>;
  readonly substitute?: (update: unknown) => unknown;
  /** Что ветка беседы делает с передачами во время приёма. */
  readonly onReceive?: (handoffs: Handoffs) => void;
  readonly open?: () => Promise<void>;
  /** Чат, в который ветка беседы пишет при приёме апдейта (показ экрана). */
  readonly writesTo?: number;
};

/** Диспетчер на подставных ветках; всё, что они делают, — в `journal`. */
const rig = (options: RigOptions = {}) => {
  const journal: string[] = [];
  const received: unknown[] = [];
  const handoffs = new Handoffs();
  const writes = new ChatWrites();
  const botApi = writes.wrap(new MemoryBotApi());
  /** Запись беседы в чат `chat`: так отмечается показ экрана. */
  const write = async (chat: number) => {
    await botApi.sendMessage({ chat_id: chat, text: 'экран' });
  };
  const logger = new MemoryLogger();
  const legacy = {
    dialogOf: (tgId: number) => options.dialogs?.get(tgId),
    open: async (tgId: number, code: string, updateId: number) => {
      journal.push(`open ${tgId} ${code} ${updateId}`);
      await options.open?.();
    },
  };
  const openSchool = {
    receive: async (update: unknown) => {
      received.push(update);
      journal.push('openSchool');
      if (options.writesTo !== undefined) await write(options.writesTo);
      options.onReceive?.(handoffs);
    },
    enter: async (peer: string, id: string) => {
      journal.push(`enter ${peer} ${id}`);
    },
    open: async (peer: string, id: string, address: unknown) => {
      journal.push(`open ${peer} ${id} ${JSON.stringify(address)}`);
    },
  };
  const dispatcher = new BotDispatcher({
    legacy,
    openSchool,
    handoffs,
    writes,
    communityChat: COMMUNITY,
    studentChat: STUDENT_CHAT,
    logger,
    ...(options.substitute ? { substitute: options.substitute } : {}),
  });
  /** Ветка старого механизма: запись в журнал и `then` над передачами. */
  const legacyBranch =
    (then: (h: Handoffs) => void = () => undefined) =>
    async () => {
      journal.push('legacy');
      then(handoffs);
    };
  return {
    dispatcher,
    journal,
    received,
    logger,
    legacyBranch,
    handoffs,
    writes,
    write,
  };
};

/** Обещание, которое разрешает `open`: точка, где тест держит или отпускает ветку. */
const gate = () => {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
};

/**
 * Старая ветка, которая пишет `начало`, сообщает о старте и держится до
 * `release`, затем пишет `конец`.
 */
const heldBranch = (journal: string[], name: string) => {
  const started = gate();
  const held = gate();
  const branch = async () => {
    journal.push(`${name}:начало`);
    started.open();
    await held.opened;
    journal.push(`${name}:конец`);
  };
  return { branch, started: started.opened, release: held.open };
};

/** Нажатие на сообщении группы. */
const groupPress = (user: number, data: string) => {
  const update = updates.press(user, data, 1);
  const message = {
    ...update.callback_query.message,
    chat: { id: GROUP, type: 'supergroup', title: 'Группа' },
  };
  return { ...update, callback_query: { ...update.callback_query, message } };
};

const updates = new TestUpdates();

describe('BotDispatcher: кому апдейт', () => {
  test('беседе — подменённая копия, владелец решается по ней; команда — старому', async () => {
    const original = updates.text(DEV, 'привет');
    const seen = {
      ...original,
      message: {
        ...original.message,
        from: { ...original.message.from, id: PERSON },
        chat: { id: PERSON, type: 'private' },
      },
    };
    const { dispatcher, journal, received, legacyBranch } = rig({
      dialogs: new Map([[PERSON, ANCHOR]]),
      substitute: (u) => (u === original ? seen : u),
    });

    await dispatcher.receive(original, legacyBranch());
    await dispatcher.receive(updates.text(DEV, '/persona'), legacyBranch());

    expect(received).toEqual([seen]);
    expect(received[0]).toBe(seen);
    expect(journal).toEqual(['openSchool', 'legacy']);
  });
});

describe('BotDispatcher: передачи', () => {
  test('передача «в старое» после беседы — open(собеседник, код, update_id)', async () => {
    const { dispatcher, journal, legacyBranch } = rig({
      onReceive: (h) => h.toLegacy(String(PERSON), 'stream:catalog:list'),
    });
    const press = updates.press(PERSON, 'k3f9a1', 1);

    await dispatcher.receive(press, legacyBranch());

    expect(journal).toEqual([
      'openSchool',
      `open ${PERSON} stream:catalog:list ${press.update_id}`,
    ]);
  });

  test('передача «в беседу» после старого — enter(собеседник, bridge:<update_id>)', async () => {
    const { dispatcher, journal, legacyBranch } = rig();
    const press = updates.press(PERSON, 'school:hub:open:~1', 1);

    await dispatcher.receive(
      press,
      legacyBranch((h) => h.toOpenSchool(String(PERSON))),
    );

    expect(journal).toEqual([
      'legacy',
      `enter ${PERSON} bridge:${press.update_id}`,
    ]);
  });

  test('передача «в беседу» с адресом после старого — open(собеседник, bridge:<update_id>, адрес), без enter', async () => {
    const { dispatcher, journal, legacyBranch } = rig();
    const press = updates.press(PERSON, 'course:course-catalog:list:~1', 1);

    await dispatcher.receive(
      press,
      legacyBranch((h) => h.toOpenSchool(String(PERSON), ADDRESS)),
    );

    expect(journal).toEqual([
      'legacy',
      `open ${PERSON} bridge:${press.update_id} ${JSON.stringify(ADDRESS)}`,
    ]);
  });

  test('передача другого собеседника этим апдейтом не исполняется', async () => {
    const { dispatcher, journal, legacyBranch } = rig();

    await dispatcher.receive(
      updates.press(PERSON, 'school:hub:open:~1', 1),
      legacyBranch((h) => h.toOpenSchool(String(OTHER))),
    );

    expect(journal).toEqual(['legacy']);
  });

  test('сбой open — запись error без данных, без броска', async () => {
    const { dispatcher, logger, legacyBranch } = rig({
      onReceive: (h) => h.toLegacy(String(PERSON), 'stream:catalog:list'),
      open: async () => {
        throw new TypeError(`сбой для ${PERSON}`);
      },
    });

    await dispatcher.receive(
      updates.press(PERSON, 'k3f9a1', 1),
      legacyBranch(),
    );

    expect(logger.records).toEqual([
      expect.objectContaining({
        level: 'error',
        source: 'BotDispatcher',
        meta: { to: 'legacy', error: 'TypeError' },
      }),
    ]);
    const dump = JSON.stringify(logger.records);
    expect(dump).not.toContain(String(PERSON));
    expect(dump).not.toContain('stream:catalog:list');
  });

  test('бросок старой ветки уходит наружу, её передача снята', async () => {
    const { dispatcher, journal, legacyBranch } = rig();
    const failing = async () => {
      await legacyBranch((h) => h.toOpenSchool(String(PERSON)))();
      throw new Error('сбой старого механизма');
    };

    await expect(
      dispatcher.receive(updates.text(PERSON, '/persona'), failing),
    ).rejects.toThrow('сбой старого механизма');
    await dispatcher.receive(updates.text(PERSON, '/persona'), legacyBranch());

    expect(journal).toEqual(['legacy', 'legacy']);
  });
});

describe('BotDispatcher: якорь старой сессии по показу экрана беседы', () => {
  test('беседа показала экран при пути не из якорей — у старого открыт якорь hold: код, update_id, без передачи беседе', async () => {
    const { dispatcher, journal, legacyBranch } = rig({
      dialogs: new Map([[PERSON, MENU]]),
      writesTo: PERSON,
    });
    const press = updates.press(PERSON, 'k3f9a1', 1);

    await dispatcher.receive(press, legacyBranch());

    expect(journal).toEqual([
      'openSchool',
      `open ${PERSON} ${HOLD} ${press.update_id}`,
    ]);
  });

  test('беседа показала экран, у старой сессии идёт ввод — якорь открыт: ввод старого снимается, текст пойдёт беседе', async () => {
    const { dispatcher, journal, legacyBranch } = rig({
      dialogs: new Map([[PERSON, { ...MENU, input: {} }]]),
      writesTo: PERSON,
    });
    const press = updates.press(PERSON, 'k3f9a1', 1);

    await dispatcher.receive(press, legacyBranch());

    expect(journal).toEqual([
      'openSchool',
      `open ${PERSON} ${HOLD} ${press.update_id}`,
    ]);
  });

  test('беседа ничего не написала (кнопка ушедшего экрана) — якоря нет, с вводом старого и без него', async () => {
    for (const dialog of [MENU, { ...MENU, input: {} }]) {
      const { dispatcher, journal, legacyBranch } = rig({
        dialogs: new Map([[PERSON, dialog]]),
      });

      await dispatcher.receive(
        updates.press(PERSON, 'k3f9a1', 1),
        legacyBranch(),
      );

      expect(journal).toEqual(['openSchool']);
    }
  });

  test('беседа написала в чат другого человека — собеседнику якорь не ставится', async () => {
    const { dispatcher, journal, legacyBranch } = rig({
      dialogs: new Map([[PERSON, MENU]]),
      writesTo: OTHER,
    });

    await dispatcher.receive(
      updates.press(PERSON, 'k3f9a1', 1),
      legacyBranch(),
    );

    expect(journal).toEqual(['openSchool']);
  });

  test('запись между апдейтами (уведомление) не ставит якорь следующему нажатию без показа', async () => {
    const { dispatcher, journal, legacyBranch, write } = rig({
      dialogs: new Map([[PERSON, MENU]]),
    });

    await write(PERSON);
    await dispatcher.receive(
      updates.press(PERSON, 'k3f9a1', 1),
      legacyBranch(),
    );

    expect(journal).toEqual(['openSchool']);
  });

  test('путь старой сессии уже якорь школы, курсов, отзывов или потоков — якорь не открывается', async () => {
    for (const anchor of [
      ANCHOR,
      COURSE_ANCHOR,
      PEER_REVIEW_ANCHOR,
      STREAM_ANCHOR,
    ]) {
      const { dispatcher, journal, legacyBranch } = rig({
        dialogs: new Map([[PERSON, anchor]]),
        writesTo: PERSON,
      });

      await dispatcher.receive(
        updates.press(PERSON, 'k3f9a1', 1),
        legacyBranch(),
      );

      expect(journal).toEqual(['openSchool']);
    }
  });

  test('бросок ветки беседы уходит наружу, отметка показа снята', async () => {
    const { dispatcher, writes, legacyBranch } = rig({
      dialogs: new Map([[PERSON, MENU]]),
      writesTo: PERSON,
      onReceive: () => {
        throw new Error('сбой беседы');
      },
    });

    await expect(
      dispatcher.receive(updates.press(PERSON, 'k3f9a1', 1), legacyBranch()),
    ).rejects.toThrow('сбой беседы');

    expect(writes.take(PERSON)).toBe(false);
  });
});

describe('BotDispatcher: апдейты групп', () => {
  /** Подмена dev, которая записывает каждый вызов. */
  const spySubstitute = () => {
    const calls: unknown[] = [];
    const substitute = (update: unknown) => {
      calls.push(update);
      return { substituted: true };
    };
    return { calls, substitute };
  };

  test('нажатие в группе от dev — беседе исходный апдейт без подмены; передача не исполнена и снята', async () => {
    const spy = spySubstitute();
    const { dispatcher, journal, received, handoffs, legacyBranch } = rig({
      substitute: spy.substitute,
      onReceive: (h) => h.toLegacy(String(DEV), 'stream:catalog:list'),
    });
    const press = groupPress(DEV, 'k3f9a1');

    await dispatcher.receive(press, legacyBranch());

    expect(spy.calls).toEqual([]);
    expect(received).toEqual([press]);
    expect(journal).toEqual(['openSchool']);
    expect(handoffs.take(String(DEV))).toBeUndefined();
  });

  test('текст группы от dev — старому без подмены; передача не исполнена и снята', async () => {
    const spy = spySubstitute();
    const { dispatcher, journal, handoffs, legacyBranch } = rig({
      substitute: spy.substitute,
    });

    await dispatcher.receive(
      updates.groupText(GROUP, DEV, 'привет'),
      legacyBranch((h) => h.toOpenSchool(String(DEV))),
    );

    expect(spy.calls).toEqual([]);
    expect(journal).toEqual(['legacy']);
    expect(handoffs.take(String(DEV))).toBeUndefined();
  });

  test('нажатие в группе не снимает отметку показа личного чата того же человека', async () => {
    const { dispatcher, writes, write, legacyBranch } = rig();

    await write(DEV);
    await dispatcher.receive(groupPress(DEV, 'k3f9a1'), legacyBranch());

    expect(writes.take(DEV)).toBe(true);
  });
});

describe('BotDispatcher: общая очередь чата', () => {
  test('второй апдейт чата ждёт, пока первый держит старую ветку', async () => {
    const { dispatcher, journal } = rig();
    const first = heldBranch(journal, 'первый');

    const pending = dispatcher.receive(
      updates.text(PERSON, '/persona'),
      first.branch,
    );
    await first.started;
    const second = dispatcher.receive(
      updates.text(PERSON, '/persona'),
      async () => {
        journal.push('второй');
      },
    );
    await new Promise((resolve) => setImmediate(resolve));
    expect(journal).toEqual(['первый:начало']);

    first.release();
    await Promise.all([pending, second]);
    expect(journal).toEqual(['первый:начало', 'первый:конец', 'второй']);
  });
});
