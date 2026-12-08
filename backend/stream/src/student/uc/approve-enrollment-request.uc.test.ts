import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { ApproveEnrollmentRequestUc } from './approve-enrollment-request.uc';
import { GetStudentInactivityUc } from './get-student-inactivity.uc';
import {
  admin,
  DAY,
  issued,
  MODULE,
  makeEnv,
  mentor,
  OTHER_STREAM,
  otherMentor,
  owner,
  REQ,
  STEP_1,
  STREAM,
  STUDENT,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Одобрение заявки в идущий поток (ФР-1, критерий 2). Заявка — запись
// `requested`; решает ментор потока или админ (`canDecideRequest`). Правила
// `notStudyingElsewhere` и `streamHasSteps` — те же, что при записи; допуск
// к модулю при одобрении не перепроверяется. Первый шаг берётся из снимка
// потока в момент одобрения: синхронизация контента могла убрать шаг,
// записанный в заявку. Свою запись правило «живой записи» не считает —
// повторное «Принять» даёт REQUEST_NOT_PENDING, а не ALREADY_STUDYING.

const STALE_STEP = '99999999-9999-4999-8999-999999999999';
const OTHER_RECORD = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const APPROVED_AT = T0 + 10 * DAY;

let env: ReturnType<typeof makeEnv>;
const uc = () => new ApproveEnrollmentRequestUc(env.deps, StreamModuleDef);
const approve = (
  caller: Caller<StreamUser> = mentor,
  input: { streamId?: string; studentId?: string } = {},
) =>
  uc().handle({ streamId: STREAM, studentId: STUDENT, ...input }, caller, REQ);
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();

/** Ничего не записано и не опубликовано. */
const untouched = () => {
  expect(env.students.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

beforeEach(() => {
  env = makeEnv(APPROVED_AT);
  env.seedStreams(streamOf('active'));
  env.seedStudents(studentState('requested', { currentStepId: STALE_STEP }));
});

describe('ApproveEnrollmentRequestUc — одобрение', () => {
  it('ментор потока: заявка → active, первый шаг — текущий первый шаг снимка (не записанный в заявку), activeSince — «сейчас», enrolledAt — момент подачи', async () => {
    expect(expectOk(await approve())).toEqual({});

    expect(stored()).toMatchObject({
      status: 'active',
      currentStepId: STEP_1,
      steps: [issued(STEP_1, APPROVED_AT)],
      activeSince: APPROVED_AT,
      enrolledAt: T0,
    });
  });

  it('событие requestApproved { studentId, userId, streamId, moduleId } — единственное, enrolled нет', async () => {
    expectOk(await approve());

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.requestApproved',
        {
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          moduleId: MODULE,
        },
      ],
    ]);
  });

  it('админ, не ментор потока — одобряет', async () => {
    expectOk(await approve(admin));

    expect(stored().status).toBe('active');
  });

  it('допуск к модулю при одобрении не перепроверяется: курс не спрашивается', async () => {
    expectOk(await approve());

    expect(env.course.received).toEqual([]);
  });

  it('запись пользователя в другом потоке без живых (выбыл, пройден) не мешает', async () => {
    env.seedStudents(
      studentState('requested', { currentStepId: STALE_STEP }),
      studentState('abandoned', { uuid: OTHER_RECORD, streamId: OTHER_STREAM }),
    );

    expectOk(await approve());
  });

  it('бездействие считается от одобрения: через 5 дней getStudentInactivity = 5, хотя заявка подана на 10 дней раньше', async () => {
    expectOk(await approve());
    env.ctx.setNow(APPROVED_AT + 5 * DAY);

    const res = expectOk(
      await new GetStudentInactivityUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT },
        owner,
        REQ,
      ),
    );

    expect(res).toMatchObject({ inProgress: true, inactiveDays: 5 });
  });
});

describe('ApproveEnrollmentRequestUc — отказы', () => {
  it.each([
    ['сам подавший заявку', owner],
    ['ментор чужого потока', otherMentor],
  ] as const)('%s — ACCESS_DENIED, ничего не записано', async (_, caller) => {
    expectErr(await approve(caller), 'ACCESS_DENIED');

    expect(stored().status).toBe('requested');
    untouched();
  });

  it('живая запись владельца в другом потоке — STUDENT_ALREADY_STUDYING, заявка остаётся, ничего не записано', async () => {
    env.seedStudents(
      studentState('requested', { currentStepId: STALE_STEP }),
      studentState('active', { uuid: OTHER_RECORD, streamId: OTHER_STREAM }),
    );

    const error = expectErr(await approve(), 'STUDENT_ALREADY_STUDYING');

    expect(error.kind).toBe('conflict');
    expect(stored().status).toBe('requested');
    untouched();
  });

  it('повторное «Принять» — STUDENT_REQUEST_NOT_PENDING (не ALREADY_STUDYING), запись прежняя', async () => {
    expectOk(await approve());
    const afterFirst = stored();
    const published = env.ctx.published.length;

    const error = expectErr(await approve(), 'STUDENT_REQUEST_NOT_PENDING');

    expect(error.kind).toBe('conflict');
    expect(stored()).toEqual(afterFirst);
    expect(env.ctx.published).toHaveLength(published);
  });

  it.each(['declined', 'abandoned', 'advanced'] as const)(
    'запись в статусе %s — STUDENT_REQUEST_NOT_PENDING',
    async (status) => {
      env.seedStudents(studentState(status));

      expectErr(await approve(), 'STUDENT_REQUEST_NOT_PENDING');

      untouched();
    },
  );

  it('снимок потока без шагов — STUDENT_NO_STEPS, заявка остаётся', async () => {
    env.seedStreams(streamOf('active', { contentSnapshot: [] }));

    expectErr(await approve(), 'STUDENT_NO_STEPS');

    expect(stored().status).toBe('requested');
    untouched();
  });

  it('запись другого потока — STUDENT_NOT_FOUND', async () => {
    env.seedStudents(studentState('requested', { streamId: OTHER_STREAM }));

    expectErr(await approve(), 'STUDENT_NOT_FOUND');
  });

  it('записи нет — STUDENT_NOT_FOUND; потока нет — STREAM_NOT_FOUND', async () => {
    expectErr(
      await approve(mentor, {
        studentId: '99999999-9999-4999-8999-999999999998',
      }),
      'STUDENT_NOT_FOUND',
    );
    expectErr(
      await approve(mentor, {
        streamId: '99999999-9999-4999-8999-999999999997',
      }),
      'STREAM_NOT_FOUND',
    );
  });
});
