import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { BridgeWorld } from '../../tests/helpers/bridge-world';
import { waitUntil } from '../../tests/helpers/wait-until';

// Мост на боевой сборке: группа сообщества — беседе `dmg-ui` (роль меняет
// сигнал), группа потока — старому (предупреждение ментору, роль не
// меняется). ФР-17: «расходятся по своим механизмам».

const COMMUNITY = TEST_SCHOOL.communityGroup.id;
/** Группа потока «JS Core — Поток 2»: ментор 1004, студент 1003. */
const STREAM_GROUP = -1_002_222_222_222;
const FOREIGN = -1_007_777_777_777;
const GUEST = 1001;
const SUBSCRIBER = 1002;
const MENTOR = 1004;
const OUTSIDER = 100_000_011;
const NEWCOMER = 424_242;
const WARNING = '⚠️ В группу «JS Core — Поток 2» вступил неизвестный участник';

describe('Мост: группы сообщества и потока', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('school-bridge-community');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Роли из файла пользователей мира (после приёма апдейта). */
  const rolesOf = async (telegramId: number) => {
    const dbDir = world.conversations.replace(/\/conversations\/.*$/, '');
    const users = JSON.parse(
      await readFile(`${dbDir}/users/users.json`, 'utf8'),
    ) as { telegramId: number; roles: string[] }[];
    return users.find((u) => u.telegramId === telegramId)?.roles;
  };

  const texts = (chat: number) =>
    world
      .person(chat)
      .lines()
      .map((l) => l.text);

  test('вступление в группу сообщества: роль SUBSCRIBER, ментору ничего не приходит', async () => {
    await world.receive(world.updates.joined(COMMUNITY, GUEST, GUEST));
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(texts(MENTOR)).toEqual([]);
    expect(world.api.journal.filter((c) => c.method === 'sendMessage')).toEqual(
      [],
    );
  });

  test('вступил незнакомый: гость и подписчик, ментору ничего', async () => {
    await world.receive(world.updates.joined(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(await rolesOf(NEWCOMER)).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(texts(MENTOR)).toEqual([]);
  });

  test('выход из группы сообщества: SUBSCRIBER снят', async () => {
    await world.receive(world.updates.left(COMMUNITY, SUBSCRIBER, SUBSCRIBER));

    expect(await rolesOf(SUBSCRIBER)).toEqual(['GUEST']);
  });

  test('выход незнакомого из группы сообщества: запись не заведена', async () => {
    await world.receive(world.updates.left(COMMUNITY, NEWCOMER, NEWCOMER));

    expect(await rolesOf(NEWCOMER)).toBeUndefined();
  });

  test('бота добавили в группу сообщества: роль добавившему', async () => {
    await world.receive(world.updates.botAdded(COMMUNITY, GUEST));

    expect(await rolesOf(GUEST)).toEqual(['GUEST', 'SUBSCRIBER']);
  });

  test('чужая группа: роли не меняются', async () => {
    await world.receive(world.updates.joined(FOREIGN, GUEST, GUEST));
    await world.receive(world.updates.left(FOREIGN, SUBSCRIBER, SUBSCRIBER));

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
    expect(await rolesOf(SUBSCRIBER)).toEqual(['SUBSCRIBER']);
  });

  test('вступление в группу потока: ментору предупреждение, роль не меняется', async () => {
    await world.receive(world.updates.joined(STREAM_GROUP, OUTSIDER, OUTSIDER));
    await waitUntil(() => texts(MENTOR).some((t) => t.includes(WARNING)));

    expect(texts(MENTOR).some((t) => t.includes(WARNING))).toBe(true);
    expect(await rolesOf(OUTSIDER)).not.toContain('SUBSCRIBER');
  });

  test('вступление в группу потока гостя: роль SUBSCRIBER не выдаётся', async () => {
    await world.receive(world.updates.joined(STREAM_GROUP, GUEST, GUEST));
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(await rolesOf(GUEST)).toEqual(['GUEST']);
  });
});
