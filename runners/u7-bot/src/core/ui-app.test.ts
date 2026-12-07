import { describe, expect, test } from 'bun:test';
import { setGlobalLogger, TEST_SCHOOL } from '@u7-scl/assembly';
import { AppController } from '../controllers/app/app-controller';
import {
  assertDialogResponseMarkdownSafe,
  type BotSession,
  type CommandReaction,
  type CommandUpdate,
  type DialogResponse,
} from '../legacy-ui';
import { APP_CODES } from '../shared/app-codes';
import { type MdText, md } from '../shared/markdown';
import { mockLogger } from './logger.test-kit';
import type { U7BotActor } from './u7-bot-app-meta';
import { U7BotController } from './u7-bot-controller';
import { U7BotUiStory } from './u7-bot-ui-story';
import type { MenuButton } from './u7-menu';
import { U7BotUiApp } from './ui-app';
import { userActor } from './user-actor.test-kit';
import { BOT_ADMIN_UUID, userApiMock, userView } from './user-api.test-kit';

const SCHOOL_URL = 'https://t.me/u7_school_group';

const actor = userActor({
  uuid: '11111111-1111-4111-8111-111111111111',
  name: 'Иван',
  telegramId: 123,
  roles: ['GUEST'],
});

function makeCommand(
  command: string,
  args = '',
  extra: { telegramId?: number; name?: string } = {},
): CommandUpdate {
  return {
    type: 'command',
    command,
    args,
    telegramId: extra.telegramId ?? 123,
    ...(extra.name ? { name: extra.name } : {}),
  };
}

/** Контроллер-шпион: настраиваемая реакция в pipe. */
class SpyController extends U7BotController {
  name: string;
  commandReaction: CommandReaction = { reaction: 'pass' };
  commandCalls = 0;

  constructor(name = 'spy') {
    super();
    this.name = name;
  }

  override async handleCommand(): Promise<CommandReaction> {
    this.commandCalls++;
    return this.commandReaction;
  }
}

/** Стори с настраиваемой контекстной справкой (для /help). */
class HelpStory extends U7BotUiStory {
  readonly name = 'fill';
  help: MdText | null = null;

  override handleCallback(): Promise<DialogResponse> {
    throw new Error('Не используется');
  }
  override async contextHelp(): Promise<MdText | null> {
    return this.help;
  }
}

/** Контроллер с одной стори (dialog.path = questionnaire/fill). */
class HelpController extends U7BotController {
  readonly name = 'questionnaire';

  constructor(story: U7BotUiStory) {
    super();
    this.stories.push(story);
  }
}

/**
 * Мост-контроллер `school` на подставе: принимает код, как принимает
 * `SchoolBridgeController`. Код `bridge:menu` — передача собеседника меню беседы
 * (`school:bridge:menu`): так прикладной uiApp возвращает человека в меню.
 */
class SchoolStub extends U7BotController {
  readonly name = 'school';
  readonly received: string[] = [];

  override async handleCallback(data: string): Promise<DialogResponse> {
    this.received.push(data);
    return {};
  }
}

function makeUiApp(
  opts: {
    adminTelegramIds?: number[];
    /** Модуль `user` на моках; по умолчанию пользователь уже есть. */
    userApi?: ReturnType<typeof userApiMock>;
    spy?: SpyController;
    extra?: U7BotController[];
  } = {},
): U7BotUiApp {
  const controllers: U7BotController[] = [
    new AppController(SCHOOL_URL, opts.adminTelegramIds ?? []),
  ];
  if (opts.spy) controllers.push(opts.spy);
  if (opts.extra) controllers.push(...opts.extra);
  const uiApp = new U7BotUiApp(controllers);
  const userApi = opts.userApi ?? userApiMock({ lookup: userView() });
  uiApp.init({
    eventBus: { subscribe: () => () => {} } as never,
    actorResolver: async () => actor,
    appApi: userApi.appApi,
    callers: userApi.callers,
    botAdminUuid: BOT_ADMIN_UUID,
    school: TEST_SCHOOL,
    adminTelegramIds: opts.adminTelegramIds,
  } as never);
  return uiApp;
}

// ── /start: напрямую в uiApp, без pipe (ФР-4) ──

describe('U7BotUiApp — /start', () => {
  test('гость регистрируется, диалог reopen меню seq++, welcome из menuButtons', async () => {
    setGlobalLogger(mockLogger());
    const api = userApiMock();
    const spy = new SpyController();
    const uiApp = makeUiApp({ userApi: api, spy });
    const session = { dialog: { path: 'zz/old', seq: 4 } } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('start', '', { telegramId: 777, name: 'Анна' }),
      777,
      session,
    );

    // состав и субъекты команд регистрации — в ensure-registered.test.ts
    expect(api.commands().map((c) => c.uc)).toContain('registerGuest');

    // welcome-экран: приветствие + клавиатура menuButtons
    expect(String(response?.screen?.text)).toContain('Привет');
    expect(String(response?.screen?.text)).toContain('u7 schools');
    const codes = response?.screen?.keyboard?.rows.flatMap((r) =>
      r.map((b) => [b.code, b.url]),
    );
    expect(codes).toContainEqual(['app:help', undefined]);
    // reopen: seq++ даже с чужого пути
    expect(session.dialog?.path).toBe('app/menu');
    expect(session.dialog?.seq).toBe(5);
    // pipe не задействуется: контроллеры не опрашиваются
    expect(spy.commandCalls).toBe(0);
  });

  test('знакомый пользователь → регистрация не вызывается', async () => {
    setGlobalLogger(mockLogger());
    const api = userApiMock({ lookup: userView({ telegramId: 123 }) });
    const uiApp = makeUiApp({ userApi: api });

    await uiApp.handleCommand(makeCommand('start'), 123, {} as BotSession);

    expect(api.commands().map((c) => c.uc)).toEqual(['getUserByTelegramId']);
  });

  test('первый /start при закрытом диалоге → меню с seq=1', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();
    const session = {} as BotSession;

    await uiApp.handleCommand(makeCommand('start'), 123, session);

    expect(session.dialog?.path).toBe('app/menu');
    expect(session.dialog?.seq).toBe(1);
  });

  test('повторный /start — reopen: seq++ даже «меню → меню»', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();
    const session = { dialog: { path: 'app/menu', seq: 5 } } as BotSession;

    await uiApp.handleCommand(makeCommand('start'), 123, session);

    expect(session.dialog?.seq).toBe(6);
  });
});

// ── дефолты u7 после пустого pipe ──

describe('U7BotUiApp — дефолты команд', () => {
  test('/help при пустом pipe → общий help: инструкция + описания menuButtons', async () => {
    setGlobalLogger(mockLogger());
    const dummy = new MenuController('dummy', async () => [
      {
        kind: 'callback',
        text: 'Тест',
        action: 'test:act',
        priority: 10,
        description: 'Тестовая кнопка — для проверки справки',
      },
    ]);
    const uiApp = makeUiApp({ extra: [dummy] });
    const session = { dialog: { path: 'app/menu', seq: 2 } } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('help'),
      123,
      session,
    );

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
    // описание кнопки — из menuButtons
    expect(String(response?.notify?.text)).toContain('Тестовая кнопка');
    expect(response?.screen).toBeUndefined();
    // диалог не тронут
    expect(session.dialog?.seq).toBe(2);
  });

  test('/help без описаний кнопок — справка без хвоста «Вот что я умею»', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();

    const response = await uiApp.handleCommand(makeCommand('help'), 123, {
      dialog: { path: 'app/menu', seq: 2 },
    } as BotSession);

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
    expect(String(response?.notify?.text)).not.toContain('Вот что я умею');
  });

  test('/help при закрытом диалоге → общий help (без фиктивной сессии)', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();

    const response = await uiApp.handleCommand(
      makeCommand('help'),
      123,
      {} as BotSession,
    );

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
  });

  test('/cancel при пустом pipe → меню беседы через мост school, короткого меню старого нет', async () => {
    setGlobalLogger(mockLogger());
    const school = new SchoolStub();
    const uiApp = makeUiApp({ extra: [school] });
    const session = { dialog: { path: 'zz/old', seq: 4 } } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('cancel'),
      123,
      session,
    );

    expect(school.received).toEqual(['bridge:menu']);
    expect(response?.screen).toBeUndefined();
    expect(session.dialog?.path).toBe('school/bridge');
  });

  test('неизвестная команда при пустом pipe → info-подсказка, диалог не тронут', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();
    const session = { dialog: { path: 'app/menu', seq: 2 } } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('foo'),
      123,
      session,
    );

    expect(String(response?.notify?.text)).toContain('Неизвестная команда');
    assertDialogResponseMarkdownSafe(response!);
    expect(response?.screen).toBeUndefined();
    expect(session.dialog?.seq).toBe(2);
  });
});

// ── pipe поверх дефолтов: ответ контроллера/стори побеждает дефолт ──

describe('U7BotUiApp — pipe перед дефолтами', () => {
  test('/cancel с ответом стори без экрана: notify сохраняется, меню — у беседы через мост school', async () => {
    setGlobalLogger(mockLogger());
    const spy = new SpyController();
    spy.commandReaction = {
      reaction: 'stop',
      response: { notify: { text: md`Отменено. Наберите /start` } },
    };
    const school = new SchoolStub();
    const uiApp = makeUiApp({ spy, extra: [school] });
    const session = {
      dialog: { path: 'questionnaire/fill', seq: 7 },
    } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('cancel'),
      123,
      session,
    );

    expect(String(response?.notify?.text)).toBe('Отменено. Наберите /start');
    expect(response?.screen).toBeUndefined();
    expect(school.received).toEqual(['bridge:menu']);
    expect(session.dialog?.path).toBe('school/bridge');
  });

  test('/cancel с ответом стори, содержащим screen — экран стори, меню не добавляется', async () => {
    setGlobalLogger(mockLogger());
    const spy = new SpyController();
    spy.commandReaction = {
      reaction: 'stop',
      response: { screen: { text: md`Экран стори` } },
    };
    const school = new SchoolStub();
    const uiApp = makeUiApp({ spy, extra: [school] });
    const session = {
      dialog: { path: 'questionnaire/fill', seq: 7 },
    } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('cancel'),
      123,
      session,
    );

    expect(String(response?.screen?.text)).toBe('Экран стори');
    expect(school.received).toEqual([]);
    expect(session.dialog?.seq).toBe(8);
  });

  test('/help активной стори со справкой → ТОЛЬКО её контекстная справка', async () => {
    setGlobalLogger(mockLogger());
    const story = new HelpStory();
    story.help = md`Вы в анкете, вопрос 3 из 10`;
    const uiApp = makeUiApp({ extra: [new HelpController(story)] });

    const response = await uiApp.handleCommand(makeCommand('help'), 123, {
      dialog: { path: 'questionnaire/fill', seq: 2 },
    } as BotSession);

    expect(String(response?.notify?.text)).toBe('Вы в анкете, вопрос 3 из 10');
  });

  test('/help активной стори БЕЗ справки → общий help (fallback)', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp({ extra: [new HelpController(new HelpStory())] });

    const response = await uiApp.handleCommand(makeCommand('help'), 123, {
      dialog: { path: 'questionnaire/fill', seq: 2 },
    } as BotSession);

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
  });

  test('/help при неактивной стори → общий help, даже при наличии справки', async () => {
    setGlobalLogger(mockLogger());
    const story = new HelpStory();
    story.help = md`Справка анкеты`;
    const uiApp = makeUiApp({ extra: [new HelpController(story)] });

    // чужой диалог — вопрос активности решает uiApp, не стори
    const response = await uiApp.handleCommand(makeCommand('help'), 123, {
      dialog: { path: 'zz/old', seq: 2 },
    } as BotSession);

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
  });
});

// ── системные кнопки app:main-menu / app:help (экс-ветки AppController) ──

describe('U7BotUiApp — системные кнопки', () => {
  test.each([
    ['app:main-menu', 'zz/old', 3],
    ['app:main-menu', 'app/menu', 3],
    ['app:help', 'app/menu', 3],
  ])(
    '%s из диалога %s → меню беседы через мост school: код bridge:menu, путь — школа, seq++',
    async (code, path, seq) => {
      setGlobalLogger(mockLogger());
      const school = new SchoolStub();
      const uiApp = makeUiApp({ extra: [school] });
      const session = { dialog: { path, seq } } as BotSession;

      const response = await uiApp.handleCallback(code, 123, session);

      expect(school.received).toEqual(['bridge:menu']);
      expect(response?.screen).toBeUndefined();
      expect(response?.notify).toBeUndefined();
      expect(session.dialog?.path).toBe('school/bridge');
      expect(session.dialog?.seq).toBe(seq + 1);
    },
  );
});

// ── сбор menuButtons: параллельный, отказоустойчивый (ФР-7 outcomes) ──

/** Контроллер с настраиваемым menuButtons (эмуляция async-проверок). */
class MenuController extends U7BotController {
  readonly name: string;
  readonly #impl: (actor: U7BotActor) => Promise<MenuButton[]>;

  constructor(
    name: string,
    impl: (actor: U7BotActor) => Promise<MenuButton[]>,
  ) {
    super();
    this.name = name;
    this.#impl = impl;
  }

  override menuButtons(actor: U7BotActor): Promise<MenuButton[]> {
    return this.#impl(actor);
  }
}

/** Подкласс-экспонент protected-сбора меню. */
class ExposedMenuUiApp extends U7BotUiApp {
  collect(actor: U7BotActor): Promise<MenuButton[]> {
    return this.collectMenuButtons(actor);
  }
}

describe('U7BotUiApp — сбор menuButtons', () => {
  test('параллельный сбор контроллеров: обе проверки стартуют до резолва первой', async () => {
    setGlobalLogger(mockLogger());
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let started = 0;
    const gated = (name: string): MenuController =>
      new MenuController(name, async () => {
        started++;
        await gate;
        return [];
      });

    const uiApp = new ExposedMenuUiApp([
      new AppController(SCHOOL_URL, []),
      gated('first'),
      gated('second'),
    ]);

    const pending = uiApp.collect(actor);
    expect(started).toBe(2); // последовательный сбор не стартовал бы вторую
    release();
    expect(await pending).toEqual(
      expect.arrayContaining([expect.objectContaining({ text: '❓ Помощь' })]),
    );
  });

  test('упавший контроллер скрывает свои кнопки — меню остальных цело + warn', async () => {
    const logger = mockLogger();
    setGlobalLogger(logger);
    const uiApp = new ExposedMenuUiApp([
      new AppController(SCHOOL_URL, []),
      new MenuController('boom', async () => {
        throw new Error('фасад недоступен');
      }),
    ]);

    const buttons = await uiApp.collect(actor);

    // кнопки app-контроллера остались, упавший ничего не внёс
    const texts = buttons.map((b) => b.text);
    expect(texts).toContain('❓ Помощь');
    expect(texts).toHaveLength(1);
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });
});

// ── delegate на системные коды (§10.19: delegate ≡ handleCallback) ──

/** Стори, возвращающая delegate на заданный путь (например, enroll→menu). */
class DelegateStory extends U7BotUiStory {
  readonly name = 'go';
  delegatePath: string = APP_CODES.mainMenu;
  initiator: DialogResponse = {};

  override async handleCallback(): Promise<DialogResponse> {
    return { ...this.initiator, delegate: { path: this.delegatePath } };
  }
}

/** Контроллер-владелец DelegateStory. */
class DelegateController extends U7BotController {
  readonly name = 'nav';

  constructor(story: U7BotUiStory) {
    super();
    this.stories.push(story);
  }
}

describe('U7BotUiApp — delegate на системные коды', () => {
  test('delegate app:main-menu → меню беседы через мост school; notify инициатора сохранён', async () => {
    setGlobalLogger(mockLogger());
    const story = new DelegateStory();
    story.initiator = { notify: { text: md`🎉 Успех\\!` } };
    const school = new SchoolStub();
    const uiApp = makeUiApp({
      extra: [new DelegateController(story), school],
    });
    const session = { dialog: { path: 'nav/go', seq: 2 } } as BotSession;

    const response = await uiApp.handleCallback('nav:go:x', 123, session);

    expect(String(response?.notify?.text)).toContain('Успех');
    expect(response?.screen).toBeUndefined();
    expect(school.received).toEqual(['bridge:menu']);
    expect(session.dialog?.path).toBe('school/bridge');
    expect(session.dialog?.seq).toBe(3);
  });

  test('delegate app:main-menu из закрытого диалога → мост school (seq растёт дважды: nav, school)', async () => {
    setGlobalLogger(mockLogger());
    const story = new DelegateStory();
    const school = new SchoolStub();
    const uiApp = makeUiApp({
      extra: [new DelegateController(story), school],
    });
    const session = {} as BotSession;

    await uiApp.handleCallback('nav:go:x', 123, session);

    expect(school.received).toEqual(['bridge:menu']);
    expect(session.dialog?.path).toBe('school/bridge');
    // nav открывает диалог (seq=1), delegate на меню — второй вход (seq=2)
    expect(session.dialog?.seq).toBe(2);
  });

  test('delegate app:help → тоже меню беседы: справка живёт на самом меню, отдельной реплики нет', async () => {
    setGlobalLogger(mockLogger());
    const story = new DelegateStory();
    story.delegatePath = APP_CODES.help;
    story.initiator = { notify: { text: md`Контекст\.` } };
    const school = new SchoolStub();
    const uiApp = makeUiApp({
      extra: [new DelegateController(story), school],
    });
    const session = { dialog: { path: 'nav/go', seq: 2 } } as BotSession;

    const response = await uiApp.handleCallback('nav:go:x', 123, session);

    const text = String(response?.notify?.text);
    expect(text).toContain('Контекст');
    expect(text).not.toContain('Как со мной работать');
    expect(school.received).toEqual(['bridge:menu']);
    expect(session.dialog?.path).toBe('school/bridge');
  });

  test('delegate в несуществующий контроллер — экран ошибки (перехват не мешает)', async () => {
    setGlobalLogger(mockLogger());
    const story = new DelegateStory();
    story.delegatePath = 'zzz:one:x';
    const uiApp = makeUiApp({ extra: [new DelegateController(story)] });
    const session = { dialog: { path: 'nav/go', seq: 2 } } as BotSession;

    const response = await uiApp.handleCallback('nav:go:x', 123, session);

    expect(String(response?.screen?.text)).toContain('Неизвестная');
  });
});

// ── F-40: резолвер вернул null — у человека нет записи пользователя ──

describe('U7BotUiApp — актор не найден (actorResolver → null)', () => {
  const NO_ACTOR_TEXT = 'Наберите /start';

  function makeGhostUiApp(spy: SpyController): U7BotUiApp {
    const uiApp = new U7BotUiApp([new AppController(SCHOOL_URL, []), spy]);
    const userApi = userApiMock({ lookup: userView() });
    uiApp.init({
      eventBus: { subscribe: () => () => {} } as never,
      actorResolver: async () => null,
      appApi: userApi.appApi,
      callers: userApi.callers,
      botAdminUuid: BOT_ADMIN_UUID,
      school: TEST_SCHOOL,
      adminTelegramIds: [],
    } as never);
    return uiApp;
  }

  for (const command of ['help', 'cancel', 'unknown-cmd']) {
    test(`/${command}: notify «Наберите /start», pipe не опрашивается`, async () => {
      setGlobalLogger(mockLogger());
      const spy = new SpyController();
      const uiApp = makeGhostUiApp(spy);

      const response = await uiApp.handleCommand(
        makeCommand(command),
        404,
        {} as BotSession,
      );

      expect(String(response?.notify?.text)).toContain(NO_ACTOR_TEXT);
      expect(response?.screen).toBeUndefined();
      expect(spy.commandCalls).toBe(0);
    });
  }

  test('/cancel: диалог сессии не меняется', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeGhostUiApp(new SpyController());
    const session = {
      dialog: { path: 'app/menu', seq: 3 },
    } as BotSession;

    await uiApp.handleCommand(makeCommand('cancel'), 404, session);

    expect(session.dialog).toEqual({ path: 'app/menu', seq: 3 });
  });

  test('кнопка: notify «Наберите /start», маршрутизации нет', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeGhostUiApp(new SpyController());

    const response = await uiApp.handleCallback('app:help', 404, {
      dialog: { path: 'app/menu', seq: 1 },
    } as BotSession);

    expect(String(response?.notify?.text)).toContain(NO_ACTOR_TEXT);
    expect(response?.screen).toBeUndefined();
  });

  test('текстовый ввод: notify «Наберите /start»', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeGhostUiApp(new SpyController());

    const response = await uiApp.handleMessage(
      { type: 'text', text: 'привет', telegramId: 404 } as never,
      404,
      { dialog: { path: 'app/menu', seq: 1 } } as BotSession,
    );

    expect(String(response?.notify?.text)).toContain(NO_ACTOR_TEXT);
  });
});
