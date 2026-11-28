import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  StreamCardScreenDef,
  type StudentGroupLeftNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudentGroupLeftNotificationDef;
type Payload = EventOf<typeof StudentEvents.leftGroup>['payload'];

/**
 * Код `studentGroupLeft`: название потока и имя ушедшего читаются от имени
 * ментора. Профиля нет — данных без имени (представление пишет «Студент»).
 * Получателя решает `listStreamMentors` по `streamId` события; ссылка —
 * карточка потока из payload.
 */
export class StudentGroupLeftNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const left = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: left.streamId });
    if (!stream.ok) return stream;
    const users = await read(GetUsersByIdsUcDef, { userIds: [left.userId] });
    if (!users.ok) return users;
    const studentName = users.value.find(
      (user) => user.uuid === left.userId,
    )?.name;
    return ok({
      ...(studentName === undefined ? {} : { studentName }),
      streamTitle: stream.value.title,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const left = payload as Payload;
    return [StreamCardScreenDef.at({ streamId: left.streamId })];
  }
}
