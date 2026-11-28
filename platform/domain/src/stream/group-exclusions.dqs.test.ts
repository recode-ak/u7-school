import { describe, expect, it } from 'bun:test';
import { GroupExclusionsDqs } from './group-exclusions.dqs';
import { StudentAr } from './student/student.ar';
import { STUDENT, stored, USER } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { STUDENT_GROUP_KEY } from './student-group.const';

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const recordOf = (status: StudentState['status'], uuid = STUDENT) =>
  StudentAr.restore(stored(status, { uuid }));

describe('GroupExclusionsDqs', () => {
  it('запись выбыла, других живых нет — исключить пользователя записи', () => {
    const left = recordOf('abandoned');

    expect(new GroupExclusionsDqs(left, [left]).exclusions()).toEqual([
      { community: STUDENT_GROUP_KEY, person: USER },
    ]);
  });

  it('пользователь снова учится (другая живая запись) — исключать некого', () => {
    const left = recordOf('abandoned');
    const again = recordOf('enrolled', OTHER_STUDENT);

    expect(new GroupExclusionsDqs(left, [left, again]).exclusions()).toEqual(
      [],
    );
  });

  it('записи нет — исключать некого', () => {
    expect(new GroupExclusionsDqs(undefined, []).exclusions()).toEqual([]);
  });
});
