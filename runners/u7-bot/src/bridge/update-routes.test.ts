import { describe, expect, test } from 'bun:test';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import type { DialogState } from '../legacy-ui';
import { UpdateRoutes } from './update-routes';

// Правило «чей апдейт»: нажатие решает форма данных, команда — старому
// (кроме `/start` со ссылкой, `/link` и `/cancel` на якоре — беседе), текст и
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
const MENU: DialogState = { path: 'app/menu', seq: 2 };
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
  test('команды — старому при любом диалоге, в том числе при якоре', () => {
    const commands = ['/start', '/help', '/persona', '/start@bot'];
    const dialogs = [undefined, MENU, ANCHOR, { ...ANCHOR, input: {} }];

    for (const dialog of dialogs) {
      const routes = routesWith(dialog);
      const owners = commands.map((c) => routes.owner(updates.text(PERSON, c)));
      expect(owners).toEqual(commands.map(() => 'legacy'));
    }
  });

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

describe('UpdateRoutes.owner: /study', () => {
  const dialogs = [undefined, MENU, ANCHOR, { ...ANCHOR, input: {} }];

  test('/study и /study@бот без параметра — беседе при любом диалоге, в том числе при ожидании ввода', () => {
    for (const dialog of dialogs) {
      const routes = routesWith(dialog);
      for (const text of ['/study', '/study@u7_bot']) {
        expect(routes.owner(updates.text(PERSON, text))).toBe('openSchool');
      }
    }
  });

  test('/study с параметром — старому: команда без аргументов', () => {
    for (const dialog of dialogs) {
      const routes = routesWith(dialog);
      for (const text of ['/study abc', '/study@u7_bot abc']) {
        expect(routes.owner(updates.text(PERSON, text))).toBe('legacy');
      }
    }
  });

  test('/study в группе — старому: команда точки работает в личном чате', () => {
    const routes = routesWith(MENU);

    for (const text of ['/study', '/study@u7_bot']) {
      expect(routes.owner(updates.groupText(GROUP, PERSON, text))).toBe(
        'legacy',
      );
    }
  });

  test('имя команды сверяется целиком: /studyx — старому', () => {
    expect(routesWith(MENU).owner(updates.text(PERSON, '/studyx'))).toBe(
      'legacy',
    );
  });

  test('прочие команды без ключа точки — по-прежнему старому: /help, /persona, /start без параметра', () => {
    const routes = routesWith(ANCHOR);

    for (const text of ['/help', '/persona', '/start']) {
      expect(routes.owner(updates.text(PERSON, text))).toBe('legacy');
    }
  });

  test('ссылка /start study остаётся беседе: ключ точки `link` не потерян', () => {
    expect(routesWith(MENU).owner(updates.text(PERSON, '/start study'))).toBe(
      'openSchool',
    );
  });
});

describe('UpdateRoutes.owner: /start с параметром и /link', () => {
  const dialogs = [undefined, MENU, ANCHOR, { ...ANCHOR, input: {} }];

  test('/start с кодом ссылки — беседе при любом диалоге', () => {
    for (const dialog of dialogs) {
      const owner = routesWith(dialog).owner(
        updates.text(PERSON, `/start ${LINK_CODE}`),
      );
      expect(owner).toBe('openSchool');
    }
  });

  test('/start с ключом точки ссылки приложения — беседе при любом диалоге', () => {
    for (const dialog of dialogs) {
      const owner = routesWith(dialog).owner(
        updates.text(PERSON, '/start courses'),
      );
      expect(owner).toBe('openSchool');
    }
  });

  test('/start с параметром не по формату и не ключом точки — старому', () => {
    const params = [
      'abc',
      LINK_CODE.slice(1),
      `${LINK_CODE}x`,
      'a/b',
      'unknown',
      `${LINK_CODE} лишнее`,
    ];

    const owners = params.map((param) =>
      routesWith(ANCHOR).owner(updates.text(PERSON, `/start ${param}`)),
    );

    expect(owners).toEqual(params.map(() => 'legacy'));
  });

  test('/link при якоре школы, курсов, отзывов и потоков — беседе', () => {
    const owners = ANCHORS.map((dialog) =>
      routesWith(dialog).owner(updates.text(PERSON, '/link')),
    );

    expect(owners).toEqual(ANCHORS.map(() => 'openSchool'));
  });

  test('/link@бот и /link с текстом — как /link: беседе при якоре, иначе старому', () => {
    const texts = ['/link@u7_bot', '/link что-то', '/link@u7_bot что-то'];

    for (const text of texts) {
      expect(routesWith(ANCHOR).owner(updates.text(PERSON, text))).toBe(
        'openSchool',
      );
      expect(routesWith(MENU).owner(updates.text(PERSON, text))).toBe('legacy');
    }
  });

  test('/cancel на якоре школы, курсов, отзывов и потоков — беседе, в том числе /cancel@бот и /cancel с текстом', () => {
    const texts = ['/cancel', '/cancel@u7_bot', '/cancel что-то'];

    for (const dialog of [...ANCHORS, { ...ANCHOR, input: {} }]) {
      const owners = texts.map((text) =>
        routesWith(dialog).owner(updates.text(PERSON, text)),
      );
      expect(owners).toEqual(texts.map(() => 'openSchool'));
    }
  });

  test('/cancel при другом пути и без сессии — старому', () => {
    const texts = ['/cancel', '/cancel@u7_bot', '/cancel что-то'];

    for (const dialog of [MENU, undefined]) {
      const owners = texts.map((text) =>
        routesWith(dialog).owner(updates.text(PERSON, text)),
      );
      expect(owners).toEqual(texts.map(() => 'legacy'));
    }
  });

  test('/start@бот с параметром — как /start с параметром', () => {
    const owners = [`/start@u7_bot ${LINK_CODE}`, '/start@u7_bot courses'].map(
      (text) => routesWith(MENU).owner(updates.text(PERSON, text)),
    );

    expect(owners).toEqual(['openSchool', 'openSchool']);
    expect(
      routesWith(MENU).owner(updates.text(PERSON, '/start@u7_bot unknown')),
    ).toBe('legacy');
  });

  test('/link при другом пути и без сессии — старому', () => {
    const owners = [MENU, undefined].map((dialog) =>
      routesWith(dialog).owner(updates.text(PERSON, '/link')),
    );

    expect(owners).toEqual(['legacy', 'legacy']);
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
