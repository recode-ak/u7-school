import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { createTestApp, type TestApp } from '../../tests/helpers/test-app';
import { TelegramGuests } from './telegram-guests';

// Регистрация гостя из апдейтов группы студентов: регистрируется только
// вступивший (`chat_member`) — профиль нужен уведомлению ментору о
// постороннем; добавивший бота (`my_chat_member`) — только в группе
// сообщества. Остальные правила регистрации общие со школьной группой —
// `telegram-guests.community.test.ts`.

const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';
/** id бота в апдейтах `TestUpdates.botAdded/botRemoved` (`TEST_UPDATES.botId`). */
const BOT = 7_350_007_777;
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const STUDENTS = TEST_SCHOOL.studentGroup.id;
const NEWCOMER = 424_242;
const ADDER = 535_353;
const CHANNEL = 'dmg-ui-dialog';

describe('TelegramGuests: группа студентов', () => {
  let app: TestApp;
  let updates: TestUpdates;

  /** `studentGroup: null` — спека без поля (необязательное). */
  const guests = (options: { readonly studentGroup?: string | null } = {}) =>
    new TelegramGuests({
      api: app.apiApp,
      callers: app.callers,
      botAdminUuid: BOT_ADMIN_UUID,
      channel: CHANNEL,
      logger: new MemoryLogger(),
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
    updates = new TestUpdates();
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

  test('добавивший бота в группу студентов — не зарегистрирован', async () => {
    await guests().register(updates.botAdded(STUDENTS, ADDER));

    expect(await found(ADDER)).toBeUndefined();
  });

  test('id группы студентов сравнивается точно: соседний id и id с обратным знаком — не зарегистрирован', async () => {
    await guests().register(updates.joined(STUDENTS - 1, NEWCOMER, NEWCOMER));
    await guests().register(updates.joined(-STUDENTS, NEWCOMER, NEWCOMER));

    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('спека без `studentGroup` — вступивший в группу студентов не зарегистрирован', async () => {
    await guests({ studentGroup: null }).register(
      updates.joined(STUDENTS, NEWCOMER, NEWCOMER),
    );

    expect(await found(NEWCOMER)).toBeUndefined();
  });

  test('группа сообщества при заданной группе студентов — как раньше: вступивший и добавивший бота зарегистрированы', async () => {
    await guests().register(updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));
    await guests().register(updates.botAdded(COMMUNITY, ADDER));

    expect(await found(NEWCOMER)).toBeDefined();
    expect((await found(ADDER))?.roles).toEqual(['GUEST']);
  });
});
