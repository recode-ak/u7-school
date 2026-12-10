import { describe, expect, test } from 'bun:test';
import { ParticipationText } from './participation-text';

// Сводка участия на карточке человека — строка на каждое участие, которое
// есть, в порядке «студент, ментор, автор»; числа со склонением. У автора
// считаются только курсы: модули в сводке не называются.

describe('ParticipationText — строки сводки', () => {
  test('участия нет — строк нет', () => {
    expect(ParticipationText.lines({})).toEqual([]);
  });

  test('порядок студент, ментор, автор — какой бы ни была запись', () => {
    expect(
      ParticipationText.lines({
        author: { courses: 1 },
        mentor: 3,
        student: 2,
      }),
    ).toEqual([
      '🎓 Студент — 2 потока',
      '🧭 Ментор — 3 потока',
      '✍️ Автор — 1 курс',
    ]);
  });

  test.each([
    [1, '1 поток'],
    [5, '5 потоков'],
    [21, '21 поток'],
    [12, '12 потоков'],
  ] as const)('потоков %p — «%s»', (count, words) => {
    expect(ParticipationText.lines({ student: count })).toEqual([
      `🎓 Студент — ${words}`,
    ]);
  });

  test.each([
    [1, '1 курс'],
    [2, '2 курса'],
    [5, '5 курсов'],
    [21, '21 курс'],
  ] as const)('курсов %p — «✍️ Автор — %s»', (courses, words) => {
    expect(ParticipationText.lines({ author: { courses } })).toEqual([
      `✍️ Автор — ${words}`,
    ]);
  });
});
