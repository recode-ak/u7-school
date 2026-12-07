import { describe, expect, test } from 'bun:test';
import { StudyStepScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudyStepView } from './study-step.view';

// Шаг занятия в беседе: текст карточки — общий с шагом программы
// (`StepCardText`), строки карточки проверены там и снимками примеров. Здесь —
// чем шаг занятия отличается: корень крошек «🎓 Занятие» и строка «Занятие не
// начато» на текущем шаге без занятия; тексты отказов «Выполнено» — в снимках
// беседы.

const NO_SESSION = '⏸ Занятие не начато — чтобы отметить шаг, начни занятие';

/** Текст вида по данным экрана: набор показа подставной. */
const textOf = (data: unknown): string =>
  PlainText.of(
    StudyStepView.render(
      { data, context: { timeZone: 'Asia/Oral' } } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as never,
  );

const examples: Record<string, { data?: unknown }> =
  StudyStepScreenDef.examples;

describe('шаг занятия — текст', () => {
  test('корень крошек — «🎓 Занятие», а не «Программа модуля» (P1)', () => {
    const text = textOf(examples.inSession?.data);

    expect(text.split('\n')[0]).toBe('🎓 Занятие');
    expect(text).not.toContain('Программа модуля');
  });

  test('пример noSession: строка «Занятие не начато» с подсказкой начать', () => {
    expect(textOf(examples.noSession?.data)).toContain(NO_SESSION);
  });

  test('занятие идёт: строки «Занятие не начато» нет', () => {
    expect(textOf(examples.inSession?.data)).not.toContain(NO_SESSION);
  });
});

describe('шаг занятия — след в истории (D-UI-52)', () => {
  test('ключ следа — адрес шага: следующий шаг приходит новым сообщением, прошлый остаётся', () => {
    const address = {
      streamId: 's',
      projectId: 'p',
      lessonId: 'l',
      stepId: 'a',
    };
    const next = { ...address, stepId: 'b' };
    const keyOf = (addr: unknown) =>
      StudyStepView.history({ address: addr } as never);

    expect(keyOf(address)).toBeDefined();
    expect(keyOf(address)).not.toBe(keyOf(next));
  });
});
