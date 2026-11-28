import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  StreamCardScreenDef,
  type StudentRemovedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudentRemovedNotificationDef;
type Payload = EventOf<typeof StudentEvents.abandoned>['payload'];

/**
 * Код `studentRemoved`: название потока читается от имени студента.
 * Получателя и пропуск по причине решает `listAbandonmentRecipients`; ссылка —
 * карточка потока из payload.
 */
export class StudentRemovedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const gone = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: gone.streamId });
    if (!stream.ok) return stream;
    return ok({ streamTitle: stream.value.title });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const gone = payload as Payload;
    return [StreamCardScreenDef.at({ streamId: gone.streamId })];
  }
}
