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

describe('StartSessionUc — права (isSelf)', () => {
  it('чужой студент — ACCESS_DENIED, запись не меняется', async () => {
    expectErr(await run(stranger), 'ACCESS_DENIED');
    expect(stored()).toEqual(withStep());
    expect(env.students.saved).toEqual([]);
  });
});
