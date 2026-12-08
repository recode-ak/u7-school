import { describe, expect, test } from 'bun:test';
import { EnrollmentDeclinedView } from './enrollment-declined.view';

// Тексты четырёх уведомлений о входе в поток. Ментору: «Новый студент» при
// записи в наборе и «📨 Заявка в поток «…»: имя» при заявке; имени нет —
// «Студент» (ERR-07). Студенту: принят (ссылка на «Вы записаны» — кнопка, не
// текст) и отклонён с причиной ментора и приглашением подать заново. Регистр
// студенту — «ты». Причина — ввод человека: текст несёт её как есть, экранирует
// MarkdownV2 транспорт (примеры `markdown` и `long` — снимки).

const TITLE = 'JS Core — поток 5';

describe('enrollmentDeclined — студенту: отклонён с причиной', () => {
  test('ментор отклонил, поток, причина как ввёл ментор, можно подать заново', () => {
    const text = EnrollmentDeclinedView.text({
      streamTitle: TITLE,
      reason: 'Нет мест в группе',
    });

    expect(text).toContain('🚫 Ментор отклонил заявку в поток');
    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('Нет мест в группе');
    expect(text).toContain('Можно подать заявку снова');
  });

  test('причина с разметкой и длинная (500) — в тексте целиком, без правки', () => {
    const reason = `*жирный* _курсив_ [x](y) ${'я'.repeat(470)}`;

    const text = EnrollmentDeclinedView.text({ streamTitle: TITLE, reason });

    expect(text).toContain(reason);
  });
});
