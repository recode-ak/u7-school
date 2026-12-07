import { describe, expect, test } from 'bun:test';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import type { DialogState } from '../legacy-ui';
import type { UpdateOwner } from './bridge.types';
import { UpdateRoutes } from './update-routes';

// Правило «чей апдейт»: нажатие решает форма данных; команды — по таблице
// Р4-1 брифа Ф4 (`/start` и команды точек — беседе, `/help`, `/cancel`,
// `/back`, `/link` — беседе, пока не жива анкета старого механизма); текст и
// вложение — по диалогу старой сессии отправителя.

const PERSON = 1001;
const GROUP = -100123;
/** Группа сообщества: не `GROUP`, чтобы прежние проверки групп не менялись. */
const COMMUNITY = '-100999';
const STUDENT_CHAT = '-100888';
const ANCHOR: DialogState = { path: 'school/bridge', seq: 3 };
const COURSE_ANCHOR: DialogState = { path: 'course/bridge', seq: 3 };
const PEER_REVIEW_ANCHOR: DialogState = { path: 'peer-review/bridge', seq: 3 };
const STREAM_ANCHOR: DialogState = { path: 'stream/bridge', seq: 3 };
const ANCHORS = [ANCHOR, COURSE_ANCHOR, PEER_REVIEW_ANCHOR, STREAM_ANCHOR];
const ANCHOR_INPUT: DialogState = { ...ANCHOR, input: {} };
const MENU: DialogState = { path: 'app/menu', seq: 2 };
/** Приглашение в анкету без начатого диалога: живой анкетой не считается. */
const INVITE: DialogState = { path: 'app/invite', seq: 2 };
/** Живая анкета: путь `questionnaire/*`, экран без ввода и с ожиданием ввода. */
const QUESTIONNAIRE: DialogState = { path: 'questionnaire/fill', seq: 5 };
const QUESTIONNAIRE_INPUT: DialogState = { ...QUESTIONNAIRE, input: {} };
/** Все виды диалога отправителя: нет сессии, старые экраны, якоря, анкета. */
const ALL_DIALOGS: (DialogState | undefined)[] = [
  undefined,
  MENU,
  INVITE,
  ...ANCHORS,
  ANCHOR_INPUT,
  QUESTIONNAIRE,
  QUESTIONNAIRE_INPUT,
];
/** Код ссылки на экран: 22 знака `[A-Za-z0-9_-]`. */
const LINK_CODE = 'Ab3_-Ab3_-Ab3_-Ab3_-Ab';
const FROM = { id: PERSON, is_bot: false, first_name: 'Тест' };
const PRIVATE = { id: PERSON, type: 'private' };

const updates = new TestUpdates();

/** Правило над диалогом отправителя `PERSON`; у прочих сессии нет. */
const routesWith = (dialog?: DialogState) =>
  new UpdateRoutes(
    {
      dialogOf: (tgId: number) => (tgId === PERSON ? dialog : undefined),
    },
    COMMUNITY,
    STUDENT_CHAT,
  );

/** Нажатие без `data` (кнопка игры, клиент без данных). */
const pressWithoutData = () => ({
  update_id: 900,
  callback_query: {
    id: 'cq900',
    from: FROM,
    chat_instance: '-1',
    message: { message_id: 1, date: 0, chat: PRIVATE },
  },
});

/** Нажатие на inline-сообщении: чата в апдейте нет. */
const inlinePress = () => ({
  update_id: 903,
  callback_query: {
    id: 'cq903',
    from: FROM,
    chat_instance: '-1',
    inline_message_id: 'im1',
    data: 'k3f9a1',
  },
});

/** Нажатие на сообщении группы. */
const groupPress = (data: string) => {
  const update = updates.press(PERSON, data, 1);
  const message = {
    ...update.callback_query.message,
    chat: { id: GROUP, type: 'supergroup', title: 'Группа' },
  };
  return { ...update, callback_query: { ...update.callback_query, message } };
};

/** Фото в личном чате. */
const photo = () => ({
  update_id: 901,
  message: {
    message_id: 7,
    date: 0,
    chat: PRIVATE,
    from: FROM,
    photo: [{ file_id: 'f1', file_unique_id: 'u1', width: 90, height: 90 }],
  },
});

describe('UpdateRoutes.owner: нажатие', () => {
  test('данные с двоеточием — старому, в том числе без штампа и пограничные', () => {
    const routes = routesWith(ANCHOR);
    const data = [
      'school:hub:open:~1',
      'app:main-menu:~a',
      'school:hub:open',
      ':',
      'x:',
    ];

    const owners = data.map((d) => routes.owner(updates.press(PERSON, d, 1)));

    expect(owners).toEqual(data.map(() => 'legacy'));
  });

  test('данные без двоеточия и нажатие без данных — беседе', () => {
    const routes = routesWith(MENU);
    const data = ['k3f9a1', 'abc', 'ABC', 'тест', 'a'.repeat(64)];

    const owners = [
      ...data.map((d) => routes.owner(updates.press(PERSON, d, 1))),
      routes.owner(pressWithoutData()),
    ];

    expect(owners).toEqual(Array(data.length + 1).fill('openSchool'));
  });

  test('ссылка беседы из группы — беседе: решает форма данных', () => {
    expect(routesWith().owner(groupPress('k3f9a1'))).toBe('openSchool');
  });
});

describe('UpdateRoutes.owner: сообщение личного чата', () => {
  test('текст при якоре школы, курсов, отзывов или потоков без ожидания ввода — беседе', () => {
    const owners = ANCHORS.map((dialog) =>
      routesWith(dialog).owner(updates.text(PERSON, 'привет')),
    );

    expect(owners).toEqual(ANCHORS.map(() => 'openSchool'));
  });

  test('текст при ожидании ввода, другом пути или без сессии — старому', () => {
    const dialogs = [{ ...ANCHOR, input: {} }, MENU, undefined];

    const owners = dialogs.map((dialog) =>
      routesWith(dialog).owner(updates.text(PERSON, 'привет')),
    );

    expect(owners).toEqual(['legacy', 'legacy', 'legacy']);
  });

  test('вложение при якоре — беседе, без якоря — старому', () => {
    expect(routesWith(ANCHOR).owner(photo())).toBe('openSchool');
    expect(routesWith(MENU).owner(photo())).toBe('legacy');
  });
});

// Команды (Р4-1): `/start` — беседе всегда; `/help`, `/cancel`, `/back`,
// `/link` — беседе, а при живой анкете (путь старой сессии `questionnaire/*`)
// — старому; команда точки без аргументов — беседе при любом диалоге.
describe('UpdateRoutes.owner: /start', () => {
  const texts = [
    '/start',
    '/start@u7_bot',
    `/start ${LINK_CODE}`,
    '/start courses',
    '/start unknown',
    '/start abc def',
    '/start@u7_bot x y',
    '/start\nabc',
    '/start\tx',
  ];

  test('любые аргументы — беседе при любом диалоге: без сессии, меню, приглашение, якоря, анкета', () => {
    for (const dialog of ALL_DIALOGS) {
      const routes = routesWith(dialog);
      const owners = texts.map((text) =>
        routes.owner(updates.text(PERSON, text)),
      );
      expect(owners).toEqual(texts.map(() => 'openSchool'));
    }
  });
});

describe('UpdateRoutes.owner: /help, /cancel, /back, /link', () => {
  const names = ['help', 'cancel', 'back', 'link'];
  /** Форма: имя, имя с `@бот`, имя с текстом; разделитель — любой пробельный. */
  const forms = (name: string) => [
    `/${name}`,
    `/${name}@u7_bot`,
    `/${name} что-то`,
    `/${name}@u7_bot что-то`,
    `/${name}\nx`,
    `/${name}\tx`,
  ];

  test('без живой анкеты — беседе при любом диалоге, в том числе без сессии, на меню и приглашении', () => {
    for (const dialog of [undefined, MENU, INVITE, ...ANCHORS, ANCHOR_INPUT]) {
      for (const name of names) {
        const owners = forms(name).map((text) =>
          routesWith(dialog).owner(updates.text(PERSON, text)),
        );
        expect(owners).toEqual(forms(name).map(() => 'openSchool'));
      }
    }
  });

  test('при живой анкете, с вводом и без, — старому', () => {
    for (const dialog of [QUESTIONNAIRE, QUESTIONNAIRE_INPUT]) {
      for (const name of names) {
        const owners = forms(name).map((text) =>
          routesWith(dialog).owner(updates.text(PERSON, text)),
        );
        expect(owners).toEqual(forms(name).map(() => 'legacy'));
      }
    }
  });

  test('«анкета жива» — только путь `questionnaire/*`: приглашение `app/invite`, меню и якоря не живые, соседний путь — нет', () => {
    const notAlive = [
      INVITE,
      MENU,
      ...ANCHORS,
      { path: 'questionnaires/fill', seq: 5 },
      { path: 'app/questionnaire/fill', seq: 5 },
    ];

    const owners = notAlive.map((dialog) =>
      routesWith(dialog).owner(updates.text(PERSON, '/help')),
    );

    expect(owners).toEqual(notAlive.map(() => 'openSchool'));
  });
});

describe('UpdateRoutes.owner: /study', () => {
  test('/study и /study@бот без параметра — беседе при любом диалоге, в том числе при ожидании ввода и живой анкете', () => {
    for (const dialog of ALL_DIALOGS) {
      const routes = routesWith(dialog);
      for (const text of ['/study', '/study@u7_bot']) {
        expect(routes.owner(updates.text(PERSON, text))).toBe('openSchool');
      }
    }
  });

  test('/study с параметром — старому: команда без аргументов', () => {
    for (const dialog of ALL_DIALOGS) {
      const routes = routesWith(dialog);
      for (const text of ['/study abc', '/study@u7_bot abc']) {
        expect(routes.owner(updates.text(PERSON, text))).toBe('legacy');
      }
    }
  });

  test('имя команды сверяется целиком: /studyx и /starting — старому', () => {
    const routes = routesWith(MENU);

    for (const text of ['/studyx', '/starting', '/helper', '/cancelled']) {
      expect(routes.owner(updates.text(PERSON, text))).toBe('legacy');
    }
  });
});

describe('UpdateRoutes.owner: прочие команды', () => {
  test('команды в группе — старому: правила команд — для личного чата', () => {
    const routes = routesWith(MENU);

    for (const text of ['/start', '/help', '/cancel', '/link', '/study']) {
      expect(routes.owner(updates.groupText(GROUP, PERSON, text))).toBe(
        'legacy',
      );
    }
  });

  test('/persona и неизвестные — старому при любом диалоге', () => {
    const texts = [
      '/persona',
      '/persona x',
      '/log_level',
      '/foo',
      '/foo@u7_bot',
    ];

    for (const dialog of ALL_DIALOGS) {
      const owners = texts.map((text) =>
        routesWith(dialog).owner(updates.text(PERSON, text)),
      );
      expect(owners).toEqual(texts.map(() => 'legacy'));
    }
  });
});

// Разбор имени — как у `TelegramSignals` пакета: без `@бот`, в нижнем регистре.
describe('UpdateRoutes.owner: регистр и @бот в имени команды', () => {
  test('/START, /Help@бот, /CANCEL, /Link, /BACK, /Study — как строчные', () => {
    const beside = routesWith(MENU);
    const alive = routesWith(QUESTIONNAIRE);

    const cases: [string, UpdateOwner, UpdateOwner][] = [
      ['/START', 'openSchool', 'openSchool'],
      ['/Start@U7_Bot x y', 'openSchool', 'openSchool'],
      ['/Help@u7_bot', 'openSchool', 'legacy'],
      ['/CANCEL', 'openSchool', 'legacy'],
      ['/Link', 'openSchool', 'legacy'],
      ['/BACK', 'openSchool', 'legacy'],
      ['/Study', 'openSchool', 'openSchool'],
      ['/STUDY abc', 'legacy', 'legacy'],
    ];

    for (const [text, besideOwner, aliveOwner] of cases) {
      expect(beside.owner(updates.text(PERSON, text))).toBe(besideOwner);
      expect(alive.owner(updates.text(PERSON, text))).toBe(aliveOwner);
    }
  });
});

describe('UpdateRoutes.owner: прочие апдейты', () => {
  test('группа, участники, заявки, правка, не объект — старому даже при якоре', () => {
    const routes = routesWith(ANCHOR);
    const edited = {
      update_id: 902,
      edited_message: {
        message_id: 3,
        date: 0,
        edit_date: 1,
        chat: PRIVATE,
        from: FROM,
        text: 'правка',
      },
    };
    const others: unknown[] = [
      updates.groupText(GROUP, PERSON, 'привет'),
      updates.joined(GROUP, PERSON, PERSON),
      updates.botAdded(GROUP, PERSON),
      updates.joinRequest(GROUP, PERSON),
      edited,
      null,
      'апдейт',
    ];

    expect(others.map((u) => routes.owner(u))).toEqual(
      others.map(() => 'legacy'),
    );
  });
});

describe('UpdateRoutes: ключи очереди и передач', () => {
  test('chat — чат сообщения или нажатия; нажатие без сообщения — отправитель', () => {
    const keys = [
      UpdateRoutes.chat(
        updates.text(PERSON, 'привет'),
        COMMUNITY,
        STUDENT_CHAT,
      ),
      UpdateRoutes.chat(
        updates.press(PERSON, 'k3f9a1', 1),
        COMMUNITY,
        STUDENT_CHAT,
      ),
      UpdateRoutes.chat(inlinePress(), COMMUNITY, STUDENT_CHAT),
      UpdateRoutes.chat(
        updates.groupText(GROUP, PERSON, 'привет'),
        COMMUNITY,
        STUDENT_CHAT,
      ),
    ];

    expect(keys).toEqual([PERSON, PERSON, PERSON, GROUP]);
  });

  test('person — отправитель апдейта, в том числе в группе', () => {
    const persons = [
      UpdateRoutes.person(updates.text(PERSON, 'привет')),
      UpdateRoutes.person(updates.press(PERSON, 'k3f9a1', 1)),
      UpdateRoutes.person(updates.groupText(GROUP, PERSON, 'привет')),
    ];

    expect(persons).toEqual([PERSON, PERSON, PERSON]);
  });

  test('isPrivate — личный текст и нажатие; группа и нажатие без сообщения — нет', () => {
    const flags = [
      UpdateRoutes.isPrivate(updates.text(PERSON, 'привет')),
      UpdateRoutes.isPrivate(updates.press(PERSON, 'k3f9a1', 1)),
      UpdateRoutes.isPrivate(groupPress('k3f9a1')),
      UpdateRoutes.isPrivate(updates.groupText(GROUP, PERSON, 'привет')),
      UpdateRoutes.isPrivate(inlinePress()),
    ];

    expect(flags).toEqual([true, true, false, false, false]);
  });

  test('updateId — update_id апдейта; не апдейт — нет', () => {
    const text = updates.text(PERSON, 'привет');

    expect(UpdateRoutes.updateId(text)).toBe(text.update_id);
    expect(UpdateRoutes.updateId(null)).toBeUndefined();
  });
});
