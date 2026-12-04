import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { ProgramStepView } from './program-step.view';

// Статус в шапке карточки шага: «⏸ Остановился здесь» у не учащейся записи на
// текущем шаге (признак `stopped` из данных экрана) — вид его сам не выводит.
// Остальные состояния статуса и остальные строки карточки проверены снимками
// примеров беседы и тестами `StepStatus`.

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
