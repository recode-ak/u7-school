import { describe, expect, test } from 'bun:test';
import { StepStatus } from './step-status';

// Статус шага у студента — подпись с тем же значком, что у `ProgramMarks`:
// «Пройден», «В процессе», «Закрыт»; у текущего шага не учащейся записи (ушёл,
// закрыта) признак `stopped` из данных экрана — «⏸ Остановился здесь».

describe('статус шага в карточке', () => {
  test.each([
    ['completed', '✅ Пройден'],
    ['current', '▶️ В процессе'],
    ['locked', '🔒 Закрыт'],
  ] as const)('%s — «%s»', (status, text) => {
    expect(StepStatus.of(status).text).toBe(text);
  });

  test('текущий шаг не учащейся записи: «⏸ Остановился здесь» вместо «▶️ В процессе»', () => {
    expect(StepStatus.of('current', true).text).toBe('⏸ Остановился здесь');
  });

  test('stopped есть, а статус не «текущий»: подпись статуса прежняя', () => {
    expect(StepStatus.of('completed', true).text).toBe('✅ Пройден');
    expect(StepStatus.of('locked', true).text).toBe('🔒 Закрыт');
  });

  test('stopped не задан или false: «▶️ В процессе»', () => {
    expect(StepStatus.of('current').text).toBe('▶️ В процессе');
    expect(StepStatus.of('current', false).text).toBe('▶️ В процессе');
  });
});
