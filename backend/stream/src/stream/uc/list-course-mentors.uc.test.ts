import { beforeEach, describe, expect, it } from 'bun:test';
import {
  CourseModuleDef,
  GetCoursesIncludingModuleUcDef,
} from '@u7-scl/domain/course/contract';
import {
  ListCourseMentorsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { CoreErrors, ok } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import { expectErr, expectOk, StubFacade } from 'dmg-core/testing';
import { ListCourseMentorsUc } from './list-course-mentors.uc';
import {
  MENTOR_ID,
  MODULE,
  makeEnv,
  mentor,
  OTHER_ID,
  REQ,
  state,
  system,
} from './stream-uc.fixture';

// Менторы курса (Р-10): потоки всех статусов → различные модули → один вызов
// `GetCoursesIncludingModule` на модуль → менторы потоков модулей курса.

const COURSE = 'c0000000-0000-4000-8000-000000000001';
const MODULE_2 = '5a5a5a5a-5a5a-45a5-85a5-5a5a5a5a5a5a';
const MODULE_OTHER = '9a9a9a9a-9a9a-49a9-89a9-9a9a9a9a9a9a';
const MENTOR_3 = '88888888-8888-4888-8888-888888888888';
const S = (n: number) =>
  `0b6f2c1e-8a4d-4f3b-9c2e-${String(n).padStart(12, '0')}`;

let env: ReturnType<typeof makeEnv>;

/** Фасад курсов: модули из `including` входят в курс, остальные — нет. */
const courseOf = (including: string[]) =>
  new StubFacade(CourseModuleDef).answer(
    GetCoursesIncludingModuleUcDef,
    ({ moduleId, courseIds }) =>
      ok({ courseIds: including.includes(moduleId) ? courseIds : [] }),
  );

const ucWith = (course: ReturnType<typeof courseOf>) =>
  new ListCourseMentorsUc(
    { ...env.deps, facades: new ModuleFacades([course]) },
    StreamModuleDef,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('ListCourseMentorsUc', () => {
  it('менторы потоков модулей курса без повторов', async () => {
    env.answerWith(
      state('completed', { uuid: S(1), moduleId: MODULE, mentorId: MENTOR_ID }),
      state('active', { uuid: S(2), moduleId: MODULE_2, mentorId: OTHER_ID }),
      state('archived', { uuid: S(3), moduleId: MODULE, mentorId: MENTOR_ID }),
    );

    const res = expectOk(
      await ucWith(courseOf([MODULE, MODULE_2])).handle(
        { courseId: COURSE },
        system,
        REQ,
      ),
    );

    expect(
      [...res].sort((a, b) => a.mentorId.localeCompare(b.mentorId)),
    ).toEqual([{ mentorId: MENTOR_ID }, { mentorId: OTHER_ID }]);
  });

  it('модуль другого курса не попадает: его ментор не в ответе', async () => {
    env.answerWith(
      state('active', { uuid: S(1), moduleId: MODULE, mentorId: MENTOR_ID }),
      state('active', {
        uuid: S(2),
        moduleId: MODULE_OTHER,
        mentorId: MENTOR_3,
      }),
    );

    const res = expectOk(
      await ucWith(courseOf([MODULE])).handle(
        { courseId: COURSE },
        system,
        REQ,
      ),
    );

    expect(res).toEqual([{ mentorId: MENTOR_ID }]);
  });

  it('exceptUserId исключает ментора', async () => {
    env.answerWith(
      state('active', { uuid: S(1), moduleId: MODULE, mentorId: MENTOR_ID }),
      state('active', { uuid: S(2), moduleId: MODULE, mentorId: OTHER_ID }),
    );

    const res = expectOk(
      await ucWith(courseOf([MODULE])).handle(
        { courseId: COURSE, exceptUserId: MENTOR_ID },
        system,
        REQ,
      ),
    );

    expect(res).toEqual([{ mentorId: OTHER_ID }]);
  });

  it('нет потоков — пустой массив, фасад не вызывается', async () => {
    env.answerWith();
    const course = courseOf([MODULE]);

    const res = expectOk(
      await ucWith(course).handle({ courseId: COURSE }, system, REQ),
    );

    expect(res).toEqual([]);
    expect(course.received).toEqual([]);
  });

  it('фасад курсов — по одному вызову на различный модуль, с courseIds: [courseId]', async () => {
    env.answerWith(
      state('active', { uuid: S(1), moduleId: MODULE, mentorId: MENTOR_ID }),
      state('active', { uuid: S(2), moduleId: MODULE, mentorId: OTHER_ID }),
      state('active', { uuid: S(3), moduleId: MODULE_2, mentorId: MENTOR_3 }),
    );
    const course = courseOf([MODULE, MODULE_2]);

    expectOk(await ucWith(course).handle({ courseId: COURSE }, system, REQ));

    expect(course.received).toHaveLength(2);
    expect(
      course.received
        .map((call) => call.input as { moduleId: string })
        .sort((a, b) => a.moduleId.localeCompare(b.moduleId)),
    ).toEqual(
      [MODULE, MODULE_2]
        .sort()
        .map((moduleId) => ({ moduleId, courseIds: [COURSE] })),
    );
  });

  it('ошибка фасада курсов — ответ UC', async () => {
    env.answerWith(
      state('active', { uuid: S(1), moduleId: MODULE, mentorId: MENTOR_ID }),
    );
    const failing = new StubFacade(CourseModuleDef).answer(
      GetCoursesIncludingModuleUcDef,
      () => CoreErrors.SERVER_INTERNAL.err(),
    );

    const res = await ucWith(failing).handle({ courseId: COURSE }, system, REQ);

    expectErr(res, 'SERVER_INTERNAL');
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.answerWith();

    const res = await ucWith(courseOf([])).handle(
      { courseId: COURSE },
      mentor as never,
      REQ,
    );

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });

  it('Def: query только для system', () => {
    expect(ListCourseMentorsUcDef).toMatchObject({
      name: 'listCourseMentors',
      type: 'query',
      callers: ['system'],
    });
  });
});
