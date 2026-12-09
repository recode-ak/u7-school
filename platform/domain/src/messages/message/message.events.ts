import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * События агрегата `message`. Payload — только идентификаторы (D-63):
 * подписчик читает содержимое через `getMessage` от имени адресата.
 */
export const MessageEvents = EventDef.define('messages.message', {
  sent: {
    label: 'Личное сообщение отправлено',
    description:
      'Сообщение записано; подписчик уведомляет адресата, содержимое читает как участник.',
    payload: v.object({
      messageId: F.uuid('сообщения'),
      fromUserId: F.uuid('отправителя'),
      toUserId: F.uuid('адресата — получателя уведомления'),
    }),
  },
});
