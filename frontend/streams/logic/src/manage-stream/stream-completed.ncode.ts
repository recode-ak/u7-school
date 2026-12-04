import type { StreamEvents } from '@u7-scl/domain/stream/contract';
import {
  type StreamCompletedNotificationDef,
  StreamNextScreenDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { GraduateChoice } from './graduate-choice';

type Note = typeof StreamCompletedNotificationDef;
type Payload = EventOf<typeof StreamEvents.completed>['payload'];

/**
 * Код `streamCompleted`: данные выпускника о выборе — `GraduateChoice`
 * (поток, день удаления темы, исход записи). Ссылка — «Что дальше?» потока
 * из payload.
 */
export class StreamCompletedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return new GraduateChoice(read).load((payload as Payload).streamId);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    return [
      StreamNextScreenDef.at({ streamId: (payload as Payload).streamId }),
    ];
  }
}
