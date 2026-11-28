import { StudentLeftNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * «Студент покинул учёбу» ментору: имя ушедшего и поток. Имени нет —
 * «Студент». Кнопок нет — ссылка ведёт на карточку потока.
 */
export const StudentLeftView = NotificationPresenter.for(
  StudentLeftNotificationDef,
  ({ studentName, streamTitle }) =>
    `🚪 ${InactivityTexts.student(studentName)} покинул учёбу с потока «${streamTitle}» по собственному желанию.`,
);
