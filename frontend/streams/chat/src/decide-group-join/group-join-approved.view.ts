import { GroupJoinApprovedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Тебя приняли в группу студентов» подавшему: ссылка на группу текстом
 * (платформа не умеет URL-кнопку в уведомлении); ссылки нет — группа в списке
 * чатов Telegram. Абзацы — через пустую строку.
 */
export const GroupJoinApprovedView = NotificationPresenter.for(
  GroupJoinApprovedNotificationDef,
  ({ inviteUrl }) =>
    [
      '✅ Тебя приняли в группу студентов',
      inviteUrl === undefined
        ? 'Группа — в списке твоих чатов в Telegram.'
        : `Группа — по ссылке: ${inviteUrl}`,
    ].join('\n\n'),
);
