import { GroupJoinRequestLingeredNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Заявка в группу студентов ещё ждёт» подавшему: не потерялась, ответ придёт
 * сюда. Без извинений и нового срока. Абзацы — через пустую строку.
 */
export const GroupJoinRequestLingeredView = NotificationPresenter.for(
  GroupJoinRequestLingeredNotificationDef,
  () =>
    [
      '⏳ Заявка в группу студентов ещё ждёт решения',
      'Организаторы школы пока не решили — заявка не потерялась. Ответ придёт сюда.',
    ].join('\n\n'),
);
