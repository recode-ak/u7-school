import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';
import { MESSAGE_TEXT_MAX_LENGTH } from './message.constants';

/**
 * Текст личного сообщения: его читают обратно участники, поэтому
 * `F.sensitive`, а не `F.secret` (D-117); пример запрещён (D-119). Без
 * `transform`: JSON Schema не обрывается, текст хранится как введён.
 */
export const MessageTextSchema = F.sensitive(
  v.pipe(
    F.meaning(v.string(), {
      label: 'Сообщение',
      hint: 'Что ты хочешь написать человеку',
    }),
    v.description(
      `Текст личного сообщения (до ${MESSAGE_TEXT_MAX_LENGTH} символов)`,
    ),
    v.maxLength(
      MESSAGE_TEXT_MAX_LENGTH,
      `Сообщение — не длиннее ${MESSAGE_TEXT_MAX_LENGTH} символов. Сократи его.`,
    ),
    v.regex(/\S/, 'Сообщение не может быть пустым'),
  ),
);

/**
 * Entity личного сообщения — единственное место структуры состояния. Момент
 * отправки — `createdAt`; после создания сообщение не меняется.
 */
export const MessageState = v.object({
  ...BaseEntityFields,
  fromUserId: F.uuid('отправителя'),
  toUserId: F.uuid('адресата'),
  text: MessageTextSchema,
  replyTo: v.optional(F.uuid('сообщения, на которое это ответ')),
});

export type MessageState = v.InferOutput<typeof MessageState>;
