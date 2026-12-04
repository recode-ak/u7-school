import { ProgramFinishedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * «🏁 Студент прошёл программу» ментору: кто прошёл, в каком потоке и что
 * делать дальше — поставить итог. Имени нет — «Студент». Ссылка ведёт на
 * карточку потока, откуда ментор открывает список студентов.
 */
export const ProgramFinishedView = NotificationPresenter.for(
  ProgramFinishedNotificationDef,
  ({ studentName, streamTitle }) =>
    [
      ProgramFinishedNotificationDef.label,
      '',
      `${InactivityTexts.student(studentName)} прошёл программу модуля в потоке «${streamTitle}» — пора поставить итог.`,
    ].join('\n'),
);
