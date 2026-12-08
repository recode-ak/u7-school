import { EnrollmentDeclinedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Заявка отклонена» студенту: ментор, поток и причина как её ввёл ментор
 * (без правки; экранирует транспорт). Заявку можно подать снова — по ссылке на
 * экран записи.
 */
export const EnrollmentDeclinedView = NotificationPresenter.for(
  EnrollmentDeclinedNotificationDef,
  ({ streamTitle, reason }) =>
    [
      `🚫 Ментор отклонил заявку в поток «${streamTitle}».`,
      `Причина: ${reason}`,
      'Можно подать заявку снова — по кнопке.',
      'Вопросы — ментору: его контакт на экране записи.',
    ].join('\n'),
);
