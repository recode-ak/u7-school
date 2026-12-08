import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamInviteView } from './stream-invite.view';

// Текст приглашения на поток: условие записи по признакам потока из данных.
// Набор — как раньше («Запись свободная» / ключ), поток идёт — запись по
// заявке (текст как на экране записи), вход закрыт (завершён, архив) — «набор
// закрыт». Решение «идёт» вид не выводит из статуса: оно приходит данными
// (`acceptsEntry`, `isEnrolling`, D-72).

const base = {
  kind: 'course',
  title: 'JavaScript',
  stream: 'JS-1 осень',
  start: Date.UTC(2026, 9, 1, 5),
  requiresEnrollmentKey: false,
  isEnrolling: true,
  acceptsEntry: true,
};

const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StreamInviteView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('приглашение на поток — условие записи', () => {
  test('набор без ключа — «Запись свободная.»', () => {
    expect(linesOf(base)).toContain('Запись свободная.');
  });

  test('поток идёт — «Поток уже идёт — запись по заявке, решит ментор», «набор закрыт» нет', () => {
    const text = linesOf({ ...base, isEnrolling: false }).join('\n');

    expect(text).toContain('Поток уже идёт — запись по заявке, решит ментор');
    expect(text).not.toContain('закрыт');
  });

  test('поток идёт со словом — про заявку сказано, слово названо', () => {
    const text = linesOf({
      ...base,
      isEnrolling: false,
      requiresEnrollmentKey: true,
    }).join('\n');

    expect(text).toContain('Поток уже идёт — запись по заявке, решит ментор');
    expect(text).toContain('ключ');
  });

  test('вход закрыт (завершён или архив) — «🔒 Набор на поток закрыт.», про заявку ничего', () => {
    const text = linesOf({
      ...base,
      isEnrolling: false,
      acceptsEntry: false,
    }).join('\n');

    expect(text).toContain('🔒 Набор на поток закрыт.');
    expect(text).not.toContain('по заявке');
  });
});
