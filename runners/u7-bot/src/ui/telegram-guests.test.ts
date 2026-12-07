import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { UserErrors } from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { createTestApp, type TestApp } from '../../tests/helpers/test-app';
import { TelegramGuests } from './telegram-guests';

// Регистрация гостя до приёма апдейта: личный чат, не бот, от имени
// бота-админа. Единственная копия правил регистрации (прежняя —
// `ensure-registered.ts` — недостижима: апдейты личного чата дошли бы до неё
// только через старый механизм, а `/start` теперь всегда у беседы); её тест
// `ensure-registered.test.ts` уйдёт вместе с файлом.

const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';
const NEWCOMER = 424_242;
const CHANNEL = 'dmg-ui-dialog';
const COMMUNITY = '-100999';
const BOT = 7_350_007_777;

/** Сырой апдейт с произвольным отправителем и чатом. */
const rawMessage = (
  from: Record<string, unknown>,
  chat: Record<string, unknown>,
) => ({
  update_id: 1,
  message: { message_id: 1, date: 1_700_000_000, chat, from, text: 'привет' },
});

describe('TelegramGuests', () => {
  let app: TestApp;
  let logger: MemoryLogger;
  let updates: TestUpdates;
  let registerCalls: number;

  /** `dispatch` с подсчётом `registerGuest`; `refusal` — подставной отказ UC. */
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
      community: COMMUNITY,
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
    app = await createTestApp('telegram-guests');
    logger = new MemoryLogger();
    updates = new TestUpdates();
    registerCalls = 0;
  });

  afterEach(async () => {
    await app.cleanup();
  });

  test('незнакомый, текст в личном чате — зарегистрирован с именем «Тест»', async () => {
    await guests().register(updates.text(NEWCOMER, 'привет'));

    expect((await found(NEWCOMER))?.name).toBe('Тест');
  });

  test('незнакомый, нажатие кнопки — тоже зарегистрирован', async () => {
    await guests().register(updates.press(NEWCOMER, 'ab12', 1));

    expect(await found(NEWCOMER)).toBeDefined();
  });

  test('знакомый — registerGuest не вызван', async () => {
    await guests().register(updates.text(1001, 'привет'));

    expect(registerCalls).toBe(0);
  });

  test('пустой first_name — имя «друг», username — ник', async () => {
    await guests().register(
      rawMessage(
        { id: NEWCOMER, is_bot: false, first_name: '   ', username: 'anna_u7' },
        { id: NEWCOMER, type: 'private' },
      ),
    );

    const view = await found(NEWCOMER);
    expect(view?.name).toBe('друг');
    expect(view?.nick).toBe('anna_u7');
  });

  test('группа, from.id ≠ chat.id и бот — никого не регистрирует', async () => {
    const register = guests();

    await register.register(updates.groupText(-1001, NEWCOMER, 'привет'));
    await register.register(
      rawMessage(
        { id: NEWCOMER, is_bot: false, first_name: 'А' },
        { id: 555, type: 'private' },
      ),
    );
    await register.register(
      rawMessage(
        { id: NEWCOMER, is_bot: true, first_name: 'Бот' },
        { id: NEWCOMER, type: 'private' },
      ),
    );

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('апдейт не по схеме — ничего, без броска', async () => {
    const register = guests();

    await register.register(null);
    await register.register({ message: 'не объект' });
    await register.register({ update_id: 1, message: { from: { id: 'x' } } });

    expect(registerCalls).toBe(0);
    expect(logger.records).toEqual([]);
  });

  test('TELEGRAM_ID_TAKEN (гонка) — успех, записи об ошибке нет', async () => {
    await guests({
      code: UserErrors.TELEGRAM_ID_TAKEN.code,
      kind: 'conflict',
    }).register(updates.text(NEWCOMER, 'привет'));

    expect(registerCalls).toBe(1);
    expect(logger.records.filter((r) => r.level === 'error')).toEqual([]);
  });

  test('иной отказ — error с кодом без telegramId, без броска', async () => {
    await guests({ code: 'USER_FORBIDDEN', kind: 'forbidden' }).register(
      updates.text(NEWCOMER, 'привет'),
    );

    const errors = logger.records.filter((r) => r.level === 'error');
    expect(errors).toHaveLength(1);
    expect(JSON.stringify(errors)).toContain('USER_FORBIDDEN');
    expect(JSON.stringify(logger.records)).not.toContain(String(NEWCOMER));
  });

  test('сбой поиска человека — error без telegramId и текста ошибки, без броска, регистрации нет', async () => {
    const lookup = new TelegramGuests({
      api: { dispatch: app.apiApp.dispatch.bind(app.apiApp) },
      callers: {
        resolve: (uuid, trace) => app.callers.resolve(uuid, trace),
        resolveByTelegramId: async () => {
          throw new TypeError(`поиск ${NEWCOMER} недоступен`);
        },
      },
      botAdminUuid: BOT_ADMIN_UUID,
      channel: CHANNEL,
      logger,
      community: COMMUNITY,
      bot: BOT,
    });

    await lookup.register(updates.text(NEWCOMER, 'привет'));

    const errors = logger.records.filter((r) => r.level === 'error');
    expect(errors).toHaveLength(1);
    expect(JSON.stringify(errors)).toContain('TypeError');
    expect(JSON.stringify(logger.records)).not.toContain(String(NEWCOMER));
    expect(await found(NEWCOMER)).toBeUndefined();
  });
});
