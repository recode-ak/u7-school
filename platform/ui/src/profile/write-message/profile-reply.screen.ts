import {
  MessageErrors,
  SendMessageUcDef,
} from '@u7-scl/domain/messages/contract';
import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  MESSAGE_EXAMPLE_REPLY_TO,
  MESSAGE_EXAMPLES,
  MessageFormData,
} from '../shared/message-data';
import { ProfileMessageSentScreenDef } from './profile-message-sent.screen';

/**
 * Форма «Ответить»: та же форма, что «Написать», плюс сообщение, на которое
 * отвечают. Цитаты оригинала нет: он виден выше в беседе.
 */
export const ProfileReplyScreenDef = ScreenDef.define({
  name: 'profileReply',
  label: '↩️ Ответить',
  description:
    'Форма ответа на сообщение через бота: адресат в шапке, текст набирают сразу, ответ связан с сообщением. Остановил бота — отправка отключена, показаны причина и другой путь связи. Текст оригинала и ответа в данных экрана не хранится.',
  hint: 'Напиши ответ — бот передаст его человеку',
  params: v.strictObject({
    toUserId: F.uuid('адресата ответа'),
    replyTo: F.uuid('сообщения, на которое отвечают'),
  }),
  reads: [GetUserUcDef],
  data: MessageFormData,
  actions: {
    send: {
      label: '↩️ Отправить ответ',
      description:
        'Отправляет ответ адресату — `sendMessage` с сообщением, на которое отвечают.',
      hint: 'Просто отправь текст ответа сообщением',
      uc: SendMessageUcDef,
      fields: ['text'],
      to: (): readonly AnyScreenDef[] => [ProfileMessageSentScreenDef],
    },
  },
  primary: 'send',
  catches: [MessageErrors.RECIPIENT_UNREACHABLE],
  examples: {
    open: {
      label: 'Адресат открыт',
      description: 'Можно отвечать: шапка с именем и просьба набрать текст.',
      params: {
        toUserId: MESSAGE_EXAMPLES.marina,
        replyTo: MESSAGE_EXAMPLE_REPLY_TO,
      },
      data: MESSAGE_EXAMPLES.open,
    },
    blocked: {
      label: 'Остановил бота',
      description: 'Ответ отключён; подсказка — написать по нику.',
      params: {
        toUserId: MESSAGE_EXAMPLES.marina,
        replyTo: MESSAGE_EXAMPLE_REPLY_TO,
      },
      data: MESSAGE_EXAMPLES.blocked,
    },
  },
});
