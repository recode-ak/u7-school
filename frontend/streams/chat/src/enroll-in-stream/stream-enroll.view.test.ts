import { describe, expect, test } from 'bun:test';
import { STREAM_ENROLL_TEXTS } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamEnrollView } from './stream-enroll.view';

// Текст экрана записи в беседе: запрос слова, предел заранее, остаток
// после неверного слова, срок блокировки по зоне школы, «уже записан».
// Регистр — «ты». Тексты — `STREAM_ENROLL_TEXTS`, числа в них — из
// констант лимита. Остаток, признак «ошибался в серии» (`failedInSeries`) и срок
// приходят данными (`attemptsLeft`, `failedInSeries`, `lockedUntil`), вид только
// печатает по ним: предела попыток и часов у вида нет (DOM-09/18). Причина
// «записаться нельзя» приходит данными (`blockReason`) и печатается как есть.
// Кнопки записи, причины их отключения и «К потоку» — варианты экрана, вид их
// не рисует; доступность — `stream-enroll.scode.test.ts`.

const TITLE = 'JS Core — поток 5';
const PROMPT = STREAM_ENROLL_TEXTS.keyPrompt;
const LIMIT_NOTE = STREAM_ENROLL_TEXTS.limitNote;
const ENROLLED_HERE = STREAM_ENROLL_TEXTS.enrolledHere;
/** 09:35 UTC — 14:35 в зоне школы (Asia/Oral, UTC+5). */
const LOCKED_UNTIL = Date.UTC(2026, 5, 1, 9, 35);

const open = {
  title: TITLE,
  requiresEnrollmentKey: true,
  isEnrolling: true,
  acceptsEntry: true,
  entryByRequest: false,
  hasLiveEnrollment: false,
  enrolledHere: false,
  canApply: true,
  attemptsLeft: 3,
  failedInSeries: false,
};

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const renderOf = (data: Record<string, unknown>) =>
  StreamEnrollView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );

const linesOf = (data: Record<string, unknown>): string[] =>
  PlainText.of(renderOf(data) as never)
    .split('\n')
    .filter((line) => line.trim() !== '');

describe('запись на поток — текст беседы', () => {
  test('поток со словом, попыток не тратили: запрос слова и предел заранее', () => {
    const lines = linesOf(open);

    expect(lines[0]).toContain(`«${TITLE}»`);
    expect(lines).toContain(PROMPT);
    expect(lines).toContain(LIMIT_NOTE);
    // Цифры — из констант `ENROLLMENT_ATTEMPTS_LIMIT` и `ENROLLMENT_LOCK_MS`
    expect(LIMIT_NOTE).toBe('3 неверных слова закроют запись на 15 минут.');
  });

  test.each([
    [2, '❌ Неверное кодовое слово. Осталось попыток: 2'],
    [1, '❌ Неверное кодовое слово. Осталось попыток: 1'],
  ])(
    'осталось попыток %d, ошибался в серии — «%s», предела заранее уже нет',
    (attemptsLeft, text) => {
      const lines = linesOf({ ...open, attemptsLeft, failedInSeries: true });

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
    [
      'вход закрыт (завершён, архив)',
      { isEnrolling: false, acceptsEntry: false },
    ],
    ['живая запись в другом потоке', { hasLiveEnrollment: true }],
  ])('%s — слово не запрашивается и о попытках ничего нет', (_, patch) => {
    const lines = linesOf({ ...open, ...patch });

    expect(lines).not.toContain(PROMPT);
    expect(lines).not.toContain(LIMIT_NOTE);
    expect(lines.some((line) => line.includes('Осталось попыток'))).toBe(false);
  });
});

describe('запись на поток — идущий поток и заявка', () => {
  const running = { ...open, isEnrolling: false, entryByRequest: true };

  test('идущий поток со словом: «Поток уже идёт — запись по заявке, решит ментор», слово спрашивается как в наборе (запрос и предел)', () => {
    const lines = linesOf(running);

    expect(lines).toContain('Поток уже идёт — запись по заявке, решит ментор');
    expect(lines).toContain(PROMPT);
    expect(lines).toContain(LIMIT_NOTE);
  });

  test('идущий поток без слова: пояснение про заявку есть, запроса слова нет', () => {
    const lines = linesOf({ ...running, requiresEnrollmentKey: false });

    expect(lines).toContain('Поток уже идёт — запись по заявке, решит ментор');
    expect(lines).not.toContain(PROMPT);
  });

  test('набор: пояснения про заявку нет', () => {
    expect(linesOf(open)).not.toContain(
      'Поток уже идёт — запись по заявке, решит ментор',
    );
  });

  test('«набор закрыт» для идущего потока не печатается', () => {
    expect(linesOf(running).join('\n')).not.toContain('закрыт');
  });

  test('заявка подана: «Заявка подана — ждёт решения», запроса слова и предела нет', () => {
    const lines = linesOf({ ...running, ownCategory: 'requested' });

    expect(lines).toContain('Заявка подана — ждёт решения');
    expect(lines).not.toContain(PROMPT);
    expect(lines).not.toContain(LIMIT_NOTE);
  });

  test('отклонена: «🚫 Прошлая заявка отклонена: <причина>», подать заново можно — слово спрашивается', () => {
    const lines = linesOf({
      ...running,
      ownCategory: 'declined',
      declineReason: 'Нет мест в группе',
    });

    expect(lines).toContain('🚫 Прошлая заявка отклонена: Нет мест в группе');
    expect(lines).toContain(PROMPT);
  });

  test('отклонена с длинной причиной (500) — причина печатается целиком', () => {
    const reason = 'я'.repeat(500);

    const lines = linesOf({
      ...running,
      ownCategory: 'declined',
      declineReason: reason,
    });

    expect(lines).toContain(`🚫 Прошлая заявка отклонена: ${reason}`);
  });

  test.each(['abandoned', 'completed'])(
    'запись потока %s: слово не запрашивается (подать нельзя), заявки и «набор закрыт» не печатаются',
    (ownCategory) => {
      const lines = linesOf({ ...running, ownCategory, canApply: false });

      expect(lines).not.toContain(PROMPT);
      expect(lines).not.toContain(LIMIT_NOTE);
    },
  );
});

describe('запись на поток — причина «записаться нельзя»', () => {
  test.each([
    ['выбыл', { ownCategory: 'abandoned', canApply: false }],
    ['завершил', { ownCategory: 'completed', canApply: false }],
    ['живая запись в другом потоке', { hasLiveEnrollment: true }],
    ['набор закрыт', { isEnrolling: false, acceptsEntry: false }],
  ])('%s — blockReason печатается отдельной строкой как есть', (_, patch) => {
    const blockReason = 'Причина из кода экрана';

    const lines = linesOf({ ...open, ...patch, blockReason });

    expect(lines).toContain(blockReason);
  });

  test.each([
    ['записан в этом потоке', { hasLiveEnrollment: true, enrolledHere: true }],
    [
      'заявка отклонена',
      { ownCategory: 'declined', declineReason: 'Мест нет' },
    ],
    ['записи нет, вход открыт', {}],
  ])(
    'blockReason в данных нет (%s) — вид ничего не выводит сам',
    (_, patch) => {
      const lines = linesOf({ ...open, ...patch });

      expect(lines.some((line) => line.includes('Причина из кода'))).toBe(
        false,
      );
      expect(lines.some((line) => line.includes('нельзя'))).toBe(false);
    },
  );
});

describe('запись на поток — строка про ментора', () => {
  const LINE =
    'Вопросы по записи — ментору: Алия Нурланова (t.me/aliya_mentor)';

  test('ментор с ником — «Вопросы по записи — ментору: <имя> (t.me/<ник>)»', () => {
    expect(
      linesOf({
        ...open,
        mentor: { name: 'Алия Нурланова', nick: 'aliya_mentor' },
      }),
    ).toContain(LINE);
  });

  test('ника нет, есть communityUrl — «Вопросы по записи — в сообществе школы» со ссылкой, строки ментора нет', () => {
    const data = {
      ...open,
      mentor: { name: 'Алия Нурланова' },
      communityUrl: 'https://t.me/+school',
    };

    const lines = linesOf(data);

    expect(lines).toContain('Вопросы по записи — в сообществе школы');
    expect(JSON.stringify(renderOf(data))).toContain('https://t.me/+school');
    expect(lines.some((line) => line.includes('ментору'))).toBe(false);
  });

  test('ментора в данных нет — строки нет', () => {
    expect(
      linesOf(open).some((line) => line.includes('Вопросы по записи')),
    ).toBe(false);
  });

  test.each([
    ['идущий поток', { isEnrolling: false, entryByRequest: true }],
    ['заявка подана', { ownCategory: 'requested' }],
    ['выбыл', { ownCategory: 'abandoned' }],
    ['записан в этом потоке', { enrolledHere: true }],
  ])('строка есть: %s', (_, patch) => {
    expect(
      linesOf({
        ...open,
        ...patch,
        mentor: { name: 'Алия Нурланова', nick: 'aliya_mentor' },
      }),
    ).toContain(LINE);
  });
});
