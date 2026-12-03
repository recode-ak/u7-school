import { beforeEach, describe, expect, it } from 'bun:test';
import {
  STUDENT_GROUP_KEY,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { SchoolRole } from '@u7-scl/domain/user/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ListGroupExclusionsUc } from './list-group-exclusions.uc';
import {
  makeEnv,
  mentor,
  OTHER_STREAM,
  REQ,
  STUDENT,
  studentState,
  system,
  USER,
} from './student-uc.fixture';

// Кого исключить из группы студентов — query по событию `student.abandoned`
// (потребитель — реакция сообщества `studentExclusion`, D-UI-59). Вызывается
// без субъекта, поэтому читает текущее состояние: цель — из записи студента,
// вернувшегося не исключает, роли школы спрашивает у порта `school` по
// пользователю записи. Ветки оснований — в тестах `GroupBasesDqs`.

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

let env: ReturnType<typeof makeEnv>;

type RolesOf = (userId: string) => readonly SchoolRole[];

const ask = (
  studentId = STUDENT,
  caller: typeof system | typeof mentor = system,
  rolesOf: RolesOf = () => [],
) =>
  new ListGroupExclusionsUc(
    { ...env.deps, school: { organizerIds: () => [], rolesOf } },
    StreamModuleDef,
  ).handle({ studentId }, caller, REQ);

beforeEach(() => {
  env = makeEnv();
});

describe('ListGroupExclusionsUc', () => {
  it('запись выбыла — цель берётся из записи, ничего не записано', async () => {
    env.seedStudents(studentState('abandoned'));

    expect(expectOk(await ask())).toEqual([
      { community: STUDENT_GROUP_KEY, person: USER },
    ]);
    expect(env.students.saved).toEqual([]);
  });

  it('пользователь снова учится (другая живая запись) — пусто', async () => {
    env.seedStudents(
      studentState('abandoned'),
      studentState('enrolled', { uuid: OTHER_STUDENT }),
    );

    expect(expectOk(await ask())).toEqual([]);
  });

  it('записи нет — пусто, не ошибка', async () => {
    env.seedStudents();

    expect(expectOk(await ask())).toEqual([]);
  });

  it('у пользователя записи роль школы — пусто', async () => {
    env.seedStudents(studentState('abandoned'));

    const res = await ask(STUDENT, system, (userId) =>
      userId === USER ? ['ORGANIZER'] : [],
    );

    expect(expectOk(res)).toEqual([]);
  });

  it('роли спрашиваются по userId записи, а не по id записи', async () => {
    env.seedStudents(studentState('abandoned'));
    const asked: string[] = [];

    expectOk(
      await ask(STUDENT, system, (userId) => {
        asked.push(userId);
        return [];
      }),
    );

    expect(asked).toEqual([USER]);
  });

  it('ушёл, но выпускник другого потока (тема не удалена) — пусто', async () => {
    env.seedStudents(
      studentState('abandoned'),
      studentState('advanced', {
        uuid: OTHER_STUDENT,
        streamId: OTHER_STREAM,
        completionDetails: { nextPreference: 'undecided' },
      }),
    );

    expect(expectOk(await ask())).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStudents(studentState('abandoned'));

    const res = await ask(STUDENT, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
