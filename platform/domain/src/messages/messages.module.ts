import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { ModuleDef } from 'dmg-core';
import { MessageArDef } from './message/message.ar';
import { GetMessageUcDef } from './message/uc/get-message.uc';
import { SendMessageUcDef } from './message/uc/send-message.uc';
// gen:defs:imports

/**
 * Личные сообщения между людьми. Уведомление адресату — `NotificationDef` UI
 * на `MessageEvents.sent`, не ER модуля.
 */
export const MessagesModuleDef = ModuleDef.define({
  name: 'messages',
  label: 'Личные сообщения',
  description:
    'Сообщения одного человека другому: отправка, ответ и чтение участниками.',
  dependsOn: [UserModuleDef],
  aggregates: [
    MessageArDef,
    // gen:defs:aggregates
  ],
  useCases: [
    SendMessageUcDef,
    GetMessageUcDef,
    // gen:defs:useCases
  ],
  reactions: [
    // gen:defs:reactions
  ],
  jobs: [
    // gen:defs:jobs
  ],
});
