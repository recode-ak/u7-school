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
  STUDENT,
  studentState,
  system,
  USER,
} from './student-uc.fixture';

// Кого исключить из группы студентов — query по событию `student.abandoned`
// (потребитель — реакция сообщества `studentExclusion`, D-UI-59). Вызывается
// без субъекта, поэтому читает текущее состояние: цель — из записи студента,
// вернувшегося не исключает. Ветки правила — в тесте `GroupExclusionsDqs`.

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

let env: ReturnType<typeof makeEnv>;

const ask = (
  studentId = STUDENT,
  caller: typeof system | typeof mentor = system,
) =>
  new ListGroupExclusionsUc(env.deps, StreamModuleDef).handle(
    { studentId },
    caller,
    REQ,
  );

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

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.seedStudents(studentState('abandoned'));

    const res = await ask(STUDENT, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
  });
});
