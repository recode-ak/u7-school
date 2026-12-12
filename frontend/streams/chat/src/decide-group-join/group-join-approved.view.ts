import { GroupJoinApprovedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Тебя приняли в группу студентов» подавшему: ссылка на группу — кнопкой
 * «Войти в группу» (текста с адресом нет); ссылки нет — группа в списке чатов
 * Telegram. Абзацы — через пустую строку.
 */
export const GroupJoinApprovedView = NotificationPresenter.for(
  GroupJoinApprovedNotificationDef,
  ({ inviteUrl }) =>
    [
      '✅ Тебя приняли в группу студентов',
      inviteUrl === undefined
        ? 'Группа — в списке твоих чатов в Telegram.'
        : 'Группа — по кнопке ниже.',
    ].join('\n\n'),
);
