import { describe, expect, test } from 'bun:test';
import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  GetStudentInStreamUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { StreamEnrollScreenDef } from '@u7-scl/ui';
import { CoreErrors, type DomainError } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { EnrollWorld } from '../streams-enroll-world.test-kit';
import { COMMUNITY_URL } from '../streams-test-set.test-kit';
import {
  LOCKED_UNTIL,
  MENTOR,
  MENTOR_NAME,
  movedTo,
  refuse,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код экрана записи на поток: данные — из `getStream`, `getStudentInStream`
// (запись человека в этом потоке), `getActiveStudent` (только живая запись в
// другом потоке) и `getEnrollmentAttempts`, правила записи и счёт попыток экран
// не пересчитывает (D-72). Поток идёт — вход заявкой (`acceptsEntry`, нет
// `isEnrolling`): слово спрашивается как в наборе, исход `requested` ведёт на
// «Заявка отправлена». Недоступность — текст отказа правила домена. Слово набирают сообщением (поле `enterKey`), без слова — `join`.
// Счёт неверных слов ведёт домен: неверное слово — не отказ, а исход
// `wrong_key` — экран остаётся и перечитывает остаток; блокировка приходит
// данными (`lockedUntil`), отключает ввод и держится 15 минут, а в гонке —
// отказ `TOO_MANY_ATTEMPTS` на поле `enrollmentKey`. Счёт и его ветки — домен
// (`enrollment-attempt.ar.test.ts`, `enroll-student.uc.test.ts`), фейк мира
// ведёт простой счёт: экран только перечитывает. В данные экран кладёт признак
// `failedInSeries` — «уже ошибался в серии» (`attemptsLeft` меньше предела и
// блокировки нет): вид только печатает, предела у него нет. Экран слово
// не чистит и не сравнивает. Слово не должно попасть ни в адрес перехода, ни в
// снимок экземпляра: снимок идёт в `data/conversations`. Тексты состояний
// («Осталось попыток») — `stream-enroll.view.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const KEY = 'secret123';
const WRONG = 'wrong-word-77';

/** Поток без слова: запись одной кнопкой. */
const plain = () => new EnrollWorld().withStream(streamOf(1));

/** Поток со словом `secret123`. */
const keyed = () => new EnrollWorld().withKeyedStream(1, KEY);

const open = (kit: RuntimeKit, subject = VIEWER, id = STREAM) =>
  kit.runtime.open(
    StreamEnrollScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const enterKey = (screen: Opened, key: string) =>
  screen.act({
    action: 'enterKey',
    input: { enrollmentKey: key },
    revision: 1,
    trace,
  });

describe('запись на поток — данные', () => {
  test('поток без слова, попыток не было — признаки из ответов чтений, предел попыток, в серии не ошибался, блокировки нет', async () => {
    const kit = plain().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      requiresEnrollmentKey: false,
      isEnrolling: true,
      acceptsEntry: true,
      entryByRequest: false,
      mentor: { name: MENTOR_NAME },
      communityUrl: COMMUNITY_URL,
      hasLiveEnrollment: false,
      enrolledHere: false,
      canApply: true,
      attemptsLeft: ENROLLMENT_ATTEMPTS_LIMIT,
      failedInSeries: false,
    });
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(
      callsOf(kit, 'getEnrollmentAttempts').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
  });

  test('чтения состояния: запись потока — getStudentInStream по потоку; getActiveStudent — один раз, только про зрителя (hasLiveEnrollment), без расширения', async () => {
    const kit = plain().kit();

    await open(kit);

    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
    expect(callsOf(kit, 'getActiveStudent').map((call) => call.input)).toEqual([
      { userId: VIEWER },
    ]);
  });

  test('поток со словом, в серии уже ошибался (осталось меньше предела) — остаток из чтения и failedInSeries', async () => {
    const attemptsLeft = ENROLLMENT_ATTEMPTS_LIMIT - 1;
    const world = keyed().withAttempts(1, { attemptsLeft });

    const screen = await open(world.kit());

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      requiresEnrollmentKey: true,
      isEnrolling: true,
      acceptsEntry: true,
      entryByRequest: false,
      mentor: { name: MENTOR_NAME },
      communityUrl: COMMUNITY_URL,
      hasLiveEnrollment: false,
      enrolledHere: false,
      canApply: true,
      attemptsLeft,
      failedInSeries: true,
    });
  });

  test('блокировка — attemptsLeft 0 и lockedUntil из чтения; failedInSeries false (блокировка — своё состояние)', async () => {
    const world = keyed().withAttempts(1, {
      attemptsLeft: 0,
      lockedUntil: LOCKED_UNTIL,
    });

    const screen = await open(world.kit());

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      requiresEnrollmentKey: true,
      isEnrolling: true,
      acceptsEntry: true,
      entryByRequest: false,
      mentor: { name: MENTOR_NAME },
      communityUrl: COMMUNITY_URL,
      hasLiveEnrollment: false,
      enrolledHere: false,
      canApply: true,
      attemptsLeft: 0,
      failedInSeries: false,
      lockedUntil: LOCKED_UNTIL,
    });
  });

  test('поток идёт — вход открыт заявкой: acceptsEntry true, isEnrolling false, entryByRequest true', async () => {
    const world = new EnrollWorld().withStream(
      streamOf(1, { status: 'active', isEnrolling: false }),
    );

    const screen = await open(world.kit());

    expect(screen.view().data).toMatchObject({
      isEnrolling: false,
      acceptsEntry: true,
      entryByRequest: true,
    });
  });

  test.each(['completed', 'archived'] as const)(
    'поток %s — вход закрыт: acceptsEntry false из ответа потока, заявкой тоже нельзя',
    async (status) => {
      const world = new EnrollWorld().withStream(
        streamOf(1, { status, isEnrolling: false }),
      );

      const screen = await open(world.kit());

      expect(screen.view().data).toMatchObject({
        isEnrolling: false,
        acceptsEntry: false,
        entryByRequest: false,
      });
    },
  );

  test('живая запись в другом потоке — hasLiveEnrollment true, enrolledHere false, записи этого потока в данных нет', async () => {
    const world = plain()
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2));

    const screen = await open(world.kit());

    expect(screen.view().data).toMatchObject({
      hasLiveEnrollment: true,
      enrolledHere: false,
    });
    expect('ownCategory' in (screen.view().data as object)).toBe(false);
  });

  test.each([
    ['requested', 'requested'],
    ['abandoned', 'abandoned'],
    ['advanced', 'completed'],
    ['not_advanced', 'completed'],
    ['unfinished', 'completed'],
  ] as const)(
    'запись потока %s — категория %s в данных, enrolledHere false, причины отказа нет',
    async (status, category) => {
      const world = plain().withRecord(STREAM, status);

      const screen = await open(world.kit());

      expect(screen.view().data).toMatchObject({
        ownCategory: category,
        enrolledHere: false,
      });
      expect('declineReason' in (screen.view().data as object)).toBe(false);
    },
  );

  test('отклонённая заявка — категория declined и причина отказа в данных', async () => {
    const world = plain().withDeclinedRecord(STREAM, 'Нет мест в группе');

    const screen = await open(world.kit());

    expect(screen.view().data).toMatchObject({
      ownCategory: 'declined',
      declineReason: 'Нет мест в группе',
      enrolledHere: false,
    });
  });

  describe('причина «записаться нельзя» — blockReason в данных (тот же текст, что у кнопки)', () => {
    const blockReasonOf = async (world: EnrollWorld) =>
      ((await open(world.kit())).view().data as { blockReason?: string })
        .blockReason;

    test('выбыл из этого потока — LEFT_THIS_STREAM', async () => {
      expect(await blockReasonOf(plain().withRecord(STREAM, 'abandoned'))).toBe(
        StudentErrors.LEFT_THIS_STREAM.label,
      );
    });

    test.each(['advanced', 'not_advanced', 'unfinished'] as const)(
      'завершил этот поток (%s) — FINISHED_THIS_STREAM',
      async (status) => {
        expect(await blockReasonOf(plain().withRecord(STREAM, status))).toBe(
          StudentErrors.FINISHED_THIS_STREAM.label,
        );
      },
    );

    test('живая запись в другом потоке — ALREADY_STUDYING', async () => {
      const world = plain()
        .withStream(streamOf(2))
        .withActive(VIEWER, streamId(2));

      expect(await blockReasonOf(world)).toBe(
        StudentErrors.ALREADY_STUDYING.label,
      );
    });

    test.each(['completed', 'archived'] as const)(
      'набор закрыт (поток %s) — ENROLLMENT_CLOSED',
      async (status) => {
        const world = new EnrollWorld().withStream(
          streamOf(1, { status, isEnrolling: false }),
        );

        expect(await blockReasonOf(world)).toBe(
          StudentErrors.ENROLLMENT_CLOSED.label,
        );
      },
    );

    test('закрытый поток важнее живой записи в другом — ENROLLMENT_CLOSED', async () => {
      const world = plain()
        .withStream(streamOf(1, { status: 'completed', isEnrolling: false }))
        .withStream(streamOf(2))
        .withActive(VIEWER, streamId(2));

      expect(await blockReasonOf(world)).toBe(
        StudentErrors.ENROLLMENT_CLOSED.label,
      );
    });

    test('запись этого потока важнее живой записи в другом — LEFT_THIS_STREAM', async () => {
      const world = plain()
        .withStream(streamOf(2))
        .withActive(VIEWER, streamId(2))
        .withRecord(STREAM, 'abandoned');

      expect(await blockReasonOf(world)).toBe(
        StudentErrors.LEFT_THIS_STREAM.label,
      );
    });

    test.each([
      ['записи нет, вход открыт', () => plain()],
      ['заявка ждёт решения', () => plain().withRecord(STREAM, 'requested')],
      [
        'заявка отклонена',
        () => plain().withDeclinedRecord(STREAM, 'Нет мест в группе'),
      ],
      ['записан в этом потоке', () => plain().withRecord(STREAM, 'active')],
    ])('поля нет: %s', async (_, world) => {
      const screen = await open(world().kit());

      expect('blockReason' in (screen.view().data as object)).toBe(false);
    });
  });

  test.each(['enrolled', 'active'] as const)(
    'запись потока %s — enrolledHere true, категория in_progress: состояние берётся из записи потока, а не из getActiveStudent',
    async (status) => {
      const kit = plain().withRecord(STREAM, status).kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({
        enrolledHere: true,
        ownCategory: 'in_progress',
      });
      expect(callsOf(kit, 'getActiveStudent')).toHaveLength(1);
    },
  );

  test('отказ чтения своей записи в потоке — как «записи нет»: экран открыт, записи потока в данных нет', async () => {
    const kit = plain().kit();
    kit.ucs.answer(
      GetStudentInStreamUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect('ownCategory' in (screen.view().data as object)).toBe(false);
    expect(actionNames(screen)).toEqual(['join', 'toStream']);
  });

  test('потока нет — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(plain().kit(), VIEWER, streamId(9));

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('запись на поток — действия и доступность', () => {
  test('поток без слова: «Записаться» и «К потоку»; поля слова нет', async () => {
    const screen = await open(plain().kit());

    expect(actionNames(screen)).toEqual(['join', 'toStream']);
    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('поток со словом: поле слова основное и «К потоку»; «Записаться» без слова скрыта', async () => {
    const screen = await open(keyed().kit());

    expect(actionNames(screen)).toEqual(['enterKey', 'toStream']);
    expect(screen.view().primary).toBe('enterKey');
    expect(actionOf(screen, 'enterKey')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('блокировка — слово отключено с причиной «закрыта на 15 минут», «К потоку» доступна; время экран не форматирует', async () => {
    const world = keyed().withAttempts(1, {
      attemptsLeft: 0,
      lockedUntil: LOCKED_UNTIL,
    });

    const screen = await open(world.kit());

    expect(actionOf(screen, 'enterKey')?.availability).toEqual({
      kind: 'disabled',
      text: 'Слишком много неверных слов — запись закрыта на 15 минут.',
    });
    expect(actionOf(screen, 'toStream')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('поток идёт: слово и «Записаться» доступны, текста «закрыт» нет (вход заявкой)', async () => {
    const running = { status: 'active', isEnrolling: false } as const;
    const withKey = new EnrollWorld().withKeyedStream(1, KEY, running);
    const without = new EnrollWorld().withStream(streamOf(1, running));

    const keyScreen = await open(withKey.kit());
    const joinScreen = await open(without.kit());

    expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionOf(joinScreen, 'join')?.availability).toEqual({
      kind: 'available',
    });
    expect(JSON.stringify(keyScreen.view().actions)).not.toContain(
      StudentErrors.ENROLLMENT_CLOSED.label,
    );
  });

  test.each(['completed', 'archived'] as const)(
    'поток %s (acceptsEntry false): действие записи отключено текстом отказа домена ENROLLMENT_CLOSED (со словом и без)',
    async (status) => {
      const closed = { status, isEnrolling: false } as const;
      const withKey = new EnrollWorld().withKeyedStream(1, KEY, closed);
      const without = new EnrollWorld().withStream(streamOf(1, closed));

      const keyScreen = await open(withKey.kit());
      const joinScreen = await open(without.kit());

      expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.ENROLLMENT_CLOSED.label,
      });
      expect(actionOf(joinScreen, 'join')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.ENROLLMENT_CLOSED.label,
      });
    },
  );

  test('живая запись в другом потоке — действие записи отключено текстом отказа домена (со словом и без)', async () => {
    const live = (world: EnrollWorld) =>
      world.withStream(streamOf(2)).withActive(VIEWER, streamId(2));

    const keyScreen = await open(live(keyed()).kit());
    const joinScreen = await open(live(plain()).kit());

    expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ALREADY_STUDYING.label,
    });
    expect(actionOf(joinScreen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ALREADY_STUDYING.label,
    });
  });

  test('живая запись в другом потоке и идущий этот: заявка тоже заблокирована ALREADY_STUDYING', async () => {
    const world = plain()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2));

    const screen = await open(world.kit());

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ALREADY_STUDYING.label,
    });
  });

  test.each(['enrolled', 'active'] as const)(
    'запись %s в этом потоке — своё состояние: запись скрыта (со словом и без), «К потоку» доступна',
    async (status) => {
      const keyScreen = await open(keyed().withRecord(STREAM, status).kit());
      const joinScreen = await open(plain().withRecord(STREAM, status).kit());

      for (const screen of [keyScreen, joinScreen]) {
        expect(screen.view().data).toMatchObject({ enrolledHere: true });
        expect(actionNames(screen)).toEqual(['toStream']);
        expect(actionOf(screen, 'toStream')?.availability).toEqual({
          kind: 'available',
        });
      }
    },
  );

  test('ждущая заявка — слово и «Записаться» отключены текстом REQUEST_PENDING', async () => {
    const keyScreen = await open(keyed().withRecord(STREAM, 'requested').kit());
    const joinScreen = await open(
      plain().withRecord(STREAM, 'requested').kit(),
    );

    expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.REQUEST_PENDING.label,
    });
    expect(actionOf(joinScreen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.REQUEST_PENDING.label,
    });
  });

  test('выбывший из этого потока — слово и «Записаться» отключены текстом LEFT_THIS_STREAM', async () => {
    const keyScreen = await open(keyed().withRecord(STREAM, 'abandoned').kit());
    const joinScreen = await open(
      plain().withRecord(STREAM, 'abandoned').kit(),
    );

    expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.LEFT_THIS_STREAM.label,
    });
    expect(actionOf(joinScreen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.LEFT_THIS_STREAM.label,
    });
  });

  test.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'завершивший этот поток (%s) — слово и «Записаться» отключены текстом FINISHED_THIS_STREAM',
    async (status) => {
      const keyScreen = await open(keyed().withRecord(STREAM, status).kit());
      const joinScreen = await open(plain().withRecord(STREAM, status).kit());

      expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.FINISHED_THIS_STREAM.label,
      });
      expect(actionOf(joinScreen, 'join')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.FINISHED_THIS_STREAM.label,
      });
    },
  );

  test('отклонённая заявка ничего не блокирует: слово и «Записаться» доступны, причина — в данных', async () => {
    const running = { status: 'active', isEnrolling: false } as const;
    const keyScreen = await open(
      new EnrollWorld()
        .withKeyedStream(1, KEY, running)
        .withDeclinedRecord(STREAM, 'Группа полная')
        .kit(),
    );
    const joinScreen = await open(
      new EnrollWorld()
        .withStream(streamOf(1, running))
        .withDeclinedRecord(STREAM, 'Группа полная')
        .kit(),
    );

    expect(actionOf(keyScreen, 'enterKey')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionOf(joinScreen, 'join')?.availability).toEqual({
      kind: 'available',
    });
    expect(joinScreen.view().data).toMatchObject({
      declineReason: 'Группа полная',
    });
  });

  test('порядок причин: закрытый поток важнее записи этого потока', async () => {
    const world = plain()
      .withStream(streamOf(1, { status: 'completed', isEnrolling: false }))
      .withRecord(STREAM, 'requested');

    const screen = await open(world.kit());

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ENROLLMENT_CLOSED.label,
    });
  });

  test('порядок причин: запись этого потока важнее живой записи в другом потоке', async () => {
    const world = plain()
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2))
      .withRecord(STREAM, 'abandoned');

    const screen = await open(world.kit());

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.LEFT_THIS_STREAM.label,
    });
  });

  test('закрытый поток важнее живой записи — причина как у карточки', async () => {
    const world = plain()
      .withStream(streamOf(1, { status: 'completed', isEnrolling: false }))
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2));

    const screen = await open(world.kit());

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ENROLLMENT_CLOSED.label,
    });
  });

  test('ментор потока: экран не прячет запись (отказ даёт домен) — «Записаться» доступна', async () => {
    const world = new EnrollWorld().withStream(
      streamOf(1, { canManage: true }),
    );

    const screen = await open(world.kit(), MENTOR);

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'available',
    });
  });
});

describe('запись на поток — ментор для вопросов по записи', () => {
  const NICK = 'aliya_mentor';
  const running = { status: 'active', isEnrolling: false } as const;
  const mentorOf = (screen: Awaited<ReturnType<typeof open>>) =>
    (screen.view().data as { mentor?: unknown }).mentor;
  const communityUrlOf = (screen: Awaited<ReturnType<typeof open>>) =>
    (screen.view().data as { communityUrl?: unknown }).communityUrl;

  test('профиль ментора с ником — в данных mentor { name, nick }; читается getUsersByIds по mentorId потока', async () => {
    const kit = plain().withMentorNick(NICK).kit();

    const screen = await open(kit);

    expect(mentorOf(screen)).toStrictEqual({ name: MENTOR_NAME, nick: NICK });
    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [MENTOR] },
    ]);
  });

  test('у профиля нет ника — в данных communityUrl: ссылка на сообщество из параметра фабрики streamsCodes({ communityUrl })', async () => {
    const screen = await open(plain().kit());

    expect(communityUrlOf(screen)).toBe(COMMUNITY_URL);
  });

  test('у профиля есть ник — communityUrl в данных нет', async () => {
    const screen = await open(plain().withMentorNick(NICK).kit());

    expect('communityUrl' in (screen.view().data as object)).toBe(false);
  });

  test('профиль ментора не прочитан (отказ чтения или пустой ответ) — mentor в данных нет, экран открыт и работает как прежде', async () => {
    const refused = plain().withMentorNick(NICK).kit();
    refused.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );
    const unknown = plain().withMentorNick(NICK).withoutMentor().kit();

    for (const kit of [refused, unknown]) {
      const screen = await open(kit);
      expect(screen.view().status).toBe('ready');
      expect('mentor' in (screen.view().data as object)).toBe(false);
      expect('communityUrl' in (screen.view().data as object)).toBe(false);
      expect(actionNames(screen)).toEqual(['join', 'toStream']);
    }
  });

  test('экран смотрит управляющий потоком — mentor в данных нет и профиль не читается', async () => {
    const world = new EnrollWorld()
      .withStream(streamOf(1, { canManage: true }))
      .withMentorNick(NICK);
    const kit = world.kit();

    const screen = await open(kit, MENTOR);

    expect('mentor' in (screen.view().data as object)).toBe(false);
    expect('communityUrl' in (screen.view().data as object)).toBe(false);
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test.each([
    ['идущий поток', () => new EnrollWorld().withStream(streamOf(1, running))],
    ['заявка подана', () => plain().withRecord(STREAM, 'requested')],
  ])('mentor в данных есть: %s', async (_, make) => {
    const screen = await open(make().withMentorNick(NICK).kit());

    expect(mentorOf(screen)).toStrictEqual({ name: MENTOR_NAME, nick: NICK });
  });
});

describe('запись на поток — без слова', () => {
  test('«Записаться» — enrollStudent без слова, переход на «Вы записаны» этого потока', async () => {
    const kit = plain().kit();
    const screen = await open(kit);

    const outcome = await screen.act({ action: 'join', revision: 1, trace });

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(outcome).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
  });
});

describe('запись на поток — со словом', () => {
  test('поле `enrollmentKey` действия ввода слова — секрет формы (F.secret), а не обычное поле; подпись и подсказка из домена, без пределов и примера', async () => {
    const screen = await open(keyed().kit());

    const fields = actionOf(screen, 'enterKey')?.fields;
    const field = fields?.find((item) => item.name === 'enrollmentKey');

    expect(fields).toMatchObject([
      {
        name: 'enrollmentKey',
        label: 'Кодовое слово',
        kind: 'string',
        optional: false,
        hint: 'Слово выдаёт ментор потока — символ в символ',
        secret: true,
      },
    ]);
    expect(field).not.toHaveProperty('limits');
    expect(field).not.toHaveProperty('example');
  });

  test('верное слово — enrollStudent с этим словом, переход на «Вы записаны» без слова в адресе', async () => {
    const kit = keyed().kit();
    const screen = await open(kit);

    const outcome = await enterKey(screen, KEY);

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, enrollmentKey: KEY },
    ]);
    expect(outcome).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
  });

  test('неверное слово — исход wrong_key: экран остаётся и перечитывает, остаток уменьшился', async () => {
    const kit = keyed().kit();
    const screen = await open(kit);

    const outcome = await enterKey(screen, WRONG);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      attemptsLeft: ENROLLMENT_ATTEMPTS_LIMIT - 1,
      failedInSeries: true,
    });
    expect(callsOf(kit, 'getEnrollmentAttempts')).toHaveLength(2);
  });

  test('слово уходит в вызов как введено: пробелы и регистр экран не трогает', async () => {
    const kit = keyed().kit();
    const screen = await open(kit);

    await enterKey(screen, ' Secret ');

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, enrollmentKey: ' Secret ' },
    ]);
  });

  test('отказ TOO_MANY_ATTEMPTS в гонке (устаревший вид) — на поле enrollmentKey, перехода нет', async () => {
    const world = keyed().withEnrollRefusal(
      StudentErrors.TOO_MANY_ATTEMPTS.make({ lockedUntil: LOCKED_UNTIL }),
    );
    const screen = await open(world.kit());

    const outcome = await enterKey(screen, KEY);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STUDENT_TOO_MANY_ATTEMPTS', field: 'enrollmentKey' },
    });
    expect(JSON.stringify(screen.snapshot())).not.toContain(KEY);
  });
});

describe('запись на поток — идущий поток: заявка', () => {
  const running = { status: 'active', isEnrolling: false } as const;

  test('«Записаться» без слова: исход requested — переход на «Заявка отправлена» этого потока (мост на экран записи убран)', async () => {
    const kit = new EnrollWorld().withStream(streamOf(1, running)).kit();
    const screen = await open(kit);

    const outcome = await screen.act({ action: 'join', revision: 1, trace });

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(outcome).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
  });

  test('верное слово: исход requested — переход на streamEnrolled, слова в адресе и снимке нет; слово спрашивается так же, как в наборе', async () => {
    const kit = new EnrollWorld().withKeyedStream(1, KEY, running).kit();
    const screen = await open(kit);

    const outcome = await enterKey(screen, KEY);

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, enrollmentKey: KEY },
    ]);
    expect(outcome).toEqual(movedTo('streamEnrolled', { streamId: STREAM }));
    expect(JSON.stringify(outcome)).not.toContain(KEY);
    expect(JSON.stringify(screen.snapshot())).not.toContain(KEY);
  });
});

describe('запись на поток — слово не попадает в адрес и снимок', () => {
  test('неверное слово: исход и снимок экземпляра слова не содержат', async () => {
    const screen = await open(keyed().kit());

    const outcome = await enterKey(screen, WRONG);

    expect(outcome).toMatchObject({ kind: 'stayed' });
    expect(JSON.stringify(outcome)).not.toContain(WRONG);
    expect(JSON.stringify(screen.snapshot())).not.toContain(WRONG);
  });

  test('верное слово: исход и снимок экземпляра слова не содержат', async () => {
    const screen = await open(keyed().kit());

    const outcome = await enterKey(screen, KEY);

    expect(outcome).toMatchObject({ kind: 'moved' });
    expect(JSON.stringify(outcome)).not.toContain(KEY);
    expect(JSON.stringify(screen.snapshot())).not.toContain(KEY);
  });

  test('данные открытого экрана слова не содержат — в отличие от потока в мире, где оно хранится', async () => {
    const screen = await open(keyed().kit());

    expect(screen.view().status).toBe('ready');
    expect(JSON.stringify(screen.view())).not.toContain(KEY);
  });
});

describe('запись на поток — отказы домена не перехвачены (вид отказа беседы)', () => {
  const refusals: readonly [string, DomainError, string][] = [
    [
      'STUDENT_ENROLLMENT_CLOSED',
      StudentErrors.ENROLLMENT_CLOSED.make(),
      StudentErrors.ENROLLMENT_CLOSED.label,
    ],
    [
      'STUDENT_ALREADY_STUDYING',
      StudentErrors.ALREADY_STUDYING.make(),
      StudentErrors.ALREADY_STUDYING.label,
    ],
    [
      'STUDENT_PREREQUISITE_NOT_PASSED',
      StudentErrors.PREREQUISITE_NOT_PASSED.make({ moduleTitle: 'Основы' }),
      StudentErrors.PREREQUISITE_NOT_PASSED.label,
    ],
    [
      'STUDENT_NO_STEPS',
      StudentErrors.NO_STEPS.make(),
      StudentErrors.NO_STEPS.label,
    ],
    [
      'STREAM_NOT_FOUND',
      StreamErrors.NOT_FOUND.make({ streamId: STREAM }),
      StreamErrors.NOT_FOUND.label,
    ],
  ];

  test.each(refusals)(
    '%s — refused с текстом label, перехода и счётчика нет',
    async (code, error, label) => {
      const world = plain().withEnrollRefusal(error);
      const screen = await open(world.kit());

      const outcome = await screen.act({ action: 'join', revision: 1, trace });

      expect(outcome).toMatchObject({
        kind: 'refused',
        refusal: { code, caught: false },
      });
      if (outcome.kind !== 'refused') throw new Error(outcome.kind);
      expect(outcome.refusal.text).toContain(label);
    },
  );

  test('те же отказы на слове — тоже refused, а не неверное слово', async () => {
    const world = keyed().withEnrollRefusal(StudentErrors.NO_STEPS.make());
    const screen = await open(world.kit());

    const outcome = await enterKey(screen, KEY);

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STUDENT_NO_STEPS', caught: false },
    });
  });

  test('ментор открывает экран записи своего потока по ссылке: отказ домена виден на экране', async () => {
    const world = new EnrollWorld()
      .withStream(streamOf(1, { canManage: true }))
      .withEnrollRefusal(StudentErrors.MENTOR_CANNOT_ENROLL.make());
    const screen = await open(world.kit(), MENTOR);

    const outcome = await screen.act({ action: 'join', revision: 1, trace });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STUDENT_MENTOR_CANNOT_ENROLL', caught: false },
    });
    if (outcome.kind !== 'refused') throw new Error(outcome.kind);
    expect(outcome.refusal.text).toContain(
      StudentErrors.MENTOR_CANNOT_ENROLL.label,
    );
  });
});

describe('запись на поток — «К потоку»', () => {
  test('переход на карточку этого потока — для входа по ссылке, когда пути назад нет', async () => {
    const screen = await open(
      keyed()
        .withAttempts(1, { attemptsLeft: 0, lockedUntil: LOCKED_UNTIL })
        .kit(),
    );

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});
