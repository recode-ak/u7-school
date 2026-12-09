import { describe, expect, test } from 'bun:test';
import { SessionTimedOutView } from './session-timed-out.view';

// Сообщение «Занятие закрыто по таймеру» (итог внутри уведомления): текст,
// порядок предложений и окно возврата 180 минут закреплены снимком примера
// (`open-school-bot.preview.test.ts`, `sessionTimedOut default`). Здесь —
// таймер из данных: снимок несёт те же 60 минут, что и константа домена.
// Кнопка «Я занимался — вернуть» и ссылка — манифест и код уведомления.

const data = (extra: Record<string, number> = {}) => ({
  durationMinutes: 85,
  steps: 4,
  idleMinutes: 60,
  returnMinutes: 180,
  ...extra,
});

describe('занятие закрыто по таймеру — сообщение', () => {
  test('таймер занятия — из данных (idleMinutes), а не константа: 30 минут без действий', () => {
    const text = SessionTimedOutView.text(data({ idleMinutes: 30 }));

    expect(text).toContain('⏹ Занятие закрыто: 30 минут без действий.');
  });
});
