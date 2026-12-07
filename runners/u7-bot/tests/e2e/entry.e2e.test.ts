import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { type BotPerson, BotWorld, buttonData } from '../helpers/bot-world';
import { DataCapsule } from '../helpers/data-capsule';

// Вход в бота: `/start` и команды отвечает беседа `dmg-ui`. Мир
// `core-education` на боевой сборке бота (grammy, подставной Telegram): новый
// человек, регистр команд и `@бот`, команды при живом экране и без него,
// перезапуск посреди экрана, чужие кнопки, виды апдейтов, которых беседа не
// читает. Разбор команд беседой — в пакете `dmg-ui`, очередь и подмена dev —
// `update-dispatcher.test.ts`; здесь — что видит человек.

const CAPSULE = join(import.meta.dir, '..', 'fixtures', 'data-capsule');

const GUEST_TG = 1001;
const OTHER_TG = 1002;
const ANDREY_TG = 1003; // студент потока 2
const MENTOR_TG = 1004;
const NEWCOMER_TG = 424_242;
const GROUP = -100_500;

const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const MENU_NOTE = 'Открываю главное меню.';
const MAIN_MENU = '↩️ Главное меню';
const REVIEWS = '💬 Отзывы';
const LINK_PREFIX = 'start=';
/** Справка беседы начинается с «Справка: <название экрана>». */
const CONVERSATION_HELP = 'Справка: ';
const CHOOSE = 'Выбери вариант.';
/** Текст проекта на кнопку ушедшего экрана `dmg-ui` (замена текстов беседы). */
const STALE_BUTTON =
  'Эта кнопка устарела. Наберите /start — откроется главное меню.';

/** Записи лога о сбоях и отказах: `info` беседы («экран открыт по ссылке») — не сбой. */
const problemsOf = (world: BotWorld) =>
  world.logger.records.filter((r) => r.level === 'warn' || r.level === 'error');

/** Тексты всех сообщений чата. */
const textsOf = (person: BotPerson) => person.lines().map((l) => l.text);

/** Сообщений боту в Telegram за всё время (любому чату). */
const sentCount = (world: BotWorld) =>
  world.api.journal.filter((call) => call.method === 'sendMessage').length;

/** `/start` и «🏫 Школа» меню беседы; возвращает меню до нажатия (беседа правит его в хаб). */
async function enterSchool(person: BotPerson): Promise<BotChatLine> {
  await person.say('/start');
  const menu = person.last();
  await person.tap(buttonData(menu, '🏫 Школа'), menu.message_id);
  return menu;
}

/** Сообщение чата с `message_id`. */
const lineOf = (person: BotPerson, messageId: number) =>
  person.lines().find((line) => line.message_id === messageId);

describe('/start: новый человек', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-newcomer');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  /** `/start` человека, которого нет в мире: имя и ник приходят из Telegram. */
  const rawStart = (update_id: number) => ({
    update_id,
    message: {
      message_id: 1,
      date: 1_700_000_000,
      chat: { id: NEWCOMER_TG, type: 'private' },
      from: {
        id: NEWCOMER_TG,
        is_bot: false,
        first_name: 'Анна',
        username: 'anna_u7',
      },
      text: '/start',
      entities: [{ type: 'bot_command', offset: 0, length: 6 }],
    },
  });

  test('регистрирует гостя с именем и ником, показывает меню беседы; сбоев и данных человека в логе нет', async () => {
    await world.receive(rawStart(9001));

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    expect(view.name).toBe('Анна');
    expect(view.nick).toBe('anna_u7');
    const newcomer = world.person(NEWCOMER_TG);
    expect(newcomer.last().text).toContain('👋 Привет, Анна!');
    expect(newcomer.last().text).toContain(MENU_HINT);
    expect(problemsOf(world)).toEqual([]);
    expect(JSON.stringify(world.logger.records)).not.toContain(
      String(NEWCOMER_TG),
    );
  });

  test('повтор апдейта с тем же update_id — ничего не дублирует: ни сообщений, ни гостя', async () => {
    await world.receive(rawStart(9001));
    const newcomer = world.person(NEWCOMER_TG);
    const before = newcomer.lines();
    const uuid = (await world.app.userByTelegramId(NEWCOMER_TG)).user.uuid;

    await world.receive(rawStart(9001));

    expect(newcomer.lines()).toEqual(before);
    expect((await world.app.userByTelegramId(NEWCOMER_TG)).user.uuid).toBe(
      uuid,
    );
  });

  test('/help новым человеком — тоже регистрирует; отвечает справка беседы', async () => {
    await world.receive(world.updates.text(NEWCOMER_TG, '/help'));

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    expect(world.person(NEWCOMER_TG).last().text).toContain(CONVERSATION_HELP);
  });

  test('/cancel новым человеком без живого экрана — тишина: гость зарегистрирован, сообщений ему нет', async () => {
    await world.receive(world.updates.text(NEWCOMER_TG, '/cancel'));

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    expect(world.person(NEWCOMER_TG).lines()).toEqual([]);
    expect(sentCount(world)).toBe(0);
  });
});

// Команды разбираются как у `TelegramSignals` пакета: регистр и `@бот` не
// мешают, аргументы `/start` — не ссылка, а вход в меню.
describe('команды: регистр и @бот', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-commands-case');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('/START, /start@бот x y — меню беседы', async () => {
    const guest = world.person(GUEST_TG);

    for (const text of ['/START', '/start@open_school_test_bot x y']) {
      await guest.say(text);

      expect(guest.last().text).toContain(MENU_HINT);
    }
  });

  test('/Help@бот — справка беседы', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');

    await guest.say('/Help@open_school_test_bot');

    expect(guest.last().text).toContain(CONVERSATION_HELP);
  });

  test('/study <текст> — «Моя учёба»: аргументы команды не делают её чужой', async () => {
    const andrey = world.person(ANDREY_TG);

    await andrey.say('/study что-нибудь');

    expect(andrey.last().text).toContain('Моя учёба');
  });
});

describe('команды при живом экране школы — отвечает беседа', () => {
  let world: BotWorld;
  let guest: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('entry-live-screen');
    guest = world.person(GUEST_TG);
    await enterSchool(guest);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('/start — меню беседы', async () => {
    await guest.say('/start');

    expect(guest.last().text).toContain(MENU_HINT);
  });

  test('/help — справка экрана беседы', async () => {
    await guest.say('/help');

    expect(guest.last().text).toContain(CONVERSATION_HELP);
  });

  test('/cancel — экран беседы заново', async () => {
    await guest.say('/cancel');

    expect(guest.last().text).toContain(HUB_TITLE);
  });

  test('/link — ссылка на экран беседы', async () => {
    await guest.say('/link');

    expect(guest.last().text).toContain(LINK_PREFIX);
  });

  test('/back — шаг назад: меню беседы', async () => {
    await guest.say('/back');

    expect(guest.last().text).toContain(MENU_HINT);
  });

  test('текст — «Выбери вариант.» беседы', async () => {
    await guest.say('привет');

    expect(guest.last().text).toBe(CHOOSE);
  });
});

describe('без живого экрана', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-no-screen');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('/cancel — тишина: ни экрана, ни ответа', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('/cancel');

    expect(guest.lines()).toEqual([]);
    expect(sentCount(world)).toBe(0);
  });

  test('текст — меню беседы', async () => {
    const guest = world.person(GUEST_TG);

    await guest.say('привет');

    expect(guest.last().text).toContain(MENU_HINT);
  });

  // `data/bot` прежней жизни бота лежит рядом, но не читается: человек
  // с сессией старого механизма и без беседы начинает с меню.
  test('человек со старой сессией в данных: текст — меню беседы, а не ответ прежнего механизма', async () => {
    world = await DataCapsule.at(CAPSULE).mount(world);
    const legacy = world.person(OTHER_TG);

    await legacy.say('привет');

    expect(legacy.last().text).toContain(MENU_HINT);
    expect(textsOf(legacy).some((t) => t.includes('кнопками'))).toBe(false);
  });
});

// Выход «В главное меню» несёт заметку выхода и ведёт в начало беседы — меню.
// Экраны разных модулей, не все.
describe('выходы модулей в меню беседы', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-exits');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test.each([
    [GUEST_TG, 'хаб школы', ['🏫 Школа']],
    [GUEST_TG, 'каталог курсов', ['📖 Курсы']],
    [ANDREY_TG, 'хаб «Моя учёба»', ['🎓 Моя учёба']],
    [MENTOR_TG, '«Мои потоки»', ['🛠️ Менторинг']],
  ] as const)(
    '%i, %s: «↩️ Главное меню» — меню беседы с заметкой «Открываю главное меню.»',
    async (tg, _screen, door) => {
      const person = world.person(tg);
      await person.say('/start');
      await person.press(door[0]);
      expect(person.last().text).not.toContain(MENU_HINT);

      await person.press(MAIN_MENU);

      expect(person.last().text).toContain(MENU_HINT);
      expect(textsOf(person).some((t) => t.includes(MENU_NOTE))).toBe(true);
    },
  );
});

describe('перезапуск посреди экрана школы', () => {
  let world: BotWorld;
  let guest: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('entry-restart');
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('«💬 Отзывы» правит то же сообщение, текст — беседе', async () => {
    await enterSchool(guest);
    const hub = guest.last();
    const edited = lineOf(guest, hub.message_id)?.edits ?? 0;
    world = await world.restart();
    guest = world.person(GUEST_TG);

    await guest.tap(buttonData(hub, REVIEWS), hub.message_id);
    expect(lineOf(guest, hub.message_id)?.edits).toBe(edited + 1);
    expect(guest.last().message_id).toBe(hub.message_id);

    await guest.say('привет');
    expect(guest.last().text).toBe(CHOOSE);
  });

  test('«↩️ Главное меню» хаба — меню беседы', async () => {
    await enterSchool(guest);
    world = await world.restart();
    guest = world.person(GUEST_TG);

    await guest.press(MAIN_MENU);

    expect(guest.last().text).toContain(MENU_HINT);
  });
});

describe('чужие и закрытые кнопки беседы', () => {
  let world: BotWorld;
  let guest: BotPerson;

  beforeEach(async () => {
    world = await BotWorld.create('entry-foreign-buttons');
    guest = world.person(GUEST_TG);
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('ссылка закрытого хаба после «↩️ Главное меню» — «кнопка устарела» с подсказкой /start, меню живо', async () => {
    await enterSchool(guest);
    const hub = guest.last();
    await guest.press(MAIN_MENU);
    const menu = guest.last();

    await guest.tap(buttonData(hub, REVIEWS), hub.message_id);

    expect(world.lastAnswer()).toBe(STALE_BUTTON);
    expect(guest.last()).toEqual(menu);
    expect(guest.last().text).toContain(MENU_HINT);
    expect(guest.last().keyboard.flat()).not.toEqual([]);
  });

  test('ссылка беседы другого собеседника в моём чате — «кнопка устарела», хаб другого не открыт', async () => {
    const other = world.person(OTHER_TG);
    await enterSchool(other);
    const foreign = buttonData(other.last(), REVIEWS);
    await enterSchool(guest);
    const before = { mine: guest.lines(), others: other.lines() };

    await guest.tap(foreign, guest.last().message_id);

    expect(world.lastAnswer()).toBe(STALE_BUTTON);
    expect(guest.lines()).toEqual(before.mine);
    expect(other.lines()).toEqual(before.others);
  });

  test('ссылка беседы, нажатая в группе, — входа в школу нет', async () => {
    await enterSchool(guest);
    const link = buttonData(guest.last(), REVIEWS);
    const before = guest.lines();

    await guest.tapInGroup(GROUP, link, 1);

    expect(guest.lines()).toEqual(before);
    expect(world.api.chat(GROUP)).toEqual([]);
  });
});

// Беседа читает сообщения, нажатия и события групп; прочие виды апдейтов Bot
// API — мимо: ни ответа, ни сбоя, ни записи в лог.
describe('виды апдейтов, которых беседа не читает', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-update-kinds');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('правка сообщения и inline-запрос — без ответа и без сбоев', async () => {
    const text = world.updates.text(GUEST_TG, 'привет');
    const edited = {
      update_id: 9101,
      edited_message: { ...text.message, edit_date: 1 },
    };
    const inline = {
      update_id: 9102,
      inline_query: {
        id: 'q1',
        from: text.message.from,
        query: 'x',
        offset: '',
      },
    };

    await world.receive(edited);
    await world.receive(inline);

    expect(sentCount(world)).toBe(0);
    expect(world.person(GUEST_TG).lines()).toEqual([]);
    expect(problemsOf(world)).toEqual([]);
  });
});

describe('лог без данных', () => {
  let world: BotWorld;

  beforeEach(async () => {
    world = await BotWorld.create('entry-log');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('вход, экран, выход и закрытая кнопка: ни telegramId, ни текстов, ни callback_data', async () => {
    const guest = world.person(GUEST_TG);
    await enterSchool(guest);
    const hub = guest.last();
    await guest.press(MAIN_MENU);
    await guest.tap(buttonData(hub, REVIEWS), hub.message_id);

    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(String(GUEST_TG));
    expect(dump).not.toContain(HUB_TITLE);
    expect(dump).not.toContain('Главное меню');
    expect(dump).not.toContain(buttonData(hub, REVIEWS));
  });
});
