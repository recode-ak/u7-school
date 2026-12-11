import type { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import {
  type GroupJoinDeclinedNotificationDef,
  SchoolHubScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof GroupJoinDeclinedNotificationDef;
type Payload = EventOf<typeof GroupParticipantEvents.joinDeclined>['payload'];

/**
 * Код `groupJoinDeclined`: слово организатора — из события как есть (режет по
 * лимиту и экранирует транспорт, не код); слова нет — данных без поля. Чтений
 * нет. Ссылка — хаб школы: посмотреть школу можно и без группы.
 */
export class GroupJoinDeclinedNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const { note } = payload as Payload;
    return ok(note === undefined ? {} : { note });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [SchoolHubScreenDef.at({})];
  }
}
