import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamEnrollView } from './stream-enroll.view';

// Текст экрана записи в беседе (Р-7): запрос слова, предел заранее, остаток
// после неверного слова, срок блокировки по зоне школы, «уже записан».
// Регистр — «ты». Остаток и срок приходят данными домена (`attemptsLeft`,
// `lockedUntil`), вид только печатает их: счёта и часов у вида нет. Кнопки
// записи, причины их отключения и «К потоку» — варианты экрана, вид их не
// рисует; доступность — `stream-enroll.scode.test.ts`.

const TITLE = 'JS Core — поток 5';
const PROMPT = '🔑 Введи кодовое слово для записи на поток:';
const LIMIT_NOTE = 'Три неверных слова закроют запись на 15 минут.';
const ENROLLED_HERE = '✅ Ты уже записан на этот поток.';
/** 09:35 UTC — 14:35 в зоне школы (Asia/Oral, UTC+5). */
const LOCKED_UNTIL = Date.UTC(2026, 5, 1, 9, 35);

const open = {
  title: TITLE,
  requiresEnrollmentKey: true,
  isEnrolling: true,
  hasLiveEnrollment: false,
  enrolledHere: false,
  attemptsLeft: 3,
};

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StreamEnrollView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('запись на поток — текст беседы', () => {
  test('поток со словом, попыток не тратили: запрос слова и предел заранее', () => {
    const lines = linesOf(open);

    expect(lines[0]).toContain(`«${TITLE}»`);
    expect(lines).toContain(PROMPT);
    expect(lines).toContain(LIMIT_NOTE);
  });

  test.each([
    [2, '❌ Неверное кодовое слово. Осталось попыток: 2'],
    [1, '❌ Неверное кодовое слово. Осталось попыток: 1'],
  ])(
    'осталось попыток %d — «%s», предела заранее уже нет',
    (attemptsLeft, text) => {
      const lines = linesOf({ ...open, attemptsLeft });

      expect(lines).toContain(text);
      expect(lines).not.toContain(LIMIT_NOTE);
    },
  );

  test('блокировка: срок «после ЧЧ:ММ по времени школы» из lockedUntil по зоне места беседы', () => {
    const text = linesOf({
      ...open,
      attemptsLeft: 0,
      lockedUntil: LOCKED_UNTIL,
    }).join('\n');

    expect(text).toMatch(
      /⏳ Попробуй снова после 14:35( \(UTC\+5\))? по времени школы\./,
    );
  });

  test('блокировка: запроса слова, остатка и предела заранее нет', () => {
    const lines = linesOf({
      ...open,
      attemptsLeft: 0,
      lockedUntil: LOCKED_UNTIL,
    });

    expect(lines).not.toContain(PROMPT);
    expect(lines).not.toContain(LIMIT_NOTE);
    expect(lines.some((line) => line.includes('Осталось попыток'))).toBe(false);
  });

  test('срок зависит от зоны, а не от часов вида: другой lockedUntil — другое время', () => {
    const text = linesOf({
      ...open,
      attemptsLeft: 0,
      lockedUntil: Date.UTC(2026, 5, 1, 12, 5),
    }).join('\n');

    expect(text).toContain('после 17:05');
  });

  test('уже записан в этот поток: «Ты уже записан», запроса слова и предела нет', () => {
    const lines = linesOf({
      ...open,
      hasLiveEnrollment: true,
      enrolledHere: true,
    });

    expect(lines).toContain(ENROLLED_HERE);
    expect(lines).not.toContain(PROMPT);
    expect(lines).not.toContain(LIMIT_NOTE);
  });

  test.each([
    ['поток без слова', { requiresEnrollmentKey: false }],
    ['набор закрыт', { isEnrolling: false }],
    ['живая запись в другом потоке', { hasLiveEnrollment: true }],
  ])('%s — слово не запрашивается и о попытках ничего нет', (_, patch) => {
    const lines = linesOf({ ...open, ...patch });

    expect(lines).not.toContain(PROMPT);
    expect(lines).not.toContain(LIMIT_NOTE);
    expect(lines.some((line) => line.includes('Осталось попыток'))).toBe(false);
  });
});
