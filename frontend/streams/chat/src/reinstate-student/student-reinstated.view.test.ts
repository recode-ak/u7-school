import { describe, expect, test } from 'bun:test';
import { StudentReinstatedView } from './student-reinstated.view';

// Полный текст — снимки `reinstated` и `noProgress`; здесь только числа и
// отсутствие фразы. Уведомление студенту «Возвращён в поток»: прогресс
// сохранён («пройдено N из M шагов» — числа из данных, домен считал), группа и
// учёба — по кнопке; регистр «ты». Прогресса нет — фразы о нём нет.
// Экранирование названия (MarkdownV2) и лимит длины — снимки примеров
// `markdown` и `long` в `open-school-bot.preview.test.ts`.

const TITLE = 'JS Core — поток 5';

describe('studentReinstated — студенту: возвращён', () => {
  test('числа — ровно из данных, а не вычислены: 0 из 12 и 12 из 12', () => {
    const none = StudentReinstatedView.text({
      streamTitle: TITLE,
      progress: { completed: 0, total: 12 },
    });
    const all = StudentReinstatedView.text({
      streamTitle: TITLE,
      progress: { completed: 12, total: 12 },
    });

    expect(none).toContain('пройдено 0 из 12 шагов');
    expect(all).toContain('пройдено 12 из 12 шагов');
  });

  test('без прогресса фразы о прогрессе нет', () => {
    const text = StudentReinstatedView.text({ streamTitle: TITLE });

    expect(text).not.toContain('Прогресс сохранён');
    expect(text).not.toContain('пройдено');
  });
});
