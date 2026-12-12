import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { MyTasksView } from './my-tasks.view';

// Карточки «Моих задач» (ux § 2 «Сведения — с подписью», § 9): вид дела,
// пояснение и строки «эмодзи подпись: значение», как на экране заявки, —
// абзацами; полные тексты и ряды — снимки примеров `myTasks`. Здесь —
// граничные значения: сегодня, нет ника, нет имени, нет момента, и «Назад»
// канала.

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
    directClosed: false,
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
    directClosed: false,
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
  test('заявка без ника — строки ника нет', () => {
    const lines = linesOf(join({ person: { ...ALIYA, nick: undefined } }));
    expect(lines).toContain('👤 Кто: Алия Студентова');
    expect(lines.some((line) => line.includes('Ник'))).toBe(false);
  });

  test('закрытый личный чат подавшего — строка «✉️» с ником; без ника — «как найдёшь в профиле»', () => {
    const withNick = linesOf(join({ directClosed: true })).filter((line) =>
      line.startsWith('✉️'),
    );
    const noNick = linesOf(
      join({ directClosed: true, person: { ...ALIYA, nick: undefined } }),
    ).filter((line) => line.startsWith('✉️'));

    expect(withNick).toHaveLength(1);
    expect(withNick[0]).toContain('ник в профиле');
    expect(noNick).toHaveLength(1);
    expect(noNick[0]).toContain('как найдёшь в профиле');
  });

  test('личный чат открыт — строки «✉️» нет', () => {
    const lines = linesOf(join({ directClosed: false }));
    expect(lines.some((line) => line.startsWith('✉️'))).toBe(false);
  });

  test('закрытый личный чат участника без основания — одна строка «✉️», с ником и без; открыт — нет; профиля нет — «как найдёшь»', () => {
    const withNick = linesOf(outsider({ directClosed: true })).filter((line) =>
      line.startsWith('✉️'),
    );
    const noNick = linesOf(
      outsider({ directClosed: true, person: { ...ALIYA, nick: undefined } }),
    ).filter((line) => line.startsWith('✉️'));
    const noProfile = linesOf(
      outsider({ directClosed: true, person: undefined }),
    ).filter((line) => line.startsWith('✉️'));
    const open = linesOf(outsider({ directClosed: false }));

    expect(withNick).toHaveLength(1);
    expect(withNick[0]).toContain('ник в профиле');
    expect(noNick).toHaveLength(1);
    expect(noNick[0]).toContain('как найдёшь в профиле');
    expect(noProfile).toHaveLength(1);
    expect(noProfile[0]).toContain('как найдёшь в профиле');
    expect(open.some((line) => line.startsWith('✉️'))).toBe(false);
  });

  test('заявка без профиля — «👤 Кто: Без имени», ника нет', () => {
    const lines = linesOf(join({ person: undefined }));
    expect(lines).toContain('👤 Кто: Без имени');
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

  test('участник, вошедший сегодня: «⏳ Ждёт: вошёл сегодня»', () => {
    expect(linesOf(outsider({ waitingDays: 0 }))).toContain(
      '⏳ Ждёт: вошёл сегодня',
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

describe('«Мои задачи» — карточка начатой анкеты', () => {
  const questionnaire = (extra: Record<string, unknown>) => ({
    total: 1,
    page: 0,
    card: {
      kind: 'questionnaireComplete',
      questionnaireId: 'q',
      course: 'JavaScript с нуля',
      remaining: 3,
      total: 10,
      ...extra,
    },
  });

  test('с курсом: вид дела, пояснение с курсом, «📚 Курс:» и «❓ Осталось вопросов: k из N»', () => {
    expect(linesOf(questionnaire({}))).toEqual([
      '📋 Мои задачи · 1 из 1',
      '📝 Завершить анкету',
      'Анкета по курсу «JavaScript с нуля» не закончена. Пока она не завершена, твоё желание пройти курс не учтено: приглашение на набор придёт только после анкеты.',
      '📚 Курс: JavaScript с нуля',
      '❓ Осталось вопросов: 3 из 10',
    ]);
  });

  test('без курса — пояснение без курса, строки «📚 Курс:» нет', () => {
    const lines = linesOf(questionnaire({ course: undefined }));
    expect(lines).toContain(
      'Анкета не закончена. Пока она не завершена, твоё желание пройти курс не учтено: приглашение на набор придёт только после анкеты.',
    );
    expect(lines.some((line) => line.startsWith('📚'))).toBe(false);
  });

  test('кнопки анкеты — одним рядом', () => {
    const output = MyTasksView.render(
      { data: questionnaire({}), context: { timeZone: 'Asia/Oral' } } as never,
      {
        message: (_: unknown, options: unknown) => options,
        options: [
          { kind: 'action', name: 'continueQuestionnaire', label: 'c' },
          { kind: 'action', name: 'abandonQuestionnaire', label: 'a' },
          { kind: 'action', name: 'mainMenu', label: 'm' },
        ],
      } as never,
    ) as unknown as { name: string; row?: string }[];
    expect(output.map(({ name, row }) => [name, row])).toEqual([
      ['continueQuestionnaire', 'decide'],
      ['abandonQuestionnaire', 'decide'],
      ['mainMenu', undefined],
    ]);
  });
});

describe('«Мои задачи» — дел нет', () => {
  test('общий текст без «решения»', () => {
    expect(linesOf({ total: 0, page: 0 })).toEqual([
      '📋 Мои задачи',
      'Ничего не ждёт. Новое дело придёт сообщением и появится здесь.',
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
