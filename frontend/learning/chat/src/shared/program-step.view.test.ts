import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { ProgramStepView } from './program-step.view';

// Статус в шапке карточки шага: «⏸ Остановился здесь» у не учащейся записи на
// текущем шаге (признак `stopped` из данных экрана) — вид его сам не выводит.
// Остальные состояния статуса и остальные строки карточки проверены снимками
// примеров беседы и тестами `StepStatus`. Строка «⏸ Занятие не начато — …»
// — только на текущем шаге, пока занятия нет (`completion.sessionOpen`
// ложно); с занятием, на не текущем шаге и у ментора её нет.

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

describe('карточка шага — строка «Занятие не начато»', () => {
  test('текущий шаг, занятия нет: строка после статуса и до тела', () => {
    const lines = linesOf({
      step: {
        ...step,
        status: 'current',
        completion: { studentId: COMPLETION, sessionOpen: false },
      },
    });

    expect(lines).toContain(NO_SESSION);
    expect(lines.indexOf(NO_SESSION)).toBeGreaterThan(
      lines.indexOf('Статус: ▶️ В процессе'),
    );
    expect(lines.indexOf(NO_SESSION)).toBeLessThan(lines.indexOf('Тело шага.'));
  });

  test('текущий шаг, занятие идёт: строки нет', () => {
    const lines = linesOf({
      step: {
        ...step,
        status: 'current',
        completion: { studentId: COMPLETION, sessionOpen: true },
      },
    });

    expect(lines).not.toContain(NO_SESSION);
  });

  test('не текущий шаг (completion нет): строки нет', () => {
    const lines = linesOf({ step: { ...step, status: 'completed' } });

    expect(lines).not.toContain(NO_SESSION);
  });

  test('ментор (нет статуса и completion): строки нет', () => {
    const { lessonProgress: _, ...mentor } = step;

    expect(linesOf({ step: mentor })).not.toContain(NO_SESSION);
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
