import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { SessionReminderNotificationDef } from '@u7-scl/ui';
import { StudyHubScreenDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof SessionReminderNotificationDef;
type Payload = EventOf<typeof StudentEvents.sessionReminder>['payload'];

/**
 * Код `sessionReminder`: минуты до закрытия — из payload события, чтений нет;
 * ссылка — хаб учёбы потока из payload. Текст — вид модуля (`SessionTexts`).
 */
export class SessionReminderNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const event = payload as Payload;
    return ok({ minutesLeft: event.minutesLeft });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const event = payload as Payload;
    return [StudyHubScreenDef.at({ streamId: event.streamId })];
  }
}
