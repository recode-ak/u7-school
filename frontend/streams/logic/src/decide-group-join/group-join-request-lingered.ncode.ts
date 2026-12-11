import type { GroupJoinRequestLingeredNotificationDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { type Address, NotificationCode } from 'dmg-ui';

type Note = typeof GroupJoinRequestLingeredNotificationDef;

/**
 * Код `groupJoinRequestLingered`: подавший узнаёт, что заявка ещё ждёт; данных
 * нет, чтений нет, ссылок нет — текст один.
 */
export class GroupJoinRequestLingeredNotificationCode extends NotificationCode<Note> {
  override async load() {
    return ok({});
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [];
  }
}
