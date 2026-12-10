import { describe, expect, test } from 'bun:test';
import { SessionTexts } from './session-texts';

// Тексты занятия — владелец формулировок: длительность и окно возврата живут
// здесь. Итог «Занятие 1 ч 25 мин, пройдено шагов: 4», блок конца программы и
// окно в 3 часа закреплены снимками примеров беседы (`sessionTimedOut`,
// `stepDone programClosed`).

describe('тексты занятия — длительность', () => {
  test.each([
    [45, '45 мин'],
    [60, '1 ч'],
    [85, '1 ч 25 мин'],
  ])('%i минут — «%s»', (minutes, text) => {
    expect(SessionTexts.duration(minutes)).toBe(text);
  });
});

describe('тексты занятия — окно возврата', () => {
  const data = (returnMinutes: number) => ({
    durationMinutes: 85,
    steps: 4,
    idleMinutes: 60,
    returnMinutes,
  });

  test('окно не кратно часу — минуты, без округления до часа', () => {
    expect(SessionTexts.timedOut(data(90))).toContain('в течение 90 минут');
  });
});
