import type { SessionTimedOutNotificationDef } from '@u7-scl/ui';
import { StudyHubScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof SessionTimedOutNotificationDef;
type TimedOutPayload = {
  readonly streamId: string;
  readonly durationMinutes: number;
  readonly steps: number;
  readonly idleMinutes: number;
  readonly endedAt: number;
  readonly returnableUntil: number;
};

const MINUTE = 60_000;

/**
 * Код `sessionTimedOut`: итог, таймер и окно возврата — из payload события,
 * чтений нет; ссылка — хаб учёбы потока из payload. `returnMinutes` считается
 * здесь: окно возврата идёт от автозакрытия, поэтому из срока вычитаются конец
 * занятия и таймер бездействия — константы домена код не импортирует.
 */
export class SessionTimedOutNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const event = payload as TimedOutPayload;
    return ok({
      durationMinutes: event.durationMinutes,
      steps: event.steps,
      idleMinutes: event.idleMinutes,
      returnMinutes:
        (event.returnableUntil - event.endedAt) / MINUTE - event.idleMinutes,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const event = payload as TimedOutPayload;
    return [StudyHubScreenDef.at({ streamId: event.streamId })];
  }
}
