import { describe, expect, test } from 'bun:test';
import {
  GetStreamLessonStepsUcDef,
  type NavigationTree,
} from '@u7-scl/domain/stream/contract';
import { ProgramLessonScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  lessonId,
  movedTo,
  PROGRAM_SUBJECTS,
  PROGRAM_TREE,
  type ProgramAudience,
  programWorld,
  projectId,
  refuse,
  STUDENT,
  stepId,
  streamId,
  subjectContext,
} from '../learning-world.test-kit';

// Код урока программы: заголовки шагов — из `getStreamLessonSteps` (только
// ментору и студенту, гостю — «Шаг N» без вызова); студенту кнопками идут
// только `completed|current`, закрытый шаг — строкой со статусом; «К текущему
// шагу» — из дерева, только живой записи.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const openIn = (
  kit: RuntimeKit,
  audience: ProgramAudience,
  project: number,
  lesson: number,
) =>
  kit.runtime.open(
    ProgramLessonScreenDef.at({
      streamId: STREAM,
      projectId: projectId(project),
      lessonId: lessonId(lesson),
    }),
    RuntimeKit.options(subjectContext(PROGRAM_SUBJECTS[audience])),
  );

const openAs = async (audience: ProgramAudience, project = 1, lesson = 1) => {
  const kit = programWorld(audience).kit();
  return { kit, screen: await openIn(kit, audience, project, lesson) };
};

type Opened = Awaited<ReturnType<typeof openAs>>['screen'];

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Дерево `PROGRAM_TREE`, в котором у шага 3 нет узла: снимок и дерево расходятся. */
const TREE_WITHOUT_STEP_3: NavigationTree = {
  projects: PROGRAM_TREE.projects.map((project) =>
    project.projectId !== projectId(1)
      ? project
      : {
          ...project,
          lessons: project.lessons.map((lesson) =>
            lesson.lessonId !== lessonId(1)
              ? lesson
              : {
                  ...lesson,
                  steps: lesson.steps.filter(
                    (step) => step.stepId !== stepId(3),
                  ),
                },
          ),
        },
  ),
};

/** Текущий шаг дерева по умолчанию — шаг 2 урока 1 проекта 1. */
const CURRENT_STEP = {
  projectId: projectId(1),
  lessonId: lessonId(1),
  stepId: stepId(2),
};

const PROJECT_CRUMB = {
  level: 'project',
  title: 'Основы JavaScript',
  position: { index: 0, total: 2 },
};

describe('урок программы — три аудитории', () => {
  test('ментор: заголовки шагов из UC, все шаги — кнопками, статусов нет; шаги читаются одним запросом по уроку', async () => {
    const { kit, screen } = await openAs('mentor');

    expect(screen.view().data).toStrictEqual({
      lesson: {
        crumbs: [PROJECT_CRUMB],
        title: 'Переменные',
        place: {
          position: { index: 0, total: 2 },
          nextId: lessonId(2),
        },
        steps: [
          { stepId: stepId(1), title: 'Что такое переменная' },
          { stepId: stepId(2), title: 'Объявление' },
          { stepId: stepId(3), title: 'Задание' },
        ],
        openSteps: [
          { stepId: stepId(1), label: '1. Что такое переменная' },
          { stepId: stepId(2), label: '2. Объявление' },
          { stepId: stepId(3), label: '3. Задание' },
        ],
      },
    });
    expect(
      callsOf(kit, 'getStreamLessonSteps').map((call) => call.input),
    ).toEqual([{ streamId: STREAM, lessonIds: [lessonId(1)] }]);
  });

  test('пример student: все шаги со статусом дерева, кнопками — только пройденные и текущий; закрытый — строкой; текущий шаг из дерева', async () => {
    const { kit, screen } = await openAs('student');

    expect(screen.view().data).toStrictEqual({
      currentStep: CURRENT_STEP,
      lesson: {
        crumbs: [PROJECT_CRUMB],
        title: 'Переменные',
        place: {
          position: { index: 0, total: 2 },
          nextId: lessonId(2),
        },
        steps: [
          {
            stepId: stepId(1),
            title: 'Что такое переменная',
            status: 'completed',
          },
          { stepId: stepId(2), title: 'Объявление', status: 'current' },
          { stepId: stepId(3), title: 'Задание', status: 'locked' },
        ],
        openSteps: [
          { stepId: stepId(1), label: '1. Что такое переменная' },
          { stepId: stepId(2), label: '2. Объявление' },
        ],
      },
    });
    expect(callsOf(kit, 'getStreamLessonSteps')).toHaveLength(1);
  });

  test('студент: шаг снимка без узла в дереве — строкой без статуса и без кнопки', async () => {
    const kit = programWorld('student').withTree(TREE_WITHOUT_STEP_3).kit();

    const screen = await openIn(kit, 'student', 1, 1);

    expect(screen.view().data).toMatchObject({
      lesson: {
        steps: [
          { stepId: stepId(1), status: 'completed' },
          { stepId: stepId(2), status: 'current' },
          { stepId: stepId(3) },
        ],
        openSteps: [
          { stepId: stepId(1), label: '1. Что такое переменная' },
          { stepId: stepId(2), label: '2. Объявление' },
        ],
      },
    });
    const steps = (screen.view().data as { lesson: { steps: object[] } }).lesson
      .steps;
    expect('status' in (steps[2] as object)).toBe(false);
  });

  test('гость: шаги «Шаг N» без кнопок, UC заголовков не вызывается', async () => {
    const { kit, screen } = await openAs('guest');

    expect(screen.view().data).toMatchObject({
      lesson: {
        title: 'Переменные',
        steps: [
          { stepId: stepId(1) },
          { stepId: stepId(2) },
          { stepId: stepId(3) },
        ],
        openSteps: [],
      },
    });
    const steps = (screen.view().data as { lesson: { steps: object[] } }).lesson
      .steps;
    for (const step of steps) expect('title' in step).toBe(false);
    expect(callsOf(kit, 'getStreamLessonSteps')).toEqual([]);
    expect(actionNames(screen)).not.toContain('openStep');
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });
});

describe('урок программы — метки статуса контента', () => {
  test('черновик и архивный шаг у ментора: названия без 🚧/🗄 и «В архиве»', async () => {
    const draft = await openAs('mentor', 1, 1);
    const archived = await openAs('mentor', 1, 2);

    for (const { screen } of [draft, archived]) {
      const json = JSON.stringify(screen.view().data);
      expect(json).not.toContain('🚧');
      expect(json).not.toContain('🗄');
      expect(json).not.toContain('В архиве');
    }
    expect(archived.screen.view().data).toMatchObject({
      lesson: {
        steps: [{ stepId: stepId(4), title: 'Стрелочные функции' }],
        openSteps: [{ stepId: stepId(4), label: '1. Стрелочные функции' }],
      },
    });
  });
});

describe('урок программы — листание и переходы', () => {
  test('последний урок проекта: «Пред.» есть, «След.» нет', async () => {
    const { screen } = await openAs('mentor', 1, 2);

    expect(actionNames(screen)).toEqual(['openStep', 'prev']);
    expect(screen.view().data).toMatchObject({
      lesson: {
        title: 'Функции',
        place: { position: { index: 1, total: 2 }, prevId: lessonId(1) },
      },
    });
  });

  test('«След.» и «Пред.» — тот же экран с соседним уроком того же проекта', async () => {
    const first = await openAs('mentor', 1, 1);
    const last = await openAs('mentor', 1, 2);

    expect(
      await first.screen.act({ action: 'next', revision: 1, trace }),
    ).toEqual(
      movedTo('programLesson', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(2),
      }),
    );
    expect(
      await last.screen.act({ action: 'prev', revision: 1, trace }),
    ).toEqual(
      movedTo('programLesson', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
      }),
    );
  });

  test('между проектами не листает: единственный урок проекта 2 — ни «Пред.», ни «След.»', async () => {
    const { screen } = await openAs('mentor', 2, 3);

    expect(actionNames(screen)).toEqual(['openStep']);
  });

  test('кнопка шага — переход в шаг с потоком, проектом, уроком и id', async () => {
    const { screen } = await openAs('student');

    const outcome = await screen.act({
      action: 'openStep',
      input: { stepId: stepId(2) },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(2),
      }),
    );
  });
});

describe('урок программы — края', () => {
  test('урок из другого проекта (устаревший адрес) — данных нет, шаги не читаются', async () => {
    const { kit, screen } = await openAs('mentor', 1, 3);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamLessonSteps')).toEqual([]);
  });

  test('урок есть в снимке, но нет в дереве студента — данных нет, а не ошибка', async () => {
    const kit = programWorld('student')
      .withTree({
        projects: PROGRAM_TREE.projects.map((project) => ({
          ...project,
          lessons: [],
        })),
      })
      .kit();

    const screen = await openIn(kit, 'student', 1, 1);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
  });

  test('урок найден — «📖 К программе» скрыт', async () => {
    const { screen } = await openAs('mentor');

    expect(actionNames(screen)).not.toContain('toProgram');
  });

  test('урока нет — остаётся «📖 К программе»: переход в корень с потоком', async () => {
    const { screen } = await openAs('mentor', 1, 9);

    expect(screen.view().data).toEqual({});
    expect(actionNames(screen)).toEqual(['toProgram']);
    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });

  test('отказ чтения заголовков шагов у ментора — экран закрыт отказом, а не список без заголовков', async () => {
    const kit = programWorld('mentor').kit();
    kit.ucs.answer(
      GetStreamLessonStepsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canReadContent',
          denyMessage: 'Нет',
        }),
      ),
    );

    const screen = await openIn(kit, 'mentor', 1, 1);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

describe('урок программы — «К текущему шагу»', () => {
  test('студент: действие есть, переход — на текущий шаг дерева с потоком, проектом и уроком', async () => {
    const { screen } = await openAs('student');

    expect(actionNames(screen)).toContain('toCurrent');
    expect(
      await screen.act({ action: 'toCurrent', revision: 1, trace }),
    ).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(2),
      }),
    );
  });

  test('урок 2 (текущий шаг в уроке 1): кнопка есть и ведёт на текущий шаг, а не на шаг этого урока', async () => {
    const { screen } = await openAs('student', 1, 2);

    expect(screen.view().data).toMatchObject({ currentStep: CURRENT_STEP });
    expect(actionNames(screen)).toContain('toCurrent');
  });

  test('нет текущего шага (программа пройдена): currentStep в данных нет, кнопки нет', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();

    const screen = await openIn(kit, 'student', 1, 1);

    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });

  test('запись закрыта (ушёл): статусы шагов по дереву читаются, currentStep и кнопки нет', async () => {
    const kit = programWorld('student')
      .withRecord(STUDENT, STREAM, 'closed')
      .kit();

    const screen = await openIn(kit, 'student', 1, 1);

    expect(screen.view().data).toMatchObject({
      lesson: {
        steps: [
          { stepId: stepId(1), status: 'completed' },
          { stepId: stepId(2), status: 'current', stopped: true },
          { stepId: stepId(3), status: 'locked' },
        ],
      },
    });
    expect(screen.view().data).not.toHaveProperty('lesson.steps.0.stopped');
    expect(screen.view().data).not.toHaveProperty('lesson.steps.2.stopped');
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });

  test('урока нет в снимке (устаревший адрес): у студента данных урока нет, а «К текущему шагу» остаётся', async () => {
    const { screen } = await openAs('student', 1, 3);

    expect(screen.view().data).toStrictEqual({ currentStep: CURRENT_STEP });
    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['toCurrent', 'toProgram']),
    );
  });
});
