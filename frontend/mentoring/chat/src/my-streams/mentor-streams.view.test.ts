import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { MentorStreamsView } from './mentor-streams.view';

// Текст «Мои потоки» в беседе: заголовок, «Показаны:» с фильтром, «Страница»
// при нескольких, легенда значков статуса или слова о пустом списке. Строки,
// фильтры и листание — варианты экрана; что в списке — код экрана
// (`mentor-streams.scode.test.ts`).

const ROW = { streamId: '00000000-0000-4000-8000-0000000b0001', label: '🟡 А' };

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] =>
  PlainText.of(
    MentorStreamsView.render(
      {
        data: { filter: 'live', streams: [ROW], page: 0, pages: 1, ...data },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as never,
  )
    .split('\n')
    .filter((line) => line.trim() !== '');

describe('мои потоки — текст', () => {
  test('поток есть: заголовок, фильтр, легенда статусов, «Страницы» нет', () => {
    const lines = linesOf({});

    expect(lines[0]).toBe('📋 Мои потоки');
    expect(lines[1]).toBe('Показаны: набор и идущие');
    expect(lines.at(-1)).toContain('🟡 — идёт набор');
    expect(lines.some((line) => line.startsWith('Страница'))).toBe(false);
  });

  test.each([
    ['live', 'набор и идущие'],
    ['completed', 'завершённые'],
    ['archived', 'в архиве'],
    ['all', 'все'],
  ])('фильтр %s — «Показаны: %s»', (filter, words) => {
    expect(linesOf({ filter })).toContain(`Показаны: ${words}`);
  });

  test('страниц несколько — «Страница k из n»', () => {
    expect(linesOf({ page: 1, pages: 3 })).toContain('Страница: 2 из 3');
  });

  test.each([
    ['live', 'Потоков, которые ты ведёшь, пока нет'],
    ['all', 'Потоков, которые ты ведёшь, пока нет'],
    ['completed', 'Завершённых потоков нет'],
    ['archived', 'В архиве потоков нет'],
  ])('потоков нет, фильтр %s — «%s», легенды нет', (filter, words) => {
    const lines = linesOf({ filter, streams: [] });

    expect(lines).toContain(words);
    expect(lines.some((line) => line.includes('идёт набор'))).toBe(false);
  });
});
