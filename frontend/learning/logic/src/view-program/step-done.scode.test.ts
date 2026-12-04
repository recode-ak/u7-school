import { describe, expect, test } from 'bun:test';
import { StepDoneScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  lessonId,
  movedTo,
  PROGRAM_SUBJECTS,
  type ProgramAudience,
  programWorld,
  projectId,
  STUDENT,
  stepId,
  streamId,
  subjectContext,
  treeAtStep,
} from '../learning-world.test-kit';

// Код экрана «шаг завершён»: уровень (урок, проект, программа) и адрес
// завершённого проекта и урока — в параметрах; всё остальное экран считает
// заново по дереву прогресса, поэтому повторное открытие (старая ссылка,
// перезапуск) идемпотентно, а `next` всегда ведёт на текущий шаг дерева, а не
// на «следующий по моменту завершения». Данных нет — не студент потока или
// адрес не из снимка. Тесты `пример <имя>:` — по одному на пример экрана.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

type Level = 'lesson' | 'project' | 'program';
type At = { level: Level; project: number; lesson: number };

const open = (kit: RuntimeKit, audience: ProgramAudience, at: At) =>
  kit.runtime.open(
    StepDoneScreenDef.at({
      streamId: STREAM,
      level: at.level,
      projectId: projectId(at.project),
      lessonId: lessonId(at.lesson),
    }),
    RuntimeKit.options(subjectContext(PROGRAM_SUBJECTS[audience])),
  );

const LESSON_DONE: At = { level: 'lesson', project: 1, lesson: 1 };
const PROJECT_DONE: At = { level: 'project', project: 1, lesson: 2 };
const PROGRAM_DONE: At = { level: 'program', project: 2, lesson: 3 };

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('шаг завершён — три уровня', () => {
  test('пример lesson: конец урока — название урока, прогресс модуля и проекта, следующий шаг; «Начать следующий урок» и «К программе»', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();

    const screen = await open(kit, 'student', LESSON_DONE);

    expect(screen.view().data).toStrictEqual({
      done: {
        level: 'lesson',
        title: 'Переменные',
        module: { completed: 3, total: 5 },
        project: { completed: 3, total: 4 },
        next: {
          projectId: projectId(1),
          lessonId: lessonId(2),
          stepId: stepId(4),
        },
      },
    });
    expect(actionNames(screen)).toEqual(['nextLesson', 'toProgram']);
  });

  test('пример project: конец проекта — название проекта, прогресс модуля, следующий шаг, без прогресса проекта; «Начать следующий проект» и «К программе»', async () => {
    const kit = programWorld('student').withTree(treeAtStep(5)).kit();

    const screen = await open(kit, 'student', PROJECT_DONE);

    expect(screen.view().data).toStrictEqual({
      done: {
        level: 'project',
        title: 'Основы JavaScript',
        module: { completed: 4, total: 5 },
        next: {
          projectId: projectId(2),
          lessonId: lessonId(3),
          stepId: stepId(5),
        },
      },
    });
    expect(actionNames(screen)).toEqual(['nextProject', 'toProgram']);
  });

  test('пример program: конец программы — модуль пройден целиком, без названия и следующего шага; только «К программе»', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();

    const screen = await open(kit, 'student', PROGRAM_DONE);

    expect(screen.view().data).toStrictEqual({
      done: { level: 'program', module: { completed: 5, total: 5 } },
    });
    expect(actionNames(screen)).toEqual(['toProgram']);
  });

  test('читает поток, запись и прогресс — тела шагов и заголовки уроков не нужны', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();

    await open(kit, 'student', LESSON_DONE);

    expect([...new Set(kit.ucs.names())].sort()).toEqual(
      ['getStream', 'getStudentInStream', 'getStudentProgress'].sort(),
    );
  });
});

describe('шаг завершён — идемпотентность и текущий шаг', () => {
  test('повторное открытие тем же адресом — те же данные', async () => {
    const world = programWorld('student').withTree(treeAtStep(4));

    const first = await open(world.kit(), 'student', LESSON_DONE);
    const again = await open(world.kit(), 'student', LESSON_DONE);

    expect(again.view().data).toEqual(first.view().data);
  });

  test('старая ссылка: студент ушёл на два шага дальше — next ведёт на текущий шаг дерева', async () => {
    const kit = programWorld('student').withTree(treeAtStep(5)).kit();

    const screen = await open(kit, 'student', LESSON_DONE);

    expect(screen.view().data).toMatchObject({
      done: {
        level: 'lesson',
        next: {
          projectId: projectId(2),
          lessonId: lessonId(3),
          stepId: stepId(5),
        },
      },
    });
  });

  test('урок завершён, а текущего шага нет (программа пройдена): next нет, «Начать следующий урок» скрыта', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();

    const screen = await open(kit, 'student', LESSON_DONE);

    expect(screen.view().data).toMatchObject({ done: { level: 'lesson' } });
    expect(screen.view().data).not.toHaveProperty('done.next');
    expect(actionNames(screen)).toEqual(['toProgram']);
  });

  test('запись закрыта (ушёл): данные завершения есть, next и «Начать следующий…» нет', async () => {
    const kit = programWorld('student')
      .withRecord(STUDENT, STREAM, 'closed')
      .withTree(treeAtStep(4))
      .kit();

    const screen = await open(kit, 'student', LESSON_DONE);

    expect(screen.view().data).toMatchObject({
      done: {
        level: 'lesson',
        title: 'Переменные',
        module: { completed: 3, total: 5 },
      },
    });
    expect(screen.view().data).not.toHaveProperty('done.next');
    expect(actionNames(screen)).toEqual(['toProgram']);
  });
});

describe('шаг завершён — пример missing: данных нет', () => {
  test.each(['guest', 'outsider', 'mentor'] as const)(
    '%s: не студент потока — данных нет, остаётся «К программе»; прогресс не читается',
    async (audience) => {
      const kit = programWorld(audience).kit();

      const screen = await open(kit, audience, LESSON_DONE);

      expect(screen.view().status).toBe('ready');
      expect(screen.view().data).toEqual({});
      expect(actionNames(screen)).toEqual(['toProgram']);
      expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
    },
  );

  test.each([
    ['урока нет в проекте', { level: 'lesson', project: 1, lesson: 3 }],
    ['проекта нет в снимке', { level: 'project', project: 9, lesson: 1 }],
  ] satisfies readonly [string, At][])(
    'студент, устаревший адрес — %s: данных нет',
    async (_name, at) => {
      const kit = programWorld('student').withTree(treeAtStep(4)).kit();

      const screen = await open(kit, 'student', at);

      expect(screen.view().data).toEqual({});
      expect(actionNames(screen)).toEqual(['toProgram']);
    },
  );
});

describe('шаг завершён — пример stale: итог устарел', () => {
  test('пример stale: старая ссылка на итог программы при незавершённой программе — итог устарел, только «К программе»', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();

    const screen = await open(kit, 'student', PROGRAM_DONE);

    expect(screen.view().data).toStrictEqual({ stale: true });
    expect(actionNames(screen)).toEqual(['toProgram']);
  });

  test('урок не пройден целиком — итог урока устарел, «Начать следующий урок» нет', async () => {
    const kit = programWorld('student').withTree(treeAtStep(2)).kit();

    const screen = await open(kit, 'student', LESSON_DONE);

    expect(screen.view().data).toStrictEqual({ stale: true });
    expect(actionNames(screen)).toEqual(['toProgram']);
  });

  test('проект не пройден целиком — итог проекта устарел', async () => {
    const kit = programWorld('student').withTree(treeAtStep(2)).kit();

    const screen = await open(kit, 'student', PROJECT_DONE);

    expect(screen.view().data).toStrictEqual({ stale: true });
    expect(actionNames(screen)).toEqual(['toProgram']);
  });
});

describe('шаг завершён — действия', () => {
  test('«Начать следующий урок» — переход на текущий шаг дерева с потоком, проектом, уроком и шагом', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();
    const screen = await open(kit, 'student', LESSON_DONE);

    expect(
      await screen.act({ action: 'nextLesson', revision: 1, trace }),
    ).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(2),
        stepId: stepId(4),
      }),
    );
  });

  test('«Начать следующий проект» — переход на текущий шаг дерева', async () => {
    const kit = programWorld('student').withTree(treeAtStep(5)).kit();
    const screen = await open(kit, 'student', PROJECT_DONE);

    expect(
      await screen.act({ action: 'nextProject', revision: 1, trace }),
    ).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(2),
        lessonId: lessonId(3),
        stepId: stepId(5),
      }),
    );
  });

  test('«📖 К программе» — переход в корень программы потока на любом уровне', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();
    const screen = await open(kit, 'student', PROGRAM_DONE);

    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });
});
