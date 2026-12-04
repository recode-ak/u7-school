import { describe, expect, test } from 'bun:test';
import { StreamProgramScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  LearningWorld,
  movedTo,
  OUTSIDER,
  PROGRAM_SUBJECTS,
  type ProgramAudience,
  programWorld,
  projectId,
  STUDENT,
  STUDENT_RECORD,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../learning-world.test-kit';

// Код корня программы: проекты — из снимка потока, аудитория — из ответов
// `getStream` (`canManage`) и `getActiveStudent` (DOM-18, D-72); студенту
// статусы и прогресс — из дерева `getStudentProgress`, без пересчёта.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const open = (kit: RuntimeKit, subject = VIEWER, id = STREAM) =>
  kit.runtime.open(
    StreamProgramScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(subject)),
  );

const openAs = (audience: ProgramAudience) => {
  const kit = programWorld(audience).kit();
  return open(kit, PROGRAM_SUBJECTS[audience]).then((screen) => ({
    kit,
    screen,
  }));
};

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const MENTOR_ROWS = [
  {
    projectId: projectId(1),
    title: 'Основы JavaScript',
    label: '1. Основы JavaScript',
    meta: '(2 урока)',
  },
  {
    projectId: projectId(2),
    title: 'Массивы',
    label: '2. Массивы',
    meta: '(1 урок)',
  },
];

describe('программа модуля — три аудитории', () => {
  test('ментор: проекты снимка с числом уроков, без статусов; дерево и запись студента не читаются', async () => {
    const { kit, screen } = await openAs('mentor');

    expect(screen.view().data).toStrictEqual({ projects: MENTOR_ROWS });
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
  });

  test('студент потока: статусы дерева и пройденные уроки из общего числа в подписи, числа уроков нет', async () => {
    const { kit, screen } = await openAs('student');

    expect(screen.view().data).toStrictEqual({
      projects: [
        {
          projectId: projectId(1),
          title: 'Основы JavaScript',
          label: '1. Основы JavaScript (0/2)',
          status: 'current',
        },
        {
          projectId: projectId(2),
          title: 'Массивы',
          label: '2. Массивы (0/1)',
          status: 'locked',
        },
      ],
    });
    expect(callsOf(kit, 'getActiveStudent').map((call) => call.input)).toEqual([
      { userId: STUDENT },
    ]);
    expect(
      callsOf(kit, 'getStudentProgress').map((call) => call.input),
    ).toMatchObject([{ studentId: STUDENT_RECORD }]);
  });

  test('гость: как у ментора — число уроков без статусов; прогресс не читается', async () => {
    const { kit, screen } = await openAs('guest');

    expect(screen.view().data).toStrictEqual({ projects: MENTOR_ROWS });
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
  });

  test('студент другого потока — гость этого: прогресс не читается', async () => {
    const { kit, screen } = await openAs('outsider');

    expect(screen.view().data).toStrictEqual({ projects: MENTOR_ROWS });
    expect(callsOf(kit, 'getStudentProgress')).toEqual([]);
    expect(callsOf(kit, 'getActiveStudent').map((call) => call.input)).toEqual([
      { userId: OUTSIDER },
    ]);
  });
});

describe('программа модуля — края', () => {
  test('пустой снимок — проектов нет', async () => {
    const kit = new LearningWorld()
      .withStream(streamOf(1, { contentSnapshot: [] }))
      .kit();

    const screen = await open(kit);

    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toStrictEqual({ projects: [] });
  });

  test('поток не найден — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(programWorld('guest').kit(), VIEWER, streamId(9));

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });

  test('отказ getStudentProgress у студента потока — экран закрыт его кодом, а не пустым списком', async () => {
    const kit = new LearningWorld()
      .withProgram()
      .withActive(STUDENT, STREAM)
      .kit();

    const screen = await open(kit, STUDENT);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STUDENT_NOT_FOUND' },
    });
  });

  test('ответ getStudentProgress без progress — отказ «поток не найден»: прогресс живёт в снимке потока', async () => {
    const kit = programWorld('student').withProgressGone().kit();

    const screen = await open(kit, STUDENT);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

describe('программа модуля — действия', () => {
  test('строка проекта — переход в проект с потоком и id', async () => {
    const { screen } = await openAs('mentor');

    const outcome = await screen.act({
      action: 'openProject',
      input: { projectId: projectId(2) },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('programProject', { streamId: STREAM, projectId: projectId(2) }),
    );
  });

  test('«⬅️ К потоку» — переход в карточку потока', async () => {
    const { screen } = await openAs('student');

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });

  test('действия: открыть проект и «К потоку»', async () => {
    const { screen } = await openAs('guest');

    expect(screen.view().actions.map((action) => action.name)).toEqual([
      'openProject',
      'toStream',
    ]);
  });
});

describe('программа модуля — длинная программа', () => {
  /** 24 проекта: на этой длине программа ломала строку экрана. */
  const LONG_SNAPSHOT = Array.from({ length: 24 }, (_, index) => ({
    projectId: projectId(index + 1),
    projectTitle: `Проект ${index + 1}: Тема ${index + 1}`,
    lessons: [],
  }));

  test('24 проекта — все строкой на экране: список не режется и не листается', async () => {
    const kit = new LearningWorld()
      .withStream(streamOf(1, { contentSnapshot: LONG_SNAPSHOT }))
      .kit();

    const screen = await open(kit);
    const projects = (
      screen.view().data as {
        projects: {
          projectId: string;
          title: string;
          label: string;
          meta: string;
        }[];
      }
    ).projects;

    expect(projects).toHaveLength(24);
    expect(projects[0]).toEqual({
      projectId: projectId(1),
      title: 'Тема 1',
      label: '1. Тема 1',
      meta: '(0 уроков)',
    });
    expect(projects[23]?.label).toBe('24. Тема 24');
  });
});
