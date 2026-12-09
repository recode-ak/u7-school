import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { MessageArDef } from '../message.ar';
import { MessageErrors } from '../message.errors';
import { MessagePolicy } from '../message.policy';
import { MessageViewSchema } from '../message.types';

/**
 * Прочитать сообщение — его участнику: отправителю или адресату (уведомление
 * читает от имени адресата). Порядок: загрузка → право, поэтому
 * несуществующее — `MESSAGE_NOT_FOUND`, чужое — `ACCESS_DENIED`.
 */
export const GetMessageUcDef = UseCaseDef.define({
  name: 'getMessage',
  label: 'Прочитать личное сообщение',
  description:
    'Отдаёт отправителю или адресату сообщение: участников, текст, ответ и момент отправки.',
  type: 'query',
  aggregate: MessageArDef,
  callers: ['user'],
  visible: true,
  policy: MessagePolicy.rules.isParticipant,
  input: v.object({ messageId: F.uuid('сообщения') }),
  output: MessageViewSchema,
  errors: [MessageErrors.NOT_FOUND],
});
