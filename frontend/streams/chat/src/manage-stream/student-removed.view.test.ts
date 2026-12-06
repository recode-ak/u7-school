import { describe, expect, test } from 'bun:test';
import { StudentRemovedView } from './student-removed.view';

// Сообщение студенту о снятии с учёбы: два текста по `byMentor`. Снял ментор —
// называет поток и зовёт написать ментору, если это ошибка; за бездействие —
// прежний текст про бездействие и сохранённый прогресс. Кнопка-ссылка на
// карточку потока — код уведомления (`student-removed.ncode.test.ts`).

const TITLE = 'Fullstack JavaScript — осень';

describe('снятие с учёбы — сообщение студенту', () => {
  test('снял ментор: «Ментор снял тебя с учёбы в потоке «…». Если это ошибка — напиши ментору.»', () => {
    const text = StudentRemovedView.text({
      streamTitle: TITLE,
      byMentor: true,
    });

    expect(text).toContain(
      `🚫 Ментор снял тебя с учёбы в потоке «${TITLE}». Если это ошибка — напиши ментору.`,
    );
    expect(text).not.toContain('за бездействие');
  });

  test('за бездействие: поток, причина и сохранённый прогресс; про ментора, который снял, текста нет', () => {
    const text = StudentRemovedView.text({
      streamTitle: TITLE,
      byMentor: false,
    });

    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('за бездействие');
    expect(text).toContain('Прогресс сохранён');
    expect(text).not.toContain('Ментор снял');
  });
});
