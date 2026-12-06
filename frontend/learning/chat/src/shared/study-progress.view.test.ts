import { describe, expect, test } from 'bun:test';
import { StudyProgressScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudyProgressView } from './study-progress.view';

// Текст общего экрана прогресса в беседе (паритет с S06): заголовок с названием
// потока — «Мой прогресс» студенту, «Прогресс — {имя}» остальным, «Прогресс по
// модулю» (проекты, затем шаги с полосой и процентом), «Прогресс по проекту»
// (текущий проект, урок и полоса; есть, пока программа не пройдена), «Темп и
// усидчивость» (медиана — если есть, категории с подписями-диапазонами по
// имени, число занятий и доля незакрытых самим — сразу под заголовком блока),
// дата записи по зоне места. Строки статуса и последнего занятия — у всех
// аудиторий одни и те же; раскладка прогресса от аудитории не зависит. Что и
// кому показывать, решает код экрана (`study-progress.scode.test.ts`), вид
// печатает присланные поля.

type Data = Record<string, unknown>;

/** Данные примера экрана по имени. */
const exampleData = (name: string): Data => {
  const examples: Record<string, { data?: unknown } | undefined> =
    StudyProgressScreenDef.examples;
  const example = examples[name];
  if (example === undefined) throw new Error(`нет примера ${name}`);
  return example.data as Data;
};

/** Строки состояния записи, паузы и последнего занятия: место в тексте не фиксируется. */
const STATUS_LINE =
  /^(🏃 Учёба идёт|⚠️ Пауза|⚠️ Темп|🛑 Долгая|⏳ Программа|📅 Последнее занятие)/;

/** Все непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const allLinesOf = (data: Data): string[] => {
  const output = StudyProgressView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

/** Строки раскладки прогресса: без строк статуса — они проверяются отдельно. */
const linesOf = (data: Data): string[] =>
  allLinesOf(data).filter((line) => !STATUS_LINE.test(line));

type Audience = 'student' | 'mentor' | 'guest';

type Status = {
  readonly kind: string;
  readonly days?: number;
};

type Variant = {
  readonly audience?: Audience;
  readonly state?: string;
  readonly name?: string;
  /** `null` — статуса нет (итог, ушёл, ждёт старта). */
  readonly status?: Status | null;
  readonly lastActivity?: { readonly hours: number };
  readonly progress?: Record<string, unknown>;
};

/**
 * Данные экрана: прогресс примера `full`, остальное — по варианту. По
 * умолчанию — студент, учится, в темпе, последнее занятие 3 дня назад.
 */
const dataFor = (variant: Variant = {}): Data => {
  const full = exampleData('full') as { progress: Record<string, unknown> };
  const audience = variant.audience ?? 'student';
  return {
    audience,
    streamId: '00000000-0000-4000-8000-0000000b0001',
    student: {
      state: variant.state ?? 'studying',
      ...(variant.name === undefined ? {} : { name: variant.name }),
    },
    ...(variant.status === undefined
      ? { status: { kind: 'onTrack' }, lastActivity: { hours: 72 } }
      : variant.status === null
        ? {}
        : {
            status: variant.status,
            ...(variant.lastActivity === undefined
              ? {}
              : { lastActivity: variant.lastActivity }),
          }),
    progress: variant.progress ?? full.progress,
  };
};

const AUDIENCES: readonly Audience[] = ['student', 'mentor', 'guest'];

/** Данные зрителя `audience`: имя — только у не-студента. */
const viewerData = (
  audience: Audience,
  variant: Omit<Variant, 'audience' | 'name'> = {},
): Data =>
  dataFor({
    ...variant,
    audience,
    ...(audience === 'student' ? {} : { name: 'Алия Сеитова' }),
  });

describe('мой прогресс — текст беседы', () => {
  test('пример full: заголовок, прогресс по модулю, прогресс по проекту, темп и дата — именно в этом порядке', () => {
    expect(linesOf(exampleData('full'))).toEqual([
      '📊 Мой прогресс — Fullstack JavaScript — осень',
      'Прогресс по модулю:',
      '📁 Проекты модуля: 0 из 2 пройдено',
      '📊 Пройдено шагов: [██████░░░░] 3/5 | 60%',
      'Прогресс по проекту:',
      '📁 Проект: «Основы JavaScript»',
      '📝 Урок: «Функции»',
      '📊 Пройдено шагов: [████████░░] 3/4 | 75%',
      'Темп и усидчивость:',
      '🗓 Занятий: 0',
      '⏱ Типичное время на шаг: 4 мин.',
      'Шаги по времени:',
      '🏃 Бегун (< 1 мин.): 1 шаг(ов)',
      '⚡ Спринтер (< 5 мин.): 2 шаг(ов)',
      '🐢 Вдумчивый (< 15 мин.): 0 шаг(ов)',
      '📚 Исследователь (> 15 мин.): 0 шаг(ов)',
      '📅 В обучении: с 26.08.2026',
    ]);
  });

  test('категории времени — отдельная группа «Шаги по времени:» через абзац после темпа', () => {
    const output = StudyProgressView.render(
      {
        data: exampleData('full'),
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    );

    expect(PlainText.of(output as never)).toContain(
      '4 мин.\n\nШаги по времени:\n🏃 Бегун',
    );
  });

  test('пример noCurrent: программа пройдена — блока «Прогресс по проекту» нет, остальное на месте', () => {
    const lines = linesOf(exampleData('noCurrent'));

    expect(lines).not.toContain('Прогресс по проекту:');
    expect(lines.some((line) => line.startsWith('📁 Проект:'))).toBe(false);
    expect(lines.some((line) => line.startsWith('📝 Урок:'))).toBe(false);
    expect(lines).toContain('📊 Пройдено шагов: [██████████] 5/5 | 100%');
    expect(lines).toContain('📁 Проекты модуля: 2 из 2 пройдено');
    expect(lines).toContain('Темп и усидчивость:');
  });

  test('пример noTime: медианы нет — строки «Типичное время» нет, категории с нулями печатаются', () => {
    const lines = linesOf(exampleData('noTime'));

    expect(lines.some((line) => line.startsWith('⏱'))).toBe(false);
    expect(lines).toContain('Темп и усидчивость:');
    expect(lines).toContain('🏃 Бегун (< 1 мин.): 0 шаг(ов)');
    expect(lines).toContain('📚 Исследователь (> 15 мин.): 0 шаг(ов)');
    expect(lines).toContain('📊 Пройдено шагов: [░░░░░░░░░░] 0/5 | 0%');
    expect(lines).toContain('📊 Пройдено шагов: [░░░░░░░░░░] 0/4 | 0%');
  });

  test('урока нет, проект есть: строка «📝 Урок» не печатается', () => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };
    const { currentLesson: _lesson, ...rest } = full.progress;

    const lines = linesOf(dataFor({ progress: rest }));

    expect(lines).toContain('📁 Проект: «Основы JavaScript»');
    expect(lines.some((line) => line.startsWith('📝 Урок:'))).toBe(false);
  });

  test('даты записи нет — строки «В обучении» нет', () => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };
    const { enrolledAt: _enrolledAt, ...rest } = full.progress;

    const lines = linesOf(dataFor({ progress: rest }));

    expect(lines.some((line) => line.startsWith('📅 В обучении'))).toBe(false);
  });

  test('дата записи — по зоне места: 22:00 UTC 25 августа в Уральске уже 26-е', () => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };

    const lines = linesOf(
      dataFor({
        progress: { ...full.progress, enrolledAt: Date.UTC(2026, 7, 25, 22) },
      }),
    );

    expect(lines).toContain('📅 В обучении: с 26.08.2026');
  });

  const SESSION_LINES = ['🗓 Занятий: 12', '⏱ Закрыто таймером: 25% занятий'];

  const withSessions = (sessions: unknown) => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };
    return linesOf(dataFor({ progress: { ...full.progress, sessions } }));
  };

  test('пример withSessions: «🗓 Занятий: 12» и «⏱ Закрыто таймером: 25% занятий» — сразу под заголовком «Темп и усидчивость», до времени на шаг', () => {
    const lines = linesOf(exampleData('withSessions'));
    const head = lines.indexOf('Темп и усидчивость:');

    expect(lines.slice(head + 1, head + 3)).toEqual(SESSION_LINES);
    expect(lines[head + 3]).toBe('⏱ Типичное время на шаг: 4 мин.');
    expect(lines.join('\n')).not.toContain('(3 из 12)');
  });

  test('пример noClosed: занятия есть, закрытых нет — та же подпись «Закрыто таймером», значение «пока не считается», без процента', () => {
    const lines = linesOf(exampleData('noClosed'));

    expect(lines).toContain('🗓 Занятий: 3');
    expect(lines).toContain('⏱ Закрыто таймером: пока не считается');
    expect(lines.join('\n')).not.toContain('% занятий');
  });

  test('пример noSessions: «🗓 Занятий: 0», доли нет — ни процента, ни «пока не считается»', () => {
    const lines = linesOf(exampleData('noSessions'));

    expect(lines).toContain('🗓 Занятий: 0');
    expect(lines.join('\n')).not.toContain('Закрыто таймером');
  });

  test('доля 0% при закрытых занятиях — «Закрыто таймером: 0% занятий», а не «не считается»', () => {
    const lines = withSessions({ count: 7, unclosedPercent: 0 });

    expect(lines).toContain('🗓 Занятий: 7');
    expect(lines).toContain('⏱ Закрыто таймером: 0% занятий');
    expect(lines.join('\n')).not.toContain('не считается');
  });

  test('подпись времени на шаг — без уточнения «(по занятиям)»', () => {
    const lines = withSessions({ count: 12, unclosedPercent: 25 });

    expect(lines).toContain('⏱ Типичное время на шаг: 4 мин.');
  });
});

describe('общий прогресс — заголовок по аудитории', () => {
  const TITLE = 'Fullstack JavaScript — осень';

  test('студент: «📊 Мой прогресс — {поток}» первой строкой, без имени', () => {
    const [first] = allLinesOf(viewerData('student'));

    expect(first).toBe(`📊 Мой прогресс — ${TITLE}`);
  });

  test.each(['mentor', 'guest'] as const)(
    '%s: «📊 Прогресс — {имя}» первой строкой, поток — в тексте; «Мой» нет',
    (audience) => {
      const lines = allLinesOf(viewerData(audience));

      expect(lines[0]?.startsWith('📊 Прогресс — Алия Сеитова')).toBe(true);
      expect(lines[0]).not.toContain('Мой');
      expect(lines.join('\n')).toContain(TITLE);
    },
  );

  test.each(['mentor', 'guest'] as const)(
    '%s: имени нет (профиль не найден) — заголовок «📊 Прогресс» с потоком, без «undefined»',
    (audience) => {
      const lines = allLinesOf(dataFor({ audience }));

      expect(lines[0]?.startsWith('📊 Прогресс')).toBe(true);
      expect(lines[0]).not.toContain('Мой');
      expect(lines.join('\n')).not.toContain('undefined');
      expect(lines.join('\n')).toContain(TITLE);
    },
  );
});

describe('общий прогресс — раскладка не зависит от аудитории ', () => {
  test('студент, ментор и гость: те же строки прогресса, различаются только заголовок и строки статуса', () => {
    const [student, mentor, guest] = AUDIENCES.map((audience) =>
      linesOf(viewerData(audience)).slice(1),
    );

    expect(mentor).toEqual(student);
    expect(guest).toEqual(student);
    expect(student?.length).toBeGreaterThan(10);
  });

  test('пример mentorStudying — та же раскладка прогресса, что у full', () => {
    const full = linesOf(exampleData('full')).slice(1);
    const mentor = linesOf(exampleData('mentorStudying')).slice(1);

    expect(mentor).toEqual(full);
  });
});

describe('общий прогресс — строки статуса', () => {
  const TEMPO = '🏃 Учёба идёт в темпе';
  const WAITING = '⏳ Программа пройдена, ждёт итога';

  const CASES: readonly (readonly [
    string,
    Omit<Variant, 'audience' | 'name'>,
    readonly string[],
  ])[] = [
    [
      'в темпе, 3 дня',
      { status: { kind: 'onTrack' }, lastActivity: { hours: 72 } },
      [TEMPO, '📅 Последнее занятие: 3 дн. назад'],
    ],
    [
      'пауза 5 дней',
      { status: { kind: 'pause', days: 5 }, lastActivity: { hours: 120 } },
      ['⚠️ Пауза в учёбе: 5 дн.', '📅 Последнее занятие: 5 дн. назад'],
    ],
    [
      'темп ниже группы',
      { status: { kind: 'slowPace' }, lastActivity: { hours: 60 } },
      ['⚠️ Темп ниже, чем у группы', '📅 Последнее занятие: 3 дн. назад'],
    ],
    [
      'долгая пауза 9 дней',
      { status: { kind: 'longPause', days: 9 }, lastActivity: { hours: 216 } },
      ['🛑 Долгая пауза: 9 дн.', '📅 Последнее занятие: 9 дн. назад'],
    ],
    [
      'последнее занятие меньше суток назад',
      { status: { kind: 'onTrack' }, lastActivity: { hours: 5 } },
      [TEMPO, '📅 Последнее занятие: 5 ч. назад'],
    ],
    [
      'программа пройдена',
      { state: 'programDone', status: { kind: 'awaitsOutcome' } },
      [WAITING],
    ],
  ];

  test.each(CASES)('%s', (_title, variant, expected) => {
    const lines = allLinesOf(viewerData('student', variant));

    for (const line of expected) expect(lines).toContain(line);
  });

  test('активности не было: строки «Последнее занятие» нет', () => {
    const lines = allLinesOf(
      viewerData('student', { status: { kind: 'onTrack' } }),
    );

    expect(lines).toContain(TEMPO);
    expect(lines.some((line) => line.startsWith('📅 Последнее'))).toBe(false);
  });

  test('строки статуса одни и те же у студента, ментора и гостя', () => {
    const [student, mentor, guest] = AUDIENCES.map((audience) =>
      allLinesOf(viewerData(audience, CASES[1]?.[1])).filter((line) =>
        STATUS_LINE.test(line),
      ),
    );

    expect(student?.length).toBe(2);
    expect(mentor).toEqual(student);
    expect(guest).toEqual(student);
  });

  test.each([
    ['advanced', /пройден/, /не освоен|не пройден/],
    ['notAdvanced', /не освоен/, /не пройден/],
    ['unfinished', /не пройден/, /не освоен/],
    ['left', /ушёл/i, /не освоен|не пройден/],
  ] as const)(
    '«%s»: одна подпись по словарю домена сверх раскладки, статуса нет',
    (state, pattern, other) => {
      const base = linesOf(viewerData('student'));
      const lines = allLinesOf(viewerData('student', { state, status: null }));
      const extra = lines.filter((line) => !base.includes(line));

      expect(extra).toHaveLength(1);
      expect(extra[0]).toMatch(pattern);
      expect(extra[0]).not.toMatch(other);
    },
  );

  test('ждёт старта потока (`waiting`): строк статуса нет', () => {
    const lines = allLinesOf(
      viewerData('student', { state: 'waiting', status: null }),
    );

    expect(lines.filter((line) => STATUS_LINE.test(line))).toEqual([]);
  });

  test('оценочных слов нет: «отстаёт», «критическое отставание», «Последняя активность»', () => {
    for (const [, variant] of CASES) {
      const text = allLinesOf(viewerData('student', variant)).join('\n');

      expect(text).not.toMatch(/Отстаёт|отстаёт|Критическое|критическое/);
      expect(text).not.toContain('Последняя активность');
    }
  });
});
