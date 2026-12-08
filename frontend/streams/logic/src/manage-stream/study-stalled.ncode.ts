import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  StreamCardScreenDef,
  type StudyStalledNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudyStalledNotificationDef;
type Payload = EventOf<typeof StudentEvents.inactivityWarning>['payload'];

/**
 * Код `studyStalled`: дни — из payload события, название потока читается
 * `getStream`; отказ чтения — отказ загрузки. Ссылка — карточка потока из payload.
 */
export class StudyStalledNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const warned = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: warned.streamId });
    if (!stream.ok) return stream;
    return ok({ days: warned.days, streamTitle: stream.value.title });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const warned = payload as Payload;
    return [StreamCardScreenDef.at({ streamId: warned.streamId })];
  }
}
