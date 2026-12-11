import { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Подавший заявку в группу студентов слышит, что заявка ещё ждёт решения и не
 * потерялась: организаторы пока не решили, ответ придёт в этот же чат.
 * Получатель — подавший из события (`userId`); данных и чтений нет — текст один.
 */
export const GroupJoinRequestLingeredNotificationDef = NotificationDef.define({
  name: 'groupJoinRequestLingered',
  label: 'Заявка в группу ещё ждёт',
  description:
    'Человеку, чья заявка в группу студентов ждёт решения дольше срока, сообщают один раз, что заявка не потерялась и ответ придёт в этот чат.',
  event: GroupParticipantEvents.joinRequestLingered,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [],
  data: v.object({}),
  examples: {
    lingered: {
      label: 'Заявка ещё ждёт',
      description: 'Организаторы пока не решили: заявка не потерялась.',
      data: {},
    },
  },
});
