import {
  GetGroupInviteUcDef,
  GroupParticipantEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  GROUP_INVITE_EXAMPLE_URL,
  GroupInviteUrlField,
} from '../shared/group-invite-data';

/**
 * Подавший заявку в группу студентов слышит, что его приняли. Получатель —
 * подавший из события, но поле `userId` есть только при решении организатора:
 * одобренному по основанию уведомление не уходит. Ссылку на группу читает
 * `GetGroupInviteUcDef` от имени получателя (одобренная заявка — основание);
 * нет ссылки или чтение отказало — уведомление уходит без неё. Платформа не
 * умеет URL-кнопку в уведомлении, поэтому ссылка — текстом в сообщении.
 */
export const GroupJoinApprovedNotificationDef = NotificationDef.define({
  name: 'groupJoinApproved',
  label: 'Тебя приняли в группу',
  description:
    'Человеку, чью заявку в группу студентов принял организатор, сообщают об этом и дают ссылку на группу; одобренному по основанию уведомление не уходит.',
  event: GroupParticipantEvents.joinApproved,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetGroupInviteUcDef],
  data: v.object({ inviteUrl: v.optional(GroupInviteUrlField) }),
  examples: {
    withLink: {
      label: 'Со ссылкой',
      description: 'Школа задала ссылку на группу: она в тексте сообщения.',
      data: { inviteUrl: GROUP_INVITE_EXAMPLE_URL },
    },
    noLink: {
      label: 'Без ссылки',
      description: 'Ссылки нет: группа — в списке чатов человека в Telegram.',
      data: {},
    },
  },
});
