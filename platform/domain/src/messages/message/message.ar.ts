import {
  Aggregate,
  AggregateDef,
  type ErrorsOf,
  type EventsOf,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import { MessageErrors } from './message.errors';
import { MessageEvents } from './message.events';
import { MessageState } from './message.state';
import type { MessageView } from './message.types';

/** Агрегат без жизненного цикла: сообщение создаётся и не меняется. */
export const MessageArDef = AggregateDef.define({
  name: 'message',
  label: 'Личное сообщение',
  description:
    'Сообщение одного человека другому: отправитель, адресат, текст и, если это ответ, — сообщение, на которое отвечают.',
  state: MessageState,
  events: MessageEvents,
  errors: MessageErrors,
});

export type MessageError = ErrorsOf<typeof MessageArDef>;

/** Вход создания: отправителя даёт субъект вызова, а не вход операции. */
export type CreateMessage = {
  readonly uuid: string;
  readonly fromUserId: string;
  readonly toUserId: string;
  readonly text: string;
  readonly replyTo?: string;
};

/**
 * Агрегат Message — личное сообщение. Допустимость адресата и ответа
 * проверяют правила UC (`MessageRules`); схема state — длину текста.
 */
export class MessageAr extends Aggregate<typeof MessageArDef, MessageView> {
  private constructor(
    state: MessageState,
    events: readonly EventsOf<typeof MessageArDef>[] = [],
  ) {
    super(MessageArDef, state, events);
  }

  /** Создаёт сообщение в момент `at`; событие `sent` — только здесь. */
  static create(input: CreateMessage, at: Timestamp): Result<MessageAr, never> {
    const state: MessageState = {
      ...MessageAr.newState(input.uuid, at),
      fromUserId: input.fromUserId,
      toUserId: input.toUserId,
      text: input.text,
      ...(input.replyTo !== undefined ? { replyTo: input.replyTo } : {}),
    };
    const sent = MessageEvents.sent.make({
      messageId: input.uuid,
      fromUserId: input.fromUserId,
      toUserId: input.toUserId,
    });
    return ok(new MessageAr(state, [sent]));
  }

  /** Восстановление из хранилища — запись разобрана `MessageArDef.state`. */
  static restore(snapshot: MessageState): MessageAr {
    return new MessageAr(snapshot);
  }

  // ── Вопросы ──

  isSentBy(userId: string): boolean {
    return this.state.fromUserId === userId;
  }

  isAddressedTo(userId: string): boolean {
    return this.state.toUserId === userId;
  }

  override view(): MessageView {
    const { uuid, fromUserId, toUserId, text, replyTo, createdAt } = this.state;
    return {
      messageId: uuid,
      fromUserId,
      toUserId,
      text,
      ...(replyTo !== undefined ? { replyTo } : {}),
      createdAt,
    };
  }
}
