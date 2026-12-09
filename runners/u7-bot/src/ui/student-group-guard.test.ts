import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  SetDirectChannelUcDef,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { expectOk, MemoryLogger, testTrace } from 'dmg-core/testing';
import { TelegramMessenger } from 'dmg-ui/tg-bot';
import { MemoryBotApi, TestUpdates } from 'dmg-ui/tg-bot/testing';
import { createTestApp, type TestApp } from '../../tests/helpers/test-app';
import type { SchoolOrganizers } from './school-organizers';
import { StudentGroupGuard } from './student-group-guard';
import type { StudentGroupGuardSpec } from './student-group-guard.types';

// «В группе студентов нужен аккаунт»: заявка и прямое вступление человека без
// аккаунта. Сторож решает, пускать ли апдейт дальше (`admits`), удаляет
// вошедшего, пишет человеку или добавившему, иначе — организаторам. Организаторы
// как адресаты — `school-organizers.test.ts`; отказы Bot API пишет пакет.
// Тексты проверяются по смыслу: причина, `/start`, заявка, «не удалось».

type Callers = StudentGroupGuardSpec['callers'];

const STUDENTS = TEST_SCHOOL.studentGroup.id;
const COMMUNITY = TEST_SCHOOL.communityGroup.id;
const FOREIGN = -1_007_777_777_777;
const BOT = 7_350_007_777;
/** Зарегистрированный, писавший боту: ему можно написать. */
const KNOWN = 1001;
/** Зарегистрированный; заблокировал бота — подготовка UC. */
const BLOCKED = 1002;
/** Профиля нет и не будет. */
const STRANGER = 999_001;
const OTHER_STRANGER = 999_002;
const BOT_ADDER = 777_777;
/** Чат из `user_chat_id` заявки: отличается от id человека, чтобы видеть источник. */
const REQUEST_CHAT = 888_001;
const ORGANIZERS = ['1030', '1031'];
const PROFILE = { first_name: 'Аскар', username: 'askar_zh' };
const FORBIDDEN = {
  error_code: 403,
  description: 'Forbidden: bot was blocked by the user',
};

/** Сырой `chat_member` группы: статусы до и после задаются явно. */
const rawChatMember = (
  user: Record<string, unknown>,
  was: Record<string, unknown>,
  now: Record<string, unknown>,
  from: Record<string, unknown> = user,
) => ({
  update_id: 7,
  chat_member: {
    chat: { id: STUDENTS, type: 'supergroup', title: 'Группа' },
    from,
    date: 1_700_000_000,
    old_chat_member: { user, ...was },
    new_chat_member: { user, ...now },
  },
});

const person = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  is_bot: false,
  first_name: 'Тест',
  ...extra,
});

describe('StudentGroupGuard', () => {
  let app: TestApp;
  let logger: MemoryLogger;
  let updates: TestUpdates;
  let api: MemoryBotApi;
  let lookup: ReturnType<typeof mock<Callers['resolveByTelegramId']>>;
  let peers: ReturnType<typeof mock<SchoolOrganizers['peers']>>;

  const guard = () =>
    new StudentGroupGuard({
      callers: { resolveByTelegramId: lookup },
      messenger: new TelegramMessenger({ api, logger }),
      organizers: { peers },
      studentGroup: String(STUDENTS),
      bot: BOT,
      logger,
    });

  /** Вступление `user` в группу студентов; `by` — кто действовал; профиль — у вошедшего. */
  const joinedAs = (
    user: number,
    by: number,
    profile: Record<string, unknown> = PROFILE,
    adder: Record<string, unknown> = person(by),
  ) => {
    const member = person(user, profile);
    return rawChatMember(
      member,
      { status: 'left' },
      { status: 'member' },
      by === user ? member : adder,
    );
  };

  /** Заявка `user` в группу студентов; сообщение человеку идёт в `chat`. */
  const requestedBy = (user: number, chat: number = REQUEST_CHAT) => {
    const update = updates.joinRequest(STUDENTS, user);
    return {
      ...update,
      chat_join_request: { ...update.chat_join_request, user_chat_id: chat },
    };
  };

  /** Человек заблокировал бота: подготовка тестом UC от самого человека. */
  const blockedBefore = async (telegramId: number) => {
    const actor = await app.userByTelegramId(telegramId);
    expectOk(
      await app.apiApp.dispatch(
        UserModuleDef,
        SetDirectChannelUcDef.command({ directChannel: 'blocked' }),
        actor,
        testTrace(),
      ),
    );
  };

  const decisions = (
    method: 'approveChatJoinRequest' | 'declineChatJoinRequest',
  ) =>
    api.journal
      .filter((call) => call.method === method)
      .map((call) => call.params);

  const exclusions = (method: 'banChatMember' | 'unbanChatMember') =>
    api.journal
      .filter(
        (call) =>
          call.method === method &&
          call.params.chat_id === STUDENTS &&
          call.params.user_id === STRANGER,
      )
      .map((call) => call.params);

  /** Куда бот отправлял сообщения, по порядку попыток. */
  const sentChats = () =>
    api.journal.flatMap((call) =>
      call.method === 'sendMessage' ? [call.params.chat_id] : [],
    );

  const textsOf = (chat: number | string) =>
    api.chat(Number(chat)).map((line) => line.text);

  const errors = () => logger.records.filter((r) => r.level === 'error');

  /** Лог без человека, ника, имени и группы. */
  const expectNoPersonalData = () => {
    const dump = JSON.stringify(logger.records);
    for (const secret of [
      String(STRANGER),
      String(KNOWN),
      String(STUDENTS),
      'Аскар',
      'askar_zh',
    ]) {
      expect(dump).not.toContain(secret);
    }
  };

  beforeEach(async () => {
    app = await createTestApp('student-group-guard');
    logger = new MemoryLogger();
    updates = new TestUpdates();
    api = new MemoryBotApi();
    lookup = mock<Callers['resolveByTelegramId']>((telegramId, trace) =>
      app.callers.resolveByTelegramId(telegramId, trace),
    );
    peers = mock<SchoolOrganizers['peers']>(async () => ORGANIZERS);
  });

  afterEach(async () => {
    await app.cleanup();
  });

  describe('заявка в группу студентов', () => {
    test('нет аккаунта — отклонена, одно сообщение человеку в user_chat_id с причиной и путём, организаторам ничего', async () => {
      const admitted = await guard().admits(requestedBy(STRANGER));

      expect(admitted).toBe(false);
      expect(decisions('declineChatJoinRequest')).toEqual([
        { chat_id: STUDENTS, user_id: STRANGER },
      ]);
      expect(decisions('approveChatJoinRequest')).toEqual([]);
      expect(sentChats()).toEqual([REQUEST_CHAT]);
      const [notice] = textsOf(REQUEST_CHAT);
      expect(notice).toMatch(/аккаунт/);
      expect(notice).toContain('/start');
      expect(notice).toMatch(/заявк/);
    });

    test('отклонение не прошло — человеку ничего не пишем, апдейт дальше не идёт', async () => {
      api.failOn('declineChatJoinRequest', {
        error_code: 400,
        description: 'Bad Request: HIDE_REQUESTER_MISSING',
      });

      const admitted = await guard().admits(requestedBy(STRANGER));

      expect(admitted).toBe(false);
      expect(decisions('declineChatJoinRequest')).toHaveLength(1);
      expect(sentChats()).toEqual([]);
    });

    test('человек заблокировал бота — заявка отклонена, сообщений нет', async () => {
      await blockedBefore(BLOCKED);

      const admitted = await guard().admits(requestedBy(BLOCKED));

      expect(admitted).toBe(false);
      expect(decisions('declineChatJoinRequest')).toEqual([
        { chat_id: STUDENTS, user_id: BLOCKED },
      ]);
      expect(sentChats()).toEqual([]);
    });

    test('зарегистрированный (признак не задан) — апдейт идёт дальше, Bot API не тронут', async () => {
      const admitted = await guard().admits(requestedBy(KNOWN, KNOWN));

      expect(admitted).toBe(true);
      expect(api.journal).toEqual([]);
    });
  });

  describe('апдейты мимо правила', () => {
    test.each([
      [
        'заявка в группу сообщества',
        () => updates.joinRequest(COMMUNITY, STRANGER),
      ],
      ['заявка в чужую группу', () => updates.joinRequest(FOREIGN, STRANGER)],
      [
        'заявка в группу с соседним id',
        () => updates.joinRequest(STUDENTS - 1, STRANGER),
      ],
      [
        'заявка в группу с обратным знаком',
        () => updates.joinRequest(-STUDENTS, STRANGER),
      ],
      [
        'вступление в группу сообщества',
        () => updates.joined(COMMUNITY, STRANGER, STRANGER),
      ],
      [
        'вступление в чужую группу',
        () => updates.joined(FOREIGN, STRANGER, STRANGER),
      ],
      [
        'уход из группы студентов',
        () => updates.left(STUDENTS, STRANGER, STRANGER),
      ],
      [
        'бота добавили в группу студентов',
        () => updates.botAdded(STUDENTS, STRANGER),
      ],
      [
        'текст в группе студентов',
        () => updates.groupText(STUDENTS, STRANGER, 'привет'),
      ],
      ['личный текст', () => updates.text(STRANGER, 'привет')],
      ['нажатие кнопки', () => updates.press(STRANGER, 'ab12', 1)],
      ['апдейт не по схеме', () => ({ chat_join_request: 'не объект' })],
    ])(
      '%s — апдейт идёт дальше, чтений и вызовов Bot API нет',
      async (_, make) => {
        const admitted = await guard().admits(make());

        expect(admitted).toBe(true);
        expect(lookup).not.toHaveBeenCalled();
        expect(api.journal).toEqual([]);
      },
    );
  });

  describe('прямое вступление человека без аккаунта', () => {
    test('добавил зарегистрированный — бан и сразу разбан, одно сообщение добавившему, организаторам ничего', async () => {
      const admitted = await guard().admits(joinedAs(STRANGER, KNOWN));

      expect(admitted).toBe(false);
      expect(exclusions('banChatMember')).toHaveLength(1);
      expect(exclusions('unbanChatMember')).toHaveLength(1);
      const methods = api.journal.map((call) => call.method);
      expect(methods.indexOf('banChatMember')).toBeLessThan(
        methods.indexOf('unbanChatMember'),
      );
      expect(sentChats()).toEqual([KNOWN]);
      const [notice] = textsOf(KNOWN);
      expect(notice).toContain('Аскар');
      expect(notice).toContain('@askar_zh');
      expect(notice).toMatch(/аккаунт/);
      expect(notice).toContain('/start');
      expect(notice).toMatch(/заявк/);
      expect(notice).not.toMatch(/не удалось/);
    });

    test('у человека без ника в сообщении нет ни @, ни скобок', async () => {
      await guard().admits(
        joinedAs(STRANGER, KNOWN, { first_name: 'Контроль' }),
      );

      const [notice] = textsOf(KNOWN);
      expect(notice).toContain('Контроль');
      expect(notice).not.toContain('@');
      expect(notice).not.toContain('(');
    });

    test.each([
      ['пришёл сам по ссылке', STRANGER, undefined],
      ['добавил незарегистрированный', OTHER_STRANGER, undefined],
      ['добавил бот', BOT_ADDER, { is_bot: true }],
      ['добавил заблокировавший бота', BLOCKED, undefined],
    ])(
      '%s — бан и разбан, каждому организатору по сообщению, добавившему ничего',
      async (_, by, adder) => {
        if (by === BLOCKED) await blockedBefore(BLOCKED);

        const admitted = await guard().admits(
          joinedAs(STRANGER, by, PROFILE, person(by, adder)),
        );

        expect(admitted).toBe(false);
        expect(exclusions('banChatMember')).toHaveLength(1);
        expect(exclusions('unbanChatMember')).toHaveLength(1);
        expect(sentChats()).toEqual(ORGANIZERS.map(Number));
        for (const organizer of ORGANIZERS) {
          const [notice] = textsOf(organizer);
          expect(notice).toContain('Аскар');
          expect(notice).toContain('@askar_zh');
          expect(notice).toMatch(/аккаунт/);
          expect(notice).toContain('/start');
          expect(notice).toMatch(/заявк/);
        }
        expect(textsOf(by)).toEqual([]);
      },
    );

    test('сообщение добавившему не дошло (403) — то же сообщение получают организаторы', async () => {
      api.failOn('sendMessage', FORBIDDEN);

      const admitted = await guard().admits(joinedAs(STRANGER, KNOWN));

      expect(admitted).toBe(false);
      expect(sentChats()).toEqual([KNOWN, ...ORGANIZERS.map(Number)]);
      expect(textsOf(KNOWN)).toEqual([]);
      for (const organizer of ORGANIZERS) {
        expect(textsOf(organizer)).toHaveLength(1);
        expect(textsOf(organizer)[0]).toMatch(/не смог/);
      }
    });

    test('чтение добавившего упало — человек уже удалён, сообщение получают организаторы, error без данных', async () => {
      lookup.mockImplementation(async (telegramId, trace) => {
        if (telegramId === KNOWN) throw new TypeError(`поиск ${KNOWN} упал`);
        return app.callers.resolveByTelegramId(telegramId, trace);
      });

      const admitted = await guard().admits(joinedAs(STRANGER, KNOWN));

      expect(admitted).toBe(false);
      expect(exclusions('banChatMember')).toHaveLength(1);
      expect(exclusions('unbanChatMember')).toHaveLength(1);
      expect(sentChats()).toEqual(ORGANIZERS.map(Number));
      for (const organizer of ORGANIZERS) {
        const [notice] = textsOf(organizer);
        expect(notice).toContain('Аскар');
        expect(notice).toMatch(/аккаунт/);
        expect(notice).toContain('/start');
        expect(notice).toMatch(/не смог/);
      }
      expect(textsOf(KNOWN)).toEqual([]);
      expect(errors()).toHaveLength(1);
      expectNoPersonalData();
    });

    test('организатору сообщение не дошло — остальные всё равно получают', async () => {
      api.failOn('sendMessage', FORBIDDEN);

      await guard().admits(joinedAs(STRANGER, STRANGER));

      expect(sentChats()).toEqual(ORGANIZERS.map(Number));
      expect(textsOf(ORGANIZERS[0] as string)).toEqual([]);
      expect(textsOf(ORGANIZERS[1] as string)).toHaveLength(1);
      expect(errors()).toEqual([]);
    });

    test.each([
      ['бан отклонён', 'banChatMember', KNOWN, [KNOWN]],
      ['бан прошёл, разбан отклонён', 'unbanChatMember', KNOWN, [KNOWN]],
      [
        'бан отклонён, пришёл сам',
        'banChatMember',
        STRANGER,
        ORGANIZERS.map(Number),
      ],
    ] as const)(
      '%s — тому же адресату сообщение «убрать не удалось»',
      async (_, failing, by, recipients) => {
        api.failOn(failing, {
          error_code: 400,
          description: 'Bad Request: not enough rights to restrict/unrestrict',
        });

        const admitted = await guard().admits(joinedAs(STRANGER, by));

        expect(admitted).toBe(false);
        expect(exclusions('unbanChatMember')).toHaveLength(
          failing === 'unbanChatMember' ? 1 : 0,
        );
        expect(sentChats()).toEqual([...recipients]);
        for (const chat of recipients) {
          const [notice] = textsOf(chat);
          expect(notice).toMatch(/не удалось/);
          expect(notice).toContain('Аскар');
          expect(notice).toContain('/start');
        }
      },
    );

    test.each([
      ['организаторов нет', [], false],
      ['организатору сообщение не дошло', ['1030'], true],
    ] as const)(
      '%s — error без данных, без броска, человек удалён',
      async (_, recipients, refused) => {
        peers.mockImplementation(async () => [...recipients]);
        if (refused) api.failOn('sendMessage', FORBIDDEN);

        const admitted = await guard().admits(joinedAs(STRANGER, STRANGER));

        expect(admitted).toBe(false);
        expect(exclusions('unbanChatMember')).toHaveLength(1);
        expect(errors()).toHaveLength(1);
        expectNoPersonalData();
      },
    );
  });

  describe('вступление, которое не удаляют', () => {
    test.each([
      ['зарегистрированный', KNOWN],
      ['зарегистрированный, заблокировавший бота', BLOCKED],
    ])('%s — апдейт идёт дальше, Bot API не тронут', async (_, user) => {
      if (user === BLOCKED) await blockedBefore(BLOCKED);

      const admitted = await guard().admits(joinedAs(user, user));

      expect(admitted).toBe(true);
      expect(api.journal).toEqual([]);
    });

    test('вошёл бот-участник — апдейт идёт дальше, чтений нет', async () => {
      const bot = person(BOT_ADDER, { is_bot: true });

      const admitted = await guard().admits(
        rawChatMember(bot, { status: 'left' }, { status: 'member' }, person(1)),
      );

      expect(admitted).toBe(true);
      expect(lookup).not.toHaveBeenCalled();
      expect(api.journal).toEqual([]);
    });

    test('эхо собственного действия бота — апдейт идёт дальше, чтений нет', async () => {
      const admitted = await guard().admits(
        joinedAs(STRANGER, BOT, PROFILE, person(BOT, { is_bot: true })),
      );

      expect(admitted).toBe(true);
      expect(lookup).not.toHaveBeenCalled();
      expect(api.journal).toEqual([]);
    });

    test.each([
      ['вышел', { status: 'member' }, { status: 'left' }],
      ['исключён', { status: 'member' }, { status: 'kicked' }],
      [
        'ограничен вне группы',
        { status: 'member' },
        { status: 'restricted', is_member: false },
      ],
      ['права сменились', { status: 'member' }, { status: 'administrator' }],
      [
        'ограничение снято',
        { status: 'restricted', is_member: true },
        { status: 'member' },
      ],
    ])(
      'переход «%s» — не вступление: апдейт идёт дальше, чтений нет',
      async (_, was, now) => {
        const member = person(STRANGER, PROFILE);

        const admitted = await guard().admits(rawChatMember(member, was, now));

        expect(admitted).toBe(true);
        expect(lookup).not.toHaveBeenCalled();
        expect(api.journal).toEqual([]);
      },
    );

    test.each([
      ['участник', { status: 'member' }],
      ['администратор', { status: 'administrator' }],
      ['создатель', { status: 'creator' }],
      ['ограниченный, но в группе', { status: 'restricted', is_member: true }],
    ])(
      'стал %s — это вступление: человек без аккаунта удалён',
      async (_, now) => {
        const member = person(STRANGER, PROFILE);

        const admitted = await guard().admits(
          rawChatMember(member, { status: 'left' }, now),
        );

        expect(admitted).toBe(false);
        expect(exclusions('banChatMember')).toHaveLength(1);
      },
    );

    test.each([
      ['покинул группу', { status: 'left' }],
      ['был исключён', { status: 'kicked' }],
      ['был ограничен вне группы', { status: 'restricted', is_member: false }],
    ])('до вступления %s — это вступление', async (_, was) => {
      const member = person(STRANGER, PROFILE);

      const admitted = await guard().admits(
        rawChatMember(member, was, { status: 'member' }),
      );

      expect(admitted).toBe(false);
      expect(exclusions('banChatMember')).toHaveLength(1);
    });
  });

  describe('сбой чтения человека', () => {
    test.each([
      ['заявка', () => requestedBy(STRANGER)],
      ['вступление', () => joinedAs(STRANGER, STRANGER)],
    ])(
      '%s — error без данных, ничего не отправлено, апдейт дальше не идёт',
      async (_, make) => {
        lookup.mockImplementation(async () => {
          throw new TypeError(`поиск ${STRANGER} недоступен`);
        });

        const admitted = await guard().admits(make());

        expect(admitted).toBe(false);
        expect(errors()).toHaveLength(1);
        expect(api.journal).toEqual([]);
        expectNoPersonalData();
      },
    );
  });
});
