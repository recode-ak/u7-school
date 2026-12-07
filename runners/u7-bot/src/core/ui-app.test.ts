import { describe, expect, test } from 'bun:test';
import { setGlobalLogger, TEST_SCHOOL } from '@u7-scl/assembly';
import {
  assertDialogResponseMarkdownSafe,
  type BotSession,
  type CommandReaction,
  type CommandUpdate,
  type DialogResponse,
} from '../legacy-ui';
import { APP_CODES } from '../shared/app-codes';
import { md } from '../shared/markdown';
import { mockLogger } from './logger.test-kit';
import type { U7BotActor } from './u7-bot-app-meta';
import { U7BotController } from './u7-bot-controller';
import { U7BotUiStory } from './u7-bot-ui-story';
import { U7BotUiApp } from './ui-app';
import { userActor } from './user-actor.test-kit';

const BOT_ADMIN_UUID = '99999999-9999-4999-8999-999999999999';

const actor = userActor({
  uuid: '11111111-1111-4111-8111-111111111111',
  name: 'Иван',
  telegramId: 123,
  roles: ['GUEST'],
});

function makeCommand(command: string, args = ''): CommandUpdate {
  return { type: 'command', command, args, telegramId: 123 };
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

/** Оболочка на подставах: зависимости, которых команды и кнопки не читают, — пустые. */
function initUiApp(
  uiApp: U7BotUiApp,
  actorResolver: () => Promise<U7BotActor | null>,
): U7BotUiApp {
  uiApp.init({
    eventBus: { subscribe: () => () => {} },
    actorResolver,
    appApi: {},
    callers: {},
    botAdminUuid: BOT_ADMIN_UUID,
    school: TEST_SCHOOL,
  } as never);
  return uiApp;
}

function makeUiApp(
  opts: { spy?: SpyController; extra?: U7BotController[] } = {},
): U7BotUiApp {
  const controllers: U7BotController[] = [];
  if (opts.spy) controllers.push(opts.spy);
  if (opts.extra) controllers.push(...opts.extra);
  return initUiApp(new U7BotUiApp(controllers), async () => actor);
}

// ── дефолты u7 после пустого pipe ──

describe('U7BotUiApp — дефолты команд', () => {
  test('/help → общий справочник без хвоста «Вот что я умею», диалог не тронут (в том числе закрытый)', async () => {
    setGlobalLogger(mockLogger());
    const uiApp = makeUiApp();
    const session = { dialog: { path: 'app/menu', seq: 2 } } as BotSession;

    const response = await uiApp.handleCommand(
      makeCommand('help'),
      123,
      session,
    );

    expect(String(response?.notify?.text)).toContain('Как со мной работать');
    expect(String(response?.notify?.text)).not.toContain('Вот что я умею');
    expect(response?.screen).toBeUndefined();
    expect(session.dialog?.seq).toBe(2);

    const closed = {} as BotSession;
    const afterClosed = await uiApp.handleCommand(
      makeCommand('help'),
      123,
      closed,
    );

    expect(String(afterClosed?.notify?.text)).toContain('Как со мной работать');
    expect(closed.dialog).toBeUndefined();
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
});

// ── системные кнопки app:main-menu / app:help → мост school ──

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
    return initUiApp(new U7BotUiApp([spy]), async () => null);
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
