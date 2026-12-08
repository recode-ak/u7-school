import { describe, expect, test } from 'bun:test';
import { EnrollmentDeclinedView } from './enrollment-declined.view';

// Текст уведомления студенту «Заявка отклонена»: причина ментора как есть (экранирует транспорт), можно подать снова.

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

  test('куда писать с вопросами — на экран записи, не к ментору', () => {
    const text = EnrollmentDeclinedView.text({
      streamTitle: TITLE,
      reason: 'Нет мест в группе',
    });

    expect(text).toContain('Вопросы по записи — на экране записи');
    expect(text).not.toContain('контакт');
  });

  test('причина с разметкой и длинная (500) — в тексте целиком, без правки', () => {
    const reason = `*жирный* _курсив_ [x](y) ${'я'.repeat(470)}`;

    const text = EnrollmentDeclinedView.text({ streamTitle: TITLE, reason });

    expect(text).toContain(reason);
  });
});
