import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  type EnrollmentApprovedNotificationDef,
  StreamEnrolledScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof EnrollmentApprovedNotificationDef;
type Payload = EventOf<typeof StudentEvents.requestApproved>['payload'];

/**
 * Код `enrollmentApproved`: название потока читается от имени студента.
 * Получатель — студент из события. Ссылка — «Вы записаны» этого потока: там
 * «Войти в группу» и «Моя учёба».
 */
export class EnrollmentApprovedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    return ok({ streamTitle: stream.value.title });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId } = payload as Payload;
    return [StreamEnrolledScreenDef.at({ streamId })];
  }
}
