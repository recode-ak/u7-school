import { describe, expect, test } from 'bun:test';
import { EnrollmentApprovedView } from './enrollment-approved.view';

// Текст уведомления студенту «Заявка принята»: ментор принял, можно начинать; регистр «ты».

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
