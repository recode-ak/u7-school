import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamStudentsView } from './stream-students.view';

// Текст экрана «Студенты потока» в беседе: заголовок с названием потока,
// «Студентов N, учатся M, выбыли P», итоги — только ненулевые, «Страница k из
// n» — только когда страниц больше одной, легенда из данных, два пустых
// состояния. Строки — действие row, вид их не рисует; подпись строки и числа —
// код экрана (`stream-students.scode.test.ts`).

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

const NONE = {
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};

const ROW = {
  studentId: '00000000-0000-4000-8000-0000000f0000',
  label: '🏃 А',
};

type Data = {
  summary?: Partial<typeof NONE>;
  students?: readonly { studentId: string; label: string }[];
  legend?: typeof ALL_LEGEND | readonly { mark: string; standing: string }[];
  page?: number;
  pages?: number;
};

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Data = {}): string[] => {
  const output = StreamStudentsView.render(
    {
      data: {
        streamTitle: 'Поток 1',
        summary: { ...NONE, total: 1, studying: 1, ...data.summary },
        students: data.students ?? [ROW],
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

describe('студенты потока — заголовок и сводка', () => {
  test('первая строка — «👥 Студенты — «название»», затем «Студентов N, учатся M, выбыли P»', () => {
    const lines = linesOf({
      summary: { total: 7, studying: 5, left: 1, passed: 1 },
    });

    expect(lines[0]).toBe('👥 Студенты — «Поток 1»');
    expect(lines).toContain('Студентов 7, учатся 5, выбыли 1');
  });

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

  test.each([
    'отстаёт',
    'отстает',
    'отставание',
    'критическое',
    'кандидат на снятие',
  ])('в словах легенды нет оценочного «%s»', (word) => {
    expect(textOf({ legend: ALL_LEGEND }).toLowerCase()).not.toContain(word);
  });
});

describe('студенты потока — итоги', () => {
  test('ненулевые итоги названы с числом, нулевые отсутствуют', () => {
    const text = textOf({
      summary: {
        total: 8,
        studying: 3,
        passed: 3,
        unfinished: 1,
        awaitingOutcome: 2,
      },
    });

    expect(text).toMatch(/⏳ ждут итога[^\d\n]*2/);
    expect(text).toMatch(/✅ модуль пройден[^\d\n]*3/);
    expect(text).toMatch(/❌ не пройден[^\d\n]*1/);
    expect(text).not.toContain('🟡 пройден, но не освоен');
  });

  test('«🟡 пройден, но не освоен» — когда такие есть', () => {
    expect(textOf({ summary: { total: 2, notMastered: 2 } })).toMatch(
      /🟡 пройден, но не освоен[^\d\n]*2/,
    );
  });

  test('итогов нет — ни одной строки итогов', () => {
    const text = textOf({ summary: { total: 3, studying: 3 } });

    for (const absent of [
      '⏳ ждут итога',
      '✅ модуль пройден',
      '🟡 пройден, но не освоен',
      '❌ не пройден',
    ]) {
      expect(text).not.toContain(absent);
    }
  });
});

describe('студенты потока — страницы', () => {
  test('страниц несколько — «Страница k из n», номер в данных с нуля', () => {
    expect(textOf({ page: 1, pages: 3 })).toContain('Страница 2 из 3');
  });

  test('страница одна — строки про страницу нет', () => {
    expect(textOf({ page: 0, pages: 1 })).not.toContain('Страница');
  });
});

describe('студенты потока — пустые состояния', () => {
  test('студентов в потоке нет — «Студентов пока нет»', () => {
    const text = textOf({ summary: { total: 0, studying: 0 }, students: [] });

    expect(text).toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
  });

  test('все выбыли и скрыты — «Все студенты выбыли»', () => {
    const text = textOf({
      summary: { total: 3, studying: 0, left: 3 },
      students: [],
    });

    expect(text).toContain('Все студенты выбыли');
    expect(text).not.toContain('Студентов пока нет');
  });

  test('строки есть — ни одного пустого состояния', () => {
    const text = textOf();

    expect(text).not.toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
  });
});
