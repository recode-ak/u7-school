import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  SetDirectChannelUcDef,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { UiChatWorld } from '../helpers/ui-chat-world';

// Кнопки старого механизма в сообщениях прошлых версий бота: любой код с
// двоеточием — «Кнопка устарела.» и главное меню новым сообщением. Ничего из
// кнопки не исполняется (коды несут id записей и потоков), данные кнопки не
// пишутся в лог. В группе и в чужом личном чате заглушка молчит. Мир
// `UiChatWorld`: заглушка живёт в узле бота, без grammy.

const GUEST_TG = 1001; // «Гость»: записей нет
const ANDREY_TG = 1003; // «Андрей»: студент потока 2
const NEWCOMER_TG = 424_242;
const GROUP = -100_500;

const ANDREY_STUDENT = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const COURSE = 'fafafafa-baba-4aba-8aba-babababababa';

const STALE = 'Кнопка устарела.';
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const PAST_SCREEN = 'Экран прошлой жизни бота';
const PAST_BUTTON = 'Кнопка из прошлого';

/** Кнопки главного меню по ролям: гость, студент. */
const GUEST_MENU = ['🏫 Школа', '📖 Курсы', '👤 Профиль', '❓ Помощь'];
const STUDENT_MENU = [
  '🏫 Школа',
  '📖 Курсы',
  '🎓 Моя учёба',
  '👤 Профиль',
  '❓ Помощь',
];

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

/** Представители старых кодов: со штампом, без, подтверждающий с uuid записи, анкета; полный перебор классов — `src/ui/stale-buttons.test.ts`. */
const OLD_CODES = [
  ['school:hub:open:~1', GUEST_TG, GUEST_MENU],
  ['app:main-menu', GUEST_TG, GUEST_MENU],
  [
    `stream:inactivity:drop-student-confirm:${ANDREY_STUDENT}`,
    ANDREY_TG,
    STUDENT_MENU,
  ],
  [`questionnaire:fill:resume:${COURSE}`, GUEST_TG, GUEST_MENU],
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
    return world.person(tg).last();
  };

  const answers = () =>
    world.api.journal.filter((call) => call.method === 'answerCallbackQuery');

  test.each(OLD_CODES)(
    '%s: один ответ, меню новым сообщением, домен не тронут, лог без данных',
    async (code, tg, menu) => {
      const person = world.person(tg);
      // Первое личное обращение знакомого пишет признак `open` один раз;
      // здесь он уже стоит, чтобы сравнение данных домена оставалось строгим.
      expectOk(
        await world.app.apiApp.dispatch(
          UserModuleDef,
          SetDirectChannelUcDef.command({ directChannel: 'open' }),
          await world.app.userByTelegramId(tg),
          testTrace(),
        ),
      );
      const old = await plant(tg, code);
      const domain = await domainFiles(world.app.fixtures.dbDir);

      await world.receive(world.updates.press(tg, code, old.message_id));

      expect(answers()).toHaveLength(1);
      expect(answers()[0]?.params).toMatchObject({ text: STALE });
      expect(person.lines()).toHaveLength(2);
      expect(person.last().message_id).not.toBe(old.message_id);
      expect(person.last().text).toContain(MENU_HINT);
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

    expect(guest.last().text).toContain(HUB_TITLE);
    expect(guest.last().text).not.toContain(MENU_HINT);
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
    expect(newcomer.last().text).toContain(MENU_HINT);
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
