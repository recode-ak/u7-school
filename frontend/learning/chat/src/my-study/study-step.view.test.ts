import { describe, expect, test } from 'bun:test';
import { StudyStepScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { ProgramStepView } from '../shared/program-step.view';
import { StudyStepView } from './study-step.view';

// Шаг занятия в беседе: текст карточки — тот же, что у шага программы
// (`StepCardText`), строки карточки проверены там и снимками примеров. Здесь —
// что текст совпадает и что отказы «Выполнено» объяснены человеку.

/** Вывод вида с подставным набором показа: сообщение — то, что дал вид. */
const render = (
  view: typeof StudyStepView | typeof ProgramStepView,
  data: unknown,
): unknown =>
  view.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );

describe('шаг занятия — текст', () => {
  test.each(['inSession', 'noSession', 'notCurrent', 'finished', 'missing'])(
    'пример %s: текст как у шага программы с теми же данными',
    (name) => {
      const examples: Record<string, { data?: unknown }> =
        StudyStepScreenDef.examples;
      const data = examples[name]?.data;

      expect(render(StudyStepView, data)).toEqual(
        render(ProgramStepView, data),
      );
    },
  );

  test('пример noSession: строка «Занятие не начато» с подсказкой начать', () => {
    const examples: Record<string, { data?: unknown }> =
      StudyStepScreenDef.examples;

    expect(
      PlainText.of(render(StudyStepView, examples.noSession?.data) as never),
    ).toContain('⏸ Занятие не начато — чтобы отметить шаг, начни занятие');
  });
});
