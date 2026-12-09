import type { UserAr } from '@u7-scl/domain/user/contract';
import { DomainRuleDef, err, ok, type ReadonlyAr, RulesDef } from 'dmg-core';
import type { MessageAr } from './message.ar';
import { MessageErrors } from './message.errors';

/** Контекст правила «не себе»: отправитель (субъект) и адресат из входа. */
export type RecipientIsNotSelfCtx = {
  readonly fromUserId: string;
  readonly toUserId: string;
};

/** Контекст правила ответа: пара переписки, ссылка из входа и её цель. */
export type ReplyMatchesCtx = {
  readonly fromUserId: string;
  readonly toUserId: string;
  readonly replyTo: string | undefined;
  /** Цель ответа; нет — ссылки нет во входе или сообщение не найдено. */
  readonly target: ReadonlyAr<MessageAr> | undefined;
};

/** Контекст правила достижимости: запись адресата из модуля `user`. */
export type RecipientReachableCtx = {
  readonly recipient: ReadonlyAr<UserAr>;
};

const recipientIsNotSelf = DomainRuleDef.define({
  name: 'recipientIsNotSelf',
  label: 'Адресат — не сам отправитель',
  description: 'Написать личное сообщение самому себе нельзя.',
  error: MessageErrors.RECIPIENT_IS_SELF,
  check: ({ fromUserId, toUserId }: RecipientIsNotSelfCtx) =>
    fromUserId === toUserId
      ? err(MessageErrors.RECIPIENT_IS_SELF.make({ userId: fromUserId }))
      : ok(),
});

const replyMatches = DomainRuleDef.define({
  name: 'replyMatches',
  label: 'Ответ — на сообщение от адресата отправителю',
  description:
    'Ответить можно только на сообщение, которое адресат написал отправителю; без ответа правило не ограничивает.',
  error: MessageErrors.REPLY_TARGET_INVALID,
  check: ({ fromUserId, toUserId, replyTo, target }: ReplyMatchesCtx) => {
    if (replyTo === undefined) return ok();
    return target?.isAddressedTo(fromUserId) && target.isSentBy(toUserId)
      ? ok()
      : err(MessageErrors.REPLY_TARGET_INVALID.make({ replyTo }));
  },
});

/** Признак канала хранит `user`: правило его спрашивает, а не повторяет. */
const recipientReachable = DomainRuleDef.define({
  name: 'recipientReachable',
  label: 'Адресат не заблокировал бота',
  description:
    'Писать нельзя тому, кто заблокировал бота: сообщение до него не дойдёт. Неизвестный признак считается открытым.',
  error: MessageErrors.RECIPIENT_UNREACHABLE,
  check: ({ recipient }: RecipientReachableCtx) =>
    recipient.isDirectChannelReachable()
      ? ok()
      : err(
          MessageErrors.RECIPIENT_UNREACHABLE.make({
            toUserId: recipient.uuid,
          }),
        ),
});

export const MessageRules = RulesDef.define({
  name: 'message',
  label: 'Правила личных сообщений',
  description:
    'Доменные правила отправки без субъекта: не себе, ответ на сообщение адресата, адресат достижим.',
  rules: { recipientIsNotSelf, replyMatches, recipientReachable },
});
