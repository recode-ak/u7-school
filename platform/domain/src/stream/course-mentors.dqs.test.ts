import { describe, expect, it } from 'bun:test';
import { CourseMentorsDqs } from './course-mentors.dqs';
import { StreamAr } from './stream/stream.ar';
import { stored } from './stream/stream.fixture';

// Менторы курса для получателей уведомления (Р-10): какие модули у потоков и
// какие менторы вели потоки модулей курса. Принадлежность модуля курсу решает
// модуль курсов (GetCoursesIncludingModule), здесь — только выбор по списку.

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

describe('CourseMentorsDqs.moduleIds', () => {
  it('различные модули потоков: два потока одного модуля — один элемент', () => {
    const dqs = new CourseMentorsDqs([
      streamOf(1, MODULE_A, MENTOR_1),
      streamOf(2, MODULE_B, MENTOR_1),
      streamOf(3, MODULE_A, MENTOR_2),
    ]);

    expect(dqs.moduleIds()).toEqual([MODULE_A, MODULE_B]);
  });

  it('нет потоков — пусто', () => {
    expect(new CourseMentorsDqs([]).moduleIds()).toEqual([]);
  });
});

describe('CourseMentorsDqs.mentorIds', () => {
  const streams = [
    streamOf(1, MODULE_A, MENTOR_1),
    streamOf(2, MODULE_B, MENTOR_2),
    streamOf(3, MODULE_C, MENTOR_3),
    streamOf(4, MODULE_A, MENTOR_1),
    streamOf(5, MODULE_B, MENTOR_1),
  ];

  it('различные менторы потоков модулей из списка: ментор нескольких потоков — один раз', () => {
    expect(
      new CourseMentorsDqs(streams).mentorIds([MODULE_A, MODULE_B]),
    ).toEqual([MENTOR_1, MENTOR_2]);
  });

  it('поток модуля вне списка (чужой курс) не даёт ментора', () => {
    const mentors = new CourseMentorsDqs(streams).mentorIds([MODULE_A]);

    expect(mentors).toEqual([MENTOR_1]);
    expect(mentors).not.toContain(MENTOR_3);
  });

  it('exceptUserId исключает ментора, остальные остаются', () => {
    expect(
      new CourseMentorsDqs(streams).mentorIds([MODULE_A, MODULE_B], MENTOR_1),
    ).toEqual([MENTOR_2]);
  });

  it('exceptUserId не из менторов списка — ничего не меняет', () => {
    expect(
      new CourseMentorsDqs(streams).mentorIds([MODULE_B], MENTOR_3),
    ).toEqual([MENTOR_2, MENTOR_1]);
  });

  it('пустой список модулей — пусто', () => {
    expect(new CourseMentorsDqs(streams).mentorIds([])).toEqual([]);
  });

  it('нет потоков — пусто', () => {
    expect(new CourseMentorsDqs([]).mentorIds([MODULE_A])).toEqual([]);
  });

  it('единственный ментор исключён — пусто', () => {
    expect(
      new CourseMentorsDqs([streamOf(1, MODULE_A, MENTOR_1)]).mentorIds(
        [MODULE_A],
        MENTOR_1,
      ),
    ).toEqual([]);
  });
});
