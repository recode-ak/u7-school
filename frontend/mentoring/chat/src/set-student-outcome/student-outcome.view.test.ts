import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudentOutcomeView } from './student-outcome.view';

// Текст экрана «Итог» в беседе: заголовок «Итог» или «Сменить итог», студент и
// поток, строка «Сейчас:» теми же словами, что кнопки, слова о положении
// записи и о правах. Что доступно — код экрана (`student-outcome.scode.test.ts`).

const base = {
  streamTitle: 'Fullstack JavaScript — осень',
  studentName: 'Алия Сеитова',
  canManage: true,
};

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] =>
  PlainText.of(
    StudentOutcomeView.render(
      {
        data: { ...base, ...data },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as never,
  )
    .split('\n')
    .filter((line) => line.trim() !== '');

describe('итог — текст', () => {
  test('итога нет: заголовок «Итог», студент и поток, строки «Сейчас» нет', () => {
    const lines = linesOf({ state: 'studying' });

    expect(lines).toEqual([
      '🎯 Итог',
      'Студент: Алия Сеитова',
      'Поток: «Fullstack JavaScript — осень»',
    ]);
  });

  test.each([
    ['advanced', '✅ Пройден'],
    ['not_advanced', '🟡 Пройден, но не освоен'],
    ['unfinished', '❌ Не пройден'],
  ])('итог %s: «Сменить итог» и «Сейчас: %s»', (current, words) => {
    const lines = linesOf({ state: 'completed', current });

    expect(lines[0]).toBe('🎯 Сменить итог');
    expect(lines).toContain(`Сейчас: ${words}`);
  });

  test('имени нет — «Студент»', () => {
    expect(linesOf({ state: 'studying', studentName: undefined })).toContain(
      'Студент: Студент',
    );
  });

  test('зачислен и не начал: слова о том, что итог ставить рано', () => {
    expect(linesOf({ state: 'enrolled' })).toContain(
      'Студент ещё не начал учиться: итог поставить нельзя, снять с учёбы можно.',
    );
  });

  test('ушёл: слова о том, что действий нет', () => {
    expect(linesOf({ state: 'left' })).toContain(
      'Студент ушёл с учёбы: итог и снятие не нужны.',
    );
  });

  test('прав нет: итог ставит ментор потока', () => {
    expect(linesOf({ state: 'studying', canManage: false })).toContain(
      'Итог ставит ментор потока.',
    );
  });
});
