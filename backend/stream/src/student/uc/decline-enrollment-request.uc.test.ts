import { beforeEach, describe, expect, it } from 'bun:test';
import {
  DeclineEnrollmentRequestUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import type { StreamUser } from '../../stream.module';
import { DeclineEnrollmentRequestUc } from './decline-enrollment-request.uc';
import { EnrollStudentUc } from './enroll-student.uc';
import {
  admin,
  makeEnv,
  mentor,
  OTHER_STREAM,
  otherMentor,
  owner,
  REQ,
  STREAM,
  STUDENT,
  streamOf,
  studentState,
  USER,
} from './student-uc.fixture';

// Отклонение заявки в идущий поток (ФР-1а, критерий 2): запись `declined`,
// событие requestDeclined; правил нет — отклонить можно и при живой записи
// в другом потоке. После отклонения человек подаёт заявку снова — новой записью.

let env: ReturnType<typeof makeEnv>;
const uc = () => new DeclineEnrollmentRequestUc(env.deps, StreamModuleDef);
const REASON = 'Нет мест в группе';
const decline = (
  caller: Caller<StreamUser> = mentor,
  input: { streamId?: string; studentId?: string; reason?: string } = {},
) =>
  uc().handle(
    { streamId: STREAM, studentId: STUDENT, reason: REASON, ...input },
    caller,
    REQ,
  );
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(studentState('requested'));
});

describe('DeclineEnrollmentRequestUc', () => {
  it('ментор потока: заявка → declined с причиной, шагов нет, activeSince не ставится', async () => {
    expect(expectOk(await decline())).toEqual({});

    expect(stored().status).toBe('declined');
    expect(stored().declineReason).toBe(REASON);
    expect(stored().steps).toEqual([]);
    expect(stored().activeSince).toBeUndefined();
  });

  it('событие requestDeclined { studentId, userId, streamId, reason } — единственное', async () => {
    expectOk(await decline());

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.requestDeclined',
        { studentId: STUDENT, userId: USER, streamId: STREAM, reason: REASON },
      ],
    ]);
  });

  describe('причина отказа — обязательна (вход)', () => {
    const parse = (input: Record<string, unknown>) =>
      v.safeParse(DeclineEnrollmentRequestUcDef.input, {
        streamId: STREAM,
        studentId: STUDENT,
        ...input,
      });

    it('без причины — отказ валидации входа', () => {
      expect(parse({}).success).toBe(false);
    });

    it.each([[''], ['   '], ['\n\t ']])(
      'причина %j — пустая после обрезки, отказ валидации входа',
      (reason) => {
        expect(parse({ reason }).success).toBe(false);
      },
    );

    it('причина обрезается по краям', () => {
      const res = parse({ reason: `  ${REASON}  ` });

      expect(res.success).toBe(true);
      expect(res.output).toMatchObject({ reason: REASON });
    });

    it('500 символов — принимается, 501 — отказ', () => {
      expect(parse({ reason: 'а'.repeat(500) }).success).toBe(true);
      expect(parse({ reason: 'а'.repeat(501) }).success).toBe(false);
    });
  });

  it('админ, не ментор потока — отклоняет', async () => {
    expectOk(await decline(admin));

    expect(stored().status).toBe('declined');
  });

  it('живая запись владельца в другом потоке отклонению не мешает', async () => {
    env.seedStudents(
      studentState('requested'),
      studentState('active', {
        uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        streamId: OTHER_STREAM,
      }),
    );

    expectOk(await decline());
  });

  it.each([
    ['сам подавший заявку', owner],
    ['ментор чужого потока', otherMentor],
  ] as const)(
    '%s — ACCESS_DENIED, запись и события не тронуты',
    async (_, caller) => {
      expectErr(await decline(caller), 'ACCESS_DENIED');

      expect(stored().status).toBe('requested');
      expect(env.students.saved).toEqual([]);
      expect(env.ctx.published).toEqual([]);
    },
  );

  it('повтор — STUDENT_REQUEST_NOT_PENDING (conflict), состояние прежнее', async () => {
    expectOk(await decline());
    const afterFirst = stored();
    const published = env.ctx.published.length;

    const error = expectErr(await decline(), 'STUDENT_REQUEST_NOT_PENDING');

    expect(error.kind).toBe('conflict');
    expect(stored()).toEqual(afterFirst);
    expect(env.ctx.published).toHaveLength(published);
  });

  it('запись другого потока — STUDENT_NOT_FOUND; записи нет — STUDENT_NOT_FOUND; потока нет — STREAM_NOT_FOUND', async () => {
    env.seedStudents(studentState('requested', { streamId: OTHER_STREAM }));
    expectErr(await decline(), 'STUDENT_NOT_FOUND');

    expectErr(
      await decline(mentor, {
        studentId: '99999999-9999-4999-8999-999999999998',
      }),
      'STUDENT_NOT_FOUND',
    );
    expectErr(
      await decline(mentor, {
        streamId: '99999999-9999-4999-8999-999999999997',
      }),
      'STREAM_NOT_FOUND',
    );
  });

  it('после отклонения enrollStudent создаёт новую запись requested (критерий 2): в потоке две записи', async () => {
    expectOk(await decline());

    const res = expectOk(
      await new EnrollStudentUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM },
        owner,
        REQ,
      ),
    );

    if (res.outcome !== 'requested') throw new Error(`исход ${res.outcome}`);
    expect(res.studentId).not.toBe(STUDENT);
    expect(
      env
        .rows()
        .filter((s) => s.belongsToStream(STREAM))
        .map((s) => s.snapshot().status)
        .sort(),
    ).toEqual(['declined', 'requested']);
    expect(
      env.students.restoredOrThrow(res.studentId).snapshot(),
    ).not.toHaveProperty('declineReason');
  });
});
