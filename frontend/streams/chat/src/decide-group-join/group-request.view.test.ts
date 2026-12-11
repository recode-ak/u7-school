import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { GroupRequestView } from './group-request.view';

// Текст экрана заявки в группу студентов в беседе (ux §2). Строки, их порядок
// и подпись человека держат снимки примеров; здесь — только то, чего снимок не
// различает: момент подачи по зоне школы на границе суток и закрытый отказом
// экран без данных. Какая строка итога положена статусу — решает код экрана
// (`group-request.scode.test.ts`).

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown> | undefined): string[] => {
  const output = GroupRequestView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('заявка в группу студентов — текст беседы', () => {
  test('момент — по зоне школы на границе суток: 23:30 UTC 02.12 — уже 03.12, 04:30', () => {
    const lines = linesOf({
      requestedAt: Date.UTC(2026, 11, 2, 23, 30),
      status: 'pending',
    });

    expect(lines).toContain('📅 Подана: 03.12.2026, 04:30');
  });

  test('строки — с эмодзи у каждой подписи; пояснение называет группу и смысл решения', () => {
    const lines = linesOf({
      applicant: {
        uuid: '00000000-0000-4000-8000-0000000a0101',
        name: 'Алия Студентова',
        nick: 'aliya_s',
        nameSource: 'given',
      },
      requestedAt: Date.UTC(2026, 11, 2, 9, 35),
      status: 'pending',
    });

    expect(lines).toEqual([
      '🙋 Заявка в группу студентов',
      '👤 Кто: Алия Студентова',
      '💬 Ник: @aliya_s',
      '📅 Подана: 02.12.2026, 14:35',
      'Основания войти нет: человек не учится в потоке и не работает в школе. Примешь — войдёт в группу студентов школы; отклонишь — не войдёт, бот ему ничего не напишет.',
    ]);
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual(['Заявка в группу студентов']);
  });
});
