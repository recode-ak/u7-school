import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamCardView } from './stream-card.view';

// Строки карточки потока (Ф2): старт — день школы без времени, кодовое
// слово — открыто тем, кто вправе править (`canEditDescription` или
// `canEditEnrollment`), остальным — только признак. Остальные
// строки карточки проверены снимками примеров беседы.

const base = {
  title: 'Поток',
  description: 'Описание',
  startDay: '2026-09-01',
  studentsCount: 0,
  statusLabel: '🟡 Набор открыт',
  moduleTitle: 'Модуль',
  canEditDescription: false,
  canEditEnrollment: false,
  requiresEnrollmentKey: false,
};

/** Текст карточки по данным: набор показа — подставной, возможности канала не нужны. */
const textOf = (data: Record<string, unknown>): string => {
  const output = StreamCardView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text } as never,
  );
  return PlainText.of(output as never);
};

describe('карточка потока — строка старта', () => {
  test('«📅 Старт: дд.мм.гггг» по дню школы, без времени и зоны', () => {
    const text = textOf(base);

    expect(text).toContain('📅 Старт: 01.09.2026\n');
    expect(text).not.toContain('(UTC');
  });
});

describe('карточка потока — кодовое слово', () => {
  test.each([
    ['вправе править описание', { canEditDescription: true }],
    ['вправе править набор', { canEditEnrollment: true }],
  ])(
    '%s, слово задано: «🔑 Кодовое слово: «…»» строкой после модуля',
    (_, rights) => {
      const text = textOf({
        ...base,
        ...rights,
        requiresEnrollmentKey: true,
        enrollmentKey: 'зимний-набор',
      });

      expect(text).toContain(
        '📚 Модуль: «Модуль»\n🔑 Кодовое слово: «зимний-набор»',
      );
    },
  );

  test('вправе править, слова нет: «🔑 Кодовое слово: не задано»', () => {
    const text = textOf({ ...base, canEditEnrollment: true });

    expect(text).toContain('🔑 Кодовое слово: не задано');
  });

  test('не вправе править, слово у потока есть: только «🔑 Запись по кодовому слову», слова нет', () => {
    const text = textOf({ ...base, requiresEnrollmentKey: true });

    expect(text).toContain('🔑 Запись по кодовому слову');
    expect(text).not.toContain('Кодовое слово');
  });

  test('не вправе править, слова у потока нет: строки про слово нет', () => {
    expect(textOf(base)).not.toContain('🔑');
  });
});

describe('карточка потока — «👥 Войти в группу» (Ф5.3)', () => {
  // Адрес школы вид берёт из `groupInviteUrl`; кто его получает (своя живая
  // запись этого потока) — `stream-card.scode.test.ts`. Кнопка — ссылка, не
  // строка текста.
  const INVITE = 'https://t.me/+schoolStudentsInvite';
  const NOTE = 'Заявку в группу студентов бот одобрит сам — ждать не придётся.';

  type Output = {
    readonly text: never;
    readonly links?: readonly { label: string; url: string }[];
  };

  const outputOf = (data: Record<string, unknown>): Output => {
    const kit = {
      options: [],
      link: (label: string, url: string) => ({ label, url }),
      message: (
        text: never,
        _options?: unknown,
        links: readonly unknown[] = [],
      ) => ({ text, ...(links.length === 0 ? {} : { links }) }),
    };
    return StreamCardView.render(
      { data, context: { timeZone: 'Asia/Oral' } } as never,
      kit as never,
    ) as unknown as Output;
  };

  test('адрес пришёл: одна кнопка-ссылка «👥 Войти в группу» и строка про заявку отдельной строкой; адреса в тексте нет', () => {
    const output = outputOf({ ...base, groupInviteUrl: INVITE });
    const text = PlainText.of(output.text);

    expect(output.links).toEqual([{ label: '👥 Войти в группу', url: INVITE }]);
    expect(text.split('\n')).toContain(NOTE);
    expect(text).not.toContain(INVITE);
  });

  test('адреса нет: ни кнопки (ключа links нет), ни строки про заявку', () => {
    const output = outputOf(base);

    expect(output.links).toBeUndefined();
    expect(PlainText.of(output.text)).not.toContain('Заявку в группу');
  });
});
