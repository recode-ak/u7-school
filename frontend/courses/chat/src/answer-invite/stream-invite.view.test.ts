import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamInviteView } from './stream-invite.view';

// Текст приглашения на поток: условие записи по признакам потока из данных.
// Остальные ветки (набор, поток идёт с ключом, вход закрыт) показывает снимок
// примера; здесь — ветка «идёт без ключа», которой в примерах нет. Решение
// «идёт» вид не выводит из статуса: оно приходит данными (`acceptsEntry`,
// `isEnrolling`, D-72).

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
  test('поток идёт без слова — про заявку сказано, про ключ нет', async () => {
    const text = linesOf({ ...base, isEnrolling: false }).join('\n');

    expect(text).toContain('по заявке');
    expect(text).not.toContain('ключ');
  });
});
