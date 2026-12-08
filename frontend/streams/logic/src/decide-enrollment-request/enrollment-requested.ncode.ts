import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import {
  type EnrollmentRequestedNotificationDef,
  EnrollmentRequestScreenDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { StreamStudentCard } from '../shared/stream-student-card';

type Note = typeof EnrollmentRequestedNotificationDef;
type Payload = EventOf<typeof StudentEvents.requested>['payload'];

/**
 * Код `enrollmentRequested`: имя подавшего и название потока читаются от
 * имени ментора (общая часть `StreamStudentCard`); профиля нет — данных без
 * имени. Получателей решает `listStreamMentors`; ссылка — экран заявки: поток
 * и запись-заявка из payload. «Принять» — действие манифеста, шагов кода у
 * него нет.
 */
export class EnrollmentRequestedNotificationCode extends NotificationCode<Note> {
  override load({ payload, read }: NotificationLoadContext<Note>) {
    return StreamStudentCard.data(read, payload as Payload);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId, studentId } = payload as Payload;
    return [EnrollmentRequestScreenDef.at({ streamId, studentId })];
  }
}
