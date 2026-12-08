import { describe, expect, test } from 'bun:test';
import { StreamEnrolledScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamEnrolledView } from './stream-enrolled.view';

// Текст «Вы записаны» в беседе: поздравление — на «ты»; вход в учёбу —
// кнопка «🎓 Моя учёба», а не строка подсказки; ссылка школы в группу
// студентов — кнопкой-ссылкой, а не строкой текста: адрес вид берёт из
// данных, есть ли у человека основание, решает домен
// (`getGroupInvite`), а когда запись не своя — данных нет вовсе. Кто и когда
// получает поле — `stream-enrolled.scode.test.ts`.

const TITLE = 'JS Core — поток 5';
const INVITE = 'https://t.me/+schoolStudentsInvite';
const NOTE = 'Заявку в группу студентов бот одобрит сам — ждать не придётся.';
/** 05:00 UTC — 10:00 в зоне школы (Asia/Oral, UTC+5). */
const START = Date.UTC(2026, 9, 1, 5);

type Shown = {
  readonly lines: string[];
  readonly links: readonly { label: string; url: string }[] | undefined;
};

/**
 * Показ по данным: набор показа подставной, как настоящий — строка становится
 * текстом без стилей, ссылки — ключом `links` (его нет, когда ссылок нет).
 */
const shown = (data: Record<string, unknown>): Shown => {
  const kit = {
    options: [],
    link: (label: string, url: string) => ({ label, url }),
    message: (
      text: string | { text: string }[],
      _options?: unknown,
      links: readonly unknown[] = [],
    ) => ({
      text: typeof text === 'string' ? [{ text, styles: [] }] : text,
      ...(links.length === 0 ? {} : { links }),
    }),
  };
  const output = StreamEnrolledView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    kit as never,
  ) as unknown as { text: never; links?: Shown['links'] };
  return {
    lines: PlainText.of(output.text)
      .split('\n')
      .filter((line) => line.trim() !== ''),
    links: output.links,
  };
};

const enrolled = (extra: Record<string, unknown> = {}) => ({
  enrolled: { state: 'enrolled', title: TITLE, startDate: START, ...extra },
});

describe('«Вы записаны» — текст беседы', () => {
  test('своя запись: заголовок, название, дата и время начала по зоне места — именно в этом порядке, без подсказки про /start', () => {
    const { lines } = shown(enrolled());

    expect(lines).toEqual([
      '🎉 Запись на поток прошла!',
      `📚 «${TITLE}»`,
      '📅 Обучение начнётся: 01.10.2026 в 10:00 (UTC+5)',
    ]);
  });

  test('место указано — строка «📍 Место» после старта', () => {
    const { lines } = shown(enrolled({ venue: 'ул. Щукина, 5' }));

    expect(lines).toEqual([
      '🎉 Запись на поток прошла!',
      `📚 «${TITLE}»`,
      '📅 Обучение начнётся: 01.10.2026 в 10:00 (UTC+5)',
      '📍 Место: ул. Щукина, 5',
    ]);
  });

  test('подпись экрана — «✅ Запись прошла»', () => {
    expect(StreamEnrolledScreenDef.label).toBe('✅ Запись прошла');
  });

  test('записи нет (данных нет): только «запись не найдена», без ссылок', () => {
    const output = shown({});

    expect(output.lines).toEqual(['⚠️ Запись не найдена или недоступна']);
    expect(output.links).toBeUndefined();
  });
});

describe('«Вы записаны» — «👥 Войти в группу»', () => {
  test('ссылка школы пришла: одна кнопка-ссылка «👥 Войти в группу» на этот адрес и строка про заявку', () => {
    const { lines, links } = shown(enrolled({ groupInviteUrl: INVITE }));

    expect(links).toEqual([{ label: '👥 Войти в группу', url: INVITE }]);
    expect(lines).toContain(NOTE);
  });

  test('адрес — только в кнопке: в тексте его нет, строки «Группа потока» тоже', () => {
    const { lines } = shown(enrolled({ groupInviteUrl: INVITE }));

    expect(lines.join('\n')).not.toContain(INVITE);
    expect(lines.join('\n')).not.toContain('Группа потока');
    expect(lines.join('\n')).not.toContain('t.me');
  });

  test('ссылки нет: ни кнопки (ключа links нет), ни строки про заявку', () => {
    const { lines, links } = shown(enrolled());

    expect(links).toBeUndefined();
    expect(lines).not.toContain(NOTE);
    expect(lines.join('\n')).not.toContain('Войти в группу');
  });
});

describe('«Вы записаны» — состояния записи', () => {
  test('active (принят в идущий поток): «Поток идёт с …» вместо «Обучение начнётся», дата — из данных, в прошлом тоже', () => {
    const { lines } = shown(enrolled({ state: 'active' }));
    const text = lines.join('\n');

    expect(text).toContain('Поток идёт с');
    expect(text).toContain('01.10.2026');
    expect(text).not.toContain('Обучение начнётся');
  });

  test('enrolled: «Обучение начнётся» — как раньше', () => {
    expect(shown(enrolled()).lines.join('\n')).toContain('Обучение начнётся');
  });

  test('requested: «📨 Заявка отправлена ментору — бот напишет, когда он решит», название потока; без даты старта, поздравления и группы', () => {
    const { lines, links } = shown({
      enrolled: { state: 'requested', title: TITLE },
    });
    const text = lines.join('\n');

    expect(text).toContain(
      '📨 Заявка отправлена ментору — бот напишет, когда он решит',
    );
    expect(text).toContain(TITLE);
    expect(text).not.toContain('Запись на поток прошла');
    expect(text).not.toContain('Обучение начнётся');
    expect(text).not.toContain('Поток идёт с');
    expect(links).toBeUndefined();
  });
});
