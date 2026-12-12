import {
  GetGroupInviteUcDef,
  GroupParticipantEvents,
} from '@o-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  GROUP_INVITE_EXAMPLE_URL,
  GROUP_INVITE_TEXTS,
  GroupInviteUrlField,
} from '../shared/group-invite-data';

/**
 * Подавший заявку в группу студентов слышит, что его приняли. Получатель —
 * подавший из события, но поле `userId` есть только при решении организатора:
 * одобренному по основанию уведомление не уходит. Ссылку на группу читает
 * `GetGroupInviteUcDef` от имени получателя (одобренная заявка — основание);
 * нет ссылки или чтение отказало — уведомление уходит без неё. Ссылка — кнопка
 * «Войти в группу» (действие-ссылка), а не текст сообщения.
 */
export const GroupJoinApprovedNotificationDef = NotificationDef.define({
  name: 'groupJoinApproved',
  label: 'Тебя приняли в группу',
  description:
    'Человеку, чью заявку в группу студентов принял организатор, сообщают об этом и дают кнопку со ссылкой на группу; одобренному по основанию уведомление не уходит.',
  event: GroupParticipantEvents.joinApproved,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetGroupInviteUcDef],
  data: v.object({ inviteUrl: v.optional(GroupInviteUrlField) }),
  actions: {
    joinGroup: {
      label: GROUP_INVITE_TEXTS.button,
      description:
        'Ссылка школы в группу студентов с заявкой; адреса нет — кнопки нет.',
      link: 'inviteUrl',
    },
  },
  examples: {
    withLink: {
      label: 'Со ссылкой',
      description:
        'Школа задала ссылку на группу: она — кнопкой «Войти в группу».',
      data: { inviteUrl: GROUP_INVITE_EXAMPLE_URL },
    },
    noLink: {
      label: 'Без ссылки',
      description: 'Ссылки нет: группа — в списке чатов человека в Telegram.',
      data: {},
    },
  },
});
