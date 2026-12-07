import { describe, expect, test } from 'bun:test';
import { StudyOutcomeChangedView } from './study-outcome-changed.view';

// Сообщение студенту «итог по модулю изменён»: заголовок, затем «было → стало»
// теми же словами итога, что в первом сообщении (`study-outcome.view.test.ts`),
// затем что новый итог значит и что можно сделать, и куда идти с вопросом.
// Голый статус («изменён: пройден») студенту ничего не говорит — docs/ux.md § 4.
// Кнопка «🤔 Что дальше?» — ссылка кода, не текст. Лимит сообщения (CH-01)
// меряют примеры `long`/`markdown` — `open-school-bot-views.test.ts`
// (`ExampleLimits`). К студенту — «ты».

const TITLE = 'Fullstack JavaScript — осень';

type Outcome = 'advanced' | 'not_advanced' | 'unfinished';

const textOf = (outcome: Outcome, previousOutcome: Outcome) =>
  StudyOutcomeChangedView.text({
    streamTitle: TITLE,
    outcome,
    previousOutcome,
  });

describe('итог изменён — сообщение студенту', () => {
  test('заголовок, поток и «было → стало» словами итога', () => {
    const text = textOf('advanced', 'not_advanced');

    expect(text.startsWith('🎓 Итог по модулю изменён\n\n')).toBe(true);
    expect(text).toContain(
      `Ментор пересмотрел итог модуля в потоке «${TITLE}»: было — «пройден, но не освоен», теперь — «пройден».`,
    );
  });

  test.each([
    [
      'advanced',
      'unfinished',
      'Модуль засчитан. Что делать дальше, реши кнопкой «🤔 Что дальше?».',
    ],
    [
      'not_advanced',
      'advanced',
      'Модуль закрыт, но материал стоит закрепить. Повторить модуль можно кнопкой «🤔 Что дальше?»: выбери «Хочу повторить».',
    ],
    [
      'unfinished',
      'advanced',
      'Модуль не засчитан. Пройти его заново можно кнопкой «🤔 Что дальше?»: выбери «Хочу повторить».',
    ],
  ] as const)(
    'новый итог %s — что он значит и что делать',
    (outcome, previous, meaning) => {
      expect(textOf(outcome, previous)).toContain(meaning);
    },
  );

  test('в конце — куда идти с вопросом об итоге', () => {
    expect(
      textOf('unfinished', 'not_advanced').endsWith(
        'Если есть вопросы по итогу — напиши ментору потока.',
      ),
    ).toBe(true);
  });
});
