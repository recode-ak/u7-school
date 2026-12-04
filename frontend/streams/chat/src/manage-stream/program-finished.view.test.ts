import { describe, expect, test } from 'bun:test';
import { ProgramFinishedView } from './program-finished.view';

// Сообщение ментору «🏁 Студент прошёл программу»: имя студента, поток и
// призыв поставить итог. Имени нет — «Студент» (как в уведомлениях о
// бездействии). Кнопка-ссылка на карточку потока — код уведомления
// (`program-finished.ncode.test.ts`), не текст.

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

  test('длинные имя и название потока — в пределах лимита сообщения (CH-01)', () => {
    const text = ProgramFinishedView.text({
      studentName: 'И'.repeat(255),
      streamTitle: 'П'.repeat(255),
    });

    expect(text.length).toBeLessThanOrEqual(4096);
  });
});
