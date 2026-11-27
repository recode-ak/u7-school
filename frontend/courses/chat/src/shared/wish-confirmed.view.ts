import { WishConfirmedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** «Желание подтверждено» менторам: без имени автора текст идёт без префикса. */
export const WishConfirmedView = NotificationPresenter.for(
  WishConfirmedNotificationDef,
  ({ name, course }) =>
    name === undefined
      ? `📗 Желание пройти курс «${course}» подтверждено анкетой.`
      : `📗 ${name}: желание пройти курс «${course}» подтверждено анкетой.`,
);
