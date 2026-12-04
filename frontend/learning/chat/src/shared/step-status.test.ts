import { describe, expect, test } from 'bun:test';
import { StepStatus } from './step-status';

// Статус шага у студента — подпись с тем же значком, что у `ProgramMarks`:
// «Пройден», «В процессе», «Закрыт».

describe('статус шага в карточке', () => {
  test.each([
    ['completed', '✅ Пройден'],
    ['current', '▶️ В процессе'],
    ['locked', '🔒 Закрыт'],
  ] as const)('%s — «%s»', (status, text) => {
    expect(StepStatus.of(status).text).toBe(text);
  });
});
