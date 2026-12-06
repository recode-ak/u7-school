import { describe, expect, test } from 'bun:test';
import { StudyOutcomeChangedView } from './study-outcome-changed.view';

// Сообщение студенту «итог по модулю изменён»: «🎓 Итог по модулю в потоке «…» изменён:
// {новый итог}». Слова итогов те же, что в первом сообщении об итоге
// (`study-outcome.view.test.ts`): «пройден», «пройден, но не освоен»,
// «не пройден». Кнопка «🤔 Что дальше?» — ссылка кода, не текст. Лимит
// сообщения (CH-01) меряют примеры `long`/`markdown` —
// `open-school-bot-views.test.ts` (`ExampleLimits`). К студенту — «ты».

const TITLE = 'Fullstack JavaScript — осень';

const textOf = (outcome: 'advanced' | 'not_advanced' | 'unfinished') =>
  StudyOutcomeChangedView.text({ streamTitle: TITLE, outcome });

describe('итог изменён — сообщение студенту', () => {
  test.each([
    ['advanced', 'пройден'],
    ['not_advanced', 'пройден, но не освоен'],
    ['unfinished', 'не пройден'],
  ] as const)(
    'исход %s — «Итог по модулю в потоке «…» изменён: …%s»',
    (outcome, words) => {
      const text = textOf(outcome);

      expect(text).toContain(`🎓 Итог по модулю в потоке «${TITLE}» изменён:`);
      expect(text).toMatch(new RegExp(`изменён: .*${words}`));
    },
  );

  test('advanced не называет «не освоен» и «не пройден»; not_advanced — «не пройден»', () => {
    expect(textOf('advanced')).not.toContain('не освоен');
    expect(textOf('advanced')).not.toContain('не пройден');
    expect(textOf('not_advanced')).not.toContain('не пройден');
  });
});
