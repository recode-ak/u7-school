import { describe, expect, test } from 'bun:test';
import { StudyOutcomeView } from './study-outcome.view';

// Сообщение студенту «🎓 Итог по модулю» (Д-3): один тип сообщения на три
// исхода, текст — по `outcome`. `advanced` зовёт решить, что дальше;
// последний модуль курса — поздравление «Курс завершён»; `not_advanced` и
// `unfinished` называют итог и единственный путь — «Хочу повторить» (кнопки
// «дальше» нет). Кнопка «🤔 Что дальше?» — ссылка кода
// (`study-outcome.ncode.test.ts`), не текст. К студенту — «ты».

const TITLE = 'Fullstack JavaScript — осень';

const textOf = (data: {
  outcome: 'advanced' | 'not_advanced' | 'unfinished';
  isLastModule?: true;
}) => StudyOutcomeView.text({ streamTitle: TITLE, ...data });

describe('итог по модулю — сообщение студенту', () => {
  test('advanced: модуль пройден, зовёт решить, что дальше', () => {
    const text = textOf({ outcome: 'advanced' });

    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('пройден');
    expect(text).toContain('Реши, что дальше');
    expect(text).not.toContain('Курс завершён');
  });

  test('advanced, последний модуль: поздравление «Курс завершён» (паритет с прежним сообщением, FR-6 #7c)', () => {
    const text = textOf({ outcome: 'advanced', isLastModule: true });

    expect(text).toContain('Курс завершён');
  });

  test('not_advanced: «пройден, но не освоен» и путь «Хочу повторить»; «дальше» не предлагается', () => {
    const text = textOf({ outcome: 'not_advanced' });

    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('пройден, но не освоен');
    expect(text).toContain('Хочу повторить');
    expect(text).not.toContain('Хочу учиться дальше');
    expect(text).not.toContain('Курс завершён');
  });

  test('unfinished: «не пройден» и путь «Хочу повторить»; «дальше» не предлагается', () => {
    const text = textOf({ outcome: 'unfinished' });

    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('не пройден');
    expect(text).not.toContain('не освоен');
    expect(text).toContain('Хочу повторить');
    expect(text).not.toContain('Хочу учиться дальше');
  });

  test('три исхода — три разных текста', () => {
    const texts = new Set(
      (['advanced', 'not_advanced', 'unfinished'] as const).map((outcome) =>
        textOf({ outcome }),
      ),
    );

    expect(texts.size).toBe(3);
  });

  test.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'исход %s: длинное название потока — в пределах лимита сообщения (CH-01)',
    (outcome) => {
      const text = StudyOutcomeView.text({
        streamTitle: 'П'.repeat(255),
        outcome,
      });

      expect(text.length).toBeLessThanOrEqual(4096);
    },
  );
});
