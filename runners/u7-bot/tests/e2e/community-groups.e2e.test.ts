import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { BotWorld } from '../helpers/bot-world';

// Группы школы на боевой сборке бота (grammy, подставной Telegram): события
// группы сообщества и группы студентов приходят беседе `dmg-ui` — роли меняет
// сигнал сообщества, гость регистрируется до приёма. Прочие группы, в том
// числе группы потоков, роли не меняют и сообщений от бота не вызывают.
// Роли и сообщения организаторам группы студентов — `streams-group.e2e`.

const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;
/** Группа потока «JS Core — Поток 2»: ментор 1004, студент 1003. */
const STREAM_GROUP = -1_002_222_222_222;
const FOREIGN = -1_007_777_777_777;
const GUEST = 1001;
const SUBSCRIBER = 1002;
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
    await Bun.sleep(200);

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(world.person(MENTOR).lines()).toEqual([]);
    expect(sentMessages()).toEqual([]);
  });

  test('вступил незнакомый: гость и подписчик, ментору ничего', async () => {
    await world.receive(world.updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(await rolesOf(NEWCOMER)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(world.person(MENTOR).lines()).toEqual([]);
  });

  test('выход из группы сообщества: SUBSCRIBER снят', async () => {
    await world.receive(world.updates.left(COMMUNITY, SUBSCRIBER, SUBSCRIBER));

    expect(await rolesOf(SUBSCRIBER)).toEqual(['GUEST']);
  });

  test('выход незнакомого из группы сообщества: запись не заведена', async () => {
    await world.receive(world.updates.left(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(await rolesOf(NEWCOMER)).toBeUndefined();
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

  test('чужая группа: роли не меняются', async () => {
    await world.receive(world.updates.joined(FOREIGN, GUEST, GUEST));
    await world.receive(world.updates.left(FOREIGN, SUBSCRIBER, SUBSCRIBER));

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
    expect(await rolesOf(SUBSCRIBER)).toEqual(['SUBSCRIBER']);
  });

  test('чужая группа: незнакомый не регистрируется, бот молчит', async () => {
    await world.receive(world.updates.joined(FOREIGN, NEWCOMER, NEWCOMER));
    await world.receive(world.updates.botAdded(FOREIGN, NEWCOMER));
    await world.receive(world.updates.joinRequest(FOREIGN, NEWCOMER));

    expect(await rolesOf(NEWCOMER)).toBeUndefined();
    expect(sentMessages()).toEqual([]);
  });

  test('вступление в группу потока: роль SUBSCRIBER не выдаётся', async () => {
    await world.receive(world.updates.joined(STREAM_GROUP, GUEST, GUEST));
    await Bun.sleep(200);

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
  });
});
