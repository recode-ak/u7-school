import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { ContinueSessionUc } from './continue-session.uc';
import {
  closedSession,
  inSession,
  MINUTE,
  makeEnv,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  STUDENT,
  stranger,
  streamOf,
  studentState,
  T0,
  withStep,
} from './student-uc.fixture';

// «Продолжаю» (ответ на напоминание): Policy isSelf. Сброс таймера и отметок
// напоминаний — `StudentAr.continueSession`; здесь — вход, выход, сохранение, отказы.

let env: ReturnType<typeof makeEnv>;
const uc = () => new ContinueSessionUc(env.deps, StreamModuleDef);
const run = (caller: Caller<StreamUser> = owner, streamId = STREAM) =>
  uc().handle({ streamId, studentId: STUDENT }, caller, REQ);
const stored = () => env.students.restoredOrThrow(STUDENT).snapshot();

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(inSession());
});

describe('ContinueSessionUc', () => {
  it('продолжает занятие: таймер заново, в ответе — снимок idleMinutes, запись сохранена', async () => {
    env.seedStudents(
      inSession({
        studySessions: [
          {
            startedAt: T0,
            lastActionAt: T0,
            idleMinutes: 60,
            remindersSent: 1,
          },
        ],
      }),
    );
    env.ctx.setNow(T0 + 50 * MINUTE);

    expect(expectOk(await run())).toEqual({ idleMinutes: 60 });

    expect(stored().studySessions).toMatchObject([
      { startedAt: T0, lastActionAt: T0 + 50 * MINUTE, remindersSent: 0 },
    ]);
    expect(env.students.saved).toHaveLength(1);
    expect(env.ctx.published).toEqual([]);
  });

  it('занятие закрыто — STUDENT_SESSION_NOT_OPEN, запись не меняется', async () => {
    env.seedStudents(
      withStep({ studySessions: [closedSession(T0, T0 + 5 * MINUTE, 'self')] }),
    );

    const error = expectErr(await run(), 'STUDENT_SESSION_NOT_OPEN');

    expect(error.kind).toBe('conflict');
    expect(env.students.saved).toEqual([]);
  });

  it('запись закрыта — STUDENT_STUDY_CLOSED', async () => {
    env.seedStudents(studentState('abandoned'));
    expectErr(await run(), 'STUDENT_STUDY_CLOSED');
    expect(env.students.saved).toEqual([]);
  });

  it('студента нет в потоке входа — STUDENT_NOT_FOUND', async () => {
    expectErr(await run(owner, OTHER_STREAM), 'STUDENT_NOT_FOUND');
  });
});

describe('ContinueSessionUc — права (isSelf)', () => {
  it('чужой студент — ACCESS_DENIED, запись не меняется', async () => {
    expectErr(await run(stranger), 'ACCESS_DENIED');
    expect(stored()).toEqual(inSession());
    expect(env.students.saved).toEqual([]);
  });
});
