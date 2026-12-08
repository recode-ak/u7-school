import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamCardView } from './stream-card.view';

// Строки карточки потока: старт — дата и время по зоне места с подписью
// зоны, место — строкой, когда указано; кодовое
// слово — открыто тем, кто вправе править (`canEditDescription` или
// `canEditEnrollment`), остальным — только признак. Остальные
// строки карточки проверены снимками примеров беседы.

const base = {
  title: 'Поток',
  description: 'Описание',
  /** 14:00 UTC — 19:00 в зоне школы (Asia/Oral, UTC+5). */
  startDate: Date.UTC(2026, 8, 1, 14),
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
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never);
};

describe('карточка потока — старт и место', () => {
  test('«📅 Старт: дд.мм.гггг в чч:мм (UTC+5)» по зоне места', () => {
    expect(textOf(base)).toContain('📅 Старт: 01.09.2026 в 19:00 (UTC+5)\n');
  });

  test('место указано — строка «📍 Место» под стартом; нет — строки нет', () => {
    expect(textOf({ ...base, venue: 'ул. Щукина, 5' })).toContain(
      '19:00 (UTC+5)\n📍 Место: ул. Щукина, 5\n',
    );
    expect(textOf(base)).not.toContain('📍');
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

describe('карточка потока — «👥 Войти в группу»', () => {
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

describe('карточка потока — кнопка «📨 Заявки»', () => {
  const labelsOf = (data: Record<string, unknown>) => {
    const output = StreamCardView.render(
      { data, context: { timeZone: 'Asia/Oral' } } as never,
      {
        message: (_text: unknown, options: unknown) => options,
        options: [
          { kind: 'action', name: 'students', label: '👥 Студенты' },
          { kind: 'action', name: 'requests', label: '📨 Заявки' },
        ],
      } as never,
    ) as unknown as { name: string; label: string }[];
    return output.map((option) => option.label);
  };

  test('requestsCount задан — подпись «📨 Заявки (N)», прочие кнопки не тронуты', () => {
    expect(labelsOf({ ...base, requestsCount: 3 })).toEqual([
      '👥 Студенты',
      '📨 Заявки (3)',
    ]);
  });

  test('число из двух знаков — «📨 Заявки (12)»', () => {
    expect(labelsOf({ ...base, requestsCount: 12 })).toContain(
      '📨 Заявки (12)',
    );
  });
});
