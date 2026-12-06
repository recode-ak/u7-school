import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { ProgramStepView } from './program-step.view';

// Статус в шапке карточки шага: «⏸ Остановился здесь» у не учащейся записи на
// текущем шаге (признак `stopped` из данных экрана) — вид его сам не выводит.
// Остальные состояния статуса и остальные строки карточки проверены снимками
// примеров беседы и тестами `StepStatus`. О занятии шаг программы не пишет:
// строка «⏸ Занятие не начато» — у шага занятия (`study-step.view.test.ts`).

const step = {
  crumbs: [],
  title: 'Контракт модуля',
  place: { position: { index: 1, total: 2 } },
  body: { kind: 'text', text: 'Тело шага.' },
  lessonProgress: { completed: 1, total: 2 },
};

/** Непустые строки текста по данным экрана: набор показа подставной. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = ProgramStepView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('карточка шага — статус', () => {
  test('запись не учится, шаг текущий в дереве (stopped): «⏸ Остановился здесь» вместо «▶️ В процессе»', () => {
    const lines = linesOf({
      step: { ...step, status: 'current', stopped: true },
    });

    expect(lines).toContain('Статус: ⏸ Остановился здесь');
    expect(lines).not.toContain('Статус: ▶️ В процессе');
  });
});

const NO_SESSION = '⏸ Занятие не начато — чтобы отметить шаг, начни занятие';

const COMPLETION = '00000000-0000-4000-8000-0000000e0001';

describe('шаг программы — только материал (P2)', () => {
  test('текущий шаг без занятия: строки «Занятие не начато» нет', () => {
    const lines = linesOf({
      step: {
        ...step,
        status: 'current',
        completion: { studentId: COMPLETION, sessionOpen: false },
      },
    });

    expect(lines).not.toContain(NO_SESSION);
  });
});

describe('карточка шага — крошки и статус (P1)', () => {
  /** Текст карточки целиком, с пустыми строками. */
  const textOf = (data: Record<string, unknown>): string =>
    PlainText.of(
      ProgramStepView.render(
        { data, context: { timeZone: 'Asia/Oral' } } as never,
        { message: (text: unknown) => text, options: [] } as never,
      ) as never,
    );

  test('корень крошек — «📖 Программа модуля»', () => {
    expect(textOf({ step }).split('\n')[0]).toBe('📖 Программа модуля');
  });

  test('крошки и «Статус:» разделены пустой строкой', () => {
    const text = textOf({ step: { ...step, status: 'completed' } });

    expect(text).toContain(`› Шаг 2/2: Контракт модуля\n\nСтатус:`);
  });
});

describe('карточка шага — ряды кнопок', () => {
  const action = (name: string) => ({ kind: 'action', name, label: name });

  test('«Пред.» и «След.» — один ряд, «К уроку» и «К программе» — другой; прочие — своей строкой', () => {
    let options: readonly { name?: string; row?: string }[] = [];
    ProgramStepView.render(
      {
        data: { step: { ...step, status: 'completed' } },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      {
        message: (_: unknown, given: typeof options) => {
          options = given;
        },
        options: ['prev', 'next', 'toCurrent', 'toLesson', 'toProgram'].map(
          action,
        ),
      } as never,
    );

    expect(options.map(({ name, row }) => [name, row])).toEqual([
      ['prev', 'pages'],
      ['next', 'pages'],
      ['toCurrent', undefined],
      ['toLesson', 'up'],
      ['toProgram', 'up'],
    ]);
  });
});
