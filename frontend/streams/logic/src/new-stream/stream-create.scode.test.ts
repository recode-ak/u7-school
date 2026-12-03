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

// Экран формы мастера «Новый поток» (Ф2): три поля — название (по
// умолчанию «<название модуля> <номер>», номер отвечает `getNextStreamNumber`,
// Ф7а), день старта, кодовое слово; остальные шесть полей потока `command`
// берёт из данных модуля без вопроса. День уходит в UC как `startDay` (экран
// зон не знает). Успех — карточка нового потока.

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

  test('следующий номер потока — в данных; getNextStreamNumber зван один раз с пустым входом', async () => {
    const kit = kitWith();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ nextNumber: NEXT_NUMBER });
    expect(
      callsOf(kit, 'getNextStreamNumber').map((call) => call.input),
    ).toEqual([{}]);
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

  test('«Создать поток»: три поля по порядку, название по умолчанию — название модуля и номер, не правка', async () => {
    const screen = await open(kitWith());

    const action = actionOf(screen, 'create');

    expect(action?.fields?.map((f) => f.name)).toEqual([
      'title',
      'startDate',
      'enrollmentKey',
    ]);
    expect(action?.fields?.[0]).toMatchObject({
      initial: `${MODULE_TITLE} ${NEXT_NUMBER}`,
    });
    expect(action).not.toHaveProperty('editing');
  });
});

describe('форма потока — «Создать поток»: вызов createStream', () => {
  test('все шесть полей модуля из данных, название, день и слово из формы; день — как startDay', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    await create(screen, {
      title: 'Поток — зима',
      startDate: '2099-01-01',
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
        startDay: '2099-01-01',
        enrollmentKey: 'зимний-набор',
      },
    ]);
  });

  test('модуль без необязательных полей, слова нет: во входе только обязательное, без пустых ключей', async () => {
    const kit = kitWith(bareModule());
    const screen = await open(kit);

    await create(screen, { title: 'Поток', startDate: '2099-01-01' });

    const [call] = callsOf(kit, 'createStream');
    expect(call?.input).toStrictEqual({
      title: 'Поток',
      description: 'Описание модуля',
      moduleId: MODULE,
      startDay: '2099-01-01',
    });
  });

  test('экран не переводит день в момент: startDate во входе нет, startDay — строка поля', async () => {
    const kit = kitWith();
    const screen = await open(kit);

    await create(screen, { title: 'Поток', startDate: '2099-01-01' });

    const input = callsOf(kit, 'createStream')[0]?.input as object;
    expect('startDate' in input).toBe(false);
    expect((input as { startDay: unknown }).startDay).toBe('2099-01-01');
  });

  test('успех — переход на карточку созданного потока', async () => {
    const screen = await open(kitWith());

    const outcome = await create(screen, {
      title: 'Поток',
      startDate: '2099-01-01',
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
      startDate: '2000-01-01',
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
      startDate: '2099-01-01',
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
      startDate: '2099-01-01',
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

  test('«Мои потоки» — выход myStreams', async () => {
    const screen = await open(kitWith());

    const outcome = await screen.act({
      action: 'myStreams',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'myStreams' });
  });
});
