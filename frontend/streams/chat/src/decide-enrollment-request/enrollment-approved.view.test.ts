import { describe, expect, test } from 'bun:test';
import { EnrollmentApprovedView } from './enrollment-approved.view';

// Тексты четырёх уведомлений о входе в поток. Ментору: «Новый студент» при
// записи в наборе и «📨 Заявка в поток «…»: имя» при заявке; имени нет —
// «Студент» (ERR-07). Студенту: принят (ссылка на «Вы записаны» — кнопка, не
// текст) и отклонён с причиной ментора и приглашением подать заново. Регистр
// студенту — «ты». Причина — ввод человека: текст несёт её как есть, экранирует
// MarkdownV2 транспорт (примеры `markdown` и `long` — снимки).

const TITLE = 'JS Core — поток 5';

describe('enrollmentApproved — студенту: принят', () => {
  test('ментор принял, название потока, можно начинать; регистр «ты»', () => {
    const text = EnrollmentApprovedView.text({ streamTitle: TITLE });

    expect(text).toContain('✅');
    expect(text).toContain('Ментор принял тебя в поток');
    expect(text).toContain(`«${TITLE}»`);
    expect(text).toContain('можно начинать');
  });
});
