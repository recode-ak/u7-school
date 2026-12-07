import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { type UiChatPerson, UiChatWorld } from '../helpers/ui-chat-world';

// Кнопки старого механизма в сообщениях прошлых версий бота: любой код с
// двоеточием — «Кнопка устарела.» и главное меню новым сообщением. Ничего из
// кнопки не исполняется (коды несут id записей и потоков), данные кнопки не
// пишутся в лог. В группе и в чужом личном чате заглушка молчит. Мир
// `UiChatWorld`: заглушка живёт в узле бота, без grammy.

const GUEST_TG = 1001; // «Гость»: записей нет
const ANDREY_TG = 1003; // «Андрей»: студент потока 2
const MENTOR_TG = 1004; // «Алексей»: ментор потоков мира
const NEWCOMER_TG = 424_242;
const GROUP = -100_500;

const STREAM = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const PLAIN_STREAM = 'e0e0e0e0-e0e0-e0e0-e0e0-e0e0e0e0e0e0';
const KEYED_STREAM = 'e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4';
const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const COURSE = 'fafafafa-baba-4aba-8aba-babababababa';
const EXPIRED_CAMPAIGN = 'c4a44444-4444-4444-8444-444444444444';
const ANY_UUID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const STALE = 'Кнопка устарела.';
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const PAST_SCREEN = 'Экран прошлой жизни бота';
const PAST_BUTTON = 'Кнопка из прошлого';

/** Последнее сообщение чата человека. */
const lastOf = (person: UiChatPerson) => {
  const line = person.lines().at(-1);
  if (line === undefined) throw new Error('чат пуст');
  return line;
};

/** Кнопки главного меню по ролям: гость, студент, ментор. */
const GUEST_MENU = ['🏫 Школа', '📖 Курсы', '❓ Помощь'];
const STUDENT_MENU = ['🏫 Школа', '📖 Курсы', '🎓 Моя учёба', '❓ Помощь'];
const MENTOR_MENU = ['🏫 Школа', '📖 Курсы', '🛠️ Менторинг', '❓ Помощь'];

/** Каталоги мира, которые не данные домена: беседы, ссылки, лог операций, записи повторов, сессии прошлой жизни. */
const NOT_DOMAIN = new Set([
  'conversations',
  'links',
  'oplog',
  'replay',
  'bot',
]);

/** Файлы данных домена мира: путь → содержимое. */
async function domainFiles(dbDir: string): Promise<Record<string, string>> {
  const found: Record<string, string> = {};
  for (const name of await readdir(dbDir, { recursive: true })) {
    if (NOT_DOMAIN.has(name.split(path.sep)[0] ?? '')) continue;
    const file = path.join(dbDir, name);
    if (!(await stat(file)).isFile()) continue;
    found[name] = await readFile(file, 'utf8');
  }
  return found;
}

/** Старые коды по одному представителю на контроллер прежнего механизма; со штампом и без. */
const OLD_CODES = [
  ['school:hub:open', GUEST_TG, GUEST_MENU],
  ['school:hub:open:~1', GUEST_TG, GUEST_MENU],
  ['app:main-menu', GUEST_TG, GUEST_MENU],
  ['app:help', GUEST_TG, GUEST_MENU],
  [`course:course-catalog:apply:${COURSE}`, GUEST_TG, GUEST_MENU],
  ['course:course-catalog:apply:~fafafafa:~2', GUEST_TG, GUEST_MENU],
  [`stream:view-stream:enroll:${KEYED_STREAM}`, GUEST_TG, GUEST_MENU],
  [
    `stream:inactivity:drop-student-confirm:${ANDREY_STUDENT}`,
    ANDREY_TG,
    STUDENT_MENU,
  ],
  [`mentor:activate-stream:activate:${PLAIN_STREAM}`, MENTOR_TG, MENTOR_MENU],
  [
    `mentor:monitor:complete-confirm-confirm:${ANDREY_STUDENT}:advanced`,
    MENTOR_TG,
    MENTOR_MENU,
  ],
  [
    `stream:inactivity:mark-abandoned-confirm:${ANDREY_STUDENT}`,
    MENTOR_TG,
    MENTOR_MENU,
  ],
  [
    `learning:step-view:complete:${STREAM}:${ANY_UUID}`,
    ANDREY_TG,
    STUDENT_MENU,
  ],
  [`peer-review:campaign:list:${EXPIRED_CAMPAIGN}`, ANDREY_TG, STUDENT_MENU],
  [`questionnaire:fill:resume:${COURSE}`, GUEST_TG, GUEST_MENU],
  [`questionnaire:invite:start:${ANY_UUID}`, GUEST_TG, GUEST_MENU],
] as const;

describe('старая кнопка в личном чате: «Кнопка устарела.» и меню', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('stale-buttons');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** Сообщение прошлой жизни бота с одной кнопкой `code`: так оно лежит в истории чата. */
  const plant = async (tg: number, code: string) => {
    await world.api.sendMessage({
      chat_id: tg,
      text: PAST_SCREEN,
      reply_markup: {
        inline_keyboard: [[{ text: PAST_BUTTON, callback_data: code }]],
      },
    });
    return lastOf(world.person(tg));
  };

  const answers = () =>
    world.api.journal.filter((call) => call.method === 'answerCallbackQuery');

  test.each(OLD_CODES)(
    '%s: один ответ, меню новым сообщением, домен не тронут, лог без данных',
    async (code, tg, menu) => {
      const person = world.person(tg);
      const old = await plant(tg, code);
      const domain = await domainFiles(world.app.fixtures.dbDir);

      await world.receive(world.updates.press(tg, code, old.message_id));

      expect(answers()).toHaveLength(1);
      expect(answers()[0]?.params).toMatchObject({ text: STALE });
      expect(person.lines()).toHaveLength(2);
      expect(lastOf(person).message_id).not.toBe(old.message_id);
      expect(lastOf(person).text).toContain(MENU_HINT);
      expect(person.labels()).toEqual(menu);
      expect(person.lines()[0]).toEqual(old);
      expect(await domainFiles(world.app.fixtures.dbDir)).toEqual(domain);
      // Никому, кроме нажавшего: студент, чью запись называет код, ничего не получил.
      for (const call of world.api.journal) {
        if (call.method === 'sendMessage') expect(call.params.chat_id).toBe(tg);
      }
      const dump = JSON.stringify(world.logger.records);
      expect(dump).not.toContain(code);
      expect(dump).not.toContain(String(tg));
      for (const id of code.match(/[0-9a-f]{8}-[0-9a-f-]{27}/g) ?? []) {
        expect(dump).not.toContain(id);
      }
    },
  );

  test('после заглушки меню живое: нажатие его кнопки открывает экран', async () => {
    const guest = world.person(GUEST_TG);
    const old = await plant(GUEST_TG, 'school:hub:open');

    await world.receive(
      world.updates.press(GUEST_TG, 'school:hub:open', old.message_id),
    );
    await guest.press('🏫 Школа');

    expect(lastOf(guest).text).toContain(HUB_TITLE);
    expect(lastOf(guest).text).not.toContain(MENU_HINT);
  });

  test('человек без записи, никогда не открывавший беседу, — зарегистрирован гостем и видит меню', async () => {
    const newcomer = world.person(NEWCOMER_TG);
    const old = await plant(NEWCOMER_TG, 'school:hub:open:~1');

    await world.receive(
      world.updates.press(NEWCOMER_TG, 'school:hub:open:~1', old.message_id),
    );

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    expect(answers()).toHaveLength(1);
    expect(lastOf(newcomer).text).toContain(MENU_HINT);
    expect(newcomer.labels()).toEqual(GUEST_MENU);
    expect(JSON.stringify(world.logger.records)).not.toContain(
      String(NEWCOMER_TG),
    );
  });

  test('повтор того же update_id: одно меню; отказ порта на второй ответ не бросает', async () => {
    const guest = world.person(GUEST_TG);
    const old = await plant(GUEST_TG, 'app:main-menu');
    const press = world.updates.press(
      GUEST_TG,
      'app:main-menu',
      old.message_id,
    );
    await world.receive(press);
    const shown = guest.lines();
    world.api.failNext({ error_code: 400, description: 'query is too old' });

    await world.receive(press);

    expect(guest.lines()).toEqual(shown);
    expect(shown).toHaveLength(2);
  });
});

describe('старая кнопка вне личного чата — заглушка молчит', () => {
  let world: UiChatWorld;

  beforeEach(async () => {
    world = await UiChatWorld.create('stale-buttons-foreign');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  const staleAnswers = () =>
    world.api.journal.filter(
      (call) =>
        call.method === 'answerCallbackQuery' &&
        'text' in call.params &&
        call.params.text === STALE,
    );

  /** Чаты, в которых после нажатия появилось хоть одно сообщение. */
  const chatsWithMessages = (chats: readonly number[]) =>
    chats.filter((chat) => world.person(chat).lines().length > 0);

  test('нажатие в сообщении группы: меню не открывается, «Кнопка устарела.» не звучит, чужой не зарегистрирован', async () => {
    const press = world.updates.press(NEWCOMER_TG, 'school:hub:open', 1);
    const inGroup = {
      ...press,
      callback_query: {
        ...press.callback_query,
        message: {
          ...press.callback_query.message,
          chat: { id: GROUP, type: 'supergroup', title: 'Группа' },
        },
      },
    };

    await world.receive(inGroup);

    expect(staleAnswers()).toEqual([]);
    expect(chatsWithMessages([NEWCOMER_TG, GROUP])).toEqual([]);
    await expect(world.app.userByTelegramId(NEWCOMER_TG)).rejects.toThrow();
  });

  test('нажатие, чей автор не хозяин личного чата (from.id не равен chat.id): меню не открывается', async () => {
    const press = world.updates.press(GUEST_TG, 'school:hub:open', 1);
    const forged = {
      ...press,
      callback_query: {
        ...press.callback_query,
        from: { ...press.callback_query.from, id: NEWCOMER_TG },
      },
    };

    await world.receive(forged);

    expect(staleAnswers()).toEqual([]);
    expect(chatsWithMessages([GUEST_TG, NEWCOMER_TG])).toEqual([]);
    await expect(world.app.userByTelegramId(NEWCOMER_TG)).rejects.toThrow();
  });
});

describe('ссылка беседы — не старая кнопка', () => {
  let world: UiChatWorld;
  let guest: UiChatPerson;

  beforeEach(async () => {
    world = await UiChatWorld.create('stale-buttons-links');
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('живая кнопка меню без двоеточия работает, ответа «Кнопка устарела.» нет', async () => {
    await guest.say('/start');

    await guest.press('📖 Курсы');

    expect(lastOf(guest).text).toContain('Курс 1/');
    expect(
      world.api.journal.some(
        (call) =>
          call.method === 'answerCallbackQuery' &&
          'text' in call.params &&
          call.params.text === STALE,
      ),
    ).toBe(false);
  });
});
