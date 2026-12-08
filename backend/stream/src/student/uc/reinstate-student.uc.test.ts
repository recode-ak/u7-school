import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { CompleteStepUc } from './complete-step.uc';
import { EnrollStudentUc } from './enroll-student.uc';
import { GetStudentInactivityUc } from './get-student-inactivity.uc';
import { MarkAbandonedUc } from './mark-abandoned.uc';
import { ReinstateStudentUc } from './reinstate-student.uc';
import { StartSessionUc } from './start-session.uc';
import {
  admin,
  DAY,
  done,
  issued,
  makeEnv,
  mentor,
  OTHER_STREAM,
  otherMentor,
  owner,
  REQ,
  STEP_1,
  STEP_2,
  STREAM,
  STUDENT,
  stranger,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Возврат выбывшего (ФР-4, ФР-5, критерий 4): ментор потока или админ
// (`canReinstate`, Policy раньше `fetch` и правил). Порядок правил: поток идёт
// (`streamRunning`) → у владельца нет живой записи в другом потоке
// (`notStudyingElsewhere`, своя запись не считается — повтор даёт
// NOT_ABANDONED, а не ALREADY_STUDYING). Шаг возобновления выбирает DCS по
// снимку потока; Ar и события — `student.ar.test.ts`, DCS — своим тестом.

const NOW = T0 + 10 * DAY;
const OTHER_RECORD = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NEW_A = 'e0000000-0000-4000-8000-0000000000a1';
const NEW_B = 'e0000000-0000-4000-8000-0000000000b2';

let env: ReturnType<typeof makeEnv>;
const uc = () => new ReinstateStudentUc(env.deps, StreamModuleDef);
const reinstate = (
  caller: Caller<StreamUser> = mentor,
  input: { streamId?: string; studentId?: string } = {},
) =>
  uc().handle({ streamId: STREAM, studentId: STUDENT, ...input }, caller, REQ);
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();
const left = (extra = {}) =>
  studentState('abandoned', {
    abandonDetails: { who: 'mentor', cause: 'by_mentor' },
    currentStepId: STEP_2,
    steps: [done(STEP_1, T0, T0 + DAY), issued(STEP_2, T0 + DAY)],
    notices: [{ kind: 'inactivity_warn_student', sentAt: T0 + 6 * DAY }],
    ...extra,
  });

/** Ничего не записано и не опубликовано. */
const untouched = () => {
  expect(env.students.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

beforeEach(() => {
  env = makeEnv(NOW);
  env.seedStreams(streamOf('active'));
  env.seedStudents(left());
});

describe('ReinstateStudentUc — возврат', () => {
  it.each([
    ['ментор потока', mentor],
    ['админ, не ментор потока', admin],
  ] as const)(
    '%s: abandoned → active, шаги и текущий шаг прежние, activeSince — «сейчас», notices пусты, abandonDetails нет',
    async (_, caller) => {
      expect(expectOk(await reinstate(caller))).toEqual({});

      expect(stored()).toMatchObject({
        status: 'active',
        currentStepId: STEP_2,
        steps: [done(STEP_1, T0, T0 + DAY), issued(STEP_2, T0 + DAY)],
        activeSince: NOW,
      });
      expect(stored().abandonDetails).toBeUndefined();
      expect(stored().notices ?? []).toEqual([]);
      expect(env.students.saved).toHaveLength(1);
    },
  );

  it('событие reinstated { studentId, userId, streamId } — единственное', async () => {
    expectOk(await reinstate());

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.reinstated',
        { studentId: STUDENT, userId: USER, streamId: STREAM },
      ],
    ]);
  });

  it.each([
    { who: 'self', cause: 'voluntary' },
    { who: 'mentor', cause: 'inactivity' },
    { who: 'mentor', cause: 'by_mentor' },
  ] as const)('уход причиной %o — возврат проходит', async (abandonDetails) => {
    env.seedStudents(left({ abandonDetails }));

    expectOk(await reinstate());

    expect(stored().status).toBe('active');
    expect(stored().abandonDetails).toBeUndefined();
  });

  it('допуск к модулю не перепроверяется: курс не спрашивается', async () => {
    expectOk(await reinstate());

    expect(env.course.received).toEqual([]);
  });

  it('заявка в другом потоке живой записью не считается — возврат проходит', async () => {
    env.seedStudents(
      left(),
      studentState('requested', {
        uuid: OTHER_RECORD,
        streamId: OTHER_STREAM,
      }),
    );

    expectOk(await reinstate());

    expect(stored().status).toBe('active');
  });
});

describe('ReinstateStudentUc — отказы', () => {
  it.each([
    ['сам студент', owner],
    ['ментор чужого потока', otherMentor],
    ['посторонний', stranger],
  ] as const)('%s — ACCESS_DENIED, ничего не записано', async (_, caller) => {
    expectErr(await reinstate(caller), 'ACCESS_DENIED');

    expect(stored().status).toBe('abandoned');
    untouched();
  });

  it.each(['enrollment', 'completed', 'archived'] as const)(
    'поток в статусе %s — STUDENT_RETURN_CLOSED, ничего не записано',
    async (status) => {
      env.seedStreams(streamOf(status));

      const error = expectErr(await reinstate(), 'STUDENT_RETURN_CLOSED');

      expect(error.kind).toBe('conflict');
      expect(stored().status).toBe('abandoned');
      untouched();
    },
  );

  it('живая запись владельца в другом потоке — STUDENT_ALREADY_STUDYING, ничего не записано', async () => {
    env.seedStudents(
      left(),
      studentState('active', { uuid: OTHER_RECORD, streamId: OTHER_STREAM }),
    );

    const error = expectErr(await reinstate(), 'STUDENT_ALREADY_STUDYING');

    expect(error.kind).toBe('conflict');
    expect(stored().status).toBe('abandoned');
    untouched();
  });

  it('поток не идёт раньше, чем чужая живая запись: RETURN_CLOSED, а не ALREADY_STUDYING', async () => {
    env.seedStreams(streamOf('completed'));
    env.seedStudents(
      left(),
      studentState('active', { uuid: OTHER_RECORD, streamId: OTHER_STREAM }),
    );

    expectErr(await reinstate(), 'STUDENT_RETURN_CLOSED');
  });

  it('повтор — STUDENT_NOT_ABANDONED (не ALREADY_STUDYING), запись и события прежние', async () => {
    expectOk(await reinstate());
    const afterFirst = stored();
    const published = env.ctx.published.length;

    const error = expectErr(await reinstate(), 'STUDENT_NOT_ABANDONED');

    expect(error.kind).toBe('conflict');
    expect(stored()).toEqual(afterFirst);
    expect(env.ctx.published).toHaveLength(published);
  });

  it.each([
    'active',
    'requested',
    'declined',
    'advanced',
    'not_advanced',
  ] as const)(
    'запись в статусе %s — STUDENT_NOT_ABANDONED, ничего не записано',
    async (status) => {
      env.seedStudents(studentState(status));

      expectErr(await reinstate(), 'STUDENT_NOT_ABANDONED');

      expect(stored().status).toBe(status);
      untouched();
    },
  );

  it('запись другого потока — STUDENT_NOT_FOUND', async () => {
    env.seedStudents(left({ streamId: OTHER_STREAM }));

    expectErr(await reinstate(), 'STUDENT_NOT_FOUND');
    untouched();
  });

  it('записи нет — STUDENT_NOT_FOUND; потока нет — STREAM_NOT_FOUND', async () => {
    expectErr(
      await reinstate(mentor, {
        studentId: '99999999-9999-4999-8999-999999999998',
      }),
      'STUDENT_NOT_FOUND',
    );
    expectErr(
      await reinstate(mentor, {
        streamId: '99999999-9999-4999-8999-999999999997',
      }),
      'STREAM_NOT_FOUND',
    );
  });
});

describe('ReinstateStudentUc — согласование с контентом', () => {
  it('текущий шаг удалён из снимка: текущим становится первый незавершённый шаг снимка, студент отмечает его без STEP_NOT_IN_STREAM', async () => {
    env.seedStreams(
      streamOf('active', {
        contentSnapshot: [
          {
            projectId: '11111111-1111-4111-8111-111111111111',
            projectTitle: 'Введение',
            lessons: [
              {
                lessonId: '22222222-2222-4222-8222-222222222222',
                lessonTitle: 'Урок 1',
                stepIds: [NEW_A, NEW_B],
              },
            ],
          },
        ],
      }),
    );
    env.seedStudents(
      left({ currentStepId: STEP_1, steps: [issued(STEP_1, T0)] }),
    );

    expectOk(await reinstate());

    expect(stored().currentStepId).toBe(NEW_A);
    expect(stored().steps).toContainEqual(issued(NEW_A, NOW));

    expectOk(
      await new StartSessionUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT },
        owner,
        REQ,
      ),
    );
    const step = expectOk(
      await new CompleteStepUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT, stepId: NEW_A },
        owner,
        REQ,
      ),
    );
    expect(step).toEqual({ level: 'step', currentStepId: NEW_B });
  });
});

describe('ReinstateStudentUc — бездействие от возврата', () => {
  it('getStudentInactivity через 3 дня после возврата = 3 (не от последнего шага 9 дней назад)', async () => {
    expectOk(await reinstate());
    env.ctx.setNow(NOW + 3 * DAY);

    const res = expectOk(
      await new GetStudentInactivityUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT },
        owner,
        REQ,
      ),
    );

    expect(res).toMatchObject({ inProgress: true, inactiveDays: 3 });
  });
});

describe('ReinstateStudentUc — слово своего потока (ФР-7 после возврата)', () => {
  const enroll = () =>
    new EnrollStudentUc(env.deps, StreamModuleDef).handle(
      { streamId: STREAM },
      owner,
      REQ,
    );
  const abandonAgain = async () =>
    expectOk(
      await new MarkAbandonedUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT, cause: 'by_mentor' },
        mentor,
        REQ,
      ),
    );

  it('вернувшийся: слово своего потока — STUDENT_ALREADY_STUDYING, новой записи нет', async () => {
    expectOk(await reinstate());
    const saved = env.students.saved.length;

    expectErr(await enroll(), 'STUDENT_ALREADY_STUDYING');

    expect(env.students.saved).toHaveLength(saved);
  });

  it('после нового ухода слово блокирует LEFT_THIS_STREAM; новый возврат разрешён, activeSince обновляется', async () => {
    expectOk(await reinstate());
    await abandonAgain();
    expectErr(await enroll(), 'STUDENT_LEFT_THIS_STREAM');

    env.ctx.setNow(NOW + 4 * DAY);
    expectOk(await reinstate());

    expect(stored().status).toBe('active');
    expect(stored().activeSince).toBe(NOW + 4 * DAY);
  });
});
