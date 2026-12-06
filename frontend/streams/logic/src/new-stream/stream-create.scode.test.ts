import { describe, expect, test } from 'bun:test';
import {
  GetModuleUcDef,
  ModuleErrors,
  type ModuleView,
} from '@u7-scl/domain/course/contract';
import {
  CreateStreamUcDef,
  GetNextStreamNumberUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { StreamCreateScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  MODULE,
  MODULE_TITLE,
  movedTo,
  refuse,
  StreamsWorld,
  streamId,
  subjectContext,
} from '../streams-world.test-kit';

// Экран формы мастера «Новый поток»: четыре поля — название (по
// умолчанию «<название модуля> - <номер>», номер отвечает `getNextStreamNumber`),
// дата и время старта, место, кодовое слово; остальные шесть полей потока
// `command` берёт из данных модуля без вопроса. Старт — значение поля (момент
// UTC строкой ISO; по зоне места его разбирает форма канала) — уходит в UC
// числом. Успех — карточка нового потока.

/** Старт примеров: значение поля и тот же момент числом. */
const START_ISO = '2099-01-01T14:00:00.000Z';
const START = Date.UTC(2099, 0, 1, 14);

const trace = requestTrace('r-act');
const CREATED = streamId(7);
/** Номер, который школа выдаст следующему потоку (ответ `getNextStreamNumber`). */
const NEXT_NUMBER = 10;

const T0 = Date.UTC(2026, 7, 26, 10);

/** Модуль со всеми шестью переносимыми полями. */
const fullModule = (): ModuleView => ({
  uuid: MODULE,
  title: MODULE_TITLE,
  description: 'Описание модуля',
  authorId: MENTOR,
  status: 'published',
  goal: 'Цель модуля',
  result: 'Результат модуля',
  rules: 'Правила модуля',
  targetAudience: 'Аудитория модуля',
  additional: 'Дополнительно модуля',
  projects: [],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

/** Модуль только с обязательными полями: необязательные в поток не попадают. */
const bareModule = (): ModuleView => ({
  uuid: MODULE,
  title: MODULE_TITLE,
  description: 'Описание модуля',
  authorId: MENTOR,
  status: 'published',
  projects: [],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

const kitWith = (module: ModuleView = fullModule()) => {
  const kit = new StreamsWorld().kit();
  kit.ucs.answer(GetModuleUcDef, ok(module));
  kit.ucs.answer(GetNextStreamNumberUcDef, ok({ number: NEXT_NUMBER }));
  kit.ucs.answer(CreateStreamUcDef, ok({ streamId: CREATED }));
  return kit;
};

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    StreamCreateScreenDef.at({ moduleId: MODULE }),
    RuntimeKit.options(subjectContext(MENTOR)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const create = (screen: Opened, input: Record<string, unknown>) =>
  screen.act({ action: 'create', input, revision: 1, trace });

describe('форма потока — данные и поля', () => {
  test('название модуля — в данных (для подписи экрана), модуль читается по moduleId', async () => {
    const kit = kitWith();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ moduleTitle: MODULE_TITLE });
    expect(callsOf(kit, 'getModule').map((call) => call.input)).toEqual([
      { moduleId: MODULE },
    ]);
  });

  test('модуль не найден — экран закрыт отказом с кодом модуля', async () => {
    const kit = kitWith();
    kit.ucs.answer(
      GetModuleUcDef,
      refuse(ModuleErrors.NOT_FOUND.make({ moduleId: MODULE })),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'MODULE_NOT_FOUND' },
    });
  });

  test('ошибка getNextStreamNumber — экран закрыт отказом, как у модуля, без запасного умолчания', async () => {
    const kit = kitWith();
    kit.ucs.answer(
      GetNextStreamNumberUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });

  test('действия: «Создать поток», «Другой модуль», «Мои потоки»', async () => {
    const screen = await open(kitWith());

    expect(actionNames(screen)).toEqual(['create', 'otherModule', 'myStreams']);
    const { actions } = StreamCreateScreenDef;
    expect(actions.create.label).toBe('📝 Создать поток');
    expect(actions.otherModule.label).toBe('⬅️ Другой модуль');
    expect(actions.myStreams.label).toBe('📋 Мои потоки');
  });

  test('«Создать поток»: четыре поля по порядку с подписями, подсказками и примерами, название по умолчанию — «модуль - номер», не правка; getNextStreamNumber зван с пустым входом', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    const action = actionOf(screen, 'create');

    expect(action?.fields).toMatchObject([
      {
        name: 'title',
        label: 'Название потока',
        kind: 'string',
        optional: false,
        hint: 'Так поток увидят студенты в каталоге',
        example: 'Fullstack JavaScript — зима',
        limits: { minLength: 1 },
        initial: `${MODULE_TITLE} - ${NEXT_NUMBER}`,
      },
      {
        name: 'startDate',
        label: 'Дата и время старта',
        kind: 'date',
        optional: false,
        hint: 'Когда первое занятие — по времени школы',
        example: '05.12.2026 19:00',
        format: 'timestamp',
      },
      {
        name: 'venue',
        label: 'Место',
        kind: 'string',
        optional: true,
        hint: 'Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока',
        example: 'ул. Щукина, 5',
        limits: { minLength: 1 },
      },
      {
        name: 'enrollmentKey',
        label: 'Кодовое слово',
        kind: 'string',
        optional: true,
        hint: 'Слово увидят менторы и организаторы школы на карточке потока. Пусто — запись без слова',
        limits: { minLength: 1 },
      },
    ]);
    // Слово: не секрет формы создания и без примера (UI-26).
    expect(action?.fields?.[3]).not.toHaveProperty('secret');
    expect(action?.fields?.[3]).not.toHaveProperty('example');
    expect(action).not.toHaveProperty('editing');
    expect(
      callsOf(kit, 'getNextStreamNumber').map((call) => call.input),
    ).toEqual([{}]);
  });
});

describe('форма потока — «Создать поток»: вызов createStream', () => {
  test('все шесть полей модуля из данных, название, старт, место и слово из формы; старт — числом', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    await create(screen, {
      title: 'Поток — зима',
      startDate: START_ISO,
      venue: 'ул. Щукина, 5',
      enrollmentKey: 'зимний-набор',
    });

    expect(
      callsOf(kit, 'createStream').map((call) => call.input),
    ).toStrictEqual([
      {
        title: 'Поток — зима',
        description: 'Описание модуля',
        goal: 'Цель модуля',
        result: 'Результат модуля',
        rules: 'Правила модуля',
        targetAudience: 'Аудитория модуля',
        additional: 'Дополнительно модуля',
        moduleId: MODULE,
        startDate: START,
        venue: 'ул. Щукина, 5',
        enrollmentKey: 'зимний-набор',
      },
    ]);
  });

  test('модуль без необязательных полей, места и слова нет: во входе только обязательное, без пустых ключей', async () => {
    const kit = kitWith(bareModule());
    const screen = await open(kit);

    await create(screen, { title: 'Поток', startDate: START_ISO });

    const [call] = callsOf(kit, 'createStream');
    expect(call?.input).toStrictEqual({
      title: 'Поток',
      description: 'Описание модуля',
      moduleId: MODULE,
      startDate: START,
    });
  });

  test('успех — переход на карточку созданного потока', async () => {
    const screen = await open(kitWith());

    const outcome = await create(screen, {
      title: 'Поток',
      startDate: START_ISO,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: CREATED }));
  });
});

describe('форма потока — отказы', () => {
  test('STREAM_START_IN_PAST ложится на поле startDate, остальное цело, перехода нет', async () => {
    const kit = kitWith();
    kit.ucs.answer(
      CreateStreamUcDef,
      refuse(StreamErrors.START_IN_PAST.make()),
    );
    const screen = await open(kit);

    const outcome = await create(screen, {
      title: 'Поток',
      startDate: '2000-01-01T14:00:00.000Z',
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'STREAM_START_IN_PAST', field: 'startDate' },
    });
  });

  test('пустое название — замечание схемы у поля title, UC не зван', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    const outcome = await create(screen, {
      title: '',
      startDate: START_ISO,
    });

    expect(outcome).toMatchObject({
      kind: 'rejected',
      issues: [{ field: 'title', text: 'Название не может быть пустым' }],
    });
    expect(callsOf(kit, 'createStream')).toEqual([]);
  });

  test('день не по схеме — замечание у поля startDate, UC не зван', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    const outcome = await create(screen, {
      title: 'Поток',
      startDate: 'завтра',
    });

    expect(outcome).toMatchObject({
      kind: 'rejected',
      issues: [{ field: 'startDate' }],
    });
    expect(callsOf(kit, 'createStream')).toEqual([]);
  });

  test('модуль снят с публикации между шагами: MODULE_NOT_FOUND — отказ формы без поля, перехода нет', async () => {
    const kit = kitWith();
    kit.ucs.answer(
      CreateStreamUcDef,
      refuse(ModuleErrors.NOT_FOUND.make({ moduleId: MODULE })),
    );
    const screen = await open(kit);

    const outcome = await create(screen, {
      title: 'Поток',
      startDate: START_ISO,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'MODULE_NOT_FOUND' },
    });
    expect(outcome).not.toHaveProperty('refusal.field');
  });
});

describe('форма потока — переходы', () => {
  test('«Другой модуль» — назад на выбор модуля', async () => {
    const screen = await open(kitWith());

    const outcome = await screen.act({
      action: 'otherModule',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamModulePick', {}));
  });

  test('«Мои потоки» — переход на экран «Мои потоки» ментора', async () => {
    const screen = await open(kitWith());

    const outcome = await screen.act({
      action: 'myStreams',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('mentorStreams', {}));
  });
});
