import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetMessageUcDef,
  type MessageEvents,
} from '@u7-scl/domain/messages/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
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
import { ProfilePerson } from '../profile-person';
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
    const [message, users, study, mentored, courses, modules] =
      await Promise.all([
        read(GetMessageUcDef, { messageId: sent.messageId }),
        read(GetUsersByIdsUcDef, { userIds: [sent.fromUserId] }),
        read(GetUserStudyUcDef, { userId: sent.fromUserId }),
        read(ListStreamsUcDef, { mentorId: sent.fromUserId }),
        read(ListCoursesUcDef, { authorId: sent.fromUserId }),
        read(ListModulesUcDef, {
          authorId: sent.fromUserId,
          status: 'published',
        }),
      ]);
    if (!message.ok) return message;

    const sender = users.ok
      ? users.value.find((user) => user.uuid === sent.fromUserId)
      : undefined;
    return ok({
      ...(sender === undefined ? {} : { person: ProfilePerson.of(sender) }),
      achievements: ProfileAchievements.of({
        student: study.ok && study.value.streams.length > 0,
        mentor: mentored.ok && mentored.value.length > 0,
        courses: courses.ok && courses.value.length > 0,
        modules: modules.ok && modules.value.length > 0,
      }),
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
