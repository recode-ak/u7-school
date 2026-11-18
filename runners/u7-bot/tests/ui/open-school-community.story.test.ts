import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/app';
import { UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import { FileConversationStore } from '../../src/ui/bot/file-conversation-store';
import { OpenSchoolBot } from '../../src/ui/bot/open-school-bot';
import { createTestApp, type TestApp } from '../helpers/test-app';

// Сигналы сообщества на сборке `OpenSchoolBot`: вступил, вышел, бота добавили
// и убрали, заявка, чужая группа, повтор на новой сборке, отказ UC, лог без
// данных. Роли — по фикстурам мира: 1001 GUEST, 1002 SUBSCRIBER, 1004
// MENTOR + AUTHOR.

/** id бота в апдейтах `TestUpdates.botAdded/botRemoved` (`TEST_UPDATES.botId`). */
const BOT = 7_350_007_777;
const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const FOREIGN = -1_007_777_777_777;
const GUEST = 1001;
const SUBSCRIBER = 1002;
const MENTOR = 1004;
const NEWCOMER = 424_242;

describe('OpenSchoolBot: сообщество', () => {
  let app: TestApp;
  let logger: MemoryLogger;
  let updates: TestUpdates;
  let api: MemoryBotApi;
  let opened: OpenSchoolBot[];

  /** Сборка бота; `target` — приложение с подставной выдачей (отказ UC). */
  const assemble = (target: TestApp = app) => {
    const bot = new OpenSchoolBot({
      app: target,
      school: TEST_SCHOOL,
      api,
      bot: BOT,
      store: new FileConversationStore(
        join(app.fixtures.dbDir, 'conversations', 'open-school-bot'),
      ),
      logger,
      botAdminUuid: BOT_ADMIN_UUID,
    });
    opened.push(bot);
    return bot;
  };

  /** Приложение, у которого UC сообщества отказывают подставным отказом. */
  const refusing = (): TestApp => {
    // `ApiAppDispatch` зовёт `dispatchByName` (`dispatch` ведёт в него же).
    const dispatch: TestApp['apiApp']['dispatchByName'] = ((
      module: never,
      command: { uc: string },
      caller: never,
      trace: never,
    ) => {
      if (command.uc === 'joinCommunity' || command.uc === 'leaveCommunity') {
        return Promise.resolve({
          ok: false,
          error: { code: 'USER_FORBIDDEN', kind: 'forbidden', label: 'нет' },
        });
      }
      return app.apiApp.dispatchByName(module, command as never, caller, trace);
    }) as never;
    const apiApp = new Proxy(app.apiApp, {
      get: (target, key) =>
        key === 'dispatchByName'
          ? dispatch
          : (Reflect.get(target, key) as unknown),
    });
    return { ...app, apiApp };
  };

  const viewOf = async (telegramId: number) => {
    const caller = await app.callers.resolveByTelegramId(
      telegramId,
      testTrace(),
    );
    if (!(caller instanceof UserCaller)) throw new Error('нет пользователя');
    return caller.user.view();
  };

  const rolesOf = async (telegramId: number) =>
    (await viewOf(telegramId)).roles;

  beforeEach(async () => {
    app = await createTestApp('open-school-community-story');
    logger = new MemoryLogger();
    updates = new TestUpdates();
    api = new MemoryBotApi();
    opened = [];
  });

  afterEach(async () => {
    for (const bot of opened) await bot.close();
    await app.cleanup();
  });

  test('вступил знакомый гость — роли GUEST и SUBSCRIBER, бот молчит', async () => {
    const bot = assemble();

    await bot.receive(updates.joined(COMMUNITY, GUEST, GUEST));
    await bot.settled();

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(api.journal.filter((c) => c.method === 'sendMessage')).toEqual([]);
  });

  test('вступил наставник — MENTOR и AUTHOR не теряются', async () => {
    const bot = assemble();

    await bot.receive(updates.joined(COMMUNITY, MENTOR, MENTOR));
    await bot.settled();

    expect(await rolesOf(MENTOR)).toEqual(['MENTOR', 'AUTHOR', 'SUBSCRIBER']);
  });

  test('вступил незнакомый — зарегистрирован гостем и стал подписчиком', async () => {
    const bot = assemble();

    await bot.receive(updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));
    await bot.settled();

    expect(await rolesOf(NEWCOMER)).toEqual(['GUEST', 'SUBSCRIBER']);
  });

  test('вышел подписчик — снят SUBSCRIBER, без ролей остаётся GUEST', async () => {
    const bot = assemble();

    await bot.receive(updates.left(COMMUNITY, SUBSCRIBER, SUBSCRIBER));
    await bot.settled();

    expect(await rolesOf(SUBSCRIBER)).toEqual(['GUEST']);
  });

  test('вышел наставник-подписчик — снят только SUBSCRIBER', async () => {
    const bot = assemble();
    await bot.receive(updates.joined(COMMUNITY, MENTOR, MENTOR));
    await bot.settled();

    await bot.receive(updates.left(COMMUNITY, MENTOR, MENTOR));
    await bot.settled();

    expect(await rolesOf(MENTOR)).toEqual(['MENTOR', 'AUTHOR']);
  });

  test('вышел незнакомый — запись не создана', async () => {
    const bot = assemble();

    await bot.receive(updates.left(COMMUNITY, NEWCOMER, NEWCOMER));
    await bot.settled();

    const caller = await app.callers.resolveByTelegramId(NEWCOMER, testTrace());
    expect(caller instanceof UserCaller).toBe(false);
  });

  test('бота добавили — SUBSCRIBER получает добавивший', async () => {
    const bot = assemble();

    await bot.receive(updates.botAdded(COMMUNITY, GUEST));
    await bot.settled();

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(api.journal.filter((c) => c.method === 'sendMessage')).toEqual([]);
  });

  test('бота добавил незнакомый — зарегистрирован и стал подписчиком', async () => {
    const bot = assemble();

    await bot.receive(updates.botAdded(COMMUNITY, NEWCOMER));
    await bot.settled();

    expect(await rolesOf(NEWCOMER)).toEqual(['GUEST', 'SUBSCRIBER']);
  });

  test('бота убрали — роли добавившего те же, версия не растёт', async () => {
    const bot = assemble();
    const before = await viewOf(SUBSCRIBER);

    await bot.receive(updates.botRemoved(COMMUNITY, SUBSCRIBER));
    await bot.receive(updates.botRemoved(COMMUNITY, GUEST));
    await bot.settled();

    expect(await viewOf(SUBSCRIBER)).toEqual(before);
    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
  });

  test('заявка на вступление — манифеста нет, роли те же', async () => {
    const bot = assemble();

    await bot.receive(updates.joinRequest(COMMUNITY, GUEST));
    await bot.settled();

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
    expect((await viewOf(GUEST)).version).toBe(0);
  });

  test('чужая группа — вступление и выход ролей не меняют', async () => {
    const bot = assemble();

    await bot.receive(updates.joined(FOREIGN, GUEST, GUEST));
    await bot.receive(updates.left(FOREIGN, SUBSCRIBER, SUBSCRIBER));
    await bot.settled();

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
    expect(await rolesOf(SUBSCRIBER)).toEqual(['SUBSCRIBER']);
  });

  test('повтор апдейта на новой сборке (перезапуск) — роль одна, версия +1 один раз', async () => {
    const update = updates.joined(COMMUNITY, GUEST, GUEST);
    const first = assemble();
    await first.receive(update);
    await first.settled();
    await first.close();

    const second = assemble();
    await second.receive(update);
    await second.settled();

    const view = await viewOf(GUEST);
    expect(view.roles).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(view.version).toBe(1);
  });

  test('отказ UC — warn без данных, роль не меняется, приём не падает', async () => {
    const bot = assemble(refusing());

    await expect(
      bot.receive(updates.joined(COMMUNITY, GUEST, GUEST)),
    ).resolves.toBeUndefined();
    await bot.settled();

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
    expect(logger.records.some((r) => r.level === 'warn')).toBe(true);
    expect(logger.records.filter((r) => r.level === 'error')).toEqual([]);
  });

  test('лог группы сообщества без telegramId, имён, uuid и id группы', async () => {
    const bot = assemble(refusing());

    await bot.receive(updates.joined(COMMUNITY, GUEST, GUEST));
    await bot.receive(updates.left(COMMUNITY, SUBSCRIBER, SUBSCRIBER));
    await bot.receive(updates.botAdded(COMMUNITY, GUEST));
    await bot.settled();

    expect(logger.records.length).toBeGreaterThan(0);
    const dump = JSON.stringify(logger.records);
    for (const secret of [
      String(GUEST),
      String(SUBSCRIBER),
      String(COMMUNITY),
      '11111111-1111-1111-1111-111111111111',
      '22222222-2222-2222-2222-222222222222',
      'Тест',
      'Гость',
    ]) {
      expect(dump).not.toContain(secret);
    }
  });
});
