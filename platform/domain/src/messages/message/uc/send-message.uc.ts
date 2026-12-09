import { GetUserUcDef, UserErrors } from '@u7-scl/domain/user/contract';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { MessageArDef } from '../message.ar';
import { MessageErrors } from '../message.errors';
import { MessageEvents } from '../message.events';
import { MessageRules } from '../message.rules';
import { MessageState } from '../message.state';

/**
 * Отправить личное сообщение. Отправитель — вызывающий (во входе его нет),
 * писать может любой зарегистрированный. Адресат читается через `getUser`.
 * Порядок отказов: себе → цель ответа → адресат заблокировал бота. Длина
 * текста — схемой входа: вне пределов — `INPUT_VALIDATION`.
 */
export const SendMessageUcDef = UseCaseDef.define({
  name: 'sendMessage',
  label: 'Написать личное сообщение',
  description:
    'Записывает сообщение вызывающего адресату (или ответ на сообщение адресата) и сообщает об отправке событием.',
  type: 'command',
  aggregate: MessageArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  rules: [
    MessageRules.rules.recipientIsNotSelf,
    MessageRules.rules.replyMatches,
    MessageRules.rules.recipientReachable,
  ],
  calls: [GetUserUcDef],
  input: v.object({
    toUserId: F.uuid('адресата'),
    text: MessageState.entries.text,
    replyTo: v.optional(F.uuid('сообщения адресата, на которое это ответ')),
  }),
  output: v.object({ messageId: F.uuid('отправленного сообщения') }),
  emits: [MessageEvents.sent],
  errors: [
    UserErrors.NOT_FOUND,
    MessageErrors.RECIPIENT_UNREACHABLE,
    MessageErrors.RECIPIENT_IS_SELF,
    MessageErrors.REPLY_TARGET_INVALID,
  ],
});
