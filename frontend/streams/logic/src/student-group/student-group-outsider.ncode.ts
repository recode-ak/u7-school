import type { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  GroupOutsidersScreenDef,
  type StudentGroupOutsiderNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudentGroupOutsiderNotificationDef;
type Payload = EventOf<typeof GroupParticipantEvents.outsiderJoined>['payload'];

/**
 * Код `studentGroupOutsider`: имя и ник вступившего — из профиля, который
 * заводит регистрация гостя; читается от имени получателя. Событие участника
 * группы всегда опознаёт человека, поэтому `userId` обязателен; нет профиля —
 * данных без имени (текст — только факт вступления). Получателей решает
 * `listSchoolOrganizers`; ссылка — список «Участников без основания» без
 * параметров: за уведомлением может прийти сразу несколько.
 */
export class StudentGroupOutsiderNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { userId } = payload as Payload;
    const users = await read(GetUsersByIdsUcDef, { userIds: [userId] });
    if (!users.ok) return users;
    const user = users.value.find((one) => one.uuid === userId);
    if (user === undefined) return ok({});
    return ok({
      ...(user.nick === undefined ? {} : { nick: user.nick }),
      name: user.name,
    });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [GroupOutsidersScreenDef.at({})];
  }
}
