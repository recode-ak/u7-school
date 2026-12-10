import { describe, expect, test } from 'bun:test';
import { ParticipationText } from './participation-text';

// Сводка участия на карточке человека — строка на каждое участие, которое
// есть, в порядке «студент, ментор, автор»; числа со склонением. У автора —
// курсы и модули, нулевая часть не называется.

describe('ParticipationText — строки сводки', () => {
  test('участия нет — строк нет', () => {
    expect(ParticipationText.lines({})).toEqual([]);
  });

  test('порядок студент, ментор, автор — какой бы ни была запись', () => {
    expect(
      ParticipationText.lines({
        author: { courses: 1, modules: 0 },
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
    [{ courses: 2, modules: 3 }, '✍️ Автор — 2 курса, 3 модуля'],
    [{ courses: 0, modules: 5 }, '✍️ Автор — 5 модулей'],
    [{ courses: 1, modules: 0 }, '✍️ Автор — 1 курс'],
  ] as const)('авторство %o — «%s»', (author, line) => {
    expect(ParticipationText.lines({ author })).toEqual([line]);
  });
});
