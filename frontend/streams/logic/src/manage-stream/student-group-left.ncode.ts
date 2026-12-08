import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { StudentGroupLeftNotificationDef } from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { StreamStudentCard } from '../shared/stream-student-card';

type Note = typeof StudentGroupLeftNotificationDef;
type Payload = EventOf<typeof StudentEvents.leftGroup>['payload'];

/**
 * Код `studentGroupLeft`: название потока и имя ушедшего — из общей части
 * ухода (`StreamStudentCard`). Получателя решает `listStreamMentors` по
 * `streamId` события; ссылка — карточка потока из payload.
 */
export class StudentGroupLeftNotificationCode extends NotificationCode<Note> {
  override load({ payload, read }: NotificationLoadContext<Note>) {
    return StreamStudentCard.data(read, payload as Payload);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    return StreamStudentCard.links(payload as Payload);
  }
}
