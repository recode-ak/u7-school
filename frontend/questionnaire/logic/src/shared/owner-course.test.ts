import { describe, expect, test } from 'bun:test';
import { CourseErrors, GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { err } from 'dmg-core';
import {
  COURSE_ID,
  COURSE_TITLE,
  readsOf,
} from '../questionnaire-world.test-kit';
import { OwnerCourse } from './owner-course';

// Разбор `ownerInfo` события анкеты: модуль анкет данные владельца не
// толкует, а экран и уведомления берут из них только курс. Курсом считается
// непустая строка `courseId`; остальное — «курса нет».

describe('курс владельца анкеты — ownerInfo', () => {
  test('courseId — непустая строка: он и есть курс, прочие ключи не мешают', () => {
    expect(OwnerCourse.idOf({ courseId: COURSE_ID, context: 'wish' })).toBe(
      COURSE_ID,
    );
  });

  test.each([
    ['ключа нет', {}],
    ['пустая строка', { courseId: '' }],
    ['число', { courseId: 42 }],
    ['null', { courseId: null }],
    ['массив', { courseId: [COURSE_ID] }],
  ])('courseId: %s — курса нет', (_, ownerInfo) => {
    expect(OwnerCourse.idOf(ownerInfo)).toBeUndefined();
  });
});

describe('курс владельца анкеты — название', () => {
  test('курс есть и читается — его название', async () => {
    const stub = readsOf();

    expect(await OwnerCourse.titleOf({ courseId: COURSE_ID }, stub.read)).toBe(
      COURSE_TITLE,
    );
  });

  test('курса в ownerInfo нет — названия нет, чтения не было', async () => {
    const stub = readsOf();

    expect(await OwnerCourse.titleOf({}, stub.read)).toBeUndefined();
    expect(stub.calls).toEqual([]);
  });

  test('курс не прочитался — названия нет, доставку это не отменяет', async () => {
    const stub = readsOf().answer(
      GetCourseUcDef,
      err(CourseErrors.NOT_FOUND.make({ courseId: COURSE_ID })),
    );

    expect(
      await OwnerCourse.titleOf({ courseId: COURSE_ID }, stub.read),
    ).toBeUndefined();
  });
});
