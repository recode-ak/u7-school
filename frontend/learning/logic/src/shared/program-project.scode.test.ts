import { describe, expect, test } from 'bun:test';
import { ProgramProjectScreenDef } from '@u7-scl/ui';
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
  STUDENT,
  stepId,
  streamId,
  subjectContext,
} from '../learning-world.test-kit';

// Код проекта программы: уроки проекта — из снимка потока; аудитория — как на
// корне (DOM-18); студенту статусы и (c/t) — из дерева, сопоставленного по id;
// «К текущему шагу» — из того же дерева, только живой записи.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const open = (kit: RuntimeKit, audience: ProgramAudience, project: number) =>
  kit.runtime.open(
    ProgramProjectScreenDef.at({
      streamId: STREAM,
      projectId: projectId(project),
    }),
    RuntimeKit.options(subjectContext(PROGRAM_SUBJECTS[audience])),
  );

const openAs = async (audience: ProgramAudience, project = 1) => {
  const kit = programWorld(audience).kit();
  return { kit, screen: await open(kit, audience, project) };
};

type Opened = Awaited<ReturnType<typeof openAs>>['screen'];

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Текущий шаг дерева по умолчанию — шаг 2 урока 1 проекта 1. */
const CURRENT_STEP = {
  projectId: projectId(1),
  lessonId: lessonId(1),
  stepId: stepId(2),
};

const COUNTED_LESSONS = [
  {
    lessonId: lessonId(1),
    title: 'Переменные',
    label: '1. Переменные',
    meta: '(3 шага)',
  },
  {
    lessonId: lessonId(2),
    title: 'Функции',
    label: '2. Функции',
    meta: '(1 шаг)',
  },
];

describe('проект программы — уроки по аудиториям', () => {
  test('ментор: уроки с числом шагов, без статусов; шаги не читаются', async () => {
    const { kit, screen } = await openAs('mentor');

    expect(screen.view().data).toStrictEqual({
      project: {
        crumbs: [],
        title: 'Основы JavaScript',
        place: {
          position: { index: 0, total: 2 },
          nextId: projectId(2),
        },
        lessons: COUNTED_LESSONS,
      },
    });
    expect(callsOf(kit, 'getStreamLessonSteps')).toEqual([]);
  });

  test('пример student: статус урока и пройденные шаги из общего числа в подписи, числа шагов нет, текущий шаг из дерева', async () => {
    const { screen } = await openAs('student');

    expect(screen.view().data).toMatchObject({
      currentStep: CURRENT_STEP,
      project: {
        title: 'Основы JavaScript',
        lessons: [
          {
            lessonId: lessonId(1),
            title: 'Переменные',
            label: '1. Переменные (1/3)',
            status: 'current',
          },
          {
            lessonId: lessonId(2),
            title: 'Функции',
            label: '2. Функции (0/1)',
            status: 'locked',
          },
        ],
      },
    });
    const lessons = (screen.view().data as { project: { lessons: object[] } })
      .project.lessons;
    for (const lesson of lessons) expect('meta' in lesson).toBe(false);
  });

  test('гость: как у ментора — уроки с числом шагов, прогресс не читается', async () => {
    const { kit, screen } = await openAs('guest');

    expect(screen.view().data).toMatchObject({
      project: { lessons: COUNTED_LESSONS },
    });
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
  });
});

describe('проект программы — листание и края', () => {
  test('первый проект: «След.» есть, «Пред.» нет', async () => {
    const { screen } = await openAs('mentor', 1);

    expect(actionNames(screen)).toEqual(['openLesson', 'next']);
  });

  test('последний проект: «Пред.» есть, «След.» нет, место 2 из 2', async () => {
    const { screen } = await openAs('mentor', 2);

    expect(actionNames(screen)).toEqual(['openLesson', 'prev']);
    expect(screen.view().data).toMatchObject({
      project: {
        title: 'Массивы',
        place: { position: { index: 1, total: 2 }, prevId: projectId(1) },
      },
    });
    const place = (screen.view().data as { project: { place: object } }).project
      .place;
    expect('nextId' in place).toBe(false);
  });

  test('«След.» и «Пред.» — тот же экран с соседним проектом', async () => {
    const { screen } = await openAs('mentor', 1);

    expect(await screen.act({ action: 'next', revision: 1, trace })).toEqual(
      movedTo('programProject', {
        streamId: STREAM,
        projectId: projectId(2),
      }),
    );
    const last = await openAs('mentor', 2);
    expect(
      await last.screen.act({ action: 'prev', revision: 1, trace }),
    ).toEqual(
      movedTo('programProject', {
        streamId: STREAM,
        projectId: projectId(1),
      }),
    );
  });

  test('строка урока — переход в урок с потоком, проектом и id', async () => {
    const { screen } = await openAs('student');

    const outcome = await screen.act({
      action: 'openLesson',
      input: { lessonId: lessonId(2) },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('programLesson', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(2),
      }),
    );
  });

  test('проекта нет в снимке (устаревший адрес) — карточка открыта, данных нет', async () => {
    const kit = programWorld('mentor').kit();

    const screen = await kit.runtime.open(
      ProgramProjectScreenDef.at({
        streamId: STREAM,
        projectId: projectId(9),
      }),
      RuntimeKit.options(subjectContext(PROGRAM_SUBJECTS.mentor)),
    );

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
  });

  test('проект найден — «📖 К программе» скрыт', async () => {
    const { screen } = await openAs('mentor');

    expect(actionNames(screen)).not.toContain('toProgram');
  });

  test('проекта нет в снимке — остаётся «📖 К программе»: переход в корень с потоком', async () => {
    const kit = programWorld('mentor').kit();

    const screen = await open(kit, 'mentor', 9);

    expect(screen.view().data).toEqual({});
    expect(actionNames(screen)).toEqual(['toProgram']);
    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });

  test('проект есть в снимке, но нет в дереве студента — данных нет, а не ошибка', async () => {
    const kit = programWorld('student')
      .withTree({ projects: PROGRAM_TREE.projects.slice(1) })
      .kit();

    const screen = await open(kit, 'student', 1);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
  });
});

describe('проект программы — «К текущему шагу»', () => {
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

  test('проект 2 (текущий шаг в проекте 1): кнопка есть и ведёт на текущий шаг, а не на шаг этого проекта', async () => {
    const { screen } = await openAs('student', 2);

    expect(screen.view().data).toMatchObject({ currentStep: CURRENT_STEP });
    expect(actionNames(screen)).toContain('toCurrent');
  });

  test('нет текущего шага (программа пройдена): currentStep в данных нет, кнопки нет', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();

    const screen = await open(kit, 'student', 1);

    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });

  test('запись закрыта (ушёл): статусы по дереву читаются, currentStep и кнопки нет', async () => {
    const kit = programWorld('student')
      .withRecord(STUDENT, STREAM, 'closed')
      .kit();

    const screen = await open(kit, 'student', 1);

    expect(screen.view().data).toMatchObject({
      project: {
        lessons: [{ status: 'current', stopped: true }, { status: 'locked' }],
      },
    });
    expect(screen.view().data).not.toHaveProperty('project.lessons.1.stopped');
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });

  test('проекта нет в снимке (устаревший адрес): у студента данных проекта нет, а «К текущему шагу» остаётся', async () => {
    const { screen } = await openAs('student', 9);

    expect(screen.view().data).toStrictEqual({ currentStep: CURRENT_STEP });
    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['toCurrent', 'toProgram']),
    );
  });
});
