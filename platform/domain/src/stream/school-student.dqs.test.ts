import { describe, expect, it } from 'bun:test';
import { SchoolStudentDqs } from './school-student.dqs';
import { StudentAr } from './student/student.ar';
import { STUDENT, stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

const OTHER_STUDENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const recordOf = (status: StudentState['status'], uuid = STUDENT) =>
  StudentAr.restore(stored(status, { uuid }));

describe('SchoolStudentDqs', () => {
  it.each(['enrolled', 'active'] as const)(
    'живая запись (%s) — студент школы, запись отдаётся',
    (status) => {
      const record = recordOf(status);
      const dqs = new SchoolStudentDqs([
        recordOf('abandoned', OTHER_STUDENT),
        record,
      ]);

      expect(dqs.isStudent()).toBe(true);
      expect(dqs.liveRecord()).toBe(record);
    },
  );

  it.each([
    'abandoned',
    'advanced',
    'not_advanced',
    'requested',
    'declined',
  ] as const)(
    'запись %s — не студент школы (заявка и отклонённая не «живые»)',
    (status) => {
      const dqs = new SchoolStudentDqs([recordOf(status)]);

      expect(dqs.isStudent()).toBe(false);
      expect(dqs.liveRecord()).toBeUndefined();
    },
  );

  it('записей нет — не студент школы', () => {
    expect(new SchoolStudentDqs([]).isStudent()).toBe(false);
  });
});
