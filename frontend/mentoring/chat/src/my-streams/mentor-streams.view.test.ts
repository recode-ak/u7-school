import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { MentorStreamsView } from './mentor-streams.view';

// Текст «Мои потоки» в беседе: слова фильтров и пустого списка, у которых нет
// примера экрана, и расстановка кнопок. Тексты примеров — снимки превью; что в
// списке — код экрана (`mentor-streams.scode.test.ts`).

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
  // Остальные ветки (фильтры «набор и идущие», «завершённые», «все»; страницы;
  // легенда; пусто у «набор и идущие») показывают примеры экрана — снимки
  // превью mentorStreams live / completed / all / empty.
  test('фильтр «в архиве» — «Показаны: в архиве» (примера у фильтра нет)', () => {
    expect(linesOf({ filter: 'archived' })).toContain('Показаны: в архиве');
  });

  test.each([
    ['all', 'Потоков, которые ты ведёшь, пока нет'],
    ['completed', 'Завершённых потоков нет'],
    ['archived', 'В архиве потоков нет'],
  ])('потоков нет, фильтр %s — «%s» (примера нет)', (filter, words) => {
    expect(linesOf({ filter, streams: [] })).toContain(words);
  });
});

describe('мои потоки — «✍️ Написать отзывы» среди кнопок', () => {
  /** Варианты в порядке Def: после «Создать поток» — дверь отзывов, затем фильтры. */
  const NAMES = [
    'create',
    'writeReviews',
    'live',
    'completed',
    'prev',
    'next',
    'mainMenu',
  ];

  test('дверь — отдельной кнопкой вне рядов фильтров и листания: ключа ряда нет, порядок Def сохранён', () => {
    const output = MentorStreamsView.render(
      {
        data: { filter: 'live', streams: [ROW], page: 0, pages: 2 },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      {
        message: (_text: unknown, options: unknown) => options,
        options: NAMES.map((name) => ({ kind: 'action', name, label: name })),
      } as never,
    ) as unknown as { name: string; row?: string }[];

    expect(output.map((option) => option.name)).toEqual(NAMES);
    expect(output.find((o) => o.name === 'writeReviews')?.row).toBeUndefined();
    expect(output.find((o) => o.name === 'create')?.row).toBeUndefined();
  });
});
