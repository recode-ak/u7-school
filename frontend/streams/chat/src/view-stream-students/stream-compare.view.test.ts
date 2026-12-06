import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamCompareView } from './stream-compare.view';

// Текст сравнения студентов потока в беседе: заголовок с названием, таблица —
// по строке на студента («значок имя — N%») и заметка там, где она есть;
// «Страница k из n» — только когда страниц больше одной; легенда значков
// страницы мягкими словами; два пустых состояния. Подписи, заметки и числа —
// код экрана (`stream-compare.scode.test.ts`); кнопок на студента нет.

const ALL_LEGEND = [
  { mark: '🛑', standing: 'critical' },
  { mark: '⏳', standing: 'awaiting_outcome' },
  { mark: '⚠️', standing: 'lagging' },
  { mark: '🏃', standing: 'on_track' },
  { mark: '✅', standing: 'passed' },
  { mark: '🟡', standing: 'not_mastered' },
  { mark: '❌', standing: 'unfinished' },
  { mark: '🚫', standing: 'left' },
] as const;

type Row = { label: string; note?: { kind: string; days?: number } };

type Data = {
  summary?: { total: number; left: number };
  students?: readonly Row[];
  legend?: readonly { mark: string; standing: string }[];
  page?: number;
  pages?: number;
};

const ROWS: readonly Row[] = [{ label: '🏃 Алия Сеитова — 70%' }];

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Data = {}): string[] => {
  const output = StreamCompareView.render(
    {
      data: {
        streamTitle: 'Поток 1',
        summary: data.summary ?? { total: 1, left: 0 },
        sort: 'standing',
        students: data.students ?? ROWS,
        legend: data.legend ?? ALL_LEGEND.slice(3, 4),
        page: data.page ?? 0,
        pages: data.pages ?? 1,
      },
      context: { timeZone: 'Asia/Oral' },
    } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const textOf = (data?: Data) => linesOf(data).join('\n');

describe('сравнение студентов — таблица', () => {
  test('в заголовке — название потока', () => {
    expect(linesOf()[0]).toContain('«Поток 1»');
  });

  test('строки таблицы — по подписи на студента, в порядке данных', () => {
    const lines = linesOf({
      students: [
        { label: '🛑 Берик Студентов — 12%' },
        { label: '🏃 Алия Сеитова — 70%' },
        { label: '✅ Дана Вымышленная — 100%' },
      ],
    });

    const at = (label: string) =>
      lines.findIndex((line) => line.includes(label));
    expect(at('Берик Студентов — 12%')).toBeGreaterThan(-1);
    expect(at('Берик Студентов — 12%')).toBeLessThan(at('Алия Сеитова — 70%'));
    expect(at('Алия Сеитова — 70%')).toBeLessThan(
      at('Дана Вымышленная — 100%'),
    );
  });

  test('заметка стоит в строке своего студента: «пауза N дн.» и «ждёт итога»', () => {
    const lines = linesOf({
      students: [
        { label: '🛑 Берик — 12%', note: { kind: 'pause', days: 10 } },
        { label: '⏳ Алия — 100%', note: { kind: 'awaitsOutcome' } },
        { label: '🏃 Дана — 60%' },
      ],
    });

    expect(lines.find((line) => line.includes('Берик'))).toContain(
      'пауза 10 дн.',
    );
    expect(lines.find((line) => line.includes('Алия'))).toContain('ждёт итога');
    const plain = lines.find((line) => line.includes('Дана'));
    expect(plain).not.toContain('пауза');
    expect(plain).not.toContain('ждёт итога');
  });

  test.each([
    'отстаёт',
    'отстает',
    'отставание',
    'критическое',
    'кандидат на снятие',
  ])('в таблице, заметках и словах легенды нет оценочного «%s»', (word) => {
    const text = textOf({
      legend: ALL_LEGEND,
      students: [
        { label: '🛑 А — 1%', note: { kind: 'pause', days: 10 } },
        { label: '⏳ Б — 100%', note: { kind: 'awaitsOutcome' } },
      ],
    });

    expect(text.toLowerCase()).not.toContain(word);
  });
});

describe('сравнение студентов — легенда и страницы', () => {
  test('легенда — значки данных с мягкими словами через « · », по порядку данных', () => {
    expect(textOf({ legend: ALL_LEGEND })).toContain(
      [
        '🛑 долгая пауза',
        '⏳ программа пройдена, ждёт итога',
        '⚠️ пауза или темп ниже, чем у группы',
        '🏃 учится в темпе',
        '✅ модуль пройден',
        '🟡 пройден, но не освоен',
        '❌ модуль не пройден',
        '🚫 выбыл',
      ].join(' · '),
    );
  });

  test('легенда называет только значки данных', () => {
    const text = textOf({ legend: [ALL_LEGEND[3], ALL_LEGEND[7]] });

    expect(text).toContain('🏃 учится в темпе · 🚫 выбыл');
    expect(text).not.toContain('долгая пауза');
  });

  test('страниц несколько — «Страница k из n», номер в данных с нуля', () => {
    expect(textOf({ page: 1, pages: 3 })).toContain('Страница 2 из 3');
  });

  test('страница одна — строки про страницу нет', () => {
    expect(textOf({ page: 0, pages: 1 })).not.toContain('Страница');
  });
});

describe('сравнение студентов — пустые состояния', () => {
  test('студентов в потоке нет — «Студентов пока нет»', () => {
    const text = textOf({ summary: { total: 0, left: 0 }, students: [] });

    expect(text).toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
  });

  test('все выбыли и скрыты — «Все студенты выбыли»', () => {
    const text = textOf({ summary: { total: 3, left: 3 }, students: [] });

    expect(text).toContain('Все студенты выбыли');
    expect(text).not.toContain('Студентов пока нет');
  });

  test('строки есть — ни одного пустого состояния', () => {
    const text = textOf();

    expect(text).not.toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
  });
});
