import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { EndSessionUc } from './end-session.uc';
import {
  closedSession,
  done,
  inSession,
  MINUTE,
  makeEnv,
  OTHER_STREAM,
  owner,
  REQ,
  STEP_1,
  STREAM,
  STUDENT,
  stranger,
  streamOf,
  studentState,
  T0,
  USER,
  withStep,
} from './student-uc.fixture';

// «Завершить занятие»: Policy isSelf. Итог (минуты, шаги), закрытие и событие
// `sessionClosed` — правило `StudentAr.endSession`; здесь — вход, выход UC,
// сохранение, событие в UoW и отказы Def.

let env: ReturnType<typeof makeEnv>;
const uc = () => new EndSessionUc(env.deps, StreamModuleDef);
const run = (caller: Caller<StreamUser> = owner, streamId = STREAM) =>
  uc().handle({ streamId, studentId: STUDENT }, caller, REQ);
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(inSession());
});

describe('EndSessionUc', () => {
  it('закрывает занятие: итог в ответе, запись сохранена, событие sessionClosed в UoW', async () => {
    env.seedStudents(
      inSession({
        steps: [done(STEP_1, T0, T0 + 5 * MINUTE)],
      }),
    );
    const at = T0 + 35 * MINUTE;
    env.ctx.setNow(at);

    expect(expectOk(await run())).toEqual({
      startedAt: T0,
      endedAt: at,
      durationMinutes: 35,
      steps: 1,
    });

    expect(stored().studySessions).toMatchObject([
      { startedAt: T0, endedAt: at, closedBy: 'self' },
    ]);
    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.sessionClosed',
        {
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          closedBy: 'self',
          startedAt: T0,
          endedAt: at,
          durationMinutes: 35,
          steps: 1,
        },
      ],
    ]);
  });

  it('занятие уже закрыто — STUDENT_SESSION_NOT_OPEN, запись не меняется, событий нет', async () => {
    env.seedStudents(
      withStep({ studySessions: [closedSession(T0, T0 + 5 * MINUTE, 'self')] }),
    );

    const error = expectErr(await run(), 'STUDENT_SESSION_NOT_OPEN');

    expect(error.kind).toBe('conflict');
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('запись закрыта — STUDENT_STUDY_CLOSED', async () => {
    env.seedStudents(studentState('advanced'));
    expectErr(await run(), 'STUDENT_STUDY_CLOSED');
    expect(env.students.saved).toEqual([]);
  });

  it('студента нет в потоке входа — STUDENT_NOT_FOUND', async () => {
    expectErr(await run(owner, OTHER_STREAM), 'STUDENT_NOT_FOUND');
  });
});

describe('EndSessionUc — права (isSelf)', () => {
  it('чужой студент — ACCESS_DENIED, запись не меняется', async () => {
    expectErr(await run(stranger), 'ACCESS_DENIED');
    expect(stored()).toEqual(inSession());
    expect(env.students.saved).toEqual([]);
  });
});
