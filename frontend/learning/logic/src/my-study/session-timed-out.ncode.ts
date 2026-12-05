import type { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { SessionTimedOutNotificationDef } from '@u7-scl/ui';
import { StudyHubScreenDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof SessionTimedOutNotificationDef;
type Payload = EventOf<typeof StudentEvents.sessionTimedOut>['payload'];

/**
 * Код `sessionTimedOut`: итог, таймер и окно возврата — из payload события,
 * чтений нет; ссылка — хаб учёбы потока из payload. Окно возврата приходит
 * готовым (`returnWindowMinutes`): правило срока знает домен.
 */
export class SessionTimedOutNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const event = payload as Payload;
    return ok({
      durationMinutes: event.durationMinutes,
      steps: event.steps,
      idleMinutes: event.idleMinutes,
      returnMinutes: event.returnWindowMinutes,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const event = payload as Payload;
    return [StudyHubScreenDef.at({ streamId: event.streamId })];
  }
}
