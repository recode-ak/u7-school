import { describe, expect, test } from 'bun:test';
import { StreamErrors, StudentErrors } from '@u7-scl/domain/stream/contract';
import { ENROLL_ATTEMPTS_LIMIT, StreamEnrollScreenDef } from '@u7-scl/ui';
import type { DomainError } from 'dmg-core';
import { FieldDescription } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  movedTo,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код экрана записи на поток: данные — из `getStream` и `getActiveStudent`,
// правила записи экран не пересчитывает (D-72). Слово набирают сообщением
// (поле `enterKey`), без слова — `join`. Неверное слово — перехват: переход
// на тот же экран с `attempts + 1` (счётчик ведёт адрес, домен о нём не знает);
// прочие отказы домена — вид отказа беседы. Экран слово не чистит и не
// сравнивает: сравнение — правило домена (`student.rules.test.ts`). Слово
// не должно попасть ни в адрес перехода, ни в снимок экземпляра (П-1):
// снимок идёт в `data/conversations`.
// Тексты состояний («Осталось попыток») — в снимках вида,
// `open-school-bot.preview.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const KEY = 'secret123';
const WRONG = 'wrong-word-77';

/** Поток без слова: запись одной кнопкой. */
const plain = () => new StreamsWorld().withStream(streamOf(1));

/** Поток со словом `secret123`. */
const keyed = () => new StreamsWorld().withKeyedStream(1, KEY);

const open = (kit: RuntimeKit, attempts = 0, subject = VIEWER, id = STREAM) =>
  kit.runtime.open(
    StreamEnrollScreenDef.at({ streamId: id, attempts }),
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
  screen.act({ action: 'enterKey', input: { key }, revision: 1, trace });

describe('запись на поток — данные', () => {
  test('поток без слова, попыток не было — признаки из ответов чтений, счётчик из адреса', async () => {
    const kit = plain().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      requiresEnrollmentKey: false,
      isEnrolling: true,
      hasLiveEnrollment: false,
      enrolledHere: false,
      attempts: 0,
    });
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(callsOf(kit, 'getActiveStudent').map((call) => call.input)).toEqual([
      { userId: VIEWER },
    ]);
  });

  test.each([0, 1, 2, 3])(
    'поток со словом, неверных попыток %d — счётчик в данных равен адресу',
    async (attempts) => {
      const screen = await open(keyed().kit(), attempts);

      expect(screen.view().data).toStrictEqual({
        title: 'Поток 1',
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts,
      });
    },
  );

  test('набор закрыт — isEnrolling false из ответа потока', async () => {
    const world = new StreamsWorld().withStream(
      streamOf(1, { status: 'active', isEnrolling: false }),
    );

    const screen = await open(world.kit());

    expect(screen.view().data).toMatchObject({ isEnrolling: false });
  });

  test('живая запись в другом потоке — hasLiveEnrollment true', async () => {
    const world = plain()
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2));

    const screen = await open(world.kit());

    expect(screen.view().data).toMatchObject({ hasLiveEnrollment: true });
  });

  test('потока нет — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(plain().kit(), 0, VIEWER, streamId(9));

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

  test.each([1, 2])(
    'неверных попыток %d — слово ещё можно вводить',
    async (attempts) => {
      const screen = await open(keyed().kit(), attempts);

      expect(actionOf(screen, 'enterKey')?.availability).toEqual({
        kind: 'available',
      });
    },
  );

  test('попытки исчерпаны — слово отключено с причиной, «К потоку» доступна', async () => {
    const screen = await open(keyed().kit(), ENROLL_ATTEMPTS_LIMIT);

    const enter = actionOf(screen, 'enterKey')?.availability;
    expect(enter).toMatchObject({ kind: 'disabled' });
    expect(enter).toMatchObject({
      text: expect.stringContaining('Попытки исчерпаны'),
    });
    expect(actionOf(screen, 'toStream')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('набор закрыт — действие записи отключено текстом отказа домена (со словом и без)', async () => {
    const closed = { status: 'active', isEnrolling: false } as const;
    const withKey = new StreamsWorld().withKeyedStream(1, KEY, closed);
    const without = new StreamsWorld().withStream(streamOf(1, closed));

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
  });

  test('живая запись — действие записи отключено текстом отказа домена (со словом и без)', async () => {
    const live = (world: StreamsWorld) =>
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

  test('живая запись в этом потоке — своё состояние: запись скрыта (со словом и без), «К потоку» доступна', async () => {
    const keyScreen = await open(keyed().withActive(VIEWER, STREAM).kit());
    const joinScreen = await open(plain().withActive(VIEWER, STREAM).kit());

    for (const screen of [keyScreen, joinScreen]) {
      expect(screen.view().data).toMatchObject({
        hasLiveEnrollment: true,
        enrolledHere: true,
      });
      expect(actionNames(screen)).toEqual(['toStream']);
      expect(actionOf(screen, 'toStream')?.availability).toEqual({
        kind: 'available',
      });
    }
  });

  test('закрытый набор важнее живой записи — причина как у карточки', async () => {
    const world = plain()
      .withStream(streamOf(1, { status: 'active', isEnrolling: false }))
      .withStream(streamOf(2))
      .withActive(VIEWER, streamId(2));

    const screen = await open(world.kit());

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'disabled',
      text: StudentErrors.ENROLLMENT_CLOSED.label,
    });
  });

  test('ментор потока: экран не прячет запись (отказ даёт домен) — «Записаться» доступна', async () => {
    const world = new StreamsWorld().withStream(
      streamOf(1, { canManage: true }),
    );

    const screen = await open(world.kit(), 0, MENTOR);

    expect(actionOf(screen, 'join')?.availability).toEqual({
      kind: 'available',
    });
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
  test('поле `key` действия ввода слова — секрет формы (F.secret), а не обычное поле', async () => {
    const screen = await open(keyed().kit());

    const field = actionOf(screen, 'enterKey')?.fields?.find(
      (item) => item.name === 'key',
    );

    expect(field).toBeDefined();
    expect(field && FieldDescription.secret(field)).toBe(true);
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

  test.each([0, 1, 2])(
    'неверное слово при %d неудачах — тот же экран с attempts + 1 (исход moved)',
    async (attempts) => {
      const kit = keyed().kit();
      const screen = await open(kit, attempts);

      const outcome = await enterKey(screen, WRONG);

      expect(outcome).toEqual(
        movedTo('streamEnroll', { streamId: STREAM, attempts: attempts + 1 }),
      );
    },
  );

  test('слово уходит в вызов как введено: пробелы и регистр экран не трогает', async () => {
    const kit = keyed().kit();
    const screen = await open(kit);

    await enterKey(screen, ' Secret ');

    expect(callsOf(kit, 'enrollStudent').map((call) => call.input)).toEqual([
      { streamId: STREAM, enrollmentKey: ' Secret ' },
    ]);
  });

  test('три неудачи подряд — счётчик доходит до предела, потом верное слово не вводится', async () => {
    const world = keyed();
    const kit = world.kit();
    let attempts = 0;
    for (let i = 0; i < ENROLL_ATTEMPTS_LIMIT; i += 1) {
      const outcome = await enterKey(await open(kit, attempts), WRONG);
      attempts += 1;
      expect(outcome).toEqual(
        movedTo('streamEnroll', { streamId: STREAM, attempts }),
      );
    }

    const exhausted = await open(kit, attempts);
    const blocked = await enterKey(exhausted, KEY);

    expect(attempts).toBe(ENROLL_ATTEMPTS_LIMIT);
    expect(blocked).toMatchObject({ kind: 'unavailable', reason: 'disabled' });
    expect(callsOf(kit, 'enrollStudent')).toHaveLength(ENROLL_ATTEMPTS_LIMIT);
  });
});

describe('запись на поток — слово не попадает в адрес и снимок (П-1)', () => {
  test('неверное слово: исход и снимок экземпляра слова не содержат', async () => {
    const screen = await open(keyed().kit());

    const outcome = await enterKey(screen, WRONG);

    expect(outcome).toMatchObject({ kind: 'moved' });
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
    const world = new StreamsWorld()
      .withStream(streamOf(1, { canManage: true }))
      .withEnrollRefusal(StudentErrors.MENTOR_CANNOT_ENROLL.make());
    const screen = await open(world.kit(), 0, MENTOR);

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
    const screen = await open(keyed().kit(), ENROLL_ATTEMPTS_LIMIT);

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});

describe('запись на поток — границы доверия адреса', () => {
  // Счётчик приходит из адреса (ссылка `/link`, снимок беседы): лимит держит
  // только схема параметров, код его не перепроверяет.
  test.each([-1, 1.5, ENROLL_ATTEMPTS_LIMIT + 1])(
    'счётчик %d в адресе — не по схеме: экран не открывается, чтений нет',
    async (attempts) => {
      const kit = keyed().kit();

      await expect(
        (async () =>
          kit.runtime.open(
            StreamEnrollScreenDef.at({ streamId: STREAM, attempts }),
            RuntimeKit.options(subjectContext(VIEWER)),
          ))(),
      ).rejects.toThrow('параметры адреса не по схеме');
      expect(kit.ucs.calls).toEqual([]);
    },
  );
});
