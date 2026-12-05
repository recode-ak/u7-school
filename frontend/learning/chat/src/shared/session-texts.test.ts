import { describe, expect, test } from 'bun:test';
import { SessionTexts } from './session-texts';

// Тексты занятия — владелец формулировок: длительность, итог и окно возврата
// живут здесь, вызывающие проверяют один сквозной текст.

describe('тексты занятия — длительность', () => {
  test.each([
    [0, '0 мин'],
    [45, '45 мин'],
    [60, '1 ч'],
    [85, '1 ч 25 мин'],
    [120, '2 ч'],
  ])('%i минут — «%s»', (minutes, text) => {
    expect(SessionTexts.duration(minutes)).toBe(text);
  });
});

describe('тексты занятия — итог', () => {
  test('итог одной формулировкой: длительность и шаги', () => {
    expect(SessionTexts.summary({ durationMinutes: 85, steps: 4 })).toBe(
      'Занятие 1 ч 25 мин, пройдено шагов: 4',
    );
  });

  test('блок конца программы — тот же итог с заголовком', () => {
    expect(
      SessionTexts.closedOnProgramEnd({ durationMinutes: 45, steps: 0 }),
    ).toBe('⏱ Занятие закрыто: 45 мин, пройдено шагов: 0');
  });
});

describe('тексты занятия — окно возврата', () => {
  const data = (returnMinutes: number) => ({
    durationMinutes: 85,
    steps: 4,
    idleMinutes: 60,
    returnMinutes,
  });

  test('окно кратно часу — часы со склонением', () => {
    expect(SessionTexts.timedOut(data(180))).toContain('в течение 3 часов');
  });

  test('окно не кратно часу — минуты, без округления до часа', () => {
    expect(SessionTexts.timedOut(data(90))).toContain('в течение 90 минут');
  });
});
