import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { StartSessionUc } from './start-session.uc';
import {
  inSession,
  MINUTE,
  makeEnv,
  OTHER_STREAM,
  openSession,
  owner,
  REQ,
  STREAM,
  STUDENT,
  stranger,
  streamOf,
  studentState,
  T0,
  USER,
  withStep,
} from './student-uc.fixture';

// «Начать занятие»: Policy isSelf; студент принадлежит потоку входа. Правила
// занятия (таймер, закрытие истёкшего, сброс отметок) — `student.ar.test.ts`;
// здесь — вход, выход, сохранение и отказы Def.

let env: ReturnType<typeof makeEnv>;
const uc = () => new StartSessionUc(env.deps, StreamModuleDef);
const run = (caller: Caller<StreamUser> = owner, streamId = STREAM) =>
  uc().handle({ streamId, studentId: STUDENT }, caller, REQ);
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(withStep());
});

describe('StartSessionUc', () => {
  it('начинает занятие: reused false, запись сохранена с открытым занятием', async () => {
    expect(expectOk(await run())).toEqual({ startedAt: T0, reused: false });

    expect(stored().studySessions).toMatchObject([
      { startedAt: T0, lastActionAt: T0, idleMinutes: 60 },
    ]);
    expect(stored().studySessions?.[0]?.endedAt).toBeUndefined();
    expect(env.students.saved).toHaveLength(1);
    expect(env.ctx.published).toEqual([]);
  });

  it('занятие уже идёт — reused true, startedAt прежний, таймер сброшен', async () => {
    env.seedStudents(inSession());
    env.ctx.setNow(T0 + 10 * MINUTE);

    expect(expectOk(await run())).toEqual({ startedAt: T0, reused: true });

    expect(stored().studySessions).toMatchObject([
      { startedAt: T0, lastActionAt: T0 + 10 * MINUTE },
    ]);
  });

  it('запись закрыта — STUDENT_STUDY_CLOSED, запись не меняется', async () => {
    env.seedStudents(studentState('abandoned'));

    const error = expectErr(await run(), 'STUDENT_STUDY_CLOSED');

    expect(error.kind).toBe('conflict');
    expect(env.students.saved).toEqual([]);
  });

  it('студента нет в потоке входа — STUDENT_NOT_FOUND', async () => {
    const error = expectErr(
      await run(owner, OTHER_STREAM),
      'STUDENT_NOT_FOUND',
    );
    expect(error.kind).toBe('not_found');
  });
});

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const OTHER_OPENED = T0 - 20 * MINUTE;
const seedOther = () => {
  env.seedStreams(
    streamOf('active'),
    streamOf('active', { uuid: OTHER_STREAM }),
  );
  env.seedStudents(
    withStep(),
    withStep({
      uuid: OTHER_STUDENT,
      streamId: OTHER_STREAM,
      studySessions: [openSession(OTHER_OPENED)],
    }),
  );
};

describe('StartSessionUc — автосмена занятия', () => {
  it('занятие идёт в другом потоке — закрыто, выход с closedElsewhere, сначала сохранена другая запись', async () => {
    seedOther();

    expect(expectOk(await run())).toEqual({
      startedAt: T0,
      reused: false,
      closedElsewhere: {
        streamId: OTHER_STREAM,
        startedAt: OTHER_OPENED,
        endedAt: T0,
        durationMinutes: 20,
        steps: 0,
      },
    });

    expect(env.students.saved.map((s) => s.uuid)).toEqual([
      OTHER_STUDENT,
      STUDENT,
    ]);
    expect(
      env.students.restoredOrThrow(OTHER_STUDENT).snapshot().studySessions,
    ).toMatchObject([{ endedAt: T0, closedBy: 'self' }]);
    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.sessionClosed',
        {
          studentId: OTHER_STUDENT,
          userId: USER,
          streamId: OTHER_STREAM,
          closedBy: 'self',
          startedAt: OTHER_OPENED,
          endedAt: T0,
          durationMinutes: 20,
          steps: 0,
        },
      ],
    ]);
  });

  it('целевая запись не начала поток (enrolled) — STUDENT_STREAM_NOT_STARTED, другое занятие не тронуто', async () => {
    seedOther();
    env.seedStudents(studentState('enrolled'));

    expectErr(await run(), 'STUDENT_STREAM_NOT_STARTED');

    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
    expect(env.students.restoredOrThrow(OTHER_STUDENT).hasOpenSession()).toBe(
      true,
    );
  });
});

describe('StartSessionUc — права (isSelf)', () => {
  it('чужой студент — ACCESS_DENIED, запись не меняется', async () => {
    expectErr(await run(stranger), 'ACCESS_DENIED');
    expect(stored()).toEqual(withStep());
    expect(env.students.saved).toEqual([]);
  });
});
