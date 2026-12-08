import { describe, expect, test } from 'bun:test';
import { EnrollmentRequestedView } from './enrollment-requested.view';

// Текст уведомления ментору «Заявка в поток»: имя подавшего и поток; имени нет — «Студент» (ERR-07).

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
