import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { GetStudentInactivityUc } from './get-student-inactivity.uc';
import {
  DAY,
  done,
  makeEnv,
  OTHER_STREAM,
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

// Дни без активности — то же вычисление, что у Job бездействия
// (`StudentAr.inactiveDays`), на момент запроса: без шагов — от зачисления,
// с шагом — от последнего шага. Запись должна относиться к потоку входа.

const AT = T0 + 7 * DAY;
let env: ReturnType<typeof makeEnv>;
const ask = (input: { streamId?: string; studentId?: string } = {}) =>
  new GetStudentInactivityUc(env.deps, StreamModuleDef).handle(
    { streamId: STREAM, studentId: STUDENT, ...input },
    owner,
    REQ,
  );

beforeEach(() => {
  env = makeEnv(AT);
  env.seedStreams(streamOf('active'));
});

describe('GetStudentInactivityUc', () => {
  it('шагов нет — дни от зачисления, запись учится', async () => {
    env.seedStudents(studentState('enrolled'));

    expect(expectOk(await ask())).toEqual({
      studentId: STUDENT,
      userId: USER,
      inProgress: true,
      inactiveDays: 7,
    });
  });

  it('шаг есть — дни от последнего шага', async () => {
    env.seedStudents(
      studentState('active', {
        steps: [done(STEP_1, T0, T0 + 4 * DAY)],
      }),
    );

    const res = expectOk(await ask());

    expect(res.inactiveDays).toBe(3);
    expect(res.inProgress).toBe(true);
  });

  it('выбывший студент — inProgress false, дни считаются так же', async () => {
    env.seedStudents(studentState('abandoned'));

    expect(expectOk(await ask())).toMatchObject({
      inProgress: false,
      inactiveDays: 7,
    });
  });

  it('записи нет — STUDENT_NOT_FOUND', async () => {
    env.seedStudents();

    expectErr(await ask(), 'STUDENT_NOT_FOUND');
  });

  it('запись другого потока — STUDENT_NOT_FOUND', async () => {
    env.seedStudents(studentState('enrolled', { streamId: OTHER_STREAM }));

    expectErr(await ask(), 'STUDENT_NOT_FOUND');
  });
});
