import { describe, expect, test } from 'bun:test';
import { AlumniReviewDueView } from './alumni-review-due.view';

// Текст уведомления организаторам «Пора пересмотреть выпускников» (ux Ф7 §2,
// П-4 дословно): три абзаца — заголовок, «Выпускников на пересмотр: N.» и
// просьба решить. Без имён, без склонения числа (счёт — как есть), факт
// безлично, действие человека на «ты». Ссылка «Пересмотр выпускников» — не
// текст вида: её ставит код (`alumni-review-due.ncode.test.ts`).

const HEAD = '🎓 Пора пересмотреть выпускников';
const ASK = 'Реши, кто остаётся в группе студентов.';
const text = (count: number) =>
  [HEAD, `Выпускников на пересмотр: ${count}.`, ASK].join('\n\n');

describe('пора пересмотреть выпускников — текст уведомления', () => {
  test('типичный случай: три абзаца с числом из данных', () => {
    expect(AlumniReviewDueView.text({ count: 2 })).toBe(text(2));
  });

  test.each([1, 12, 20])(
    'число %d — подставлено как есть, без склонения',
    (count) => {
      expect(AlumniReviewDueView.text({ count })).toBe(text(count));
    },
  );
});
