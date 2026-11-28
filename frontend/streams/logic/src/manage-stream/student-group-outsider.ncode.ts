import type { StreamEvents } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import type { StudentGroupOutsiderNotificationDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import { NotificationCode, type NotificationLoadContext } from 'dmg-ui';

type Note = typeof StudentGroupOutsiderNotificationDef;
type Payload = EventOf<typeof StreamEvents.outsiderJoinedGroup>['payload'];

/**
 * Код `studentGroupOutsider`: имя и ник вступившего — из профиля, который
 * заводит регистрация гостя; читается от имени ментора. Нет профиля или нет
 * `userId` в событии — данных без имени (текст — только факт вступления).
 * Получателя решает `listStreamMentors` по `streamId` события; ссылки нет.
 */
export class StudentGroupOutsiderNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const outsider = payload as Payload;
    if (outsider.userId === undefined) return ok({});
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [outsider.userId],
    });
    if (!users.ok) return users;
    const user = users.value.find((one) => one.uuid === outsider.userId);
    if (user === undefined) return ok({});
    return ok({
      ...(user.nick === undefined ? {} : { nick: user.nick }),
      name: user.name,
    });
  }
}
