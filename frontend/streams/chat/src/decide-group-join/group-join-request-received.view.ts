import { GroupJoinRequestReceivedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Заявка в группу студентов дошла» подавшему: срок и куда придёт ответ.
 * Абзацы — через пустую строку.
 */
export const GroupJoinRequestReceivedView = NotificationPresenter.for(
  GroupJoinRequestReceivedNotificationDef,
  () =>
    [
      '📨 Заявка в группу студентов дошла',
      'Её посмотрят организаторы школы — обычно за пару дней. Ответ придёт сюда, в этот чат.',
    ].join('\n\n'),
);
