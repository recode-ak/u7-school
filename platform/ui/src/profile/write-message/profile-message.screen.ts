import {
  MessageErrors,
  SendMessageUcDef,
} from '@u7-scl/domain/messages/contract';
import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { MESSAGE_EXAMPLES, MessageFormData } from '../shared/message-data';
import { ProfileMessageSentScreenDef } from './profile-message-sent.screen';

/** Решение «адресат достижим» принимает домен; форма его только показывает. */
export const ProfileMessageScreenDef = ScreenDef.define({
  name: 'profileMessage',
  label: '✉️ Написать',
  description:
    'Форма сообщения человеку через бота: адресат в шапке, текст набирают сразу. Если адресат остановил бота — отправка отключена, показаны причина и другой путь связи (ник или группа сообщества). Если он закрыл бота уже после открытия формы, отказ перехвачен и форма перечитывается. Сам текст в данных экрана не хранится.',
  hint: 'Напиши сообщение — бот передаст его человеку',
  params: v.strictObject({
    toUserId: F.uuid('адресата сообщения'),
  }),
  reads: [GetUserUcDef],
  data: MessageFormData,
  actions: {
    send: {
      label: '✉️ Отправить',
      description:
        'Отправляет сообщение адресату — `sendMessage`; ответ придёт от бота.',
      hint: 'Просто отправь текст сообщением',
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
      description: 'Можно писать: шапка с именем и просьба набрать текст.',
      params: { toUserId: MESSAGE_EXAMPLES.marina },
      data: MESSAGE_EXAMPLES.open,
    },
    blocked: {
      label: 'Остановил бота, есть ник',
      description:
        'Отправка отключена; подсказка — написать по нику в Telegram.',
      params: { toUserId: MESSAGE_EXAMPLES.marina },
      data: MESSAGE_EXAMPLES.blocked,
    },
    blockedNoNick: {
      label: 'Остановил бота, ника нет',
      description: 'Отправка отключена; подсказка и кнопка группы сообщества.',
      params: { toUserId: MESSAGE_EXAMPLES.askar },
      data: MESSAGE_EXAMPLES.blockedNoNick,
    },
  },
});
