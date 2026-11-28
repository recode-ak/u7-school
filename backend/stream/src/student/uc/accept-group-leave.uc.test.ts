import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { AcceptGroupLeaveUc } from './accept-group-leave.uc';
import {
  makeEnv,
  mentor,
  REQ,
  STREAM,
  STUDENT,
  studentState,
  system,
  USER,
} from './student-uc.fixture';

// Уход из группы студентов (правка П-2): факт о студенте — событие на его
// записи, статус записи не меняется (уход из группы — не уход с потока).
// Не студент и выбывший — пустой успех, без событий.

let env: ReturnType<typeof makeEnv>;

const ask = (userId = USER, caller: typeof system | typeof mentor = system) =>
  new AcceptGroupLeaveUc(env.deps, StreamModuleDef).handle(
    { userId },
    caller,
    REQ,
  );

const events = () =>
  env.ctx.published.map((event) => [event.name, event.payload]);

beforeEach(() => {
  env = makeEnv();
});

describe('AcceptGroupLeaveUc', () => {
  it.each(['enrolled', 'active'] as const)(
    'живая запись (%s): событие leftGroup, статус не меняется',
    async (status) => {
      env.seedStudents(studentState(status));

      expect(expectOk(await ask())).toEqual({});

      expect(events()).toEqual([
        [
          'stream.student.leftGroup',
          { streamId: STREAM, studentId: STUDENT, userId: USER },
        ],
      ]);
      expect(env.students.restoredOrThrow(STUDENT).view().status).toBe(status);
      expect(env.students.restoredOrThrow(STUDENT).view().version).toBe(1);
    },
  );

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'выбывший (%s): пустой успех, событий и записи нет',
    async (status) => {
      env.seedStudents(studentState(status));

      expect(expectOk(await ask())).toEqual({});

      expect(events()).toEqual([]);
      expect(env.students.saved).toEqual([]);
    },
  );

  it('записи у пользователя нет — пустой успех', async () => {
    env.seedStudents();

    expect(expectOk(await ask())).toEqual({});
    expect(events()).toEqual([]);
    expect(env.students.saved).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStudents(studentState('active'));

    const res = await ask(USER, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
    expect(events()).toEqual([]);
  });
});
