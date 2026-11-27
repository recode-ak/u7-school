import { WishInvitedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Открылся набор» в беседе: только факт — цель и поток. Дата, ментор и
 * действия на экране приглашения: уведомление не знает зоны человека.
 */
export const WishInvitedView = NotificationPresenter.for(
  WishInvitedNotificationDef,
  ({ kind, title, stream }) =>
    `📣 Открылся набор на ${kind === 'course' ? 'курс' : 'модуль'} «${title}», который ты хочешь пройти. Поток «${stream}».`,
);
