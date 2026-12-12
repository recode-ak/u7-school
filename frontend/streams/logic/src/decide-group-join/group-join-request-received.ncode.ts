import type { GroupJoinRequestReceivedNotificationDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { type Address, NotificationCode } from 'dmg-ui';

type Note = typeof GroupJoinRequestReceivedNotificationDef;

/**
 * Код `groupJoinRequestReceived`: подавший узнаёт, что заявка дошла; данных
 * нет, чтений нет, ссылок нет — текст один.
 */
export class GroupJoinRequestReceivedNotificationCode extends NotificationCode<Note> {
  override async load() {
    return ok({});
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [];
  }
}
