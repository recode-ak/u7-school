import { describe, expect, test } from 'bun:test';
import { ProgramStepView } from './program-step.view';

// Шаг программы в беседе: текст карточки (крошки, статус, «Остановился здесь»,
// тело) держат снимки примеров беседы (`open-school-bot.preview.test.ts`,
// `programStep`) и тесты `StepStatus`. Здесь — ряды кнопок: в снимке они одной
// строкой, группировку различает только вид.

const step = {
  crumbs: [],
  title: 'Контракт модуля',
  place: { position: { index: 1, total: 2 } },
  body: { kind: 'text', text: 'Тело шага.' },
  lessonProgress: { completed: 1, total: 2 },
};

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
