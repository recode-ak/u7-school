import { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Подавший заявку в группу студентов слышит, что заявка дошла: организаторы
 * школы её посмотрят, ответ придёт в этот же чат. Получатель — подавший из
 * события (`userId`); данных и чтений нет — текст один.
 */
export const GroupJoinRequestReceivedNotificationDef = NotificationDef.define({
  name: 'groupJoinRequestReceived',
  label: 'Заявка в группу дошла',
  description:
    'Человеку, подавшему заявку в группу студентов без основания, сообщают, что заявка дошла до организаторов школы и что ответ придёт в этот чат.',
  event: GroupParticipantEvents.joinRequested,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [],
  data: v.object({}),
  examples: {
    received: {
      label: 'Заявка дошла',
      description: 'Заявка подана: срок ответа и куда придёт ответ.',
      data: {},
    },
  },
});
