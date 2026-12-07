import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  GetQuestionnairesByUserUcDef,
  QuestionnaireModuleDef,
} from '@u7-scl/domain/questionnaire/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { type BridgePerson, BridgeWorld } from '../helpers/bridge-world';
import { waitUntil } from '../helpers/wait-until';

// Вход в бота после переключения: `/start` и команды отвечает беседа `dmg-ui`,
// старый механизм держит только анкету (путь старой сессии `questionnaire/*`).
// Мир `core-education` на боевой сборке моста: новый человек, живая анкета
// (настоящим путём: желание курса с анкетой → приглашение → «Продолжить»),
// прежние кнопки `app:*`, выходы модулей «↩️ Главное меню», старые сессии.
// Правила маршрутов — `bridge/update-routes.test.ts`, разбор команд беседой —
// в пакете `dmg-ui`; здесь — что видит человек и что остаётся в старой сессии.

const GUEST_TG = 1001;
const ANDREY_TG = 1003; // студент потока 2
const MENTOR_TG = 1004;
const MARINA_TG = 1007;
const NEWCOMER_TG = 424_242;

const COURSE_WITH_QUESTIONNAIRE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const ANCHOR = 'school/bridge';
const HUB_TITLE = `🏫 ${TEST_SCHOOL.name}`;
const MENU_HINT = 'Здесь — школа, курсы и учёба. Выбери раздел.';
const MENU_NOTE = 'Открываю главное меню.';
const MAIN_MENU = '↩️ Главное меню';
const CATALOG_MARK = 'Курс 1/';
const LINK_PREFIX = 'start=';
const STALE = 'Экран устарел — нажмите /start';
// Тексты старого механизма: их не должно быть там, где отвечает беседа.
/** Справка беседы начинается с «Справка: <название экрана>». */
const CONVERSATION_HELP = 'Справка: ';
const LEGACY_HELP = 'Как со мной работать';
const LEGACY_SHORT_MENU = 'Выберите раздел:';
/** Строка приветствия старого механизма: меню беседы её не содержит. */
const LEGACY_WELCOME = '«u7 schools»';
const LEGACY_UNKNOWN = 'Неизвестная команда';
const LEGACY_LINK_NOTE = 'Ссылку можно получить только на экранах школы';

const LEGACY_CATALOG_PATH = { path: 'course/course-catalog', seq: 4 };

/** Записи лога о сбоях и отказах: `info` беседы («экран открыт по ссылке») — не сбой. */
const problemsOf = (world: BridgeWorld) =>
  world.logger.records.filter((r) => r.level === 'warn' || r.level === 'error');

/** Тексты всех сообщений чата. */
const textsOf = (person: BridgePerson) => person.lines().map((l) => l.text);

/** Сообщение чата с `text`; нет — ошибка теста. */
const lineWith = (person: BridgePerson, text: string) => {
  const line = person.lines().findLast((l) => l.text.includes(text));
  if (line === undefined) throw new Error(`нет сообщения «${text}»`);
  return line;
};

/**
 * Гость мира с живой анкетой курса: желание курса с анкетой, приглашение,
 * «Продолжить» — вопрос 1 у старого механизма, путь `questionnaire/fill`, ввод ждёт.
 */
async function withLiveQuestionnaire(
  world: BridgeWorld,
): Promise<{ world: BridgeWorld; guest: BridgePerson }> {
  const planted = await world.plantLegacyScreen(GUEST_TG, LEGACY_CATALOG_PATH, {
    text: '📝 Записаться',
    code: `course:course-catalog:apply:${COURSE_WITH_QUESTIONNAIRE}`,
  });
  const restarted = await world.restart();
  const guest = restarted.person(GUEST_TG);
  await guest.tap(planted.data, planted.line.message_id);
  await guest.press('🎓 Хочу пройти курс');
  await waitUntil(() =>
    guest.lines().some((l) => l.text.includes('Для вас подготовлена анкета')),
  );
  await guest.press('▶️ Продолжить анкету');
  await waitUntil(() =>
    guest.lines().some((l) => l.text.includes('Вопрос 1 из 3')),
  );
  return { world: restarted, guest };
}

/** Анкеты гостя в работе: что видит домен до и после действий человека. */
async function inProgress(world: BridgeWorld) {
  const guest = await world.app.userByTelegramId(GUEST_TG);
  return expectOk(
    await world.app.apiApp.dispatch(
      QuestionnaireModuleDef,
      GetQuestionnairesByUserUcDef.command({
        userId: guest.user.uuid,
        status: 'in_progress',
        kind: 'standard',
      }),
      guest,
      testTrace(),
    ),
  );
}

describe('/start: новый человек', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-newcomer');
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

  test('регистрирует гостя с именем и ником, показывает меню беседы, путь старой сессии — якорь, сбоев и данных человека в логе нет', async () => {
    await world.receive(rawStart(9001));

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    expect(view.name).toBe('Анна');
    expect(view.nick).toBe('anna_u7');
    const newcomer = world.person(NEWCOMER_TG);
    expect(newcomer.last().text).toContain('👋 Привет, Анна!');
    expect(newcomer.last().text).toContain(MENU_HINT);
    expect(textsOf(newcomer).some((t) => t.includes(LEGACY_WELCOME))).toBe(
      false,
    );
    expect(world.dialogOf(NEWCOMER_TG)?.path).toBe(ANCHOR);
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

  test('/help новым человеком — тоже регистрирует; отвечает беседа, а не общий справочник старого', async () => {
    await world.receive(world.updates.text(NEWCOMER_TG, '/help'));

    const view = (await world.app.userByTelegramId(NEWCOMER_TG)).user.view();
    expect(view.roles).toEqual(['GUEST']);
    const newcomer = world.person(NEWCOMER_TG);
    expect(newcomer.last().text).toContain(CONVERSATION_HELP);
    expect(textsOf(newcomer).some((t) => t.includes(LEGACY_HELP))).toBe(false);
  });
});

// Команды беседы разбираются как у `TelegramSignals` пакета: регистр и
// `@бот` не мешают, аргументы `/start` — не ссылка, а вход в меню.
describe('команды: роутер моста и беседа одинаково читают имя', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-parity');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('/START, /start@бот x y — меню беседы', async () => {
    const guest = world.person(GUEST_TG);

    for (const text of ['/START', '/start@open_school_test_bot x y']) {
      await guest.say(text);

      expect(guest.last().text).toContain(MENU_HINT);
      expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    }
    expect(textsOf(guest).some((t) => t.includes(LEGACY_WELCOME))).toBe(false);
  });

  test('/Help@бот — справка беседы, а не общий справочник старого', async () => {
    const guest = world.person(GUEST_TG);
    await guest.say('/start');

    await guest.say('/Help@open_school_test_bot');

    expect(guest.last().text).toContain(CONVERSATION_HELP);
    expect(textsOf(guest).some((t) => t.includes(LEGACY_HELP))).toBe(false);
  });
});

describe('/start при живой анкете', () => {
  let world: BridgeWorld;
  let guest: BridgePerson;

  beforeEach(async () => {
    ({ world, guest } = await withLiveQuestionnaire(
      await BridgeWorld.create('entry-bridge-start-questionnaire'),
    ));
    expect(world.dialogOf(GUEST_TG)?.path).toBe('questionnaire/fill');
    expect(world.dialogOf(GUEST_TG)?.input).toBeDefined();
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('меню беседы, путь — якорь без ожидания ввода, клавиатура вопроса погашена', async () => {
    await guest.say('/start');

    expect(guest.last().text).toContain(MENU_HINT);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    expect(world.dialogOf(GUEST_TG)?.input).toBeUndefined();
    expect(lineWith(guest, 'Вопрос 1 из 3').keyboard).toEqual([]);
  });

  test('следующий текст идёт беседе, а не анкете', async () => {
    await guest.say('/start');

    await guest.say('привет');

    expect(guest.last().text).toBe('Выбери вариант.');
    expect(textsOf(guest).some((t) => t.includes('Ошибка валидации'))).toBe(
      false,
    );
  });

  test('кнопка прежнего экрана анкеты — «Экран устарел», экран не меняется', async () => {
    const question = lineWith(guest, 'Вопрос 1 из 3');
    const data = question.keyboard.flat().find((b) => 'callback_data' in b);
    if (data === undefined || !('callback_data' in data)) {
      throw new Error('у вопроса нет кнопок');
    }
    await guest.say('/start');
    const before = guest.lines();

    await guest.tap(data.callback_data, question.message_id);

    expect(world.lastAnswer()).toBe(STALE);
    expect(guest.lines()).toEqual(before);
  });

  test('домен анкеты не тронут: анкета в работе, ответов не прибавилось', async () => {
    const before = await inProgress(world);
    expect(before).toHaveLength(1);

    await guest.say('/start');

    expect(await inProgress(world)).toEqual(before);
  });
});

describe('/help, /cancel, /link, /back по виду живого экрана', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-commands');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  describe('без анкеты — отвечает беседа', () => {
    let guest: BridgePerson;

    // Хаб школы живёт у беседы, а старая сессия — прежнее меню: так выглядит
    // человек, чья сессия осталась от прошлых версий бота.
    beforeEach(async () => {
      guest = world.person(GUEST_TG);
      await guest.say('/start');
      await guest.press('🏫 Школа');
      await world.saveSession(GUEST_TG, {
        dialog: { path: 'app/menu', seq: 9 },
      });
      world = await world.restart();
      guest = world.person(GUEST_TG);
    });

    test('/help — справка экрана беседы, а не общий справочник старого', async () => {
      await guest.say('/help');

      expect(guest.last().text).toContain(CONVERSATION_HELP);
      expect(textsOf(guest).some((t) => t.includes(LEGACY_HELP))).toBe(false);
    });

    test('/cancel — экран беседы заново, короткого меню старого нет', async () => {
      await guest.say('/cancel');

      expect(guest.last().text).toContain(HUB_TITLE);
      expect(textsOf(guest).some((t) => t.includes(LEGACY_SHORT_MENU))).toBe(
        false,
      );
    });

    test('/link — ссылка на экран беседы', async () => {
      await guest.say('/link');

      expect(guest.last().text).toContain(LINK_PREFIX);
      expect(guest.last().text).not.toContain(LEGACY_LINK_NOTE);
    });

    test('/back — отвечает беседа меню, «Неизвестной команды» старого нет', async () => {
      await guest.say('/back');

      expect(guest.last().text).toContain(MENU_HINT);
      expect(textsOf(guest).some((t) => t.includes(LEGACY_UNKNOWN))).toBe(
        false,
      );
    });
  });

  describe('при живой анкете — отвечает старый механизм', () => {
    let guest: BridgePerson;

    beforeEach(async () => {
      ({ world, guest } = await withLiveQuestionnaire(world));
    });

    test('/help — общий справочник без хвоста «Вот что я умею»', async () => {
      await guest.say('/help');

      expect(guest.last().text).toContain(LEGACY_HELP);
      expect(guest.last().text).not.toContain('Вот что я умею');
    });

    test('/cancel — подтверждение прерывания анкеты', async () => {
      await guest.say('/cancel');

      expect(guest.last().text).toContain('прервать анкету');
      expect(
        guest
          .last()
          .keyboard.flat()
          .map((b) => b.text),
      ).toContain('✅ Да, прервать');
    });

    test('/link и /back — ответы старого механизма', async () => {
      await guest.say('/link');
      expect(guest.last().text).toContain(LEGACY_LINK_NOTE);

      await guest.say('/back');
      expect(guest.last().text).toContain(LEGACY_UNKNOWN);
    });
  });
});

// «⬅️ Меню» и «↩️ Главное меню» анкеты, «❓ Помощь» прежнего меню — коды
// `app:*`: прежние сообщения их несут, ведут они в меню беседы (общая справка
// живёт на самом меню, отдельной передачи «справка» нет).
describe('прежние коды app:main-menu и app:help', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-app-codes');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('прерывание анкеты → «↩️ Главное меню» — меню беседы, путь — якорь, ввод снят', async () => {
    let guest: BridgePerson;
    ({ world, guest } = await withLiveQuestionnaire(world));
    await guest.say('/cancel');
    await guest.press('✅ Да, прервать');
    expect(guest.last().text).toContain('Анкета прервана');

    await guest.press(MAIN_MENU);

    expect(guest.last().text).toContain(MENU_HINT);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    expect(world.dialogOf(GUEST_TG)?.input).toBeUndefined();
  });

  test.each([
    ['app:main-menu', '↩️ Главное меню'],
    ['app:help', '❓ Помощь'],
  ])(
    'кнопка %s прежнего меню — меню беседы, путь — якорь, короткого меню старого нет',
    async (code, label) => {
      const planted = await world.plantLegacyScreen(
        GUEST_TG,
        { path: 'app/menu', seq: 2 },
        { text: label, code },
      );
      world = await world.restart();
      const guest = world.person(GUEST_TG);

      await guest.tap(planted.data, planted.line.message_id);

      expect(guest.last().text).toContain(MENU_HINT);
      expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
      expect(textsOf(guest).some((t) => t.includes(LEGACY_SHORT_MENU))).toBe(
        false,
      );
    },
  );

  test('/cancel анкеты без ответа-экрана — меню беседы, а не короткое меню старого', async () => {
    // Сессия анкеты без контекста ввода: отменять нечего, ответ — только реплика.
    await world.plantLegacyScreen(
      GUEST_TG,
      { path: 'questionnaire/fill', seq: 4 },
      {
        text: 'Вопрос',
        code: 'questionnaire:fill:current:00000000-0000-4000-8000-000000000000',
      },
    );
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.say('/cancel');

    expect(guest.last().text).toContain(MENU_HINT);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
    expect(textsOf(guest).some((t) => t.includes(LEGACY_SHORT_MENU))).toBe(
      false,
    );
  });
});

// Выход «В главное меню» несёт заметку выхода и ведёт в начало беседы — меню;
// у «В мою учёбу» — в хаб «Моя учёба». Экраны разных модулей, не все тринадцать.
describe('выходы модулей в меню беседы', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-exits');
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
      expect(world.dialogOf(tg)?.path).toBe(ANCHOR);
    },
  );
});

// Сообщения прошлых версий живут в чате: их кнопки несут прежние коды, а
// сессия старого механизма стоит на путях, которых больше нет.
describe('прежние сессии и кнопки', () => {
  let world: BridgeWorld;

  beforeEach(async () => {
    world = await BridgeWorld.create('entry-bridge-old-sessions');
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test.each([
    [GUEST_TG, 'school:hub:open', HUB_TITLE],
    [GUEST_TG, 'course:course-catalog:list', CATALOG_MARK],
    [ANDREY_TG, 'learning:hub:my-study', 'Моя учёба'],
    [MENTOR_TG, 'mentor:my-streams:list', 'Мои потоки'],
    [MARINA_TG, 'peer-review:my-reviews:hub', 'Открытых окон отзывов нет'],
  ])(
    'сессия app/menu: кнопка %i %s — экран беседы',
    async (tg, code, marker) => {
      const planted = await world.plantLegacyScreen(
        tg,
        { path: 'app/menu', seq: 2 },
        { text: 'Кнопка из прошлого', code },
      );
      world = await world.restart();
      const person = world.person(tg);

      await person.tap(planted.data, planted.line.message_id);

      expect(person.last().text).toContain(marker);
      expect(world.dialogOf(tg)?.path).toEndWith('/bridge');
      const retired = person
        .lines()
        .find((l) => l.message_id === planted.line.message_id);
      expect(retired?.keyboard).toEqual([]);
      expect(problemsOf(world)).toEqual([]);
    },
  );

  test('сессия app/invite (приглашение без начатого диалога): /start — меню беседы', async () => {
    await world.saveSession(GUEST_TG, {
      dialog: { path: 'app/invite', seq: 3 },
    });
    world = await world.restart();
    const guest = world.person(GUEST_TG);

    await guest.say('/start');

    expect(guest.last().text).toContain(MENU_HINT);
    expect(world.dialogOf(GUEST_TG)?.path).toBe(ANCHOR);
  });

  test.each(['school/hub', 'learning/hub', 'mentor/my-streams'])(
    'сессия %s: /help, /cancel, /link — отвечает беседа, без падения и без текстов старого',
    async (oldPath) => {
      await world.saveSession(GUEST_TG, { dialog: { path: oldPath, seq: 4 } });
      world = await world.restart();
      const guest = world.person(GUEST_TG);

      for (const command of ['/help', '/cancel', '/link'])
        await guest.say(command);

      const shown = textsOf(guest).join('\n');
      for (const legacy of [LEGACY_HELP, LEGACY_SHORT_MENU, LEGACY_LINK_NOTE]) {
        expect(shown).not.toContain(legacy);
      }
      expect(problemsOf(world)).toEqual([]);
    },
  );

  test('лог старых сессий без данных: ни telegramId, ни текстов, ни callback_data', async () => {
    const planted = await world.plantLegacyScreen(
      GUEST_TG,
      { path: 'app/menu', seq: 2 },
      { text: 'Кнопка из прошлого', code: 'school:hub:open' },
    );
    world = await world.restart();
    const guest = world.person(GUEST_TG);
    await guest.tap(planted.data, planted.line.message_id);
    await guest.say('/help');

    const dump = JSON.stringify(world.logger.records);
    expect(dump).not.toContain(String(GUEST_TG));
    expect(dump).not.toContain(planted.data);
    expect(dump).not.toContain(HUB_TITLE);
  });
});
