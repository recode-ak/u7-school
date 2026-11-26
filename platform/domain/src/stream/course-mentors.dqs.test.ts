import { describe, expect, it } from 'bun:test';
import { CourseMentorsDqs } from './course-mentors.dqs';
import { StreamAr } from './stream/stream.ar';
import { stored } from './stream/stream.fixture';

// Менторы курса — получатели уведомлений: какие модули у потоков и какие
// менторы вели потоки модулей курса. Принадлежность модуля курсу решает
// модуль курсов (GetCoursesIncludingModule), здесь — толкование его ответов.

const COURSE = 'c0000000-0000-4000-8000-000000000001';
const OTHER_COURSE = 'c0000000-0000-4000-8000-000000000002';
const MODULE_A = '12345678-1234-4234-8234-123456789012';
const MODULE_B = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const MODULE_C = '9a9a9a9a-9a9a-49a9-89a9-9a9a9a9a9a9a';
const MENTOR_1 = '66666666-6666-4666-8666-666666666666';
const MENTOR_2 = '77777777-7777-4777-8777-777777777778';
const MENTOR_3 = '88888888-8888-4888-8888-888888888888';

const streamOf = (n: number, moduleId: string, mentorId: string) =>
  StreamAr.restore(
    stored('completed', {
      uuid: `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`,
      moduleId,
      mentorId,
    }),
  );

const streams = [
  streamOf(1, MODULE_A, MENTOR_1),
  streamOf(2, MODULE_B, MENTOR_2),
  streamOf(3, MODULE_C, MENTOR_3),
  streamOf(4, MODULE_A, MENTOR_1),
  streamOf(5, MODULE_B, MENTOR_1),
];

/** Ответы модуля курсов: A и B входят в курс, C — только в другой курс. */
const answers = [
  { moduleId: MODULE_A, courseIds: [COURSE] },
  { moduleId: MODULE_B, courseIds: [COURSE, OTHER_COURSE] },
  { moduleId: MODULE_C, courseIds: [OTHER_COURSE] },
];

describe('CourseMentorsDqs', () => {
  it('moduleIds — различные модули потоков: два потока одного модуля — один элемент', () => {
    expect(new CourseMentorsDqs(streams).moduleIds()).toEqual([
      MODULE_A,
      MODULE_B,
      MODULE_C,
    ]);
  });

  it('mentorIds — различные менторы потоков модулей курса; модуль другого курса не даёт ментора', () => {
    expect(new CourseMentorsDqs(streams).mentorIds(COURSE, answers)).toEqual([
      MENTOR_1,
      MENTOR_2,
    ]);
  });

  it('mentorIds — exceptUserId исключает ментора, остальные остаются', () => {
    expect(
      new CourseMentorsDqs(streams).mentorIds(COURSE, answers, MENTOR_1),
    ).toEqual([MENTOR_2]);
  });
});
