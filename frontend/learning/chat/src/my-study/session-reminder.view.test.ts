import { describe, expect, test } from 'bun:test';
import { SessionReminderView } from './session-reminder.view';

// Сообщение «Занятие скоро закроется»: одно определение на оба порога — число
// минут приходит в данных (20 и 10). Кнопки «Продолжаю», «Завершить занятие» и
// ссылка на хаб — манифест и код уведомления, не текст (`session-reminder.ncode.test.ts`).

describe('напоминание о закрытии занятия', () => {
  test.each([20, 10])(
    'за %i минут: «⏳ Занятие закроется через N минут без действий» и призыв нажать «Продолжаю»',
    (minutesLeft) => {
      const text = SessionReminderView.text({ minutesLeft });

      expect(text).toContain(
        `⏳ Занятие закроется через ${minutesLeft} минут без действий.`,
      );
      expect(text).toContain('Если ещё занимаешься — нажми «Продолжаю».');
    },
  );

  test('число минут — из данных, константа таймера не печатается', () => {
    const text = SessionReminderView.text({ minutesLeft: 10 });

    expect(text).not.toContain('20');
    expect(text).not.toContain('60');
  });
});
