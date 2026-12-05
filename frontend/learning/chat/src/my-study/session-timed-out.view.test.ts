import { describe, expect, test } from 'bun:test';
import { SessionTimedOutView } from './session-timed-out.view';

// Сообщение «Занятие закрыто по таймеру» (итог внутри уведомления): сколько
// минут без действий (`idleMinutes`), итог занятия (длительность «1 ч 25 мин» и
// шаги) и сколько его можно вернуть (`returnMinutes`, часами). Кнопка «Я
// занимался — вернуть» и ссылка — манифест и код уведомления.

const data = (extra: Record<string, number> = {}) => ({
  durationMinutes: 85,
  steps: 4,
  idleMinutes: 60,
  returnMinutes: 180,
  ...extra,
});

describe('занятие закрыто по таймеру — сообщение', () => {
  test('три предложения: закрыто после часа без действий, итог занятия, можно вернуть в течение трёх часов', () => {
    const text = SessionTimedOutView.text(data());

    expect(text).toContain('⏹ Занятие закрыто: 60 минут без действий.');
    expect(text).toContain('Занятие 1 ч 25 мин, пройдено шагов: 4.');
    expect(text).toContain(
      'Если ты занимался, его можно вернуть — в течение 3 часов.',
    );
  });

  test('предложения идут в этом порядке', () => {
    const text = SessionTimedOutView.text(data());

    expect(text.indexOf('⏹ Занятие закрыто')).toBeLessThan(
      text.indexOf('Занятие 1 ч 25 мин'),
    );
    expect(text.indexOf('Занятие 1 ч 25 мин')).toBeLessThan(
      text.indexOf('Если ты занимался'),
    );
  });

  test('таймер занятия — из данных (idleMinutes), а не константа: 30 минут без действий', () => {
    const text = SessionTimedOutView.text(data({ idleMinutes: 30 }));

    expect(text).toContain('⏹ Занятие закрыто: 30 минут без действий.');
    expect(text).not.toContain('60 минут');
  });

  test('короткое занятие без шагов: «Занятие 45 мин, пройдено шагов: 0»', () => {
    const text = SessionTimedOutView.text(
      data({ durationMinutes: 45, steps: 0 }),
    );

    expect(text).toContain('Занятие 45 мин, пройдено шагов: 0.');
  });
});
