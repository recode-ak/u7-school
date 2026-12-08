import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { StudentLeftNotificationDef } from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { StreamStudentCard } from '../shared/stream-student-card';

type Note = typeof StudentLeftNotificationDef;
type Payload = EventOf<typeof StudentEvents.abandoned>['payload'];

/**
 * Код `studentLeft`: название потока и имя ушедшего — из общей части о студенте потока
 * (`StreamStudentCard`), читаются от имени ментора. Получателя и пропуск по
 * причине решает `listAbandonmentRecipients`; ссылка — карточка потока из
 * payload.
 */
export class StudentLeftNotificationCode extends NotificationCode<Note> {
  override load({ payload, read }: NotificationLoadContext<Note>) {
    return StreamStudentCard.data(read, payload as Payload);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    return StreamStudentCard.links(payload as Payload);
  }
}
