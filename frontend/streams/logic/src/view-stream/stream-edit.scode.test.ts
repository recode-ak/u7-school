import { describe, expect, test } from 'bun:test';
import {
  EditStreamUcDef,
  GetStreamEnrollmentKeyUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { StreamEditScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  movedTo,
  refuse,
  START,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
} from '../streams-world.test-kit';

// Код правки потока (D-72, D-57): поля, права и версия — из ответа `getStream`,
// слово — отдельный query у того, кто вправе править. Две формы: «✏️ Описание»
// и «✏️ Набор» (только до старта, после — отключена с причиной). Версия потока
// едет в UC; успех — карточка потока, отказ статуса — экран перечитывается.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const KEY = 'зимний-набор';

const editable = (extra: Parameters<typeof streamOf>[1] = {}) =>
  new StreamsWorld().withStream(
    streamOf(1, {
      canEditDescription: true,
      canEditEnrollment: true,
      ...extra,
    }),
  );

/** Ответ query слова: слово из мира (право читать слово тест не пересчитывает). */
const withKeyQuery = (world: StreamsWorld) => {
  const kit = world.kit();
  kit.ucs.answer(GetStreamEnrollmentKeyUcDef, (call) => {
    const key = world.keys.get((call.input as { streamId: string }).streamId);
    return ok(key === undefined ? {} : { enrollmentKey: key });
  });
  return kit;
};

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    StreamEditScreenDef.at({ streamId: STREAM }),
    RuntimeKit.options(subjectContext(MENTOR)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Поток с заполненными текстами, местом, словом и версией 4. */
const full = () => {
  const texts = {
    canEditDescription: true,
    canEditEnrollment: true,
    goal: 'Цель потока',
    result: 'Результат потока',
    rules: 'Правила потока',
    targetAudience: 'Аудитория потока',
    additional: 'Дополнительно',
    venue: 'ул. Щукина, 5',
    version: 4,
  } as const;
  return withKeyQuery(editable(texts).withKeyedStream(1, KEY, texts));
};

describe('правка потока — доступность форм', () => {
  const LOCKED = StreamErrors.ENROLLMENT_FIELDS_LOCKED.label;

  test('набор, право есть: обе формы доступны, «⬅️ К потоку» на месте', async () => {
    const screen = await open(withKeyQuery(editable()));

    expect(actionNames(screen)).toEqual([
      'editDescription',
      'editEnrollment',
      'toCard',
    ]);
    expect(actionOf(screen, 'editEnrollment')?.availability).toEqual({
      kind: 'available',
    });
  });

  test.each(['active', 'completed'] as const)(
    'статус %s: «Описание» доступно, «Набор» отключена с причиной ENROLLMENT_FIELDS_LOCKED',
    async (status) => {
      const screen = await open(
        withKeyQuery(
          editable({ status, isEnrolling: false, canEditEnrollment: false }),
        ),
      );

      expect(actionOf(screen, 'editDescription')?.availability).toEqual({
        kind: 'available',
      });
      expect(actionOf(screen, 'editEnrollment')?.availability).toEqual({
        kind: 'disabled',
        text: LOCKED,
      });
    },
  );

  test('права правки нет (архив, чужой поток): форм нет, только «⬅️ К потоку»', async () => {
    const kit = withKeyQuery(
      editable({ canEditDescription: false, canEditEnrollment: false }),
    );
    const screen = await open(kit);

    expect(actionNames(screen)).toEqual(['toCard']);
    expect(callsOf(kit, 'getStreamEnrollmentKey')).toEqual([]);
  });

  test('подписи и подсказки форм: тексты дословно', async () => {
    const screen = await open(withKeyQuery(editable()));

    expect(StreamEditScreenDef.actions.editDescription.label).toBe(
      '✏️ Описание',
    );
    expect(actionOf(screen, 'editDescription')?.hint).toBe(
      'Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»',
    );
    expect(StreamEditScreenDef.actions.editEnrollment.label).toBe('✏️ Набор');
    expect(actionOf(screen, 'editEnrollment')?.hint).toBe(
      'Старт и кодовое слово — до старта потока',
    );
  });
});

describe('правка потока — формы: поля, версия, вызов UC', () => {
  test('«Описание»: восемь полей, начальные значения из данных, режим правки с версией', async () => {
    const screen = await open(full());

    const action = actionOf(screen, 'editDescription');

    expect(action?.editing).toEqual({ version: 4 });
    expect(action?.fields).toMatchObject([
      {
        name: 'title',
        label: 'Название потока',
        kind: 'string',
        optional: true,
        hint: 'Так поток увидят студенты в каталоге',
        example: 'Fullstack JavaScript — зима',
        limits: { minLength: 1 },
        initial: 'Поток 1',
      },
      {
        name: 'venue',
        label: 'Место',
        kind: 'string',
        optional: true,
        nullable: true,
        hint: 'Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока. Пусто — убрать место',
        example: 'ул. Щукина, 5',
        limits: { minLength: 1 },
        initial: 'ул. Щукина, 5',
      },
      {
        name: 'description',
        label: 'Описание',
        kind: 'string',
        optional: true,
        hint: 'О чём поток и что в нём происходит',
        limits: { minLength: 1 },
        long: true,
        initial: 'Описание потока 1',
      },
      ...(
        [
          ['goal', 'Цель', 'Чего достигнет студент', 'Цель потока'],
          [
            'result',
            'Результат',
            'Что студент получит на выходе',
            'Результат потока',
          ],
          ['rules', 'Правила', 'Как проходит обучение', 'Правила потока'],
          ['targetAudience', 'Аудитория', 'Для кого поток', 'Аудитория потока'],
          [
            'additional',
            'Дополнительно',
            'Всё, что не вошло выше',
            'Дополнительно',
          ],
        ] as const
      ).map(([name, label, hint, initial]) => ({
        name,
        label,
        kind: 'string',
        optional: true,
        nullable: true,
        hint,
        long: true,
        initial,
      })),
    ]);
  });

  test('«Набор»: поля старта и слова, начальные — момент старта строкой ISO и слово, режим правки с версией', async () => {
    const screen = await open(full());

    const action = actionOf(screen, 'editEnrollment');

    expect(action?.editing).toEqual({ version: 4 });
    expect(action?.fields).toMatchObject([
      {
        name: 'startDate',
        label: 'Дата и время старта',
        kind: 'date',
        optional: true,
        hint: 'Когда первое занятие — по времени школы',
        example: '05.12.2026 19:00',
        format: 'timestamp',
        initial: new Date(START).toISOString(),
      },
      {
        name: 'enrollmentKey',
        label: 'Кодовое слово',
        kind: 'string',
        optional: true,
        nullable: true,
        hint: 'Слово увидят менторы и организаторы школы на карточке потока. Пусто — убрать слово: запись станет свободной',
        limits: { minLength: 1 },
        initial: KEY,
      },
    ]);
  });

  test('«Набор» у потока без слова: начального слова нет', async () => {
    const screen = await open(withKeyQuery(editable()));

    const field = actionOf(screen, 'editEnrollment')?.fields?.find(
      (f) => f.name === 'enrollmentKey',
    );

    expect(field).toBeDefined();
    expect(field).not.toHaveProperty('initial');
  });

  test('«Описание»: UC editStream получает поток, введённое и версию экрана; переход — карточка потока', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'editDescription',
      input: { title: 'Новое название', goal: null },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
    expect(callsOf(kit, 'editStream').map((c) => c.input)).toEqual([
      {
        streamId: STREAM,
        title: 'Новое название',
        goal: null,
        expectedVersion: 4,
      },
    ]);
  });

  test('«Набор»: старт из поля уходит числом, слово — как есть, версия экрана; переход — карточка', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'editEnrollment',
      input: {
        startDate: '2099-01-01T14:00:00.000Z',
        enrollmentKey: 'новое-слово',
      },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
    const [call] = callsOf(kit, 'editStream');
    expect(call?.input).toStrictEqual({
      streamId: STREAM,
      startDate: Date.UTC(2099, 0, 1, 14),
      enrollmentKey: 'новое-слово',
      expectedVersion: 4,
    });
  });

  test('«Набор»: слово null — очистка доходит до UC', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, ok({ changed: true }));
    const screen = await open(kit);

    await screen.act({
      action: 'editEnrollment',
      input: { startDate: new Date(START).toISOString(), enrollmentKey: null },
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'editStream')[0]?.input).toMatchObject({
      enrollmentKey: null,
    });
  });

  test('«Набор»: STREAM_START_IN_PAST ложится на поле startDate, перехода нет', async () => {
    const kit = full();
    kit.ucs.answer(EditStreamUcDef, refuse(StreamErrors.START_IN_PAST.make()));
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'editEnrollment',
      input: { startDate: '2000-01-01T14:00:00.000Z', enrollmentKey: KEY },
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STREAM_START_IN_PAST', field: 'startDate' },
    });
  });

  test.each([
    ['ENROLLMENT_FIELDS_LOCKED', StreamErrors.ENROLLMENT_FIELDS_LOCKED.make()],
    ['ARCHIVED_READONLY', StreamErrors.ARCHIVED_READONLY.make()],
  ])(
    'отказ статуса %s (поток ушёл вперёд) перехвачен: экран правки перечитан',
    async (_, error) => {
      const kit = full();
      kit.ucs.answer(EditStreamUcDef, refuse(error));
      const screen = await open(kit);

      const outcome = await screen.act({
        action: 'editEnrollment',
        input: { startDate: '2099-01-01T14:00:00.000Z', enrollmentKey: KEY },
        revision: 1,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    },
  );

  test('«⬅️ К потоку» — карточка этого потока, UC не вызывается', async () => {
    const kit = withKeyQuery(editable());
    const screen = await open(kit);

    const outcome = await screen.act({ action: 'toCard', revision: 1, trace });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
    expect(callsOf(kit, 'editStream')).toEqual([]);
  });
});
