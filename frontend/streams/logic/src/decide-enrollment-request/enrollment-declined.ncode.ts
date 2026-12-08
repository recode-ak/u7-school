import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  type EnrollmentDeclinedNotificationDef,
  StreamEnrollScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof EnrollmentDeclinedNotificationDef;
type Payload = EventOf<typeof StudentEvents.requestDeclined>['payload'];

/**
 * Код `enrollmentDeclined`: название потока читается от имени студента,
 * причина — из события как есть: экранирует и режет по лимиту представление
 * и транспорт, а не код. Ссылка — экран записи этого потока: заявку можно
 * подать снова.
 */
export class EnrollmentDeclinedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId, reason } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    return ok({ streamTitle: stream.value.title, reason });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId } = payload as Payload;
    return [StreamEnrollScreenDef.at({ streamId })];
  }
}
