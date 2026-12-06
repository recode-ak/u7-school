import { describe, expect, test } from 'bun:test';
import { ProgramFinishedView } from './program-finished.view';

// Сообщение ментору «🏁 Студент прошёл программу»: имя студента, поток и
// призыв поставить итог. Имени нет — «Студент» (как в уведомлениях о
// бездействии). Кнопка-ссылка на прогресс студента — код уведомления
// (`program-finished.ncode.test.ts`), не текст. Лимит сообщения (CH-01)
// меряют примеры `long` — `open-school-bot-views.test.ts` (`ExampleLimits`).

const TITLE = 'Fullstack JavaScript — осень';
const NAME = 'Иван Студентов';

describe('студент прошёл программу — сообщение ментору', () => {
  test('с именем: имя, поток и «пора поставить итог»', () => {
    const text = ProgramFinishedView.text({
      studentName: NAME,
      streamTitle: TITLE,
    });

    expect(text).toContain('🏁');
    expect(text).toContain(NAME);
    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('пора поставить итог');
  });

  test('без имени: «Студент» вместо имени, поток и призыв на месте', () => {
    const text = ProgramFinishedView.text({ streamTitle: TITLE });

    expect(text).toContain('Студент');
    expect(text).not.toContain('undefined');
    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('пора поставить итог');
  });
});
