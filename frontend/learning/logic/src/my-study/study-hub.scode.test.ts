import { describe, expect, test } from 'bun:test';
import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import { StudyHubScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  LearningWorld,
  lessonId,
  movedTo,
  type OwnSeed,
  ownRecordId,
  projectId,
  refuse,
  stepId,
  streamId,
  subjectContext,
  treeAtStep,
  VIEWER,
} from '../learning-world.test-kit';
import { StudyRecordMarks } from './study-record-marks';

// Код хаба учёбы: запись выбирает правило по порядку — `all` → список;
// `streamId` из записей → она; есть живая → она; запись одна → она; несколько
// без живой → список; записей нет → «не записан». Записи — ответ
// `listOwnStudents` как есть: порядок и состав — правило домена, экран их не
// сортирует и не фильтрует, кроме одной строки на поток (первая встреченная —
// самая новая). Состояние — от домена: `left`, `studying`/`programDone`
// (живая; полный `module`), три исхода; `streamEnded` — отдельный признак
// «поток закрыт». Прогресс читается один раз — у выбранной записи. Тесты
// `пример <имя>:` сверяют загрузку с самим `examples.<имя>.data`,
// тест полноты — состав примеров с таблицей `LOADS`.
//
// Мир примеров (названия потоков — `TITLE`, дерево — `treeAtStep`):
//  studying    — запись потока 1 учится (шаг 4 текущий, 3/5), запись потока 2 ушла;
//  starting    — одна запись потока 1, шаг 1 текущий, 0/5;
//  programDone — одна запись потока 1 учится, дерево пройдено (5/5);
//  advanced    — одна запись потока 1, исход «пройден», поток идёт;
//  notAdvanced — `streamId` потока 2 при живой записи потока 1 (исход, 4/5);
//  unfinished  — `streamId` потока 2 при живой записи потока 1 (исход, 2/5);
//  streamEnded — одна запись потока 1, исход «пройден», поток завершён;
//  left        — `streamId` потока 2: запись ушла (1/5); запись потока 1 — исход;
//  all         — четыре записи в порядке ответа: учится, пройден, не пройден, ушёл;
//  empty       — записей нет.

const trace = requestTrace('r-act');

const S1 = streamId(1);
const S2 = streamId(2);
const S3 = streamId(3);

const TITLE: Readonly<Record<number, string>> = {
  1: 'Fullstack JavaScript — осень',
  2: 'Основы JavaScript — лето',
  3: 'React и SPA — весна',
  4: 'Node.js — зима',
};

/** Текущий шаг дерева `treeAtStep(n)` проекта 1 урока 1 (шаг 1). */
const STEP_1 = {
  projectId: projectId(1),
  lessonId: lessonId(1),
  stepId: stepId(1),
};

/** Текущий шаг дерева `treeAtStep(4)`: урок 2 проекта 1. */
const STEP_4 = {
  projectId: projectId(1),
  lessonId: lessonId(2),
  stepId: stepId(4),
};

type Params = { streamId?: string; all?: boolean };

/** Своя запись потока `n` с названием из `TITLE`; поле `stream` поверх названия. */
const own = (seed: OwnSeed): OwnSeed => ({
  ...seed,
  ...(seed.stream === null
    ? {}
    : {
        stream: { title: TITLE[seed.n] ?? `Поток ${seed.n}`, ...seed.stream },
      }),
});

const worldOf = (...seeds: OwnSeed[]): LearningWorld => {
  const world = new LearningWorld();
  for (const seed of seeds) world.withOwn(own(seed));
  return world;
};

const open = (kit: RuntimeKit, params: Params = {}) =>
  kit.runtime.open(
    StudyHubScreenDef.at(params),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('хаб учёбы — примеры и загрузка', () => {
  type Load = {
    readonly name: string;
    readonly what: string;
    readonly params: Params;
    readonly state?: string;
    readonly world: () => LearningWorld;
  };

  /** По одной строке на пример: мир ветки правила и параметры, которые пример обязан нести. */
  const LOADS: readonly Load[] = [
    {
      name: 'studying',
      what: 'учится, потоков несколько — живая сразу, «Продолжить» ведёт на текущий шаг',
      params: {},
      state: 'studying',
      world: () =>
        worldOf(
          { n: 1, tree: treeAtStep(4) },
          { n: 2, status: 'abandoned', tree: treeAtStep(2) },
        ),
    },
    {
      name: 'starting',
      what: 'только зачислен, ничего не пройдено — одна запись сразу, «Начать»',
      params: {},
      state: 'studying',
      world: () => worldOf({ n: 1, tree: treeAtStep(1) }),
    },
    {
      name: 'programDone',
      what: 'программа пройдена, итога нет — без «Продолжить»',
      params: {},
      state: 'programDone',
      world: () => worldOf({ n: 1, tree: FINISHED_TREE }),
    },
    {
      name: 'advanced',
      what: 'итог «пройден», поток идёт — одна закрытая запись сразу',
      params: {},
      state: 'advanced',
      world: () => worldOf({ n: 1, status: 'advanced', tree: FINISHED_TREE }),
    },
    {
      name: 'notAdvanced',
      what: '«пройден, но не освоен» — запись выбрана адресом среди нескольких',
      params: { streamId: S2 },
      state: 'notAdvanced',
      world: () =>
        worldOf(
          { n: 1, tree: treeAtStep(2) },
          { n: 2, status: 'not_advanced', tree: treeAtStep(5) },
        ),
    },
    {
      name: 'unfinished',
      what: '«не пройден» — запись выбрана адресом среди нескольких',
      params: { streamId: S2 },
      state: 'unfinished',
      world: () =>
        worldOf(
          { n: 1, tree: treeAtStep(2) },
          { n: 2, status: 'unfinished', tree: treeAtStep(3) },
        ),
    },
    {
      name: 'streamEnded',
      what: 'итог есть, поток завершён — признак «поток завершён»',
      params: {},
      state: 'advanced',
      world: () =>
        worldOf({
          n: 1,
          status: 'advanced',
          tree: FINISHED_TREE,
          stream: { status: 'completed' },
        }),
    },
    {
      name: 'left',
      what: 'ушёл — запись открыта адресом из списка',
      params: { streamId: S2 },
      state: 'left',
      world: () =>
        worldOf(
          { n: 1, status: 'advanced', tree: FINISHED_TREE },
          { n: 2, status: 'abandoned', tree: treeAtStep(2) },
        ),
    },
    {
      name: 'all',
      what: 'вся учёба — четыре строки в порядке ответа: учится, пройден, не пройден, ушёл',
      params: { all: true },
      world: () =>
        worldOf(
          { n: 1, tree: treeAtStep(2) },
          { n: 2, status: 'advanced', tree: FINISHED_TREE },
          { n: 3, status: 'unfinished', tree: treeAtStep(3) },
          { n: 4, status: 'abandoned', tree: treeAtStep(2) },
        ),
    },
    {
      name: 'empty',
      what: 'записей нет — ни записи, ни списка',
      params: {},
      world: () => new LearningWorld(),
    },
  ];

  /** Примеры экрана по имени: данные и параметры берём из самих примеров. */
  const examples: Record<string, { params: unknown; data: unknown }> =
    StudyHubScreenDef.examples;

  for (const load of LOADS) {
    test(`пример ${load.name}: ${load.what}`, async () => {
      const example = examples[load.name];
      expect(example).toBeDefined();
      expect(example?.params).toEqual(load.params);

      const screen = await open(load.world().kit(), load.params);

      expect(screen.view().data).toStrictEqual(example?.data);
      if (load.state !== undefined) {
        expect(screen.view().data).toMatchObject({
          record: { state: load.state },
        });
      }
    });
  }

  describe('полнота примеров', () => {
    test('каждому примеру экрана соответствует тест загрузки и наоборот', () => {
      expect(Object.keys(examples).sort()).toEqual(
        LOADS.map((load) => load.name).sort(),
      );
    });
  });
});

describe('хаб учёбы — правило выбора записи', () => {
  test('записей несколько, живой нет, адрес пуст: список (данные как у примера all)', async () => {
    const kit = worldOf(
      { n: 1, status: 'advanced', tree: FINISHED_TREE },
      { n: 2, status: 'unfinished', tree: treeAtStep(3) },
    ).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      records: [
        { streamId: S1, state: 'advanced' },
        { streamId: S2, state: 'unfinished' },
      ],
      hasMany: true,
    });
    expect(screen.view().data).not.toHaveProperty('record');
  });

  test('живая запись выбирается и тогда, когда ответ отдал её не первой', async () => {
    const kit = worldOf(
      { n: 1, status: 'advanced', tree: FINISHED_TREE },
      { n: 2, tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { streamId: S2, state: 'studying' },
      hasMany: true,
    });
    expect(screen.view().data).not.toHaveProperty('records');
  });

  test('зачисленная, но не начавшая запись — тоже живая: открывается сразу', async () => {
    const kit = worldOf(
      { n: 1, status: 'advanced', tree: FINISHED_TREE },
      { n: 2, status: 'enrolled', tree: treeAtStep(1) },
    ).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { streamId: S2, state: 'studying' },
    });
  });

  test('all: true при живой записи — список, а не запись', async () => {
    const kit = worldOf(
      { n: 1, tree: treeAtStep(2) },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit, { all: true });

    expect(screen.view().data).toMatchObject({
      records: [{ streamId: S1 }, { streamId: S2 }],
    });
    expect(screen.view().data).not.toHaveProperty('record');
  });

  test('all и streamId вместе: список, адрес записи не нужен', async () => {
    const kit = worldOf(
      { n: 1, tree: treeAtStep(2) },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit, { all: true, streamId: S2 });

    expect(screen.view().data).toMatchObject({
      records: [{ streamId: S1 }, { streamId: S2 }],
    });
    expect(screen.view().data).not.toHaveProperty('record');
  });

  test('all: true и одна запись — список из одной строки, не запись', async () => {
    const kit = worldOf({
      n: 1,
      status: 'advanced',
      tree: FINISHED_TREE,
    }).kit();

    const screen = await open(kit, { all: true });

    expect(screen.view().data).toMatchObject({
      records: [{ streamId: S1, state: 'advanced' }],
      hasMany: false,
    });
    expect(screen.view().data).not.toHaveProperty('record');
  });

  test('all: true, записей нет — «записей нет», а не пустой список', async () => {
    const screen = await open(new LearningWorld().kit(), { all: true });

    expect(screen.view().data).toStrictEqual({ hasMany: false });
  });

  test('streamId из записей выбирает её и при живой записи в другом потоке', async () => {
    const kit = worldOf(
      { n: 1, tree: treeAtStep(2) },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit, { streamId: S2 });

    expect(screen.view().data).toMatchObject({
      record: { streamId: S2, state: 'left' },
    });
  });

  test('streamId не из записей человека (чужой, старый): как без адреса — живая запись; отказа нет', async () => {
    const kit = worldOf({ n: 1, tree: treeAtStep(2) }).kit();

    const screen = await open(kit, { streamId: streamId(9) });

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({
      record: { streamId: S1, state: 'studying' },
    });
  });

  test('streamId не из записей человека, живой нет и записей несколько: как без адреса — список', async () => {
    const kit = worldOf(
      { n: 1, status: 'advanced', tree: FINISHED_TREE },
      { n: 2, status: 'unfinished', tree: treeAtStep(3) },
    ).kit();

    const screen = await open(kit, { streamId: streamId(9) });

    expect(screen.view().data).toMatchObject({
      records: [{ streamId: S1 }, { streamId: S2 }],
    });
  });

  test('streamId при пустых записях: «записей нет»', async () => {
    const screen = await open(new LearningWorld().kit(), { streamId: S1 });

    expect(screen.view().data).toStrictEqual({ hasMany: false });
  });
});

describe('хаб учёбы — одна строка на поток', () => {
  /** Запись потока 1 дважды: новая (первая в ответе) — исход, прежняя — ушёл. */
  const twice = () =>
    worldOf(
      {
        n: 1,
        uuid: ownRecordId(101),
        status: 'advanced',
        tree: FINISHED_TREE,
      },
      {
        n: 1,
        uuid: ownRecordId(102),
        status: 'abandoned',
        tree: treeAtStep(2),
      },
    );

  test('повторная запись в тот же поток: в списке одна строка — самая новая (первая в ответе)', async () => {
    const screen = await open(twice().kit(), { all: true });

    expect(screen.view().data).toStrictEqual({
      records: [
        {
          streamId: S1,
          label: `✅ ${TITLE[1]} · Пройден`,
          state: 'advanced',
        },
      ],
      hasMany: false,
    });
  });

  test('повторная запись в тот же поток: хаб открывает самую новую, прогресс читается у неё', async () => {
    const kit = twice().kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { streamId: S1, state: 'advanced' },
      hasMany: false,
    });
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toEqual([{ studentId: ownRecordId(101) }]);
  });

  test('повторная запись при живой в том же потоке: живая — она же самая новая', async () => {
    const kit = worldOf(
      { n: 1, uuid: ownRecordId(101), tree: treeAtStep(2) },
      {
        n: 1,
        uuid: ownRecordId(102),
        status: 'abandoned',
        tree: treeAtStep(2),
      },
    ).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { streamId: S1, state: 'studying' },
    });
  });

  test('hasMany считается по потокам, а не по записям', async () => {
    const same = await open(twice().kit());
    const different = await open(
      worldOf(
        { n: 1, status: 'advanced', tree: FINISHED_TREE },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );

    expect(same.view().data).toMatchObject({ hasMany: false });
    expect(different.view().data).toMatchObject({ hasMany: true });
  });
});

describe('хаб учёбы — порядок и состав списка = ответ listOwnStudents', () => {
  test('порядок строк тот же, что в ответе: экран не ставит живую первой и не сортирует по дате', async () => {
    const kit = worldOf(
      { n: 3, status: 'unfinished', enrolledAt: 1, tree: treeAtStep(3) },
      { n: 2, status: 'abandoned', enrolledAt: 9_000, tree: treeAtStep(2) },
      { n: 1, status: 'advanced', enrolledAt: 5_000, tree: FINISHED_TREE },
      { n: 4, tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit, { all: true });

    expect(screen.view().data).toMatchObject({
      records: [
        { streamId: S3 },
        { streamId: S2 },
        { streamId: S1 },
        { streamId: streamId(4) },
      ],
    });
  });

  test('брошенные и снятые записи — в списке, не отфильтрованы', async () => {
    const kit = worldOf(
      { n: 1, status: 'abandoned', tree: treeAtStep(2) },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      records: [
        { streamId: S1, state: 'left' },
        { streamId: S2, state: 'left' },
      ],
    });
  });
});

describe('хаб учёбы — состояние записи', () => {
  test.each([
    ['abandoned', 'left'],
    ['advanced', 'advanced'],
    ['not_advanced', 'notAdvanced'],
    ['unfinished', 'unfinished'],
  ] as const)('статус домена %s — состояние %s', async (status, state) => {
    const kit = worldOf({ n: 1, status, tree: treeAtStep(3) }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ record: { state } });
  });

  test('живая запись, пройдены не все шаги: учится, есть текущий шаг', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(5) }).kit());

    expect(screen.view().data).toMatchObject({
      record: {
        state: 'studying',
        module: { completed: 4, total: 5 },
        currentStep: {
          projectId: projectId(2),
          lessonId: lessonId(3),
          stepId: stepId(5),
        },
      },
    });
  });

  test('живая запись, пройдены все шаги: программа пройдена — module полный, текущего шага нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: FINISHED_TREE }).kit());

    expect(screen.view().data).toMatchObject({
      record: { state: 'programDone', module: { completed: 5, total: 5 } },
    });
    expect(screen.view().data).not.toHaveProperty('record.currentStep');
  });

  test('зачисленная запись без пройденных шагов — учится, а не «программа пройдена»', async () => {
    const screen = await open(
      worldOf({ n: 1, status: 'enrolled', tree: treeAtStep(1) }).kit(),
    );

    expect(screen.view().data).toMatchObject({
      record: {
        state: 'studying',
        module: { completed: 0, total: 5 },
        currentStep: STEP_1,
      },
    });
  });

  test('в дереве нет шагов (total 0): не «программа пройдена» — учится, текущего шага нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: { projects: [] } }).kit());

    expect(screen.view().data).toMatchObject({
      record: { state: 'studying', module: { completed: 0, total: 0 } },
    });
    expect(screen.view().data).not.toHaveProperty('record.currentStep');
  });

  test('у исхода и ушедшего текущего шага в данных нет, хотя дерево его хранит', async () => {
    for (const status of ['abandoned', 'advanced'] as const) {
      const screen = await open(
        worldOf({ n: 1, status, tree: treeAtStep(2) }).kit(),
      );

      expect(screen.view().data).not.toHaveProperty('record.currentStep');
      expect(screen.view().data).toMatchObject({
        record: { module: { completed: 1, total: 5 } },
      });
    }
  });
});

describe('хаб учёбы — «поток завершён» (streamEnded)', () => {
  test.each([
    ['completed', true],
    ['archived', true],
    ['active', false],
    ['enrollment', false],
  ] as const)(
    'исход, поток %s: признак «поток завершён» — только у completed и archived',
    async (streamStatus, ended) => {
      const kit = worldOf({
        n: 1,
        status: 'not_advanced',
        tree: treeAtStep(5),
        stream: { status: streamStatus },
      }).kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({
        record: { state: 'notAdvanced', streamEnded: ended },
      });
    },
  );

  test('ушёл, поток завершён: streamEnded false — у ушедшего признака нет', async () => {
    const kit = worldOf({
      n: 1,
      status: 'abandoned',
      tree: treeAtStep(2),
      stream: { status: 'completed' },
    }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { state: 'left', streamEnded: false },
    });
  });

  test('учится, поток завершён: streamEnded false — признак только у исхода', async () => {
    const kit = worldOf({
      n: 1,
      tree: treeAtStep(2),
      stream: { status: 'completed' },
    }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { state: 'studying', streamEnded: false },
    });
  });

  test('исход, потока в ответе нет: streamEnded false', async () => {
    const kit = worldOf({
      n: 1,
      status: 'advanced',
      tree: FINISHED_TREE,
      stream: null,
    }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({
      record: { state: 'advanced', streamEnded: false },
    });
  });
});

describe('хаб учёбы — «▶️ Продолжить» и «▶️ Начать»', () => {
  test('учится, пройден хотя бы один шаг: «Продолжить» есть, «Начать» нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(4) }).kit());

    expect(actionNames(screen)).toContain('continue');
    expect(actionNames(screen)).not.toContain('start');
  });

  test('учится, ничего не пройдено: «Начать» есть, «Продолжить» нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(1) }).kit());

    expect(actionNames(screen)).toContain('start');
    expect(actionNames(screen)).not.toContain('continue');
  });

  test('«Продолжить» — переход на карточку текущего шага с потоком, проектом, уроком и шагом; живая запись активного, хаб getActiveStudent не читал', async () => {
    const kit = worldOf({ n: 1, tree: treeAtStep(4) }).kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'continue',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('programStep', { streamId: S1, ...STEP_4 }),
    );
    expect(callsOf(kit, 'getActiveStudent')).toEqual([]);
  });

  test('«Начать» — тот же переход на первый шаг', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(1) }).kit());

    const outcome = await screen.act({ action: 'start', revision: 1, trace });

    expect(outcome).toEqual(
      movedTo('programStep', { streamId: S1, ...STEP_1 }),
    );
  });

  test.each([
    ['программа пройдена', { n: 1, tree: FINISHED_TREE }],
    ['итог «пройден»', { n: 1, status: 'advanced', tree: FINISHED_TREE }],
    [
      'итог «пройден, но не освоен»',
      { n: 1, status: 'not_advanced', tree: treeAtStep(3) },
    ],
    ['итог «не пройден»', { n: 1, status: 'unfinished', tree: treeAtStep(3) }],
    ['ушёл', { n: 1, status: 'abandoned', tree: treeAtStep(3) }],
    [
      'учится, текущего шага нет (старые данные)',
      { n: 1, tree: { projects: [] } },
    ],
  ] satisfies readonly [string, OwnSeed][])(
    '%s: ни «Продолжить», ни «Начать»',
    async (_name, seed) => {
      const screen = await open(worldOf(seed).kit());

      expect(actionNames(screen)).toContain('toStream');
      expect(actionNames(screen)).not.toContain('continue');
      expect(actionNames(screen)).not.toContain('start');
    },
  );

  test('учится без текущего шага: «Программа модуля» остаётся', async () => {
    const screen = await open(worldOf({ n: 1, tree: { projects: [] } }).kit());

    expect(actionNames(screen)).toContain('toProgram');
  });
});

describe('хаб учёбы — «📖 Программа модуля» и «📋 Мой поток»', () => {
  test('закрытая запись (ушёл): обе кнопки есть; переходы — программа и карточка потока', async () => {
    const screen = await open(
      worldOf({ n: 1, status: 'abandoned', tree: treeAtStep(2) }).kit(),
    );

    expect(actionNames(screen)).toContain('toProgram');
    expect(actionNames(screen)).toContain('toStream');
    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: S1 }));
    expect(
      await screen.act({ action: 'toStream', revision: 1, trace }),
    ).toEqual(movedTo('streamCard', { streamId: S1 }));
  });

  test('режим списка: ни «Программы», ни «Моего потока»', async () => {
    const screen = await open(
      worldOf(
        { n: 1, status: 'advanced', tree: FINISHED_TREE },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );

    expect(actionNames(screen)).toContain('open');
    expect(actionNames(screen)).not.toContain('toProgram');
    expect(actionNames(screen)).not.toContain('toStream');
  });

  test('записей нет: ни «Программы», ни «Моего потока»', async () => {
    const screen = await open(new LearningWorld().kit());

    expect(actionNames(screen)).toContain('toStreams');
    expect(actionNames(screen)).not.toContain('toProgram');
    expect(actionNames(screen)).not.toContain('toStream');
  });
});

describe('хаб учёбы — «🗂 Вся моя учёба»', () => {
  test('запись и потоков больше одного: кнопка есть, переход — список всех', async () => {
    const screen = await open(
      worldOf(
        { n: 1, tree: treeAtStep(2) },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );

    expect(actionNames(screen)).toContain('toAll');
    expect(await screen.act({ action: 'toAll', revision: 1, trace })).toEqual(
      movedTo('studyHub', { all: true }),
    );
  });

  test('поток один: кнопки нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(2) }).kit());

    expect(actionNames(screen)).toContain('toProgram');
    expect(actionNames(screen)).not.toContain('toAll');
  });

  test('две записи одного потока: поток один — кнопки нет', async () => {
    const screen = await open(
      worldOf(
        {
          n: 1,
          uuid: ownRecordId(101),
          status: 'advanced',
          tree: FINISHED_TREE,
        },
        {
          n: 1,
          uuid: ownRecordId(102),
          status: 'abandoned',
          tree: treeAtStep(2),
        },
      ).kit(),
    );

    expect(actionNames(screen)).toContain('toProgram');
    expect(actionNames(screen)).not.toContain('toAll');
  });

  test('режим списка и «записей нет»: кнопки нет', async () => {
    const list = await open(
      worldOf(
        { n: 1, status: 'advanced', tree: FINISHED_TREE },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );
    const empty = await open(new LearningWorld().kit());

    expect(actionNames(list)).toContain('open');
    expect(actionNames(empty)).toContain('toStreams');
    expect(actionNames(list)).not.toContain('toAll');
    expect(actionNames(empty)).not.toContain('toAll');
  });
});

describe('хаб учёбы — список записей', () => {
  const list = () =>
    worldOf(
      { n: 1, status: 'advanced', tree: FINISHED_TREE },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    );

  test('строка списка — действие «открыть»; переход — хаб этой записи по streamId', async () => {
    const screen = await open(list().kit());

    expect(actionNames(screen)).toContain('open');
    expect(
      await screen.act({
        action: 'open',
        input: { streamId: S2 },
        revision: 1,
        trace,
      }),
    ).toEqual(movedTo('studyHub', { streamId: S2 }));
  });

  test('в режиме записи строки «открыть» нет', async () => {
    const screen = await open(worldOf({ n: 1, tree: treeAtStep(2) }).kit());

    expect(actionNames(screen)).toContain('toStream');
    expect(actionNames(screen)).not.toContain('open');
  });

  test('«записей нет»: строки «открыть» нет', async () => {
    const screen = await open(new LearningWorld().kit());

    expect(actionNames(screen)).toContain('toStreams');
    expect(actionNames(screen)).not.toContain('open');
  });

  test.each([
    ['enrolled', 'studying'],
    ['active', 'studying'],
    ['advanced', 'advanced'],
    ['not_advanced', 'notAdvanced'],
    ['unfinished', 'unfinished'],
    ['abandoned', 'left'],
  ] as const)(
    'статус %s: состояние строки %s, подпись строки — по статусу записи и названию потока из ответа',
    async (status, state) => {
      const kit = worldOf(
        { n: 1, status, tree: treeAtStep(2) },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit();

      const screen = await open(kit, { all: true });

      expect(screen.view().data).toMatchObject({
        records: [
          {
            streamId: S1,
            state,
            label: StudyRecordMarks.label(status, TITLE[1]),
          },
          { streamId: S2, state: 'left' },
        ],
      });
    },
  );

  test('живая запись, в дереве пройдены все шаги: в списке строка остаётся «учится» — прогресс в режиме списка не читается', async () => {
    const kit = worldOf(
      { n: 1, tree: FINISHED_TREE },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    const screen = await open(kit, { all: true });

    expect(screen.view().data).toMatchObject({
      records: [{ streamId: S1, state: 'studying' }, { streamId: S2 }],
    });
  });

  test('прогресс в режиме списка не читается: читается только список', async () => {
    const kit = list().kit();

    await open(kit);

    expect([...new Set(kit.ucs.names())]).toEqual(['listOwnStudents']);
  });
});

describe('хаб учёбы — «📚 Потоки» и «↩️ Главное меню»', () => {
  test('записей нет: «Потоки» есть, переход — каталог потоков без параметров', async () => {
    const screen = await open(new LearningWorld().kit());

    expect(actionNames(screen)).toContain('toStreams');
    expect(
      await screen.act({ action: 'toStreams', revision: 1, trace }),
    ).toEqual(movedTo('streamCatalog', {}));
  });

  test('запись, список: «Потоков» нет', async () => {
    const record = await open(worldOf({ n: 1, tree: treeAtStep(2) }).kit());
    const list = await open(
      worldOf(
        { n: 1, status: 'advanced', tree: FINISHED_TREE },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );

    expect(actionNames(record)).toContain('toStream');
    expect(actionNames(list)).toContain('open');
    expect(actionNames(record)).not.toContain('toStreams');
    expect(actionNames(list)).not.toContain('toStreams');
  });

  test.each([
    ['запись', () => worldOf({ n: 1, tree: treeAtStep(2) })],
    [
      'список',
      () =>
        worldOf(
          { n: 1, status: 'advanced', tree: FINISHED_TREE },
          { n: 2, status: 'abandoned', tree: treeAtStep(2) },
        ),
    ],
    ['записей нет', () => new LearningWorld()],
  ] as const)(
    'режим «%s»: «Главное меню» есть и закрывает сторис выходом mainMenu',
    async (_name, world) => {
      const screen = await open(world().kit());

      expect(actionNames(screen)).toContain('mainMenu');
      expect(
        await screen.act({ action: 'mainMenu', revision: 1, trace }),
      ).toEqual({ kind: 'exited', exit: 'mainMenu' });
    },
  );
});

describe('хаб учёбы — «📊 Мой прогресс»', () => {
  test.each([
    ['учится — живая', { n: 1, tree: treeAtStep(3) }],
    ['ушёл — закрытая', { n: 1, status: 'abandoned', tree: treeAtStep(3) }],
  ] satisfies readonly [string, OwnSeed][])(
    'запись «%s»: кнопка есть и ведёт на прогресс этого потока',
    async (_name, seed) => {
      const screen = await open(worldOf(seed).kit());

      expect(actionNames(screen)).toContain('toProgress');
      expect(
        await screen.act({ action: 'toProgress', revision: 1, trace }),
      ).toEqual(movedTo('studyProgress', { streamId: S1 }));
    },
  );

  test('запись выбрана адресом среди нескольких: прогресс — того потока, что выбран', async () => {
    const screen = await open(
      worldOf(
        { n: 1, tree: treeAtStep(2) },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
      { streamId: S2 },
    );

    expect(
      await screen.act({ action: 'toProgress', revision: 1, trace }),
    ).toEqual(movedTo('studyProgress', { streamId: S2 }));
  });

  test('учится, а прогресс в ответе не прочитан: кнопка остаётся — отказ покажет сам экран прогресса', async () => {
    const screen = await open(worldOf({ n: 1, progress: false }).kit());

    expect(actionNames(screen)).toContain('toProgress');
  });

  test('режим списка и «записей нет»: кнопки нет', async () => {
    const list = await open(
      worldOf(
        { n: 1, status: 'advanced', tree: FINISHED_TREE },
        { n: 2, status: 'unfinished', tree: treeAtStep(3) },
      ).kit(),
    );
    const empty = await open(new LearningWorld().kit());

    expect(actionNames(list)).not.toContain('toProgress');
    expect(actionNames(empty)).not.toContain('toProgress');
  });
});

describe('хаб учёбы — набор действий', () => {
  test('девять действий в порядке манифеста; primary ни у одного (текстовый сигнал беседы не должен уходить в «Продолжить»)', () => {
    expect(Object.keys(StudyHubScreenDef.actions)).toEqual([
      'start',
      'continue',
      'toProgram',
      'toProgress',
      'toStream',
      'toAll',
      'toStreams',
      'open',
      'mainMenu',
    ]);
    expect(
      Object.values(StudyHubScreenDef.actions).some(
        (action) => 'primary' in action,
      ),
    ).toBe(false);
  });

  test('порядок кнопок учащегося при нескольких потоках: «Продолжить», программа, прогресс, поток, вся учёба, меню', async () => {
    const screen = await open(
      worldOf(
        { n: 1, tree: treeAtStep(4) },
        { n: 2, status: 'abandoned', tree: treeAtStep(2) },
      ).kit(),
    );

    expect(actionNames(screen)).toEqual([
      'continue',
      'toProgram',
      'toProgress',
      'toStream',
      'toAll',
      'mainMenu',
    ]);
  });

  test('кнопки записей нет: «Потоки», меню', async () => {
    const screen = await open(new LearningWorld().kit());

    expect(actionNames(screen)).toEqual(['toStreams', 'mainMenu']);
  });
});

describe('хаб учёбы — граничные случаи и чтения', () => {
  test('ответ getStudentProgress без progress (потока нет): хаб открыт, module и currentStep нет', async () => {
    const kit = worldOf({ n: 1, progress: false }).kit();

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({
      record: { streamId: S1, state: 'studying' },
    });
    expect(screen.view().data).not.toHaveProperty('record.module');
    expect(screen.view().data).not.toHaveProperty('record.currentStep');
    expect(actionNames(screen)).not.toContain('continue');
    expect(actionNames(screen)).not.toContain('start');
    expect(actionNames(screen)).toContain('toProgram');
  });

  test('названия потока в ответе нет: у записи нет title, хаб открыт', async () => {
    const kit = worldOf({
      n: 1,
      status: 'advanced',
      tree: FINISHED_TREE,
      stream: null,
    }).kit();

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({ record: { state: 'advanced' } });
    expect(screen.view().data).not.toHaveProperty('record.title');
  });

  test('отказ listOwnStudents пробрасывается — экран отказан, записей не придумано', async () => {
    const kit = worldOf({ n: 1, tree: treeAtStep(2) }).kit();
    kit.ucs.answer(
      ListOwnStudentsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });

  test('запись: читаются список и прогресс выбранной записи — и только они; getActiveStudent и getStream не вызваны', async () => {
    const kit = worldOf(
      { n: 1, tree: treeAtStep(2) },
      { n: 2, status: 'abandoned', tree: treeAtStep(2) },
    ).kit();

    await open(kit);

    expect([...new Set(kit.ucs.names())].sort()).toEqual(
      ['getStudentProgress', 'listOwnStudents'].sort(),
    );
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toEqual([{ studentId: ownRecordId(1) }]);
  });

  test('записей нет: прогресс не читается', async () => {
    const kit = new LearningWorld().kit();

    await open(kit);

    expect(callsOf(kit, 'listOwnStudents')).toHaveLength(1);
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
    expect(callsOf(kit, 'getActiveStudent')).toEqual([]);
  });
});
