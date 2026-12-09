import { F } from 'dmg-core';
import * as v from 'valibot';
import { MessageState } from './message.state';

/**
 * Вид сообщения для участников: поля state без служебных `version` и
 * `updatedAt`; текст несёт `F.sensitive` из state.
 */
export const MessageViewSchema = v.object({
  messageId: F.uuid('сообщения'),
  fromUserId: MessageState.entries.fromUserId,
  toUserId: MessageState.entries.toUserId,
  text: MessageState.entries.text,
  replyTo: MessageState.entries.replyTo,
  createdAt: MessageState.entries.createdAt,
});

export type MessageView = v.InferOutput<typeof MessageViewSchema>;
