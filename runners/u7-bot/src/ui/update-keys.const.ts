import * as v from 'valibot';

const ChatSchema = v.looseObject({ id: v.number(), type: v.string() });

/**
 * Поля сырого апдейта, по которым оболочка выбирает очередь и личность апдейта.
 * Типам транспорта не верит: форму проверяет схема.
 */
export const UPDATE_KEYS_SCHEMA = v.looseObject({
  update_id: v.number(),
  message: v.optional(v.looseObject({ chat: ChatSchema })),
  callback_query: v.optional(
    v.looseObject({
      from: v.looseObject({ id: v.number() }),
      message: v.optional(v.looseObject({ chat: ChatSchema })),
    }),
  ),
  chat_member: v.optional(v.looseObject({ chat: ChatSchema })),
  my_chat_member: v.optional(v.looseObject({ chat: ChatSchema })),
  chat_join_request: v.optional(v.looseObject({ chat: ChatSchema })),
});
