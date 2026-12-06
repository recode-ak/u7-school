import { describe, expect, test } from 'bun:test';
import type { NavigationTree } from '@u7-scl/domain/stream/contract';
import { StudyProgressScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  LearningWorld,
  MENTOR,
  movedTo,
  NO_PACE,
  type RecordState,
  STUDENT,
  STUDENT_RECORD,
  type StudyPace,
  streamId,
  subjectContext,
  TIMED_PACE,
  treeAtStep,
  VIEWER,
  type WorldWatch,
} from '../learning-world.test-kit';

// Код общего экрана прогресса студента (S06): адрес — запись
// студента `{ studentId }`, поток берётся из прогресса. Видят все: аудитория
// считается по ответам UC — `student` (`getStudentInStream` вернул эту же
// запись), `mentor` (`canManage` потока записи), `guest` (прочие: посторонний,
// организатор, ментор другого потока, однокурсник на чужой записи). Прогресс
// читает один раз `getStudentProgress` (числа переносит домен, экран чистит
// названия проекта и урока; проценты и подписи — дело вида), состояние записи
// — одно на хаб и экран, «ждёт итога» — признак домена. Студент не получает
// имени (оно у него есть) и `getUsersByIds` не читает; остальные — получают.
// Тесты `пример <имя>:` сверяют загрузку с самим `examples.<имя>.data`, тест
// полноты — состав примеров с таблицей `LOADS`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const TITLE = 'Fullstack JavaScript — осень';
const NAME = 'Алия Сеитова';
const UNKNOWN_RECORD = '00000000-0000-4000-8000-0000000e0099';

type Viewer = 'student' | 'mentor' | 'guest';

const SUBJECTS: Readonly<Record<Viewer, string>> = {
  student: STUDENT,
  mentor: MENTOR,
  guest: VIEWER,
};

const open = (
  kit: RuntimeKit,
  subject: string = STUDENT,
  studentId: string = STUDENT_RECORD,
) =>
  kit.runtime.open(
    StudyProgressScreenDef.at({ studentId }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Данные экрана в форме, которую фиксируют тесты (поля, не описанные тестом, не проверяются). */
type Data = {
  readonly audience: Viewer;
  readonly streamId: string;
  readonly student: { readonly name?: string; readonly state: string };
  readonly status?: { readonly kind: string; readonly days?: number };
  readonly lastActivity?: { readonly hours: number };
  readonly progress: Record<string, unknown>;
};

const dataOf = (screen: Opened): Data => screen.view().data as unknown as Data;

/** Судьба записи: состояние домена и дерево, при которых экран показывает `state`. */
type Fate =
  | 'studying'
  | 'programDone'
  | 'advanced'
  | 'notAdvanced'
  | 'unfinished'
  | 'left';

const FATES: Readonly<
  Record<Fate, { record: RecordState; tree: NavigationTree }>
> = {
  studying: { record: 'active', tree: treeAtStep(4) },
  programDone: { record: 'active', tree: FINISHED_TREE },
  advanced: { record: 'advanced', tree: FINISHED_TREE },
  notAdvanced: { record: 'not_advanced', tree: FINISHED_TREE },
  unfinished: { record: 'unfinished', tree: treeAtStep(4) },
  left: { record: 'closed', tree: treeAtStep(3) },
};

/**
 * Мир записи студента потока 1 глазами `viewer`: студент — запись его, ментор —
 * `canManage` и записи нет, гость — записи нет.
 */
const worldOf = (
  viewer: Viewer,
  fate: Fate = 'studying',
  pace: StudyPace = TIMED_PACE,
): LearningWorld => {
  const { record, tree } = FATES[fate];
  const world = new LearningWorld()
    .withProgram(
      viewer === 'mentor'
        ? { title: TITLE, canManage: true }
        : { title: TITLE },
    )
    .withRecord(STUDENT, STREAM, record)
    .withTree(tree)
    .withPace(pace)
    .withPerson(STUDENT, NAME);
  return viewer === 'student' ? world : world.withViewerRecord('none');
};

/** Мир студента потока 1 с названием: дерево, темп и состояние записи. */
const studentWorld = (
  tree = treeAtStep(4),
  pace: StudyPace = TIMED_PACE,
  state: 'active' | 'closed' = 'active',
): LearningWorld =>
  new LearningWorld()
    .withProgram({ title: TITLE })
    .withRecord(STUDENT, STREAM, state)
    .withTree(tree)
    .withPace(pace);

/** Карточка прогресса, из которой код экрана получает данные примера: обратная к статусу. */
const watchOf = (data: Data): WorldWatch => {
  const hours = data.lastActivity?.hours ?? 0;
  const hasActivity = data.lastActivity !== undefined;
  switch (data.status?.kind) {
    case 'pause':
    case 'slowPace':
      return {
        lagLevel: 'lagging',
        hoursSinceLastActivity: hours,
        hasActivity,
      };
    case 'longPause':
      return {
        lagLevel: 'critical',
        hoursSinceLastActivity: hours,
        hasActivity,
      };
    default:
      return {
        lagLevel: 'on_track',
        hoursSinceLastActivity: hours,
        hasActivity,
      };
  }
};

describe('прогресс студента — примеры и загрузка', () => {
  type Load = {
    readonly name: string;
    readonly what: string;
    readonly viewer: Viewer;
    /** Состояния, в которых пример допустим: пример сам называет своё. */
    readonly states: readonly Fate[];
    readonly world: (fate: Fate) => LearningWorld;
  };

  const forViewer = (viewer: Viewer) => (fate: Fate) => worldOf(viewer, fate);

  /** По одной строке на пример: мир, в котором загрузка обязана дать данные примера. */
  const LOADS: readonly Load[] = [
    {
      name: 'full',
      what: 'шаг 4 текущий: проект и урок текущие, темп посчитан, дата записи',
      viewer: 'student',
      states: ['studying'],
      world: () => studentWorld(),
    },
    {
      name: 'noCurrent',
      what: 'программа пройдена — текущего проекта и урока нет, ждёт итога',
      viewer: 'student',
      states: ['programDone'],
      world: () => studentWorld(FINISHED_TREE),
    },
    {
      name: 'noTime',
      what: 'ни один шаг не завершён — медианы нет, категории нулевые',
      viewer: 'student',
      states: ['studying'],
      world: () => studentWorld(treeAtStep(1), NO_PACE),
    },
    {
      name: 'withSessions',
      what: 'двенадцать занятий, четверть закрыта не самим — sessions из карточки как есть',
      viewer: 'student',
      states: ['studying'],
      world: () =>
        studentWorld().withSessions({ count: 12, unclosedPercent: 25 }),
    },
    {
      name: 'noClosed',
      what: 'занятия есть, закрытых не восстановленных нет — доли нет (null), число остаётся',
      viewer: 'student',
      states: ['studying'],
      world: () =>
        studentWorld().withSessions({ count: 3, unclosedPercent: null }),
    },
    {
      name: 'noSessions',
      what: 'занятий ещё не было — count: 0 и доли нет',
      viewer: 'student',
      states: ['studying'],
      world: () => studentWorld(treeAtStep(2), NO_PACE),
    },
    {
      name: 'guestStudying',
      what: 'гость, запись учится: имя и прогресс — те же числа, что у студента',
      viewer: 'guest',
      states: ['studying'],
      world: forViewer('guest'),
    },
    {
      name: 'guestProgramDone',
      what: 'гость, программа пройдена, итога нет',
      viewer: 'guest',
      states: ['programDone'],
      world: forViewer('guest'),
    },
    {
      name: 'guestLeft',
      what: 'гость, запись закрыта (ушёл) — прогресс виден, как у живой',
      viewer: 'guest',
      states: ['left'],
      world: forViewer('guest'),
    },
    {
      name: 'mentorStudying',
      what: 'ментор потока, запись учится',
      viewer: 'mentor',
      states: ['studying'],
      world: forViewer('mentor'),
    },
    {
      name: 'mentorProgramDone',
      what: 'ментор потока, программа пройдена, итога нет',
      viewer: 'mentor',
      states: ['programDone'],
      world: forViewer('mentor'),
    },
    {
      name: 'mentorOutcome',
      what: 'ментор потока, итог по модулю поставлен',
      viewer: 'mentor',
      states: ['advanced', 'notAdvanced', 'unfinished'],
      world: forViewer('mentor'),
    },
    {
      name: 'mentorLeft',
      what: 'ментор потока, запись закрыта (ушёл)',
      viewer: 'mentor',
      states: ['left'],
      world: forViewer('mentor'),
    },
  ];

  /** Примеры экрана по имени: данные и параметры берём из самих примеров. */
  const examples: Record<string, { params: unknown; data: unknown }> =
    StudyProgressScreenDef.examples;

  for (const load of LOADS) {
    test(`пример ${load.name}: ${load.what}`, async () => {
      const example = examples[load.name];
      expect(example).toBeDefined();
      expect(example?.params).toEqual({ studentId: STUDENT_RECORD });
      const data = example?.data as Data;
      expect(data.audience).toBe(load.viewer);
      expect(load.states as readonly string[]).toContain(data.student.state);
      if (load.viewer === 'student') {
        expect('name' in data.student).toBe(false);
      } else {
        expect(data.student.name).toBe(NAME);
      }

      const world = load
        .world(data.student.state as Fate)
        .withWatch(watchOf(data));
      const screen = await open(world.kit(), SUBJECTS[load.viewer]);

      expect(screen.view().status).toBe('ready');
      expect(screen.view().data).toStrictEqual(data);
    });
  }

  test('каждому примеру экрана соответствует тест загрузки и наоборот; «foreign» нет — записи нет отказом', () => {
    expect(Object.keys(examples).sort()).toEqual(
      LOADS.map((load) => load.name).sort(),
    );
  });
});

describe('прогресс студента — аудитория и чтения', () => {
  test('студент: три чтения — прогресс по записи из адреса, поток записи и своя запись; имени и профиля нет', async () => {
    const kit = studentWorld().kit();

    const screen = await open(kit);

    expect(kit.ucs.names().sort()).toEqual(
      ['getStream', 'getStudentInStream', 'getStudentProgress'].sort(),
    );
    expect(kit.ucs.calls).toHaveLength(3);
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toMatchObject([{ studentId: STUDENT_RECORD }]);
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toMatchObject([
      { streamId: STREAM },
    ]);
    const data = dataOf(screen);
    expect(data.audience).toBe('student');
    expect(data.streamId).toBe(STREAM);
    expect('name' in data.student).toBe(false);
  });

  test('ментор потока: аудитория mentor, имя студента из getUsersByIds одним чтением, прогресс и поток — по одному', async () => {
    const kit = worldOf('mentor').kit();

    const screen = await open(kit, MENTOR);

    const names = kit.ucs.names();
    expect(screen.view().status).toBe('ready');
    expect(names.filter((name) => name === 'getStudentProgress')).toHaveLength(
      1,
    );
    expect(names.filter((name) => name === 'getStream')).toHaveLength(1);
    expect(names.filter((name) => name === 'getUsersByIds')).toHaveLength(1);
    expect(names).toHaveLength(3);
    expect(
      callsOf(kit, 'getUsersByIds').map((call) => call.input),
    ).toMatchObject([{ userIds: [STUDENT] }]);
    const data = dataOf(screen);
    expect(data.audience).toBe('mentor');
    expect(data.streamId).toBe(STREAM);
    expect(data.student.name).toBe(NAME);
  });

  test.each([
    [
      'посторонний, организатор или ментор другого потока: canManage = false, записи в потоке нет',
      'none',
    ],
    ['студент того же потока на чужой записи', 'other'],
  ] as const)(
    'гость — %s: аудитория guest, четыре чтения, имя студента есть',
    async (_title, viewerRecord) => {
      const kit = worldOf('guest').withViewerRecord(viewerRecord).kit();

      const screen = await open(kit, VIEWER);

      expect(kit.ucs.names().sort()).toEqual(
        [
          'getStream',
          'getStudentInStream',
          'getStudentProgress',
          'getUsersByIds',
        ].sort(),
      );
      expect(kit.ucs.calls).toHaveLength(4);
      const data = dataOf(screen);
      expect(data.audience).toBe('guest');
      expect(data.student.name).toBe(NAME);
      expect(actionNames(screen)).toEqual(['toStream', 'history', 'mainMenu']);
    },
  );

  test.each(['mentor', 'guest'] as const)(
    '%s: профиля студента нет — имени в данных нет, экран открыт',
    async (viewer) => {
      const kit = new LearningWorld()
        .withProgram(
          viewer === 'mentor'
            ? { title: TITLE, canManage: true }
            : { title: TITLE },
        )
        .withRecord(STUDENT, STREAM)
        .withTree(treeAtStep(4))
        .withViewerRecord('none')
        .kit();

      const screen = await open(kit, SUBJECTS[viewer]);

      expect(screen.view().status).toBe('ready');
      expect('name' in dataOf(screen).student).toBe(false);
    },
  );

  test('«ждёт итога» — признак домена, а не счёт шагов на экране: пройдено всё, но домен «не ждёт» — учится; шаги остались, но домен «ждёт» — программа пройдена', async () => {
    const notWaiting = await open(
      worldOf('student', 'programDone').withAwaitsOutcome(false).kit(),
    );
    const waiting = await open(
      worldOf('student', 'studying').withAwaitsOutcome(true).kit(),
    );

    expect(dataOf(notWaiting).student.state).toBe('studying');
    expect(dataOf(waiting).student.state).toBe('programDone');
  });

  test.each([
    [
      'в темпе',
      { lagLevel: 'on_track', hoursSinceLastActivity: 72 },
      { kind: 'onTrack' },
      { hours: 72 },
    ],
    [
      'пауза по часам',
      { lagLevel: 'lagging', hoursSinceLastActivity: 120 },
      { kind: 'pause', days: 5 },
      { hours: 120 },
    ],
    [
      'темп ниже группы',
      { lagLevel: 'lagging', hoursSinceLastActivity: 60 },
      { kind: 'slowPace' },
      { hours: 60 },
    ],
    [
      'долгая пауза',
      { lagLevel: 'critical', hoursSinceLastActivity: 216 },
      { kind: 'longPause', days: 9 },
      { hours: 216 },
    ],
    [
      'активности не было',
      { lagLevel: 'on_track', hoursSinceLastActivity: 0, hasActivity: false },
      { kind: 'onTrack' },
      undefined,
    ],
  ] as const satisfies readonly [string, WorldWatch, unknown, unknown][])(
    'учится, %s: статус и последнее занятие выбирает код экрана по карточке',
    async (_title, watch, status, lastActivity) => {
      const screen = await open(worldOf('student').withWatch(watch).kit());
      const data = dataOf(screen);

      expect(data.status).toEqual(status);
      expect(data.lastActivity).toEqual(lastActivity);
    },
  );

  test.each([
    ['программа пройдена', 'programDone', { kind: 'awaitsOutcome' }],
    ['итог поставлен', 'advanced', undefined],
    ['ушёл', 'left', undefined],
  ] as const)(
    '%s: «ждёт итога» важнее отставания, у итога и выбывшего статуса нет',
    async (_title, fate, status) => {
      const screen = await open(
        worldOf('student', fate)
          .withWatch({ lagLevel: 'critical', hoursSinceLastActivity: 216 })
          .kit(),
      );

      expect(dataOf(screen).status).toEqual(status);
      if (status === undefined) {
        expect(dataOf(screen).lastActivity).toBeUndefined();
      }
    },
  );

  test('закрытая запись (ушёл): прогресс виден, как у живой, состояние — «ушёл»', async () => {
    const live = await open(studentWorld().kit());
    const closed = await open(
      studentWorld(treeAtStep(4), TIMED_PACE, 'closed').kit(),
    );

    expect(closed.view().status).toBe('ready');
    expect(dataOf(closed).progress).toStrictEqual(dataOf(live).progress);
    expect(dataOf(closed).student.state).toBe('left');
  });
});

describe('прогресс студента — отказы', () => {
  test('записи нет: отказ домена «студент не найден», остальное не читается', async () => {
    const kit = studentWorld().kit();

    const screen = await open(kit, STUDENT, UNKNOWN_RECORD);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STUDENT_NOT_FOUND' },
    });
    expect(kit.ucs.names()).toEqual(['getStudentProgress']);
  });

  test('ответ getStudentProgress без progress (снимок не прочитан) — отказ «поток не найден»', async () => {
    const kit = studentWorld().withProgressGone().kit();

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });

  test('потока записи нет: отказ «поток не найден»', async () => {
    const kit = new LearningWorld()
      .withRecord(STUDENT, STREAM)
      .withTree(treeAtStep(4))
      .kit();

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('прогресс студента — действия', () => {
  /** Набор кнопок по зрителю и судьбе записи; порядок — как на экране. */
  const SETS: readonly (readonly [Viewer, Fate, readonly string[]])[] = [
    ['student', 'studying', ['toStudy', 'toStream', 'history', 'mainMenu']],
    ['student', 'programDone', ['toStudy', 'toStream', 'history', 'mainMenu']],
    ['student', 'advanced', ['toStudy', 'toStream', 'history', 'mainMenu']],
    ['student', 'left', ['toStudy', 'toStream', 'history', 'mainMenu']],
    ['mentor', 'studying', ['toStream', 'result', 'history', 'mainMenu']],
    ['mentor', 'programDone', ['toStream', 'result', 'history', 'mainMenu']],
    ['mentor', 'advanced', ['toStream', 'result', 'history', 'mainMenu']],
    ['mentor', 'notAdvanced', ['toStream', 'result', 'history', 'mainMenu']],
    ['mentor', 'unfinished', ['toStream', 'result', 'history', 'mainMenu']],
    ['mentor', 'left', ['toStream', 'history', 'mainMenu']],
    ['guest', 'studying', ['toStream', 'history', 'mainMenu']],
    ['guest', 'programDone', ['toStream', 'history', 'mainMenu']],
    ['guest', 'advanced', ['toStream', 'history', 'mainMenu']],
    ['guest', 'left', ['toStream', 'history', 'mainMenu']],
  ];

  test.each(SETS)('%s, запись «%s»: кнопки %j', async (viewer, fate, names) => {
    const screen = await open(worldOf(viewer, fate).kit(), SUBJECTS[viewer]);

    expect(actionNames(screen)).toEqual([...names]);
  });

  test('основное действие ментора — «🎯 Итог»', async () => {
    const screen = await open(worldOf('mentor').kit(), MENTOR);

    expect(screen.view().primary).toBe('result');
  });

  test.each([
    ['student', 'studying', 'result'],
    ['guest', 'studying', 'result'],
    ['mentor', 'left', 'result'],
  ] as const)(
    '%s, запись «%s»: скрытое «%s» не исполняется',
    async (viewer, fate, action) => {
      const screen = await open(worldOf(viewer, fate).kit(), SUBJECTS[viewer]);

      expect(await screen.act({ action, revision: 1, trace })).toEqual({
        kind: 'unavailable',
        reason: 'disabled',
      });
    },
  );

  test('«К учёбе» студента — запись этого потока в хабе, поток из данных, а не из адреса', async () => {
    const screen = await open(studentWorld().kit());

    expect(await screen.act({ action: 'toStudy', revision: 1, trace })).toEqual(
      movedTo('studyHub', { streamId: STREAM }),
    );
  });

  test('«Поток» — карточка потока записи', async () => {
    const screen = await open(worldOf('guest').kit(), VIEWER);

    expect(
      await screen.act({ action: 'toStream', revision: 1, trace }),
    ).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('ментор: «Итог» — переход на экран итога с потоком и записью студента', async () => {
    const screen = await open(worldOf('mentor').kit(), MENTOR);

    expect(await screen.act({ action: 'result', revision: 1, trace })).toEqual(
      movedTo('studentOutcome', {
        streamId: STREAM,
        studentId: STUDENT_RECORD,
      }),
    );
  });

  test.each([
    ['ментор', 'mentor', 'studying'],
    ['ментор, запись закрыта', 'mentor', 'left'],
    ['студент', 'student', 'studying'],
    ['гость', 'guest', 'programDone'],
  ] as const)(
    '%s: «История шагов» — переход на историю с потоком и записью студента; история публична',
    async (_, viewer, fate) => {
      const screen = await open(worldOf(viewer, fate).kit(), SUBJECTS[viewer]);

      expect(
        await screen.act({ action: 'history', revision: 1, trace }),
      ).toEqual(
        movedTo('studentHistory', {
          streamId: STREAM,
          studentId: STUDENT_RECORD,
        }),
      );
    },
  );

  test('«Главное меню» — исход mainMenu', async () => {
    const screen = await open(worldOf('student').kit());

    expect(
      await screen.act({ action: 'mainMenu', revision: 1, trace }),
    ).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
