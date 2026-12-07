import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudentHistoryView } from './student-history.view';

// Текст истории шагов в беседе: заголовок с именем и потоком, «Показано:» с
// режимом, «Страница» при нескольких, шаги по порядку данных, даты по зоне
// места, пометки «ещё не пройден» / «зачтён синхронизацией» / «убран из
// программы». В режиме «по дням» — строка дня (часть — при нескольких), в
// режиме «по неделям» — строка недели, строка на день и итог. Порядок, место,
// дни и суммы готовит код экрана (`student-history.scode.test.ts`), вид
// печатает присланное.

const HOUR = 60 * 60 * 1000;
/** 01.12.2026 08:00 UTC — в зоне Asia/Oral (UTC+5) это 13:00. */
const ISSUED = Date.UTC(2026, 11, 1, 8);

const base = {
  streamTitle: 'Fullstack JavaScript — осень',
  view: 'steps',
  page: 0,
  pages: 1,
};

const MINUTE = 60 * 1000;

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] =>
  PlainText.of(
    StudentHistoryView.render(
      {
        data: { ...base, ...data },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as never,
  )
    .split('\n')
    .filter((line) => line.trim() !== '');

describe('история шагов — текст', () => {
  test('заголовок с именем, поток, «Страница» нет при одной странице', () => {
    const lines = linesOf({ studentName: 'Алия Сеитова', steps: [] });

    expect(lines[0]).toBe('📜 История шагов — Алия Сеитова');
    expect(lines[1]).toBe('Поток: «Fullstack JavaScript — осень»');
    expect(lines.some((line) => line.startsWith('Страница'))).toBe(false);
  });

  test('имени нет — «студент»; страниц несколько — «Страница k из n»', () => {
    const lines = linesOf({ steps: [], page: 1, pages: 3 });

    expect(lines[0]).toBe('📜 История шагов — студент');
    expect(lines).toContain('Страница: 2 из 3');
  });

  test('шагов нет — слова об этом', () => {
    expect(linesOf({ steps: [] })).toContain('Шагов пока не выдавали');
  });

  test('пройденный шаг: место, выдан и пройден по зоне места, время на шаг', () => {
    const lines = linesOf({
      steps: [
        {
          place: 'Основы JavaScript · Переменные — шаг 2/3',
          issuedAt: ISSUED,
          completedAt: ISSUED + HOUR,
          studyMs: 20 * 60 * 1000,
          credited: false,
        },
      ],
    });

    expect(lines).toContain('Основы JavaScript · Переменные — шаг 2/3');
    expect(lines).toContain(
      'Выдан: 01.12.2026 13:00 (UTC+5), пройден 01.12.2026 14:00 (UTC+5)',
    );
    expect(lines).toContain('На шаг ушло: 20 мин.');
  });

  test('не пройден: «ещё не пройден», времени нет', () => {
    const lines = linesOf({
      steps: [
        { place: 'Проект · Урок — шаг 1/3', issuedAt: ISSUED, credited: false },
      ],
    });

    expect(lines).toContain('Выдан: 01.12.2026 13:00 (UTC+5), ещё не пройден');
    expect(lines.some((line) => line.startsWith('На шаг ушло'))).toBe(false);
  });

  test('зачтён синхронизацией: пометка вместо времени', () => {
    const lines = linesOf({
      steps: [
        {
          place: 'Проект · Урок — шаг 1/3',
          issuedAt: ISSUED,
          completedAt: ISSUED + HOUR,
          credited: true,
        },
      ],
    });

    expect(lines).toContain('☑️ зачтён синхронизацией');
    expect(lines.some((line) => line.startsWith('На шаг ушло'))).toBe(false);
  });

  test('места нет: «Шаг убран из программы», остальное сохранено', () => {
    const lines = linesOf({
      steps: [
        {
          issuedAt: ISSUED,
          completedAt: ISSUED + HOUR,
          studyMs: 5 * 60 * 1000,
          credited: false,
        },
      ],
    });

    expect(lines).toContain('Шаг убран из программы');
    expect(lines).toContain('На шаг ушло: 5 мин.');
  });

  test('порядок шагов — как в данных: сверху первый присланный', () => {
    const lines = linesOf({
      steps: [
        { place: 'Первый — шаг 2/2', issuedAt: ISSUED + HOUR, credited: false },
        { place: 'Второй — шаг 1/2', issuedAt: ISSUED, credited: false },
      ],
    });

    expect(lines.indexOf('Первый — шаг 2/2')).toBeLessThan(
      lines.indexOf('Второй — шаг 1/2'),
    );
  });
});

describe('история шагов — режимы', () => {
  test.each([
    ['steps', 'по 10 шагов'],
    ['day', 'по дням'],
    ['week', 'по неделям'],
  ])('режим %s — «Показано: %s»', (view, words) => {
    expect(linesOf({ view, steps: [] })).toContain(`Показано: ${words}`);
  });

  test('по дням: строка дня с днём недели; часть — только когда день делится', () => {
    const step = {
      place: 'Проект · Урок — шаг 1/3',
      issuedAt: ISSUED,
      credited: false,
    };
    const whole = linesOf({
      view: 'day',
      day: { date: '2026-12-01', part: 0, parts: 1 },
      steps: [step],
    });
    const split = linesOf({
      view: 'day',
      day: { date: '2026-12-01', part: 1, parts: 2 },
      steps: [step],
    });

    expect(whole).toContain('День: вт, 01.12.2026');
    expect(split).toContain('День: вт, 01.12.2026 — часть 2 из 2');
    expect(split).toContain('Проект · Урок — шаг 1/3');
  });

  test('по неделям: строка недели, строка на день с событиями, итог; зачтено и время — только когда есть', () => {
    const lines = linesOf({
      view: 'week',
      steps: [],
      week: {
        from: '2026-11-30',
        to: '2026-12-06',
        days: [
          {
            date: '2026-12-01',
            issued: 5,
            completed: 4,
            credited: 1,
            studyMs: 65 * MINUTE,
          },
          {
            date: '2026-12-02',
            issued: 2,
            completed: 0,
            credited: 0,
            studyMs: 0,
          },
        ],
      },
    });

    expect(lines).toContain('Неделя: 30.11.2026 – 06.12.2026');
    expect(lines).toContain(
      'вт, 01.12 — выдано 5, пройдено 4 (зачтено 1), в занятиях 1 ч 05 мин.',
    );
    expect(lines).toContain('ср, 02.12 — выдано 2, пройдено 0');
    expect(lines).toContain(
      'Итого: выдано 7, пройдено 4 (зачтено 1), в занятиях 1 ч 05 мин.',
    );
    expect(lines).not.toContain('Шагов пока не выдавали');
  });
});
