import type { SessionReminderNotificationDef } from '@u7-scl/ui';
import { StudyHubScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof SessionReminderNotificationDef;
type ReminderPayload = {
  readonly streamId: string;
  readonly minutesLeft: number;
};

/**
 * Код `sessionReminder`: минуты до закрытия — из payload события, чтений нет;
 * ссылка — хаб учёбы потока из payload. Текст — вид модуля (`SessionTexts`).
 */
export class SessionReminderNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const event = payload as ReminderPayload;
    return ok({ minutesLeft: event.minutesLeft });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const event = payload as ReminderPayload;
    return [StudyHubScreenDef.at({ streamId: event.streamId })];
  }
}
