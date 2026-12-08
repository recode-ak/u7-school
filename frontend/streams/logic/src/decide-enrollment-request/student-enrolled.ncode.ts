import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import {
  StreamStudentsScreenDef,
  type StudentEnrolledNotificationDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { StreamStudentCard } from '../shared/stream-student-card';

type Note = typeof StudentEnrolledNotificationDef;
type Payload = EventOf<typeof StudentEvents.enrolled>['payload'];

/**
 * Код `studentEnrolled`: имя студента и название потока читаются от имени
 * ментора (общая часть `StreamStudentCard`: поток по `streamId`, профиль по
 * `userId` из события); профиля нет — данных без имени. Получателей решает
 * `listStreamMentors`; ссылка — «Студенты потока» из payload.
 */
export class StudentEnrolledNotificationCode extends NotificationCode<Note> {
  override load({ payload, read }: NotificationLoadContext<Note>) {
    return StreamStudentCard.data(read, payload as Payload);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId } = payload as Payload;
    return [StreamStudentsScreenDef.at({ streamId })];
  }
}
