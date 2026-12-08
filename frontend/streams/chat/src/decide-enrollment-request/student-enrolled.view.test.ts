import { describe, expect, test } from 'bun:test';
import { StudentEnrolledView } from './student-enrolled.view';

// Текст уведомления ментору «Новый студент»: имя и поток; имени нет — «Студент» (ERR-07).

const TITLE = 'JS Core — поток 5';

describe('studentEnrolled — «Новый студент»', () => {
  test('имя и поток: «Новый студент в потоке «…»: <имя>»', () => {
    const text = StudentEnrolledView.text({
      studentName: 'Алия',
      streamTitle: TITLE,
    });

    expect(text).toContain(`Новый студент в потоке «${TITLE}»: Алия`);
  });

  test('имени нет — «Студент»', () => {
    const text = StudentEnrolledView.text({ streamTitle: TITLE });

    expect(text).toContain(`Новый студент в потоке «${TITLE}»: Студент`);
  });
});
