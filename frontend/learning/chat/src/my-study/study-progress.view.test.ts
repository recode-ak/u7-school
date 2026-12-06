import { describe, expect, test } from 'bun:test';
import { StudyProgressScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StudyProgressView } from './study-progress.view';

// Текст «Мой прогресс» в беседе (паритет с S06): заголовок с названием потока,
// «Прогресс по модулю» (проекты, затем шаги с полосой и процентом), «Прогресс
// по проекту» (текущий проект, урок и полоса; есть, пока программа не пройдена), «Темп и усидчивость» (медиана — если есть,
// категории с подписями-диапазонами по имени, число занятий и доля незакрытых
// самим — сразу под заголовком блока), дата записи по зоне места.
// Счётчика дней нет: у вида нет часов. Не студент потока — одна строка
// предупреждения. Что и кому показывать — решает код экрана
// (`study-progress.scode.test.ts`), вид печатает присланные поля.

const MISSING = '⚠️ Страница доступна только студенту потока';

type Data = Record<string, unknown>;

/** Данные примера экрана по имени. */
const exampleData = (name: string): Data => {
  const examples: Record<string, { data?: unknown } | undefined> =
    StudyProgressScreenDef.examples;
  const example = examples[name];
  if (example === undefined) throw new Error(`нет примера ${name}`);
  return example.data as Data;
};

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Data): string[] => {
  const output = StudyProgressView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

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
      '⏱ Типичное время на шаг (по занятиям): 4 мин.',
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

    const lines = linesOf({ progress: rest });

    expect(lines).toContain('📁 Проект: «Основы JavaScript»');
    expect(lines.some((line) => line.startsWith('📝 Урок:'))).toBe(false);
  });

  test('даты записи нет — строки «В обучении» нет', () => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };
    const { enrolledAt: _enrolledAt, ...rest } = full.progress;

    const lines = linesOf({ progress: rest });

    expect(lines.some((line) => line.startsWith('📅'))).toBe(false);
  });

  test('дата записи — по зоне места: 22:00 UTC 25 августа в Уральске уже 26-е', () => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };

    const lines = linesOf({
      progress: { ...full.progress, enrolledAt: Date.UTC(2026, 7, 25, 22) },
    });

    expect(lines).toContain('📅 В обучении: с 26.08.2026');
  });

  const SESSION_LINES = [
    '🗓 Занятий: 12',
    '⏱ Не закрыто самим: 25% закрытых занятий',
  ];

  const withSessions = (sessions: unknown) => {
    const full = exampleData('full') as {
      progress: Record<string, unknown>;
    };
    return linesOf({ progress: { ...full.progress, sessions } });
  };

  test('пример withSessions: «🗓 Занятий: 12» и «⏱ Не закрыто самим: 25% закрытых занятий» — сразу под заголовком «Темп и усидчивость», до времени на шаг', () => {
    const lines = linesOf(exampleData('withSessions'));
    const head = lines.indexOf('Темп и усидчивость:');

    expect(lines.slice(head + 1, head + 3)).toEqual(SESSION_LINES);
    expect(lines[head + 3]).toBe(
      '⏱ Типичное время на шаг (по занятиям): 4 мин.',
    );
    expect(lines.join('\n')).not.toContain('(3 из 12)');
  });

  test('пример noClosed: занятия есть, закрытых нет — «Доля незакрытых пока не считается: нет закрытых занятий (восстановленные по отметкам не в счёт)», «Не закрыто самим» нет', () => {
    const lines = linesOf(exampleData('noClosed'));

    expect(lines).toContain('🗓 Занятий: 3');
    expect(lines).toContain(
      '⏱ Доля незакрытых пока не считается: нет закрытых занятий (восстановленные по отметкам не в счёт)',
    );
    expect(lines.join('\n')).not.toContain('Не закрыто самим');
  });

  test('пример noSessions: «🗓 Занятий: 0», доли нет — ни процента, ни «пока не считается»', () => {
    const lines = linesOf(exampleData('noSessions'));

    expect(lines).toContain('🗓 Занятий: 0');
    expect(lines.join('\n')).not.toContain('Не закрыто самим');
    expect(lines.join('\n')).not.toContain('Доля незакрытых');
  });

  test('доля 0% при закрытых занятиях — «Не закрыто самим: 0% закрытых занятий», а не «не считается»', () => {
    const lines = withSessions({ count: 7, unclosedPercent: 0 });

    expect(lines).toContain('🗓 Занятий: 7');
    expect(lines).toContain('⏱ Не закрыто самим: 0% закрытых занятий');
    expect(lines.join('\n')).not.toContain('не считается');
  });

  test('подпись времени на шаг — «(по занятиям)»', () => {
    const lines = withSessions({ count: 12, unclosedPercent: 25 });

    expect(lines).toContain('⏱ Типичное время на шаг (по занятиям): 4 мин.');
  });

  test('пример foreign: данных нет — одно предупреждение', () => {
    expect(linesOf(exampleData('foreign'))).toEqual([MISSING]);
  });

  test('данных вообще нет (data не пришла): то же предупреждение', () => {
    const output = StudyProgressView.render(
      { data: undefined, context: { timeZone: 'Asia/Oral' } } as never,
      { message: (text: unknown) => text, options: [] } as never,
    );

    expect(PlainText.of(output as never).trim()).toBe(MISSING);
  });
});
