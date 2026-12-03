import { describe, expect, it } from 'bun:test';
import { GroupExclusionsDqs } from './group-exclusions.dqs';
import { StudentAr } from './student/student.ar';
import { STUDENT, stored, USER } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { STUDENT_GROUP_KEY } from './student-group.const';
import type { GroupBasisFacts } from './student-group.types';

// Ветки самих оснований — в `group-bases.dqs.test.ts`; здесь — вывод
// исключения: цель, «основание есть — не исключать», «записи нет».

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const OTHER_STREAM = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const NO_FACTS: GroupBasisFacts = {
  schoolRoles: [],
  removedTopicStreamIds: new Set(),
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

  it('пользователь снова учится (другая живая запись) — исключать некого', () => {
    const left = recordOf('abandoned');
    const again = recordOf('enrolled', { uuid: OTHER_STUDENT });

    expect(
      new GroupExclusionsDqs(left, [left, again], NO_FACTS).exclusions(),
    ).toEqual([]);
  });

  it('записи нет — исключать некого', () => {
    expect(
      new GroupExclusionsDqs(undefined, [], NO_FACTS).exclusions(),
    ).toEqual([]);
  });

  it('ушёл, но у него роль школы — исключать некого', () => {
    const left = recordOf('abandoned');
    const facts = { ...NO_FACTS, schoolRoles: ['MENTOR'] } as const;

    expect(new GroupExclusionsDqs(left, [left], facts).exclusions()).toEqual(
      [],
    );
  });

  it('ушёл, но выпускник другого потока, тема которого не удалена — исключать некого', () => {
    const left = recordOf('abandoned');
    const graduate = recordOf('advanced', {
      uuid: OTHER_STUDENT,
      streamId: OTHER_STREAM,
      completionDetails: { nextPreference: 'undecided' },
    });

    expect(
      new GroupExclusionsDqs(left, [left, graduate], NO_FACTS).exclusions(),
    ).toEqual([]);
  });

  it('выпускник без выбора, тему потока которого удалил бот, — основания нет, исключить', () => {
    const left = recordOf('abandoned');
    const graduate = recordOf('advanced', {
      uuid: OTHER_STUDENT,
      streamId: OTHER_STREAM,
      completionDetails: { nextPreference: 'undecided' },
    });
    const facts: GroupBasisFacts = {
      schoolRoles: [],
      removedTopicStreamIds: new Set([OTHER_STREAM]),
    };

    expect(
      new GroupExclusionsDqs(left, [left, graduate], facts).exclusions(),
    ).toEqual([{ community: STUDENT_GROUP_KEY, person: USER }]);
  });
});
