import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamStudentsView } from './stream-students.view';

// Текст карточки «Студенты потока» в беседе: заголовок с названием потока,
// «Студентов N, учатся M, выбыли P», итоги — только ненулевые, затем блок
// одного студента: «значок имя» и «i/N», строка статуса и последнего занятия,
// модуль, проекты, проект и урок, темп и категория; строки без данных не
// рисуются. Два пустых состояния. Кнопки и данные — код экрана
// (`stream-students.scode.test.ts`).

const NONE = {
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};

const STUDENT = {
  studentId: '00000000-0000-4000-8000-0000000f0001',
  name: 'Алия Сеитова',
  mark: '🏃',
  state: 'studying',
  status: { kind: 'onTrack' },
  lastActivity: { hours: 5 },
  module: { completed: 7, total: 20 },
  projects: { completed: 2, total: 5 },
  currentProject: { title: 'Функции', completed: 3, total: 8 },
  currentLesson: { title: 'Замыкания' },
  medianMinutes: 7,
  category: { emoji: '🏃', name: 'Бегун' },
};

type Student = Partial<typeof STUDENT> & { signs?: readonly string[] };

type Data = {
  summary?: Partial<typeof NONE>;
  /** `null` — блока студента нет. */
  student?: Student | null;
  /** Поля блока, которых нет в данных. */
  without?: readonly (keyof typeof STUDENT)[];
  place?: { position: { index: number; total: number } } | null;
};

/** Блок студента: полный по умолчанию, поля из `without` убраны. */
const studentOf = (data: Data) => {
  if (data.student === null) return undefined;
  const student: Record<string, unknown> = { ...STUDENT, ...data.student };
  for (const field of data.without ?? []) delete student[field];
  return student;
};

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Data = {}): string[] => {
  const output = StreamStudentsView.render(
    {
      data: {
        streamTitle: 'Поток 1',
        summary: { ...NONE, total: 3, studying: 3, ...data.summary },
        student: studentOf(data),
        place:
          data.place === null
            ? undefined
            : (data.place ?? { position: { index: 1, total: 3 } }),
      },
      context: { timeZone: 'Asia/Oral' },
    } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const textOf = (data?: Data) => linesOf(data).join('\n');

describe('карточка студентов — заголовок и сводка', () => {
  test('первая строка — «👥 Студенты — «название»», затем «Студентов N, учатся M, выбыли P»', () => {
    const lines = linesOf({
      summary: { total: 7, studying: 5, left: 1, passed: 1 },
    });

    expect(lines[0]).toBe('👥 Студенты — «Поток 1»');
    expect(lines).toContain('Студентов 7, учатся 5, выбыли 1');
  });

  test('ненулевые итоги названы с числом, нулевые отсутствуют', () => {
    const text = textOf({
      summary: {
        total: 8,
        studying: 3,
        passed: 3,
        unfinished: 1,
        awaitingOutcome: 2,
      },
    });

    expect(text).toMatch(/⏳ ждут итога[^\d\n]*2/);
    expect(text).toMatch(/✅ модуль пройден[^\d\n]*3/);
    expect(text).toMatch(/❌ не пройден[^\d\n]*1/);
    expect(text).not.toContain('🟡 пройден, но не освоен');
  });

  test('«🟡 пройден, но не освоен» — когда такие есть', () => {
    expect(textOf({ summary: { total: 2, notMastered: 2 } })).toMatch(
      /🟡 пройден, но не освоен[^\d\n]*2/,
    );
  });

  test('итогов нет — ни одной строки итогов', () => {
    const text = textOf({ summary: { total: 3, studying: 3 } });

    for (const absent of [
      '⏳ ждут итога',
      '✅ модуль пройден',
      '🟡 пройден, но не освоен',
      '❌ не пройден',
    ]) {
      expect(text).not.toContain(absent);
    }
  });
});

describe('карточка студентов — блок студента', () => {
  test('заголовок блока — «значок имя» и место «i/N» (в данных индекс с нуля)', () => {
    const lines = linesOf({ place: { position: { index: 1, total: 3 } } });

    const header = lines.find((line) => line.includes('🏃 Алия Сеитова'));
    expect(header).toBeDefined();
    expect(header).toContain('2/3');
  });

  test('единственный студент: место из одного — «1/1» не рисуется', () => {
    const header = linesOf({
      place: { position: { index: 0, total: 1 } },
    }).find((line) => line.includes('🏃 Алия Сеитова'));

    expect(header).toBeDefined();
    expect(header).not.toContain('1/1');
  });

  test('строки статуса и последнего занятия выведены по данным', () => {
    const text = textOf();

    expect(text).toContain('🏃 Учёба идёт в темпе');
    expect(text).toContain('📅 Последнее занятие: 5 ч. назад');
  });

  test('модуль — полоса с числом шагов и процентом, проекты — «N из M»', () => {
    const lines = linesOf();

    const module = lines.find((line) => line.includes('Модуль'));
    expect(module).toContain('7/20');
    expect(module).toContain('35%');
    expect(lines.find((line) => line.includes('Проекты'))).toMatch(
      /📁 Проекты:.*2 из 5/,
    );
  });

  test('проект и урок названы, у проекта — пройдено шагов из всех', () => {
    const lines = linesOf();

    expect(lines.find((line) => line.includes('Проект «'))).toMatch(
      /«Функции».*3\/8/,
    );
    expect(lines.find((line) => line.includes('Урок'))).toContain(
      '«Замыкания»',
    );
  });

  test('темп — «⏱ Типичное время на шаг: N мин.» и преобладающая категория', () => {
    const text = textOf();

    expect(text).toContain('⏱ Типичное время на шаг: 7 мин.');
    expect(text).toContain('🏃 Бегун');
  });

  test('нет данных — нет строки: проекта, урока, темпа, категории, последнего занятия, статуса', () => {
    const text = textOf({
      without: [
        'currentProject',
        'currentLesson',
        'medianMinutes',
        'category',
        'lastActivity',
        'status',
      ],
    });

    for (const absent of [
      'Проект «',
      'Урок',
      'Типичное время',
      'Бегун',
      'Последнее занятие',
      'Учёба идёт',
    ]) {
      expect(text).not.toContain(absent);
    }
    expect(text).toContain('Модуль');
  });

  test('выбывший: признаки исхода переданы в строку состояния — причина ухода названа', () => {
    const text = textOf({
      student: { state: 'left', signs: ['removed_by_mentor'] },
      without: ['status', 'lastActivity'],
    });

    expect(text).toContain('🚪 Снят ментором');
  });
});

describe('карточка студентов — пустые состояния', () => {
  test('студентов в потоке нет — «Студентов пока нет», блока студента нет', () => {
    const text = textOf({ summary: { total: 0, studying: 0 }, student: null });

    expect(text).toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
    expect(text).not.toContain('Модуль');
  });

  test('все выбыли и скрыты — «Все студенты выбыли»', () => {
    const text = textOf({
      summary: { total: 3, studying: 0, left: 3 },
      student: null,
    });

    expect(text).toContain('Все студенты выбыли');
    expect(text).not.toContain('Студентов пока нет');
  });

  test('студент есть — ни одного пустого состояния', () => {
    const text = textOf();

    expect(text).not.toContain('Студентов пока нет');
    expect(text).not.toContain('Все студенты выбыли');
  });
});
