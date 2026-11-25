import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { UserErrors } from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { createTestApp, type TestApp } from '../../../tests/helpers/test-app';
import { TelegramGuests } from './telegram-guests';

// Регистрация гостя из апдейтов группы сообщества (Ф7, Р-4): вступивший
// (`chat_member`) и добавивший бота (`my_chat_member`). Личный чат — в
// `telegram-guests.test.ts`.

const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';
/** id бота в апдейтах `TestUpdates.botAdded/botRemoved` (`TEST_UPDATES.botId`). */
const BOT = 7_350_007_777;
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const FOREIGN = -1_007_777_777_777;
const NEWCOMER = 424_242;
const ADDER = 535_353;
const KNOWN = 1001;
const CHANNEL = 'dmg-ui-dialog';

const person = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  is_bot: false,
  first_name: 'Тест',
  ...extra,
});

/** Сырой `chat_member` группы: новый статус участника задаётся явно. */
const rawChatMember = (
  chat: number,
  user: Record<string, unknown>,
  now: Record<string, unknown>,
) => ({
  update_id: 7,
  chat_member: {
    chat: { id: chat, type: 'supergroup', title: 'Группа' },
    from: user,
    date: 1_700_000_000,
    old_chat_member: { user, status: 'left' },
    new_chat_member: { user, ...now },
  },
});

describe('TelegramGuests: группа сообщества', () => {
  let app: TestApp;
  let logger: MemoryLogger;
  let updates: TestUpdates;
  let registerCalls: number;

  const guests = (refusal?: { code: string; kind: string }) =>
    new TelegramGuests({
      api: {
        dispatch: (async (module, command, caller, trace) => {
          if (command.uc === 'registerGuest') {
            registerCalls += 1;
            if (refusal !== undefined) {
              return {
                ok: false,
                error: { ...refusal, label: refusal.code },
              };
            }
          }
          return app.apiApp.dispatch(module, command, caller, trace);
        }) as TestApp['apiApp']['dispatch'],
      },
      callers: app.callers,
      botAdminUuid: BOT_ADMIN_UUID,
      channel: CHANNEL,
      logger,
      community: String(COMMUNITY),
      bot: BOT,
    });

  const found = async (telegramId: number) => {
    const caller = await app.callers.resolveByTelegramId(
      telegramId,
      testTrace(),
    );
    return caller instanceof UserCaller ? caller.user.view() : undefined;
  };

  beforeEach(async () => {
    app = await createTestApp('telegram-guests-community');
    logger = new MemoryLogger();
    updates = new TestUpdates();
    registerCalls = 0;
  });

  afterEach(async () => {
    await app.cleanup();
  });

  test('вступил незнакомый — зарегистрирован гостем с именем «Тест»', async () => {
    await guests().register(updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));

    const view = await found(NEWCOMER);
    expect(view?.name).toBe('Тест');
    expect(view?.roles).toEqual(['GUEST']);
  });

  test('вступил знакомый — registerGuest не вызван', async () => {
    await guests().register(updates.joined(COMMUNITY, KNOWN, KNOWN));

    expect(registerCalls).toBe(0);
  });

  test('регистрируется вступивший, а не тот, кто его добавил (`from`)', async () => {
    await guests().register(updates.joined(COMMUNITY, NEWCOMER, ADDER));

    expect(await found(NEWCOMER)).toBeDefined();
    expect(await found(ADDER)).toBeUndefined();
  });

  test.each([
    ['member', { status: 'member' }],
    ['administrator', { status: 'administrator' }],
    ['creator', { status: 'creator' }],
    ['restricted, в группе', { status: 'restricted', is_member: true }],
  ])('статус «%s» — зарегистрирован', async (_, now) => {
    await guests().register(rawChatMember(COMMUNITY, person(NEWCOMER), now));

    expect(await found(NEWCOMER)).toBeDefined();
  });

  test.each([
    ['left', { status: 'left' }],
    ['kicked', { status: 'kicked' }],
    ['restricted, вне группы', { status: 'restricted', is_member: false }],
    ['restricted без is_member', { status: 'restricted' }],
  ])('статус «%s» — не зарегистрирован', async (_, now) => {
    await guests().register(rawChatMember(COMMUNITY, person(NEWCOMER), now));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('вышел незнакомый — не зарегистрирован', async () => {
    await guests().register(updates.left(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('бот-участник вступил — не зарегистрирован', async () => {
    await guests().register(
      rawChatMember(
        COMMUNITY,
        { id: NEWCOMER, is_bot: true, first_name: 'Бот' },
        { status: 'member' },
      ),
    );

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('заявка на вступление — не зарегистрирован', async () => {
    await guests().register(updates.joinRequest(COMMUNITY, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('чужая группа — вступивший не зарегистрирован', async () => {
    await guests().register(updates.joined(FOREIGN, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('пустой first_name — имя «друг», username — ник', async () => {
    await guests().register(
      rawChatMember(
        COMMUNITY,
        person(NEWCOMER, { first_name: '  ', username: 'anna_u7' }),
        { status: 'member' },
      ),
    );

    const view = await found(NEWCOMER);
    expect(view?.name).toBe('друг');
    expect(view?.nick).toBe('anna_u7');
  });

  test('бота добавил незнакомый — зарегистрирован добавивший', async () => {
    await guests().register(updates.botAdded(COMMUNITY, ADDER));

    expect((await found(ADDER))?.roles).toEqual(['GUEST']);
  });

  test('бота добавил знакомый — registerGuest не вызван', async () => {
    await guests().register(updates.botAdded(COMMUNITY, KNOWN));

    expect(registerCalls).toBe(0);
  });

  test('бота убрали — добавивший не зарегистрирован', async () => {
    await guests().register(updates.botRemoved(COMMUNITY, ADDER));

    expect(registerCalls).toBe(0);
    expect(await found(ADDER)).toBeUndefined();
  });

  test('бота добавил другой бот — не зарегистрирован', async () => {
    const added = updates.botAdded(COMMUNITY, ADDER);

    await guests().register({
      ...added,
      my_chat_member: {
        ...added.my_chat_member,
        from: { id: ADDER, is_bot: true, first_name: 'Бот' },
      },
    });

    expect(registerCalls).toBe(0);
    expect(await found(ADDER)).toBeUndefined();
  });

  test('`my_chat_member` не про бота проекта — не зарегистрирован', async () => {
    const added = updates.botAdded(COMMUNITY, ADDER);
    const other = { id: BOT + 1, is_bot: true, first_name: 'Чужой бот' };

    await guests().register({
      ...added,
      my_chat_member: {
        ...added.my_chat_member,
        old_chat_member: { user: other, status: 'left' },
        new_chat_member: { user: other, status: 'member' },
      },
    });

    expect(registerCalls).toBe(0);
    expect(await found(ADDER)).toBeUndefined();
  });

  test('бота добавили в чужую группу — добавивший не зарегистрирован', async () => {
    await guests().register(updates.botAdded(FOREIGN, ADDER));

    expect(registerCalls).toBe(0);
    expect(await found(ADDER)).toBeUndefined();
  });

  test('личный чат при заданной группе — работает как раньше', async () => {
    await guests().register(updates.text(NEWCOMER, 'привет'));

    expect((await found(NEWCOMER))?.name).toBe('Тест');
  });

  test('TELEGRAM_ID_TAKEN (гонка) — успех, записи об ошибке нет', async () => {
    await guests({
      code: UserErrors.TELEGRAM_ID_TAKEN.code,
      kind: 'conflict',
    }).register(updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(1);
    expect(logger.records.filter((r) => r.level === 'error')).toEqual([]);
  });

  test('иной отказ — error с кодом без telegramId и id группы, без броска', async () => {
    await guests({ code: 'USER_FORBIDDEN', kind: 'forbidden' }).register(
      updates.joined(COMMUNITY, NEWCOMER, NEWCOMER),
    );

    const errors = logger.records.filter((r) => r.level === 'error');
    expect(errors).toHaveLength(1);
    const dump = JSON.stringify(logger.records);
    expect(dump).toContain('USER_FORBIDDEN');
    expect(dump).not.toContain(String(NEWCOMER));
    expect(dump).not.toContain(String(COMMUNITY));
  });

  test('апдейт группы не по схеме — ничего, без броска и записи', async () => {
    const register = guests();

    await register.register({ chat_member: 'не объект' });
    await register.register({
      update_id: 1,
      chat_member: { chat: { id: COMMUNITY }, new_chat_member: {} },
    });
    await register.register({ update_id: 2, my_chat_member: null });

    expect(registerCalls).toBe(0);
    expect(logger.records).toEqual([]);
  });
});
