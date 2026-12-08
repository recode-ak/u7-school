import { describe, expect, it } from 'bun:test';
import { GroupExclusionsDqs } from './group-exclusions.dqs';
import { StudentAr } from './student/student.ar';
import { STUDENT, stored, USER } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { STUDENT_GROUP_KEY } from './student-group.const';
import type { GroupBasisFacts } from './student-group.types';

// Ветки самих оснований (роли, выпускники, удалённые темы) — в
// `group-bases.dqs.test.ts`; здесь — вывод исключения: цель, «основание есть —
// не исключать», «записи нет».

const STREAM_A = 'a1111111-1111-4111-8111-111111111111';
const STREAM_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const NO_FACTS: GroupBasisFacts = {
  schoolRoles: [],
  removedTopicStreamIds: new Set(),
  admittedByOrganizer: false,
};

const recordOf = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) => StudentAr.restore(stored(status, { uuid: STUDENT, ...extra }));

describe('GroupExclusionsDqs', () => {
  it('запись выбыла, оснований нет — исключить пользователя записи', () => {
    const left = recordOf('abandoned');

    expect(new GroupExclusionsDqs(left, [left], NO_FACTS).exclusions()).toEqual(
      [{ community: STUDENT_GROUP_KEY, person: USER }],
    );
  });

  it('ушёл из потока A, в потоке B учится — исключать некого', () => {
    const left = recordOf('abandoned', { streamId: STREAM_A });
    const other = recordOf('active', {
      uuid: OTHER_STUDENT,
      streamId: STREAM_B,
    });

    expect(
      new GroupExclusionsDqs(left, [left, other], NO_FACTS).exclusions(),
    ).toEqual([]);
  });

  it('ушёл из обоих потоков (A и B) — одна цель исключения', () => {
    const left = recordOf('abandoned', { streamId: STREAM_A });
    const other = recordOf('abandoned', {
      uuid: OTHER_STUDENT,
      streamId: STREAM_B,
    });

    expect(
      new GroupExclusionsDqs(left, [left, other], NO_FACTS).exclusions(),
    ).toEqual([{ community: STUDENT_GROUP_KEY, person: USER }]);
  });

  it('записи нет — исключать некого', () => {
    expect(
      new GroupExclusionsDqs(undefined, [], NO_FACTS).exclusions(),
    ).toEqual([]);
  });
});
