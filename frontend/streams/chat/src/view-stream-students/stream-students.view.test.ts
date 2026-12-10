import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamStudentsView } from './stream-students.view';

// Строки сводки карточки «Студенты потока», которых снимки примеров
// `streamStudents` не показывают: «❌ не пройден» и «🟡 пройден, но не освоен».
// Остальной текст
// (заголовок, сводка, блок студента, пустые состояния) — снимки примеров; кнопки
// и данные — код экрана (`stream-students.scode.test.ts`).

const NONE = {
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};

/** Текст по сводке: набор показа подставной, возможности канала не нужны. */
const textOf = (summary: Partial<typeof NONE>): string => {
  const output = StreamStudentsView.render(
    {
      data: {
        streamTitle: 'Поток 1',
        statusLabel: '🔵 Идёт обучение',
        summary: { ...NONE, ...summary },
        student: undefined,
      },
      context: { timeZone: 'Asia/Oral' },
    } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never);
};

describe('карточка студентов — итоги без примера', () => {
  test('ненулевые итоги названы с числом, нулевые отсутствуют', () => {
    const text = textOf({ total: 4, studying: 3, passed: 3, unfinished: 1 });

    expect(text).toMatch(/✅ пройден[^\d\n]*3/);
    expect(text).toMatch(/❌ не пройден[^\d\n]*1/);
    expect(text).not.toContain('🟡 пройден, но не освоен');
    expect(text).not.toContain('⏳ ждут итога');
  });

  test('«🟡 пройден, но не освоен» — когда такие есть', () => {
    expect(textOf({ total: 2, notMastered: 2 })).toMatch(
      /🟡 пройден, но не освоен[^\d\n]*2/,
    );
  });
});
