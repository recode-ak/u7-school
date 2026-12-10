import { beforeEach, describe, expect, it } from 'bun:test';
import {
  type ContentSnapshot,
  CourseErrors,
  CourseModuleDef,
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  ModuleErrors,
} from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { type Caller, CoreErrors, ok } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import { expectErr, expectOk, StubFacade } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetCourseUsageUc } from './get-course-usage.uc';
import {
  guestRole,
  MENTOR_ID,
  makeEnv,
  OTHER_ID,
  REQ,
  SCHOOL,
  STEP_1,
  STEP_2,
  state,
} from './stream-uc.fixture';

// Проводка «использования курса»: курс и снимки модулей читаются через
// фасад `course` после Policy; потоки — `findAll`; расчёт — `CourseUsageDqs`
// (course-usage.dqs.test.ts): что считать потоком курса и проведённым, здесь
// не повторяется.

const COURSE = 'c0000000-0000-4000-8000-000000000001';
const MOD_A = '5a5a5a5a-5a5a-45a5-85a5-5a5a5a5a5a5a';
const MOD_B = '6b6b6b6b-6b6b-46b6-86b6-6b6b6b6b6b6b';
const MOD_BROKEN = '8d8d8d8d-8d8d-48d8-88d8-8d8d8d8d8d8d';
const MOD_GONE = '7c7c7c7c-7c7c-47c7-87c7-7c7c7c7c7c7c';
const S = (n: number) =>
  `0b6f2c1e-8a4d-4f3b-9c2e-${String(n).padStart(12, '0')}`;

const lessonOf = (n: number, steps: string[]) => ({
  lessonId: `2000000${n}-0000-4000-8000-000000000000`,
  lessonTitle: `Урок ${n}`,
  stepIds: steps,
});
/** Снимок: в модуле A три шага, в B — один. */
const SNAPSHOTS: Record<string, ContentSnapshot> = {
  [MOD_A]: [
    {
      projectId: '11111111-1111-4111-8111-111111111111',
      projectTitle: 'П',
      lessons: [lessonOf(1, [STEP_1, STEP_2]), lessonOf(2, [S(901)])],
    },
  ],
  [MOD_B]: [
    {
      projectId: '12121212-1212-4212-8212-121212121212',
      projectTitle: 'П',
      lessons: [lessonOf(3, [S(902)])],
    },
  ],
};

const courseView = (moduleIds: string[]) => ({
  uuid: COURSE,
  title: 'Курс',
  description: 'Описание курса',
  authorId: MENTOR_ID,
  status: 'published' as const,
  moduleIds,
  stages: [],
  createdAt: 1,
  updatedAt: 1,
  version: 0,
});

/** Фасад курсов: курс `moduleIds` (или «нет курса»), снимки — из `SNAPSHOTS`. */
const courseWith = (moduleIds: string[] | undefined) =>
  new StubFacade(CourseModuleDef)
    .answer(GetModuleSnapshotUcDef, ({ moduleId }) => {
      const snapshot = SNAPSHOTS[moduleId];
      return snapshot
        ? ok(snapshot)
        : moduleId === MOD_BROKEN
          ? CoreErrors.SERVER_INTERNAL.err()
          : ModuleErrors.NOT_FOUND.err({ moduleId });
    })
    .answer(GetCourseUcDef, ({ courseId }) =>
      moduleIds === undefined
        ? CourseErrors.NOT_FOUND.err({ courseId })
        : ok(courseView(moduleIds)),
    );

let env: ReturnType<typeof makeEnv>;
const ucWith = (course: ReturnType<typeof courseWith>) =>
  new GetCourseUsageUc(
    { ...env.deps, facades: new ModuleFacades([course]) },
    StreamModuleDef,
  );
const ask = (
  course: ReturnType<typeof courseWith>,
  caller: Caller<StreamUser> = guestRole,
) => ucWith(course).handle({ courseId: COURSE }, caller, REQ);

beforeEach(() => {
  env = makeEnv();
  env.answerWith(
    state('active', {
      uuid: S(1),
      moduleId: MOD_A,
      mentorId: MENTOR_ID,
      schoolId: SCHOOL,
    }),
    state('completed', { uuid: S(2), moduleId: MOD_B, mentorId: OTHER_ID }),
    state('enrollment', { uuid: S(3), moduleId: MOD_A, mentorId: OTHER_ID }),
  );
});

describe('GetCourseUsageUc', () => {
  it('сквозной: шаги — из снимков модулей курса, потоки — по moduleIds, набор не считается', async () => {
    const res = expectOk(await ask(courseWith([MOD_A, MOD_B])));

    expect(res).toEqual({ steps: 4, streams: 2, schools: 1, mentors: 2 });
  });

  it('читает курс по courseId и снимок каждого модуля курса — по одному разу', async () => {
    const course = courseWith([MOD_A, MOD_B]);

    expectOk(await ask(course));

    expect(course.received.map((call) => [call.def.name, call.input])).toEqual([
      ['getCourse', { courseId: COURSE }],
      ['getModuleSnapshot', { moduleId: MOD_A }],
      ['getModuleSnapshot', { moduleId: MOD_B }],
    ]);
  });

  it('курса нет — COURSE_NOT_FOUND', async () => {
    expectErr(await ask(courseWith(undefined)), 'COURSE_NOT_FOUND');
  });

  it('модуль без читаемого снимка пропущен: ответ без отказа, шаги — по остальным', async () => {
    const res = expectOk(await ask(courseWith([MOD_A, MOD_GONE])));

    expect(res.steps).toBe(3);
    expect(res.streams).toBe(1);
  });

  it('ошибка снимка, кроме «модуль не найден», — отказ UC', async () => {
    expectErr(await ask(courseWith([MOD_A, MOD_BROKEN])), 'SERVER_INTERNAL');
  });
});
