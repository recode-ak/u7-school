import { describe, expect, test } from 'bun:test';
import { EnrollmentRequestedView } from './enrollment-requested.view';

// Тексты четырёх уведомлений о входе в поток. Ментору: «Новый студент» при
// записи в наборе и «📨 Заявка в поток «…»: имя» при заявке; имени нет —
// «Студент» (ERR-07). Студенту: принят (ссылка на «Вы записаны» — кнопка, не
// текст) и отклонён с причиной ментора и приглашением подать заново. Регистр
// студенту — «ты». Причина — ввод человека: текст несёт её как есть, экранирует
// MarkdownV2 транспорт (примеры `markdown` и `long` — снимки).

const TITLE = 'JS Core — поток 5';

describe('enrollmentRequested — «Заявка в поток»', () => {
  test('«📨 Заявка в поток «…»: <имя>»', () => {
    expect(
      EnrollmentRequestedView.text({ studentName: 'Алия', streamTitle: TITLE }),
    ).toContain(`📨 Заявка в поток «${TITLE}»: Алия`);
  });

  test('имени нет — «Студент»', () => {
    expect(EnrollmentRequestedView.text({ streamTitle: TITLE })).toContain(
      `📨 Заявка в поток «${TITLE}»: Студент`,
    );
  });
});
