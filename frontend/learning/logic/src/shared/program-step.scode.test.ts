import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { ProgramStepScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  FINISHED_TREE,
  type LearningWorld,
  lessonId,
  movedTo,
  PROGRAM_SUBJECTS,
  type ProgramAudience,
  programWorld,
  projectId,
  STUDENT,
  STUDENT_RECORD,
  stepId,
  streamId,
  subjectContext,
  treeAtStep,
} from '../learning-world.test-kit';

// Код шага программы: тело читает `getStreamStep` — ментору любой шаг снимка,
// студенту только шаг не `locked`; гость и закрытый шаг UC не зовут (первый
// рубеж, домен отказал бы всё равно — второй). Отказ UC после найденного шага —
// отказ экрана, а не показ без тела (ERR-07). Студенту живой записи на текущем
// шаге — «✅ Выполнено» (`completeStep`); состояние карточки выбирают аудитория,
// запись и дерево, а не `currentStepId` (Р3-4, Р3-7). Тесты `пример <имя>:` —
// по одному на состояние-пример экрана.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const PROJECT_CRUMB = {
  level: 'project',
  title: 'Основы JavaScript',
  position: { index: 0, total: 2 },
};
const LESSON_CRUMB = {
  level: 'lesson',
  title: 'Переменные',
  position: { index: 0, total: 2 },
};

/** Текущий шаг дерева по умолчанию — шаг 2 урока 1 проекта 1. */
const CURRENT_STEP = {
  projectId: projectId(1),
  lessonId: lessonId(1),
  stepId: stepId(2),
};

const open = (
  kit: RuntimeKit,
  audience: ProgramAudience,
  at: { project?: number; lesson?: number; step: number },
) =>
  kit.runtime.open(
    ProgramStepScreenDef.at({
      streamId: STREAM,
      projectId: projectId(at.project ?? 1),
      lessonId: lessonId(at.lesson ?? 1),
      stepId: stepId(at.step),
    }),
    RuntimeKit.options(subjectContext(PROGRAM_SUBJECTS[audience])),
  );

const openAs = async (
  audience: ProgramAudience,
  at: { project?: number; lesson?: number; step: number },
) => {
  const kit = programWorld(audience).kit();
  return { kit, screen: await open(kit, audience, at) };
};

type Opened = Awaited<ReturnType<typeof openAs>>['screen'];

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const stepData = (screen: Opened) =>
  (screen.view().data as { step: { place: object } }).step;

describe('шаг программы — ментор', () => {
  test('пример mentor: крошки до урока, заголовок, место, тело из getStreamStep — без статуса и действий прохождения', async () => {
    const { kit, screen } = await openAs('mentor', { step: 1 });

    expect(screen.view().data).toStrictEqual({
      step: {
        crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
        title: 'Что такое переменная',
        place: {
          position: { index: 0, total: 3 },
          nextId: stepId(2),
        },
        body: {
          kind: 'text',
          text: '# Переменные\n\nИспользуй `let` и **const**.',
        },
      },
    });
    expect(callsOf(kit, 'getStreamStep').map((call) => call.input)).toEqual([
      { streamId: STREAM, stepId: stepId(1) },
    ]);
  });

  test('шаг с кодом: тело code с языком, соседи с обеих сторон', async () => {
    const { screen } = await openAs('mentor', { step: 2 });

    expect(screen.view().data).toMatchObject({
      step: {
        title: 'Объявление',
        place: {
          position: { index: 1, total: 3 },
          prevId: stepId(1),
          nextId: stepId(3),
        },
        body: {
          kind: 'code',
          code: 'let a = 1;\nconst b = 2;',
          language: 'js',
        },
      },
    });
    expect(actionNames(screen)).toEqual(['prev', 'next', 'toLesson']);
  });

  test('черновик-файл открывается без метки 🚧: тело file с именем', async () => {
    const { screen } = await openAs('mentor', { step: 3 });

    expect(screen.view().data).toMatchObject({
      step: {
        title: 'Задание',
        body: { kind: 'file', fileName: 'task.pdf' },
      },
    });
    expect(JSON.stringify(screen.view().data)).not.toContain('🚧');
  });

  test('архивный шаг открывается без метки 🗄 и «В архиве»', async () => {
    const { screen } = await openAs('mentor', { lesson: 2, step: 4 });

    expect(screen.view().data).toMatchObject({
      step: { title: 'Стрелочные функции', body: { kind: 'text' } },
    });
    const json = JSON.stringify(screen.view().data);
    expect(json).not.toContain('🗄');
    expect(json).not.toContain('В архиве');
  });

  test('шага нет в снимке — данных нет, UC тела не вызывается', async () => {
    const { kit, screen } = await openAs('mentor', { step: 9 });

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
  });

  test('шага нет — остаётся «📖 К программе»: переход в корень с потоком', async () => {
    const { screen } = await openAs('mentor', { step: 9 });

    expect(actionNames(screen)).toEqual(['toProgram']);
    expect(
      await screen.act({ action: 'toProgram', revision: 1, trace }),
    ).toEqual(movedTo('streamProgram', { streamId: STREAM }));
  });

  test('шаг из другого урока (устаревший адрес) — данных нет, UC тела не вызывается', async () => {
    const { kit, screen } = await openAs('mentor', { lesson: 2, step: 1 });

    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
  });

  test('отказ getStreamStep после найденного шага — экран закрыт отказом, а не показ без тела', async () => {
    const kit = programWorld('mentor').withRefusedStep(1).kit();

    const screen = await open(kit, 'mentor', { step: 1 });

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

const STEP_BODY_1 = {
  kind: 'text',
  text: '# Переменные\n\nИспользуй `let` и **const**.',
};

describe('шаг программы — студент потока', () => {
  test('пример completed: пройденный шаг — статус, полоса урока, тело; «Выполнено» нет, «К текущему шагу» есть', async () => {
    const { kit, screen } = await openAs('student', { step: 1 });

    expect(screen.view().data).toStrictEqual({
      step: {
        crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
        title: 'Что такое переменная',
        place: {
          position: { index: 0, total: 3 },
          nextId: stepId(2),
        },
        body: STEP_BODY_1,
        status: 'completed',
        lessonProgress: { completed: 1, total: 3 },
      },
      currentStep: CURRENT_STEP,
    });
    expect(actionNames(screen)).toEqual(['next', 'toCurrent', 'toLesson']);
    expect(callsOf(kit, 'getStreamStep')).toHaveLength(1);
  });

  test('пример student: текущий шаг живой записи — статус «В процессе», полоса, completion с записью студента; «К текущему шагу» нет', async () => {
    const { screen } = await openAs('student', { step: 2 });

    expect(screen.view().data).toStrictEqual({
      step: {
        crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
        title: 'Объявление',
        place: {
          position: { index: 1, total: 3 },
          prevId: stepId(1),
        },
        body: {
          kind: 'code',
          code: 'let a = 1;\nconst b = 2;',
          language: 'js',
        },
        status: 'current',
        lessonProgress: { completed: 1, total: 3 },
        completion: { studentId: STUDENT_RECORD },
      },
    });
    expect(actionNames(screen)).toEqual(['complete', 'prev', 'toLesson']);
  });

  test('статус публикации draft не виден студенту: пройденный черновик-шаг открывается с телом и без метки 🚧', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();

    const screen = await open(kit, 'student', { step: 3 });

    expect(screen.view().data).toMatchObject({
      step: {
        title: 'Задание',
        status: 'completed',
        body: { kind: 'file', fileName: 'task.pdf' },
      },
    });
    expect(JSON.stringify(screen.view().data)).not.toContain('🚧');
  });

  test('статус публикации archived не виден студенту: текущий архивный шаг открывается с телом и без метки 🗄 и «В архиве»', async () => {
    const kit = programWorld('student').withTree(treeAtStep(4)).kit();

    const screen = await open(kit, 'student', { lesson: 2, step: 4 });

    expect(screen.view().data).toMatchObject({
      step: {
        title: 'Стрелочные функции',
        status: 'current',
        body: { kind: 'text' },
      },
    });
    const json = JSON.stringify(screen.view().data);
    expect(json).not.toContain('🗄');
    expect(json).not.toContain('В архиве');
  });

  test('текущий шаг перед закрытым: «След.» скрыта и nextId в данных нет, «Пред.» есть', async () => {
    const { screen } = await openAs('student', { step: 2 });

    expect('nextId' in stepData(screen).place).toBe(false);
    expect(actionNames(screen)).toContain('prev');
    expect(actionNames(screen)).not.toContain('next');
  });

  test('пример finished: программа пройдена — шаг пройден, ни completion, ни currentStep', async () => {
    const kit = programWorld('student').withTree(FINISHED_TREE).kit();

    const screen = await open(kit, 'student', {
      project: 2,
      lesson: 3,
      step: 5,
    });

    expect(screen.view().data).toStrictEqual({
      step: {
        crumbs: [
          {
            level: 'project',
            title: 'Массивы',
            position: { index: 1, total: 2 },
          },
          {
            level: 'lesson',
            title: 'Методы',
            position: { index: 0, total: 1 },
          },
        ],
        title: 'Map и filter',
        place: { position: { index: 0, total: 1 } },
        body: { kind: 'text', text: 'Тело пятого шага.' },
        status: 'completed',
        lessonProgress: { completed: 1, total: 1 },
      },
    });
    expect(actionNames(screen)).toEqual(['toLesson']);
  });

  test('пример missing: закрытый шаг студента — данных карточки нет, getStreamStep не вызывался, но «К текущему шагу» есть', async () => {
    const { kit, screen } = await openAs('student', { step: 3 });

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({ currentStep: CURRENT_STEP });
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
    expect(actionNames(screen)).toEqual(['toCurrent', 'toProgram']);
  });

  test('пример missing: шага нет в снимке — у студента тоже только currentStep', async () => {
    const { kit, screen } = await openAs('student', { step: 9 });

    expect(screen.view().data).toStrictEqual({ currentStep: CURRENT_STEP });
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
  });

  test('шаг есть в снимке, но нет в дереве студента — данных нет (текущего шага тоже), getStreamStep не вызывался', async () => {
    const kit = programWorld('student').withTree({ projects: [] }).kit();

    const screen = await open(kit, 'student', { step: 1 });

    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
  });
});

describe('шаг программы — запись закрыта: только чтение', () => {
  const closedWorld = () =>
    programWorld('student').withRecord(STUDENT, STREAM, 'closed');

  test('пример closed: пройденный шаг — тело и статус есть, completion и currentStep нет', async () => {
    const kit = closedWorld().kit();

    const screen = await open(kit, 'student', { step: 1 });

    expect(screen.view().data).toStrictEqual({
      step: {
        crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
        title: 'Что такое переменная',
        place: { position: { index: 0, total: 3 }, nextId: stepId(2) },
        body: STEP_BODY_1,
        status: 'completed',
        lessonProgress: { completed: 1, total: 3 },
      },
    });
    expect(screen.view().data).not.toHaveProperty('step.completion');
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).not.toContain('complete');
    expect(actionNames(screen)).not.toContain('toCurrent');
  });

  test('шаг, текущий в дереве: «Выполнено» нет — запись не учится (признак записи, а не дерева)', async () => {
    const kit = closedWorld().kit();

    const screen = await open(kit, 'student', { step: 2 });

    expect(screen.view().data).not.toHaveProperty('step.completion');
    expect(actionNames(screen)).not.toContain('complete');
  });

  test('шаг, текущий в дереве, при закрытой записи: статус «в процессе» и stopped — «⏸ Остановился здесь»', async () => {
    const kit = closedWorld().kit();

    const screen = await open(kit, 'student', { step: 2 });

    expect(screen.view().data).toMatchObject({
      step: { status: 'current', stopped: true },
    });
  });

  test('пройденный шаг при закрытой записи: stopped нет', async () => {
    const kit = closedWorld().kit();

    const screen = await open(kit, 'student', { step: 1 });

    expect(screen.view().data).not.toHaveProperty('step.stopped');
  });

  test('текущий шаг живой записи: stopped нет — подпись «▶️ В процессе» прежняя', async () => {
    const kit = programWorld('student').kit();

    const screen = await open(kit, 'student', { step: 2 });

    expect(screen.view().data).toMatchObject({ step: { status: 'current' } });
    expect(screen.view().data).not.toHaveProperty('step.stopped');
  });

  test('закрытый деревом шаг: данных нет, getStreamStep не вызывается, «К текущему шагу» нет', async () => {
    const kit = closedWorld().kit();

    const screen = await open(kit, 'student', { step: 3 });

    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
    expect(actionNames(screen)).toEqual(['toProgram']);
  });
});

describe('шаг программы — «✅ Выполнено» только у текущего шага живой записи', () => {
  test('ментор: действия нет, completion в данных нет', async () => {
    const { screen } = await openAs('mentor', { step: 2 });

    expect(actionNames(screen)).not.toContain('complete');
    expect(screen.view().data).not.toHaveProperty('step.completion');
  });

  test('посторонний: данных нет и действия нет', async () => {
    const { screen } = await openAs('outsider', { step: 2 });

    expect(screen.view().data).toEqual({});
    expect(actionNames(screen)).not.toContain('complete');
  });
});

describe('шаг программы — гость и посторонний', () => {
  test('гость: данных нет, тело и заголовки не читаются', async () => {
    const { kit, screen } = await openAs('guest', { step: 1 });

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
    expect(callsOf(kit, 'getStreamLessonSteps')).toEqual([]);
  });
});

describe('шаг программы — листание', () => {
  test('«След.» и «Пред.» — тот же экран с соседним шагом того же урока', async () => {
    const { screen } = await openAs('mentor', { step: 2 });

    expect(await screen.act({ action: 'next', revision: 1, trace })).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(3),
      }),
    );
    const again = await openAs('mentor', { step: 2 });
    expect(
      await again.screen.act({ action: 'prev', revision: 1, trace }),
    ).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(1),
      }),
    );
  });

  test('единственный шаг урока — листания нет, место 1 из 1', async () => {
    const { screen } = await openAs('mentor', { lesson: 2, step: 4 });

    expect(actionNames(screen)).toEqual(['toLesson']);
    expect(screen.view().data).toMatchObject({
      step: { place: { position: { index: 0, total: 1 } } },
    });
  });

  test('студент: «Пред.» ведёт на пройденный шаг без проверки доступа', async () => {
    const { screen } = await openAs('student', { step: 2 });

    expect(await screen.act({ action: 'prev', revision: 1, trace })).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(1),
      }),
    );
  });
});

/** Студент на шаге `step` с деревом «дошёл до шага» и заданным ответом `completeStep`. */
const completing = async (
  world: LearningWorld,
  at: { project?: number; lesson?: number; step: number },
) => {
  const kit = world.kit();
  const screen = await open(kit, 'student', at);
  return { kit, screen };
};

describe('шаг программы — «✅ Выполнено»: переходы по уровню (Р3-5)', () => {
  test('level step: команда с записью студента, потоком и шагом; переход — следующий шаг того же урока', async () => {
    const world = programWorld('student').withCompletion({
      level: 'step',
      currentStepId: stepId(3),
    });
    const { kit, screen } = await completing(world, { step: 2 });

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'completeStep').map((call) => call.input)).toEqual([
      { studentId: STUDENT_RECORD, streamId: STREAM, stepId: stepId(2) },
    ]);
    expect(outcome).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(3),
      }),
    );
  });

  test('level lesson: переход на stepDone урока с проектом и уроком завершённого шага', async () => {
    const world = programWorld('student')
      .withTree(treeAtStep(3))
      .withCompletion({
        level: 'lesson',
        currentStepId: stepId(4),
        completedLessonId: lessonId(1),
      });
    const { screen } = await completing(world, { step: 3 });

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('stepDone', {
        streamId: STREAM,
        level: 'lesson',
        projectId: projectId(1),
        lessonId: lessonId(1),
      }),
    );
  });

  test('level project: переход на stepDone проекта', async () => {
    const world = programWorld('student')
      .withTree(treeAtStep(4))
      .withCompletion({
        level: 'project',
        currentStepId: stepId(5),
        completedProjectId: projectId(1),
      });
    const { screen } = await completing(world, { lesson: 2, step: 4 });

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('stepDone', {
        streamId: STREAM,
        level: 'project',
        projectId: projectId(1),
        lessonId: lessonId(2),
      }),
    );
  });

  test('level stream: переход на stepDone уровня program — программа пройдена', async () => {
    const world = programWorld('student')
      .withTree(treeAtStep(5))
      .withCompletion({ level: 'stream', completed: true });
    const { screen } = await completing(world, {
      project: 2,
      lesson: 3,
      step: 5,
    });

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('stepDone', {
        streamId: STREAM,
        level: 'program',
        projectId: projectId(2),
        lessonId: lessonId(3),
      }),
    );
  });
});

describe('шаг программы — «✅ Выполнено»: повтор без ошибки (R3)', () => {
  test('already_completed: исход stayed, карточка перечитана — «Пройден», «Выполнено» скрыто, «К текущему шагу» ведёт вперёд', async () => {
    const world = programWorld('student').withCompletion({
      level: 'already_completed',
      currentStepId: stepId(3),
    });
    const { kit, screen } = await completing(world, { step: 2 });
    const readsBefore = callsOf(kit, 'getStudentProgress').length;
    // Шаг уже отмечен в другом окне: дерево, которое увидит перечитывание.
    world.withTree(treeAtStep(3));

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getStudentProgress').length).toBeGreaterThan(
      readsBefore,
    );
    expect(screen.view().data).toMatchObject({
      step: { status: 'completed' },
      currentStep: {
        projectId: projectId(1),
        lessonId: lessonId(1),
        stepId: stepId(3),
      },
    });
    expect(screen.view().data).not.toHaveProperty('step.completion');
    expect(actionNames(screen)).not.toContain('complete');
    expect(actionNames(screen)).toContain('toCurrent');
  });

  test('повтор на последнем шаге программы: остаёмся на карточке «Пройден», кнопок прохождения нет', async () => {
    const world = programWorld('student')
      .withTree(treeAtStep(5))
      .withCompletion({ level: 'already_completed', currentStepId: stepId(5) });
    const { screen } = await completing(world, {
      project: 2,
      lesson: 3,
      step: 5,
    });
    world.withTree(FINISHED_TREE);

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({ step: { status: 'completed' } });
    expect(screen.view().data).not.toHaveProperty('step.completion');
    expect(screen.view().data).not.toHaveProperty('currentStep');
    expect(actionNames(screen)).toEqual(['toLesson']);
  });
});

describe('шаг программы — «✅ Выполнено»: отказы с причиной человеку (R10)', () => {
  test.each([
    [StudentErrors.STUDY_CLOSED.code, () => StudentErrors.STUDY_CLOSED.make()],
    [
      StudentErrors.STEP_NOT_CURRENT.code,
      () => StudentErrors.STEP_NOT_CURRENT.make(),
    ],
  ])(
    '%s: исход refused с caught, перехода нет, карточка прежняя',
    async (code, make) => {
      const world = programWorld('student').withCompletionRefusal(make());
      const { screen } = await completing(world, { step: 2 });
      const before = screen.view().data;

      const outcome = await screen.act({
        action: 'complete',
        revision: 1,
        trace,
      });

      expect(outcome).toMatchObject({
        kind: 'refused',
        refusal: { code, caught: true },
      });
      expect(screen.view().data).toEqual(before);
    },
  );

  test('прочие отказы домена не перехвачены: caught false — текст отказа даёт беседа', async () => {
    const world = programWorld('student').withCompletionRefusal(
      CoreErrors.ACCESS_DENIED.make({ rule: 'isSelf', denyMessage: 'Нет' }),
    );
    const { screen } = await completing(world, { step: 2 });

    const outcome = await screen.act({
      action: 'complete',
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
  });
});

describe('шаг программы — «▶️ К текущему шагу» и «📖 К уроку»', () => {
  test('студент вне текущего шага: переход — на текущий шаг дерева с потоком, проектом, уроком и шагом', async () => {
    const { screen } = await openAs('student', { step: 1 });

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

  test('«К текущему шагу» на другом уроке и проекте: адрес целиком из дерева', async () => {
    const kit = programWorld('student').withTree(treeAtStep(5)).kit();
    const screen = await open(kit, 'student', { step: 1 });

    expect(
      await screen.act({ action: 'toCurrent', revision: 1, trace }),
    ).toEqual(
      movedTo('programStep', {
        streamId: STREAM,
        projectId: projectId(2),
        lessonId: lessonId(3),
        stepId: stepId(5),
      }),
    );
  });

  test.each(['mentor', 'student'] as const)(
    '%s: «📖 К уроку» — урок шага с потоком, проектом и уроком',
    async (audience) => {
      const { screen } = await openAs(audience, { step: 1 });

      expect(
        await screen.act({ action: 'toLesson', revision: 1, trace }),
      ).toEqual(
        movedTo('programLesson', {
          streamId: STREAM,
          projectId: projectId(1),
          lessonId: lessonId(1),
        }),
      );
    },
  );
});
