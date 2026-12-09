import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamEnrollView } from './stream-enroll.view';

// Вид экрана записи в беседе: строка про ментора и ссылку сообщества. Остальные
// тексты (запрос слова, остаток попыток, блокировка, заявка, причина «записаться
// нельзя») — снимки примеров `streamEnroll`: вид только печатает присланные
// поля, предела попыток и часов у него нет. Доступность — код экрана
// (`stream-enroll.scode.test.ts`).

const open = {
  title: 'JS Core — поток 5',
  requiresEnrollmentKey: true,
  isEnrolling: true,
  acceptsEntry: true,
  entryByRequest: false,
  enrolledHere: false,
  canApply: true,
  attemptsLeft: 3,
  failedInSeries: false,
};

const renderOf = (data: Record<string, unknown>) =>
  StreamEnrollView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );

const linesOf = (data: Record<string, unknown>): string[] =>
  PlainText.of(renderOf(data) as never)
    .split('\n')
    .filter((line) => line.trim() !== '');

describe('запись на поток — строка про ментора', () => {
  test('ника нет, есть communityUrl — вопрос уходит ссылкой на сообщество, строки ментора нет', () => {
    const data = {
      ...open,
      mentor: { name: 'Алия Нурланова' },
      communityUrl: 'https://t.me/+school',
    };

    expect(JSON.stringify(renderOf(data))).toContain('https://t.me/+school');
    expect(linesOf(data).some((line) => line.includes('ментору'))).toBe(false);
  });

  test('записан в этом потоке — строка про ментора остаётся', () => {
    const lines = linesOf({
      ...open,
      enrolledHere: true,
      mentor: { name: 'Алия Нурланова', nick: 'aliya_mentor' },
    });

    expect(lines.some((line) => line.includes('t.me/aliya_mentor'))).toBe(true);
  });
});
