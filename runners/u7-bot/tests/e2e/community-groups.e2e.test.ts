import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { BotWorld } from '../helpers/bot-world';

// Группы школы на боевой сборке бота (grammy, подставной Telegram): события
// группы сообщества и группы студентов приходят беседе `dmg-ui` — роли меняет
// сигнал сообщества, гость регистрируется до приёма. Сквозные сценарии;
// выход, чужие группы и группы потоков — `src/ui/open-school-bot-community.test.ts`
// и `telegram-guests.*.test.ts`. Сообщения организаторам — `streams-group.e2e`.

const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;
const GUEST = 1001;
const MENTOR = 1004;
const NEWCOMER = 424_242;

describe('группы школы: события группы приходят беседе', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('community-groups');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Роли из файла пользователей мира (после приёма апдейта). */
  const rolesOf = async (telegramId: number) => {
    const users = JSON.parse(
      await readFile(`${world.dbDir}/users/users.json`, 'utf8'),
    ) as { telegramId: number; roles: string[] }[];
    return users.find((u) => u.telegramId === telegramId)?.roles;
  };

  const sentMessages = () =>
    world.api.journal.filter((call) => call.method === 'sendMessage');

  test('вступление в группу сообщества: роль SUBSCRIBER, ментору ничего не приходит', async () => {
    await world.receive(world.updates.joined(COMMUNITY, GUEST, GUEST));

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(world.person(MENTOR).lines()).toEqual([]);
    expect(sentMessages()).toEqual([]);
  });

  test('бота добавили в группу сообщества (my_chat_member): роль добавившему', async () => {
    await world.receive(world.updates.botAdded(COMMUNITY, GUEST));

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
  });

  test('вступление незнакомого в группу студентов: зарегистрирован гостем, роль подписчика не выдана', async () => {
    await world.receive(
      world.updates.joined(STUDENT_GROUP, NEWCOMER, NEWCOMER),
    );

    expect(await rolesOf(NEWCOMER)).toEqual(['GUEST']);
  });
});
