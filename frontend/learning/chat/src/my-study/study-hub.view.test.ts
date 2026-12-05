import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudyHubView } from './study-hub.view';

// Текст хаба учёбы в беседе по трём режимам данных: запись (название потока,
// строка состояния по шести состояниям, «поток завершён», прогресс модуля,
// строка занятия — по блоку `session`, время по зоне места),
// список («Выбери поток…» — строки идут кнопками, вид их не печатает) и «записей
// нет». Какое состояние и какая запись — решает код экрана
// (`study-hub.scode.test.ts`), вид печатает присланные поля и ничего не
// выводит сам.

const TITLE = '🎓 Моя учёба';

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StudyHubView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const record = (extra: Record<string, unknown> = {}) => ({
  record: {
    studentId: '00000000-0000-4000-8000-0000000e1001',
    streamId: '00000000-0000-4000-8000-0000000b0001',
    title: 'Fullstack JavaScript — осень',
    state: 'studying',
    streamEnded: false,
    ...extra,
  },
  hasMany: false,
});

describe('хаб учёбы — режим записи', () => {
  test('заголовок, название потока, состояние, «завершён» и прогресс — именно в этом порядке', () => {
    const lines = linesOf(
      record({
        state: 'advanced',
        streamEnded: true,
        module: { completed: 5, total: 5 },
      }),
    );

    expect(lines).toEqual([
      TITLE,
      'Поток: Fullstack JavaScript — осень',
      'Статус: ✅ Модуль пройден.',
      '🏁 Поток завершён.',
      '📊 Прогресс: [██████████] 5/5',
    ]);
  });

  test.each([
    ['studying', 'Статус: ▶️ Учишься'],
    [
      'programDone',
      'Статус: 🏆 Программа модуля пройдена. Итог поставит ментор.',
    ],
    ['advanced', 'Статус: ✅ Модуль пройден.'],
    ['notAdvanced', 'Статус: ☑️ Модуль пройден, но не освоен.'],
    ['unfinished', 'Статус: ⏹ Модуль не пройден.'],
    ['left', 'Статус: 🚪 Ты ушёл из этого потока.'],
  ])('состояние %s — строка «%s»', (state, line) => {
    const lines = linesOf(record({ state }));

    expect(lines).toContain(line);
  });

  test('в одном режиме печатается одна строка состояния', () => {
    const states = [
      'Статус: ▶️ Учишься',
      'Статус: 🏆 Программа модуля пройдена. Итог поставит ментор.',
      'Статус: ✅ Модуль пройден.',
      'Статус: ☑️ Модуль пройден, но не освоен.',
      'Статус: ⏹ Модуль не пройден.',
      'Статус: 🚪 Ты ушёл из этого потока.',
    ];

    const lines = linesOf(record({ state: 'unfinished' }));

    expect(lines.filter((line) => states.includes(line))).toEqual([
      'Статус: ⏹ Модуль не пройден.',
    ]);
  });

  test('названия потока нет: «Поток: без названия»', () => {
    const data = record();
    const { title: _title, ...noTitle } = data.record;

    expect(linesOf({ ...data, record: noTitle })).toContain(
      'Поток: без названия',
    );
  });

  test('поток завершён (streamEnded): строка «🏁 Поток завершён.»; не завершён — строки нет', () => {
    expect(linesOf(record({ state: 'advanced', streamEnded: true }))).toContain(
      '🏁 Поток завершён.',
    );
    expect(linesOf(record({ state: 'advanced' }))).not.toContain(
      '🏁 Поток завершён.',
    );
  });

  test('прогресс модуля — «📊 Прогресс: [полоса] c/t»; без module строки нет', () => {
    expect(linesOf(record({ module: { completed: 3, total: 5 } }))).toContain(
      '📊 Прогресс: [██████░░░░] 3/5',
    );
    expect(
      linesOf(record()).some((line) => line.startsWith('📊 Прогресс')),
    ).toBe(false);
  });
});

describe('хаб учёбы — режим списка', () => {
  const list = {
    records: [
      {
        streamId: '00000000-0000-4000-8000-0000000b0001',
        label: '▶️ Fullstack JavaScript — осень · Учится',
        state: 'studying',
      },
      {
        streamId: '00000000-0000-4000-8000-0000000b0002',
        label: '🚪 Основы JavaScript — лето · Ушёл',
        state: 'left',
      },
    ],
    hasMany: true,
  };

  test('заголовок и приглашение выбрать поток; строки идут кнопками — в текст не попадают', () => {
    expect(linesOf(list)).toEqual([TITLE, 'Выбери поток, чтобы открыть:']);
  });
});

describe('хаб учёбы — записей нет', () => {
  test('«не записан» и абзац про каталог — без названия потока и без состояния', () => {
    expect(linesOf({ hasMany: false })).toEqual([
      TITLE,
      '📖 Вы не записаны ни на один поток',
      'Выбери поток в каталоге.',
    ]);
  });
});

/** Момент 2026-12-`day` `hh:mm` UTC. */
const at = (day: number, hours: number, minutes: number): number =>
  Date.UTC(2026, 11, day, hours, minutes);

const SECOND_DAY_LAST = {
  startedAt: at(4, 9, 0),
  endedAt: at(4, 10, 25),
  closedBy: 'self',
  returned: false,
  durationMinutes: 85,
  steps: 4,
};

const TIMED_OUT_LAST = {
  startedAt: at(5, 12, 15),
  endedAt: at(5, 13, 40),
  closedBy: 'timeout',
  returned: false,
  durationMinutes: 85,
  steps: 4,
  idleMinutes: 60,
};

/** Строки хаба с блоком занятия `session` (зона Asia/Oral, UTC+5). */
const withSession = (session: Record<string, unknown>) =>
  linesOf(record({ module: { completed: 3, total: 5 }, session }));

describe('хаб учёбы — строка занятия', () => {
  test('блока занятия нет (запись не учится или шага нет): строк занятия нет', () => {
    const lines = linesOf(record({ module: { completed: 3, total: 5 } }));

    expect(lines.join('\n')).not.toMatch(/Занятие|занятие/);
  });

  test('занятия нет: «⏸ Занятие не начато» — после строки статуса', () => {
    const lines = withSession({});

    expect(lines).toContain('⏸ Занятие не начато');
    expect(lines.indexOf('⏸ Занятие не начато')).toBeGreaterThan(
      lines.indexOf('Статус: ▶️ Учишься'),
    );
  });

  test('занятие идёт: «▶️ Занятие идёт с 19:40 (UTC+5)» — время начала по зоне места, даты нет в те же сутки', () => {
    const lines = withSession({
      open: {
        startedAt: at(5, 14, 40),
        lastActionAt: at(5, 15, 10),
        idleMinutes: 60,
      },
    });

    expect(lines).toContain('▶️ Занятие идёт с 19:40 (UTC+5)');
    expect(lines.join('\n')).not.toContain('05.12.2026');
    expect(lines.join('\n')).not.toContain('Занятие не начато');
  });

  test('занятие началось в одни сутки зоны, а последнее действие — в другие: к времени добавляется дата дд.мм.гггг', () => {
    const lines = withSession({
      open: {
        startedAt: at(4, 18, 10),
        lastActionAt: at(4, 19, 30),
        idleMinutes: 60,
      },
    });

    const line = lines.find((item) => item.startsWith('▶️ Занятие идёт с '));
    expect(line).toContain('04.12.2026');
    expect(line).toContain('23:10 (UTC+5)');
  });

  test('закрыто по таймеру, окно возврата открыто: итог занятия и срок «до 22:40 (UTC+5)»', () => {
    const lines = withSession({
      last: TIMED_OUT_LAST,
      returnableUntil: at(5, 17, 40),
    });

    expect(lines.join(' ')).toContain(
      '⏹ Прошлое занятие закрыто: 60 минут без действий. Занятие 1 ч 25 мин, пройдено шагов: 4. Если ты занимался, его можно вернуть до 22:40 (UTC+5).',
    );
    expect(lines.join('\n')).not.toContain('Занятие не начато');
  });

  test.each(['self', 'program_end'])(
    'последнее занятие закрыто (%s): «Последнее занятие 04.12.2026: 1 ч 25 мин, пройдено шагов: 4», возврата нет',
    (closedBy) => {
      const lines = withSession({ last: { ...SECOND_DAY_LAST, closedBy } });

      expect(lines).toContain(
        'Последнее занятие 04.12.2026: 1 ч 25 мин, пройдено шагов: 4',
      );
      expect(lines).toContain('⏸ Занятие не начато');
      expect(lines.join('\n')).not.toContain('Прошлое занятие закрыто');
    },
  );

  test('закрыто по таймеру, окна возврата уже нет (его отсёк UC): «Последнее занятие …», а не «Прошлое занятие закрыто»', () => {
    const lines = withSession({
      last: {
        ...TIMED_OUT_LAST,
        startedAt: at(4, 9, 0),
        endedAt: at(4, 10, 25),
      },
    });

    expect(lines).toContain(
      'Последнее занятие 04.12.2026: 1 ч 25 мин, пройдено шагов: 4',
    );
    expect(lines.join('\n')).not.toContain('Прошлое занятие закрыто');
  });

  test('длительность короче часа — «45 мин», без часов', () => {
    const lines = withSession({
      last: { ...SECOND_DAY_LAST, durationMinutes: 45 },
    });

    expect(lines).toContain(
      'Последнее занятие 04.12.2026: 45 мин, пройдено шагов: 4',
    );
  });

  test('восстановленное занятие «последним» не показывается (начало оценено по медиане): как «занятия нет»', () => {
    const lines = withSession({
      last: { ...SECOND_DAY_LAST, closedBy: 'reconstructed' },
    });

    expect(lines).toContain('⏸ Занятие не начато');
    expect(lines.join('\n')).not.toContain('Последнее занятие');
    expect(lines.join('\n')).not.toContain('Прошлое занятие закрыто');
  });

  test('идёт новое занятие, а прежнее закрыто таймером (окна уже нет): только строка «идёт»', () => {
    const lines = withSession({
      open: {
        startedAt: at(5, 14, 40),
        lastActionAt: at(5, 15, 10),
        idleMinutes: 60,
      },
      last: TIMED_OUT_LAST,
    });

    expect(lines).toContain('▶️ Занятие идёт с 19:40 (UTC+5)');
    expect(lines.join('\n')).not.toContain('Прошлое занятие закрыто');
  });
});

describe('хаб учёбы — отказы занятия', () => {
  test.each([
    'STUDENT_NOTHING_TO_RETURN',
    'STUDENT_RETURN_EXPIRED',
    'STUDENT_SESSION_SUPERSEDED',
    'STUDENT_SESSION_NOT_OPEN',
  ])(
    '%s: своего текста у вида нет — отказ показывает label кода домена (проверка текста — в снимках беседы раннера)',
    (code) => {
      expect(StudyHubView.caught(code)).toBeUndefined();
    },
  );
});
