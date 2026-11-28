import { StudentGroupLeftNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * «Студент покинул группу» ментору: имя ушедшего и поток в скобках. Имени нет —
 * «Студент». Кнопок нет — ссылка ведёт на карточку потока.
 */
export const StudentGroupLeftView = NotificationPresenter.for(
  StudentGroupLeftNotificationDef,
  ({ studentName, streamTitle }) =>
    `🚪 ${InactivityTexts.student(studentName)} (поток «${streamTitle}») покинул группу студентов.`,
);
