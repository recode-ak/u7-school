import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudyHubView } from './study-hub.view';

// Текст хаба учёбы в беседе по трём режимам данных: запись (название потока,
// строка состояния по шести состояниям, «поток завершён», прогресс модуля),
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
