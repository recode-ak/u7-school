import { describe, expect, test } from 'bun:test';
import { ProgramStepScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  lessonId,
  movedTo,
  PROGRAM_SUBJECTS,
  type ProgramAudience,
  programWorld,
  projectId,
  stepId,
  streamId,
  subjectContext,
} from '../learning-world.test-kit';

// Код шага программы: тело читает `getStreamStep` — ментору любой шаг снимка,
// студенту только шаг не `locked`; гость и закрытый шаг UC не зовут (первый
// рубеж, домен отказал бы всё равно — второй). Отказ UC после найденного шага —
// отказ экрана, а не показ без тела (ERR-07).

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
  test('текстовый шаг: крошки до урока, заголовок, место, тело из getStreamStep', async () => {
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
    expect(actionNames(screen)).toEqual(['prev', 'next']);
  });

  test('шаг найден — «📖 К программе» скрыт', async () => {
    const { screen } = await openAs('mentor', { step: 1 });

    expect(actionNames(screen)).not.toContain('toProgram');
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

describe('шаг программы — студент потока', () => {
  test('пройденный шаг: тело есть, «Пред.» нет, «След.» — на текущий', async () => {
    const { kit, screen } = await openAs('student', { step: 1 });

    expect(screen.view().data).toMatchObject({
      step: {
        title: 'Что такое переменная',
        place: { position: { index: 0, total: 3 }, nextId: stepId(2) },
        body: { kind: 'text' },
      },
    });
    expect(actionNames(screen)).toEqual(['next']);
    expect(callsOf(kit, 'getStreamStep')).toHaveLength(1);
  });

  test('текущий шаг перед закрытым: «След.» скрыта и nextId в данных нет, «Пред.» есть', async () => {
    const { screen } = await openAs('student', { step: 2 });

    expect(screen.view().data).toMatchObject({
      step: {
        body: { kind: 'code' },
        place: { position: { index: 1, total: 3 }, prevId: stepId(1) },
      },
    });
    expect('nextId' in stepData(screen).place).toBe(false);
    expect(actionNames(screen)).toEqual(['prev']);
  });

  test('закрытый шаг: данных нет, getStreamStep не вызывался', async () => {
    const { kit, screen } = await openAs('student', { step: 3 });

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
  });

  test('шаг есть в снимке, но нет в дереве студента — данных нет, getStreamStep не вызывался', async () => {
    const kit = programWorld('student').withTree({ projects: [] }).kit();

    const screen = await open(kit, 'student', { step: 1 });

    expect(screen.view().data).toEqual({});
    expect(callsOf(kit, 'getStreamStep')).toEqual([]);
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

    expect(actionNames(screen)).toEqual([]);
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
