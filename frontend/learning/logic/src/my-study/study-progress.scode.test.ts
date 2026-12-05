import { describe, expect, test } from 'bun:test';
import { StudyProgressScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  LearningWorld,
  MENTOR,
  movedTo,
  NO_PACE,
  programWorld,
  STUDENT,
  STUDENT_RECORD,
  type StudyPace,
  streamId,
  subjectContext,
  TIMED_PACE,
  treeAtStep,
  VIEWER,
} from '../learning-world.test-kit';

// Код экрана «Мой прогресс» (S06): аудитория — своя запись студента в потоке
// любого статуса: закрытая и ушедшая запись прогресс видит; ментор и
// гость (записи нет) — данных нет. Прогресс считает домен (`getStudentProgress`:
// модуль, проекты, карточка), экран только переносит числа и чистит названия
// проекта и урока; проценты и подписи категорий — дело вида. «Снимок потока
// не прочитан» (`progress` пуст) — отказ «поток не найден», как у программы.
// Тесты `пример <имя>:` сверяют загрузку с самим `examples.<имя>.data`,
// тест полноты — состав примеров с таблицей `LOADS`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);
const TITLE = 'Fullstack JavaScript — осень';

const open = (kit: RuntimeKit, subject: string = STUDENT) =>
  kit.runtime.open(
    StudyProgressScreenDef.at({ streamId: STREAM }),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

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

describe('мой прогресс — примеры и загрузка', () => {
  type Load = {
    readonly name: string;
    readonly what: string;
    readonly subject: string;
    readonly world: () => LearningWorld;
  };

  /** По одной строке на пример: мир, в котором загрузка обязана дать данные примера. */
  const LOADS: readonly Load[] = [
    {
      name: 'full',
      what: 'шаг 4 текущий: проект и урок текущие, темп посчитан, дата записи',
      subject: STUDENT,
      world: () => studentWorld(),
    },
    {
      name: 'noCurrent',
      what: 'программа пройдена — текущего проекта и урока нет',
      subject: STUDENT,
      world: () => studentWorld(FINISHED_TREE),
    },
    {
      name: 'noTime',
      what: 'ни один шаг не завершён — медианы нет, категории нулевые',
      subject: STUDENT,
      world: () => studentWorld(treeAtStep(1), NO_PACE),
    },
    {
      name: 'withSessions',
      what: 'двенадцать занятий, четверть закрыта не самим — sessions из карточки как есть',
      subject: STUDENT,
      world: () =>
        studentWorld().withSessions({ count: 12, unclosedPercent: 25 }),
    },
    {
      name: 'noClosed',
      what: 'занятия есть, закрытых не восстановленных нет — доли нет (null), число остаётся',
      subject: STUDENT,
      world: () =>
        studentWorld().withSessions({ count: 3, unclosedPercent: null }),
    },
    {
      name: 'noSessions',
      what: 'занятий ещё не было — count: 0 и доли нет',
      subject: STUDENT,
      world: () => studentWorld(treeAtStep(2), NO_PACE),
    },
    {
      name: 'foreign',
      what: 'не студент потока — данных нет',
      subject: VIEWER,
      world: () => programWorld('guest'),
    },
  ];

  /** Примеры экрана по имени: данные и параметры берём из самих примеров. */
  const examples: Record<string, { params: unknown; data: unknown }> =
    StudyProgressScreenDef.examples;

  for (const load of LOADS) {
    test(`пример ${load.name}: ${load.what}`, async () => {
      const example = examples[load.name];
      expect(example).toBeDefined();
      expect(example?.params).toEqual({ streamId: STREAM });

      const screen = await open(load.world().kit(), load.subject);

      expect(screen.view().status).toBe('ready');
      expect(screen.view().data).toStrictEqual(example?.data);
    });
  }

  test('каждому примеру экрана соответствует тест загрузки и наоборот', () => {
    expect(Object.keys(examples).sort()).toEqual(
      LOADS.map((load) => load.name).sort(),
    );
  });
});

describe('мой прогресс — занятия (sessions)', () => {
  test.each([
    [{ count: 12, unclosedPercent: 25 }],
    [{ count: 7, unclosedPercent: 0 }],
    [{ count: 3, unclosedPercent: null }],
    [{ count: 0, unclosedPercent: null }],
  ])(
    'sessions из карточки getStudentProgress переносятся как есть: %o (0% и «доли нет» различимы)',
    async (sessions) => {
      const screen = await open(studentWorld().withSessions(sessions).kit());

      expect(screen.view().data).toMatchObject({ progress: { sessions } });
    },
  );

  test('закрытая запись: занятия те же, что у живой — прогресс виден без различий', async () => {
    const sessions = { count: 12, unclosedPercent: 25 };

    const closed = await open(
      studentWorld(treeAtStep(4), TIMED_PACE, 'closed')
        .withSessions(sessions)
        .kit(),
    );

    expect(closed.view().data).toMatchObject({ progress: { sessions } });
  });

  test('экран занятия не читает: новых чтений нет, занятия берутся из карточки прогресса', async () => {
    const kit = studentWorld()
      .withSessions({ count: 12, unclosedPercent: 25 })
      .kit();

    await open(kit);

    expect([...new Set(kit.ucs.names())].sort()).toEqual(
      ['getStream', 'getStudentInStream', 'getStudentProgress'].sort(),
    );
  });
});

describe('мой прогресс — аудитория', () => {
  test('студент: читаются поток, его запись и прогресс по ключу записи', async () => {
    const kit = studentWorld().kit();

    await open(kit);

    expect([...new Set(kit.ucs.names())].sort()).toEqual(
      ['getStream', 'getStudentInStream', 'getStudentProgress'].sort(),
    );
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toMatchObject([{ studentId: STUDENT_RECORD }]);
  });

  test('закрытая запись (ушёл): прогресс виден, как у живой', async () => {
    const live = await open(studentWorld().kit());
    const closed = await open(
      studentWorld(treeAtStep(4), TIMED_PACE, 'closed').kit(),
    );

    expect(closed.view().status).toBe('ready');
    expect(closed.view().data).toStrictEqual(live.view().data);
    expect(actionNames(closed)).toEqual(actionNames(live));
  });

  test('ментор потока: данных нет, запись и прогресс студента не читаются', async () => {
    const kit = programWorld('mentor').kit();

    const screen = await open(kit, MENTOR);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({});
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
  });

  test('ответ getStudentProgress без progress (снимок не прочитан) — отказ «поток не найден»', async () => {
    const kit = studentWorld().withProgressGone().kit();

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('мой прогресс — действия', () => {
  test('студент: «К учёбе», «Программа», «Поток», «Главное меню» — в этом порядке', async () => {
    const screen = await open(studentWorld().kit());

    expect(actionNames(screen)).toEqual([
      'toStudy',
      'toProgram',
      'toStream',
      'mainMenu',
    ]);
  });

  test('данных нет (ментор, гость): ни одного действия', async () => {
    const mentor = await open(programWorld('mentor').kit(), MENTOR);
    const guest = await open(programWorld('guest').kit(), VIEWER);

    expect(actionNames(mentor)).toEqual([]);
    expect(actionNames(guest)).toEqual([]);
  });

  test('«К учёбе» — запись этого потока в хабе, а не правило выбора', async () => {
    const screen = await open(studentWorld().kit());

    expect(await screen.act({ action: 'toStudy', revision: 1, trace })).toEqual(
      movedTo('studyHub', { streamId: STREAM }),
    );
  });

  test('«Программа» — корень программы этого потока', async () => {
    const screen = await open(studentWorld().kit());

    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });

  test('«Поток» — карточка этого потока', async () => {
    const screen = await open(studentWorld().kit());

    expect(
      await screen.act({ action: 'toStream', revision: 1, trace }),
    ).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('«Главное меню» — исход mainMenu сторис «Моя учёба»', async () => {
    const screen = await open(studentWorld().kit());

    expect(
      await screen.act({ action: 'mainMenu', revision: 1, trace }),
    ).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
