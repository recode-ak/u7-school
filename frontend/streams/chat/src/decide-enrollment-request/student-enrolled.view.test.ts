import { describe, expect, test } from 'bun:test';
import { StudentEnrolledView } from './student-enrolled.view';

// Тексты четырёх уведомлений о входе в поток. Ментору: «Новый студент» при
// записи в наборе и «📨 Заявка в поток «…»: имя» при заявке; имени нет —
// «Студент» (ERR-07). Студенту: принят (ссылка на «Вы записаны» — кнопка, не
// текст) и отклонён с причиной ментора и приглашением подать заново. Регистр
// студенту — «ты». Причина — ввод человека: текст несёт её как есть, экранирует
// MarkdownV2 транспорт (примеры `markdown` и `long` — снимки).

const TITLE = 'JS Core — поток 5';

describe('studentEnrolled — «Новый студент»', () => {
  test('имя и поток: «Новый студент: <имя>», название потока', () => {
    const text = StudentEnrolledView.text({
      studentName: 'Алия',
      streamTitle: TITLE,
    });

    expect(text).toContain('Новый студент: Алия');
    expect(text).toContain(`«${TITLE}»`);
  });

  test('имени нет — «Студент»', () => {
    const text = StudentEnrolledView.text({ streamTitle: TITLE });

    expect(text).toContain('Новый студент: Студент');
  });
});
