import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  StreamNextScreenDef,
  type StudyOutcomeChangedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudyOutcomeChangedNotificationDef;
type Payload = EventOf<typeof StudentEvents.outcomeChanged>['payload'];

/**
 * Код `studyOutcomeChanged`: название потока читается от имени студента, новый
 * и прежний итоги — из payload события. Других чтений нет. Ссылка — «Что
 * дальше?» потока из события.
 */
export class StudyOutcomeChangedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const changed = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: changed.streamId });
    if (!stream.ok) return stream;
    return ok({
      streamTitle: stream.value.title,
      outcome: changed.outcome,
      previousOutcome: changed.previousOutcome,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const changed = payload as Payload;
    return [StreamNextScreenDef.at({ streamId: changed.streamId })];
  }
}
