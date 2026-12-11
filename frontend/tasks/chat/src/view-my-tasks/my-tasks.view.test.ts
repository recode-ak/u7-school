import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { MyTasksView } from './my-tasks.view';

// Строки карточек «Моих задач» (ux § 2 «Сведения — с подписью», § 9): «подпись:
// значение», как на экране заявки; полные тексты и ряды — снимки примеров
// `myTasks`. Здесь — граничные значения: сегодня, нет ника, нет имени, нет
// момента, и «Назад» канала.

const ALIYA = {
  uuid: '00000000-0000-4000-8000-0000000a0101',
  name: 'Алия Студентова',
  nick: 'aliya_s',
  nameSource: 'given',
} as const;
const SINCE = Date.UTC(2026, 11, 8, 9, 35);

const join = (extra: Record<string, unknown>) => ({
  total: 1,
  page: 0,
  card: {
    kind: 'groupJoinRequest',
    participantId: 'p',
    userId: ALIYA.uuid,
    person: ALIYA,
    requestedAt: SINCE,
    waitingDays: 3,
    ...extra,
  },
});

const outsider = (extra: Record<string, unknown>) => ({
  total: 1,
  page: 0,
  card: {
    kind: 'groupOutsider',
    participantId: 'p',
    userId: ALIYA.uuid,
    person: ALIYA,
    since: SINCE,
    waitingDays: 9,
    ...extra,
  },
});

/** Непустые строки текста по данным; набор показа подставной. */
const linesOf = (data: Record<string, unknown>, options: unknown[] = []) => {
  const output = MyTasksView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('«Мои задачи» — текст карточки', () => {
  test('заявка: заголовок и строки «подпись: значение», без «просится»', () => {
    expect(linesOf(join({}))).toEqual([
      '📋 Мои задачи · 1 из 1',
      '🙋 Заявка в группу студентов',
      'Кто: Алия Студентова',
      '💬 Ник: @aliya_s',
      '⏳ Ждёт: 3 дн., с 8 дек.',
    ]);
  });

  test('заявка без ника — строки ника нет', () => {
    const lines = linesOf(join({ person: { ...ALIYA, nick: undefined } }));
    expect(lines).toContain('Кто: Алия Студентова');
    expect(lines.some((line) => line.includes('Ник'))).toBe(false);
  });

  test('заявка без профиля — «Кто: Без имени», ника нет', () => {
    const lines = linesOf(join({ person: undefined }));
    expect(lines).toContain('Кто: Без имени');
    expect(lines.some((line) => line.includes('Ник'))).toBe(false);
  });

  test('заявка, поданная сегодня: «⏳ Ждёт: подана сегодня», без «с сегодня»', () => {
    const lines = linesOf(join({ waitingDays: 0 }));
    expect(lines).toContain('⏳ Ждёт: подана сегодня');
    expect(lines.join('\n')).not.toContain('с сегодня');
  });

  test('заявка без момента подачи — только дни', () => {
    expect(linesOf(join({ requestedAt: undefined }))).toContain(
      '⏳ Ждёт: 3 дн.',
    );
    expect(linesOf(join({ requestedAt: undefined, waitingDays: 0 }))).toContain(
      '⏳ Ждёт: меньше суток',
    );
  });

  test('участник без основания: «В группе с: 2 дек., 9 дн.» и «Учёба: сейчас не учится»', () => {
    expect(linesOf(outsider({ since: Date.UTC(2026, 11, 2, 9, 35) }))).toEqual([
      '📋 Мои задачи · 1 из 1',
      '🚪 Участник без основания',
      'Кто: Алия Студентова',
      '💬 Ник: @aliya_s',
      'В группе с: 2 дек., 9 дн.',
      'Учёба: сейчас не учится',
    ]);
  });

  test('участник, вошедший сегодня: «В группе с: сегодня»', () => {
    expect(linesOf(outsider({ waitingDays: 0 }))).toContain(
      'В группе с: сегодня',
    );
  });

  test('участник без момента входа — «⏳ Ждёт: N дн.»', () => {
    expect(linesOf(outsider({ since: undefined, waitingDays: 2 }))).toContain(
      '⏳ Ждёт: 2 дн.',
    );
  });

  test('дело без карточки: подсказка и «⏳ Ждёт: N дн.»', () => {
    expect(
      linesOf({ total: 1, page: 0, card: { kind: 'other', waitingDays: 5 } }),
    ).toEqual([
      '📋 Мои задачи · 1 из 1',
      'Дело без карточки: реши его по сообщению-уведомлению.',
      '⏳ Ждёт: 5 дн.',
    ]);
  });
});

describe('«Мои задачи» — строка «уже не ждёт»', () => {
  test('участник вышел или учится: коротко, без слова «основание»', () => {
    const lines = linesOf({
      ...join({}),
      decided: { kind: 'groupOutsider', outcome: 'gone', already: false },
    });
    expect(lines[0]).toBe(
      'ℹ️ Решать уже не нужно: человек вышел из группы или теперь учится.',
    );
  });
});

describe('«Мои задачи» — «Назад» канала', () => {
  test('вариант back не выводится: рядом «Главное меню», ведёт туда же', () => {
    const output = MyTasksView.render(
      { data: join({}), context: { timeZone: 'Asia/Oral' } } as never,
      {
        message: (_: unknown, options: unknown) => options,
        options: [
          { kind: 'action', name: 'approve', label: 'a' },
          { kind: 'action', name: 'mainMenu', label: 'm' },
          { kind: 'back', label: 'Назад' },
        ],
      } as never,
    ) as unknown as { kind: string }[];
    expect(JSON.stringify(output)).not.toContain('"back"');
    expect(JSON.stringify(output)).toContain('mainMenu');
  });
});
