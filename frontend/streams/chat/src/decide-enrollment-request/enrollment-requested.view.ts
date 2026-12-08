import { EnrollmentRequestedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Имя в тексте, когда профиля подавшего нет (ERR-07). */
const NO_NAME = 'Студент';

/**
 * «Заявка в поток» ментору: имя подавшего и поток, во второй строке — что
 * делать. «Принять» — кнопка действия, «Отклонить» с причиной — на экране по
 * ссылке. Имени нет — «Студент».
 */
export const EnrollmentRequestedView = NotificationPresenter.for(
  EnrollmentRequestedNotificationDef,
  ({ studentName, streamTitle }) =>
    [
      `📨 Заявка в поток «${streamTitle}»: ${studentName ?? NO_NAME}`,
      'Поток уже идёт — запись по заявке. Прими её здесь или открой заявку, чтобы отклонить с причиной.',
    ].join('\n'),
);
