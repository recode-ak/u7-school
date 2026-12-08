import { StudentEnrolledNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Имя в тексте, когда профиля студента нет (ERR-07). */
const NO_NAME = 'Студент';

/**
 * «Новый студент» ментору: имя и поток, в который записались. Имени нет —
 * «Студент». Кнопок нет — ссылка ведёт на «Студенты потока».
 */
export const StudentEnrolledView = NotificationPresenter.for(
  StudentEnrolledNotificationDef,
  ({ studentName, streamTitle }) =>
    `👤 Новый студент: ${studentName ?? NO_NAME} — записался в поток «${streamTitle}».`,
);
