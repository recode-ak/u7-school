import { describe, expect, test } from 'bun:test';
import { StreamNextChosenScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamNextChosenView } from './stream-next-chosen.view';

// Итог выбора «Что дальше?» в беседе: заголовок, поток, «Твой выбор» и
// «Что дальше» — то же последствие, что у кнопки на «Что дальше?». Кнопки
// группы нет: выпускник в ней с записи. «Назад» вид гасит: он вёл бы в уже сделанный
// выбор (`docs/ux.md` § 2); «📋 К потоку» остаётся. Что положено выбору —
// решает код экрана (`stream-next-chosen.scode.test.ts`).

type Rendered = {
  readonly text: unknown;
  readonly options: readonly { kind: string; name?: string }[];
  readonly links: readonly { label: string; url: string }[];
};

const OPTIONS = [
  { kind: 'action', name: 'toStream', label: '📋 К потоку' },
  { kind: 'back', label: 'Назад' },
];

/** Вывод вида с подставным набором показа: что ушло в сообщение. */
const render = (data: unknown): Rendered =>
  StreamNextChosenView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    {
      message: (text: unknown, options = [], links = []) => ({
        text,
        options,
        links,
      }),
      link: (label: string, url: string) => ({ label, url }),
      options: OPTIONS,
    } as never,
  ) as unknown as Rendered;

/** Непустые строки текста. */
const linesOf = (data: unknown): string[] =>
  PlainText.of(render(data).text as never)
    .split('\n')
    .filter((line) => line.trim() !== '');

const examples: Record<string, { data?: unknown }> =
  StreamNextChosenScreenDef.examples;

describe('итог выбора — текст', () => {
  test('пример next: заголовок, поток, выбор, что дальше — в этом порядке', () => {
    expect(linesOf(examples.next?.data)).toEqual([
      '✅ Выбор записан',
      'Поток: «Fullstack JavaScript — осень»',
      'Твой выбор: «Хочу учиться дальше»',
      'Что дальше: останешься в группе студентов; когда откроется набор на модуль «React и SPA», бот пришлёт приглашение',
    ]);
  });

  test('пример lastModule: «дальше» — курс пройден', () => {
    expect(linesOf(examples.lastModule?.data)).toContain(
      'Что дальше: курс пройден: останешься в группе студентов, новый курс выбери в каталоге',
    );
  });

  test('пример repeat: приглашение на этот модуль', () => {
    expect(linesOf(examples.repeat?.data)).toContain(
      'Что дальше: останешься в группе студентов; когда откроется набор на этот модуль, бот пришлёт приглашение',
    );
  });

  test('пример undecided: срок в группе', () => {
    const lines = linesOf(examples.undecided?.data);

    expect(lines).toContain('Твой выбор: «Пока не решил»');
    expect(lines.some((line) => line.includes('до 11.12.2026'))).toBe(true);
  });

  test('пример noChoice: поток и «выбор не найден», без заголовка «записан»', () => {
    expect(linesOf(examples.noChoice?.data)).toEqual([
      'Поток: «Fullstack JavaScript — осень»',
      'Выбор не найден — сделать его можно в «🤔 Что дальше?» на карточке потока.',
    ]);
  });
});

describe('итог выбора — кнопки', () => {
  test.each(['next', 'repeat'])('пример %s: кнопки-ссылки нет', (name) => {
    expect(render(examples[name]?.data).links).toEqual([]);
  });

  test.each(['next', 'undecided', 'noChoice'])(
    'пример %s: «Назад» погашен, «📋 К потоку» остаётся',
    (name) => {
      const { options } = render(examples[name]?.data);

      expect(options.map((option) => option.kind)).toEqual(['action']);
      expect(options[0]?.name).toBe('toStream');
    },
  );
});
