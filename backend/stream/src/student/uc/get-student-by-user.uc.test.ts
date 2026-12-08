import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetStudentByUserUc } from './get-student-by-user.uc';
import {
  admin,
  makeEnv,
  OTHER_STREAM,
  owner,
  REQ,
  stranger,
  studentState,
  USER,
} from './student-uc.fixture';

// Перенос `api/student/get-student-by-user-uc.test.ts`: сначала живая запись
// (enrolled/active), иначе первая терминальная запись участника; заявка и
// отклонённая не отдаются (записи участника нет — NOT_FOUND).
// Выход — `StudentView`. Право — «сам или админ» (`canReadActive`): чужую
// запись по `userId` читать нельзя; свой вызов — все тесты ниже, где caller — владелец.

const OLD = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const LIVE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
let env: ReturnType<typeof makeEnv>;
const ask = (userId = USER, caller: Caller<StreamUser> = owner) =>
  new GetStudentByUserUc(env.deps, StreamModuleDef).handle(
    { userId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('GetStudentByUserUc', () => {
  it('возвращает живую запись, даже если терминальная лежит раньше', async () => {
    env.seedStudents(
      studentState('advanced', { uuid: OLD, streamId: OTHER_STREAM }),
      studentState('active', { uuid: LIVE }),
    );

    const view = expectOk(await ask());

    expect(view).toMatchObject({
      uuid: LIVE,
      status: 'active',
      inProgress: true,
    });
  });

  it('живой записи нет — первая терминальная', async () => {
    env.seedStudents(
      studentState('advanced', { uuid: OLD, streamId: OTHER_STREAM }),
      studentState('abandoned', { uuid: LIVE }),
    );

    expect(expectOk(await ask())).toMatchObject({
      uuid: OLD,
      status: 'advanced',
    });
  });

  it.each([['requested'], ['declined']] as const)(
    'только запись %s — STUDENT_NOT_FOUND: заявка и отклонённая не «запись студента»',
    async (status) => {
      env.seedStudents(studentState(status, { uuid: LIVE }));

      expectErr(await ask(), 'STUDENT_NOT_FOUND');
    },
  );

  it('заявка рядом с терминальной записью — отдаётся терминальная, не заявка', async () => {
    env.seedStudents(
      studentState('requested', { uuid: LIVE }),
      studentState('advanced', { uuid: OLD, streamId: OTHER_STREAM }),
    );

    expect(expectOk(await ask())).toMatchObject({
      uuid: OLD,
      status: 'advanced',
    });
  });

  it('отклонённая раньше терминальной записи не вытесняет её', async () => {
    env.seedStudents(
      studentState('declined', { uuid: LIVE }),
      studentState('abandoned', { uuid: OLD, streamId: OTHER_STREAM }),
    );

    expect(expectOk(await ask())).toMatchObject({
      uuid: OLD,
      status: 'abandoned',
    });
  });

  it('записей нет — STUDENT_NOT_FOUND', async () => {
    env.seedStudents();
    const error = expectErr(await ask(), 'STUDENT_NOT_FOUND');
    expect(error.kind).toBe('not_found');
  });
});

describe('GetStudentByUserUc — права', () => {
  it('администратор читает запись другого пользователя', async () => {
    env.seedStudents(studentState('active', { uuid: LIVE }));

    expect(expectOk(await ask(USER, admin))).toMatchObject({ uuid: LIVE });
  });

  it('чужой пользователь — ACCESS_DENIED, запись не отдаётся', async () => {
    env.seedStudents(studentState('active', { uuid: LIVE }));

    expectErr(await ask(USER, stranger), 'ACCESS_DENIED');
  });
});
