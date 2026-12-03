import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetStudentInStreamUc } from './get-student-in-stream.uc';
import {
  DAY,
  makeEnv,
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  STUDENT,
  stranger,
  studentState,
  T0,
} from './student-uc.fixture';

// Своя запись в потоке — для карточки (`canChooseNext`) и экрана «Что дальше?».
// Нет записи — пустой ответ, не ошибка. Запись выбирает `OwnStudentDqs`: та же
// самая новая запись потока, что и в `setNextPreference`.

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NEWEST = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

let env: ReturnType<typeof makeEnv>;
const ask = (caller: Caller<StreamUser> = owner, streamId = STREAM) =>
  new GetStudentInStreamUc(env.deps, StreamModuleDef).handle(
    { streamId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('GetStudentInStreamUc', () => {
  it('своя запись потока: вид студента с исходом и выбором', async () => {
    env.seedStudents(
      studentState('advanced', {
        completionDetails: { nextPreference: 'wants_repeat' },
      }),
    );

    const res = expectOk(await ask());

    expect(res.student).toMatchObject({
      uuid: STUDENT,
      streamId: STREAM,
      status: 'advanced',
      passed: true,
      outcome: { category: 'completed' },
      completionDetails: { nextPreference: 'wants_repeat' },
    });
  });

  it.each(['enrolled', 'active', 'abandoned'] as const)(
    'запись %s тоже отдаётся как есть: исход решает экран по виду',
    async (status) => {
      env.seedStudents(studentState(status));

      expect(expectOk(await ask()).student).toMatchObject({ status });
    },
  );

  it('записи в потоке нет — пустой ответ, не ошибка', async () => {
    env.seedStudents();

    expect(expectOk(await ask())).toEqual({});
  });

  it('запись пользователя в другом потоке не отдаётся', async () => {
    env.seedStudents(studentState('advanced', { streamId: OTHER_STREAM }));

    expect(expectOk(await ask())).toEqual({});
  });

  it('чужая запись того же потока не видна — пустой ответ', async () => {
    env.seedStudents(
      studentState('advanced', { uuid: OTHER_STUDENT, userId: OTHER_ID }),
    );

    expect(expectOk(await ask())).toEqual({});
  });

  it('чужой вызывающий не видит запись владельца', async () => {
    env.seedStudents(studentState('advanced'));

    expect(expectOk(await ask(stranger))).toEqual({});
  });

  it('две записи в потоке — самая новая по enrolledAt', async () => {
    env.seedStudents(
      studentState('abandoned'),
      studentState('advanced', { uuid: NEWEST, enrolledAt: T0 + DAY }),
    );

    expect(expectOk(await ask()).student?.uuid).toBe(NEWEST);
  });

  it('читает, а не пишет: ничего не записано и событий нет', async () => {
    env.seedStudents(studentState('advanced'));

    expectOk(await ask());

    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });
});
