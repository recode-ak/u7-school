import type { GroupSetupEvents } from '@u7-scl/domain/stream/contract';
import type { StudentGroupSetupNotificationDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudentGroupSetupNotificationDef;
type Payload = EventOf<typeof GroupSetupEvents.problemsFound>['payload'];

/**
 * Код `studentGroupSetup`: что включить в группе студентов — в payload
 * события проверки, чтений нет. Ссылок нет: настройки группы правят в Telegram.
 */
export class StudentGroupSetupNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const { problems } = payload as Payload;
    return ok({ problems });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [];
  }
}
