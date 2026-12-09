import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { BotWorld } from '../helpers/bot-world';

// Группа сообщества школы на боевой сборке бота (С: сообщество): апдейт
// `chat_member` через grammy и диспетчер доходит до беседы `dmg-ui`, сигнал
// сообщества меняет роль в файле пользователей, бот молчит. Граница: тексты —
// снимки, ветки — код беседы: прочие сигналы (выход, бот добавлен и убран, заявка, чужая группа, повтор) —
// `src/ui/open-school-bot-community.test.ts`; регистрация гостя по апдейтам
// групп — `telegram-guests.*.test.ts`; сообщения организаторам —
// `streams-group.e2e`.

const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const GUEST = 1001;
const MENTOR = 1004;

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
});
