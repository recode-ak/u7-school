import {
  GetMessageUcDef,
  type MessageEvents,
} from '@u7-scl/domain/messages/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import {
  type ProfileMessageReceivedNotificationDef,
  ProfileReplyScreenDef,
  ProfileScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { ProfileAchievements } from '../view-profile/profile-achievements';

type Note = typeof ProfileMessageReceivedNotificationDef;
type Payload = EventOf<typeof MessageEvents.sent>['payload'];

/**
 * Код «Тебе написали»: текст читается как адресат (`getMessage`, обязательное
 * чтение — в событии его нет). Имя и достижения отправителя — те же источники и
 * тот же класс, что у карточки; отказ скрывает имя или достижение,
 * уведомление уходит.
 *
 * @see ./profile-message-received.ncode.test.ts
 */
export class ProfileMessageReceivedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const sent = payload as Payload;
    const [message, users, earned] = await Promise.all([
      read(GetMessageUcDef, { messageId: sent.messageId }),
      read(GetUsersByIdsUcDef, { userIds: [sent.fromUserId] }),
      ProfileAchievements.load(read, sent.fromUserId),
    ]);
    if (!message.ok) return message;

    const sender = users.ok
      ? users.value.find((user) => user.uuid === sent.fromUserId)
      : undefined;
    return ok({
      ...(sender === undefined ? {} : { person: ProfilePerson.of(sender) }),
      achievements: earned.kinds,
      text: message.value.text,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const sent = payload as Payload;
    return [
      ProfileReplyScreenDef.at({
        toUserId: sent.fromUserId,
        replyTo: sent.messageId,
      }),
      ProfileScreenDef.at({ userId: sent.fromUserId }),
    ];
  }
}
