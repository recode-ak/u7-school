import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { UserErrors } from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { createTestApp, type TestApp } from '../../tests/helpers/test-app';
import { TelegramGuests } from './telegram-guests';

// Регистрация гостя из апдейтов группы студентов (Ф6 трека streams-dmg-ui,
// П-3): регистрируется только вступивший (`chat_member`) — профиль нужен
// уведомлению ментору о постороннем. Добавивший бота (`my_chat_member`)
// регистрируется только в группе сообщества. Школьные сценарии — в
// `telegram-guests.community.test.ts`.

const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';
/** id бота в апдейтах `TestUpdates.botAdded/botRemoved` (`TEST_UPDATES.botId`). */
const BOT = 7_350_007_777;
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const STUDENTS = TEST_SCHOOL.studentGroup.id;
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

describe('TelegramGuests: группа студентов', () => {
  let app: TestApp;
  let logger: MemoryLogger;
  let updates: TestUpdates;
  let registerCalls: number;

  /** `studentGroup: null` — спека без поля (необязательное). */
  const guests = (
    options: {
      readonly refusal?: { code: string; kind: string };
      readonly studentGroup?: string | null;
    } = {},
  ) =>
    new TelegramGuests({
      api: {
        dispatch: (async (module, command, caller, trace) => {
          if (command.uc === 'registerGuest') {
            registerCalls += 1;
            if (options.refusal !== undefined) {
              return {
                ok: false,
                error: { ...options.refusal, label: options.refusal.code },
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
      ...(options.studentGroup === null
        ? {}
        : { studentGroup: options.studentGroup ?? String(STUDENTS) }),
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
    app = await createTestApp('telegram-guests-student-group');
    logger = new MemoryLogger();
    updates = new TestUpdates();
    registerCalls = 0;
  });

  afterEach(async () => {
    await app.cleanup();
  });

  test('вступил незнакомый — зарегистрирован гостем с именем «Тест»', async () => {
    await guests().register(updates.joined(STUDENTS, NEWCOMER, NEWCOMER));

    const view = await found(NEWCOMER);
    expect(view?.name).toBe('Тест');
    expect(view?.roles).toEqual(['GUEST']);
  });

  test('вступил знакомый — registerGuest не вызван', async () => {
    await guests().register(updates.joined(STUDENTS, KNOWN, KNOWN));

    expect(registerCalls).toBe(0);
  });

  test('регистрируется вступивший, а не тот, кто его добавил (`from`)', async () => {
    await guests().register(updates.joined(STUDENTS, NEWCOMER, ADDER));

    expect(await found(NEWCOMER)).toBeDefined();
    expect(await found(ADDER)).toBeUndefined();
  });

  test('пустой first_name — имя «друг», username — ник (его увидит ментор)', async () => {
    await guests().register(
      rawChatMember(
        STUDENTS,
        person(NEWCOMER, { first_name: '  ', username: 'anna_u7' }),
        { status: 'member' },
      ),
    );

    const view = await found(NEWCOMER);
    expect(view?.name).toBe('друг');
    expect(view?.nick).toBe('anna_u7');
  });

  test.each([
    ['member', { status: 'member' }],
    ['restricted, в группе', { status: 'restricted', is_member: true }],
  ])('статус «%s» — зарегистрирован', async (_, now) => {
    await guests().register(rawChatMember(STUDENTS, person(NEWCOMER), now));

    expect(await found(NEWCOMER)).toBeDefined();
  });

  test.each([
    ['left', { status: 'left' }],
    ['kicked', { status: 'kicked' }],
    ['restricted, вне группы', { status: 'restricted', is_member: false }],
  ])('статус «%s» — не зарегистрирован', async (_, now) => {
    await guests().register(rawChatMember(STUDENTS, person(NEWCOMER), now));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('вышел незнакомый — не зарегистрирован', async () => {
    await guests().register(updates.left(STUDENTS, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('бот-участник вступил — не зарегистрирован', async () => {
    await guests().register(
      rawChatMember(
        STUDENTS,
        { id: NEWCOMER, is_bot: true, first_name: 'Бот' },
        { status: 'member' },
      ),
    );

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('заявка на вступление — не зарегистрирован', async () => {
    await guests().register(updates.joinRequest(STUDENTS, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('чужая группа — вступивший не зарегистрирован', async () => {
    await guests().register(updates.joined(FOREIGN, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('id группы студентов сравнивается точно: соседний id — не зарегистрирован', async () => {
    await guests().register(updates.joined(STUDENTS - 1, NEWCOMER, NEWCOMER));
    await guests().register(updates.joined(-STUDENTS, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('добавивший бота в группу студентов — не зарегистрирован, бота убрали — тоже', async () => {
    await guests().register(updates.botAdded(STUDENTS, ADDER));
    await guests().register(updates.botRemoved(STUDENTS, ADDER));

    expect(registerCalls).toBe(0);
    expect(await found(ADDER)).toBeUndefined();
  });

  test('спека без `studentGroup` — вступивший в группу студентов не зарегистрирован', async () => {
    await guests({ studentGroup: null }).register(
      updates.joined(STUDENTS, NEWCOMER, NEWCOMER),
    );

    expect(registerCalls).toBe(0);
    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('группа сообщества при заданной группе студентов — как раньше: вступивший и добавивший бота зарегистрированы', async () => {
    await guests().register(updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));
    await guests().register(updates.botAdded(COMMUNITY, ADDER));

    expect(await found(NEWCOMER)).toBeDefined();
    expect((await found(ADDER))?.roles).toEqual(['GUEST']);
  });

  test('TELEGRAM_ID_TAKEN (гонка) — успех, записи об ошибке нет', async () => {
    await guests({
      refusal: { code: UserErrors.TELEGRAM_ID_TAKEN.code, kind: 'conflict' },
    }).register(updates.joined(STUDENTS, NEWCOMER, NEWCOMER));

    expect(registerCalls).toBe(1);
    expect(logger.records.filter((r) => r.level === 'error')).toEqual([]);
  });

  test('иной отказ — error с кодом без telegramId и id группы студентов, без броска', async () => {
    await guests({
      refusal: { code: 'USER_FORBIDDEN', kind: 'forbidden' },
    }).register(updates.joined(STUDENTS, NEWCOMER, NEWCOMER));

    const errors = logger.records.filter((r) => r.level === 'error');
    expect(errors).toHaveLength(1);
    const dump = JSON.stringify(logger.records);
    expect(dump).toContain('USER_FORBIDDEN');
    expect(dump).not.toContain(String(NEWCOMER));
    expect(dump).not.toContain(String(STUDENTS));
  });
});
