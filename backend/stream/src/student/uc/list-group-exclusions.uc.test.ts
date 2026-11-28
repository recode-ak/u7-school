import { beforeEach, describe, expect, it } from 'bun:test';
import {
  STUDENT_GROUP_KEY,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ListGroupExclusionsUc } from './list-group-exclusions.uc';
import {
  makeEnv,
  mentor,
  REQ,
  studentState,
  system,
  USER,
} from './student-uc.fixture';

// Кого исключить из группы студентов — query по событию `student.abandoned`
// (потребитель — реакция сообщества `studentExclusion`). Ответ всегда один:
// ушедший при любом уходе (Р-10; основания — п. 12а).

let env: ReturnType<typeof makeEnv>;

const ask = (userId = USER, caller: typeof system | typeof mentor = system) =>
  new ListGroupExclusionsUc(env.deps, StreamModuleDef).handle(
    { userId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('ListGroupExclusionsUc', () => {
  it('ровно ушедший из группы студентов, ничего не записано', async () => {
    env.seedStudents(studentState('abandoned'));

    expect(expectOk(await ask())).toEqual([
      { community: STUDENT_GROUP_KEY, person: USER },
    ]);
    expect(env.students.saved).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    const res = await ask(USER, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
