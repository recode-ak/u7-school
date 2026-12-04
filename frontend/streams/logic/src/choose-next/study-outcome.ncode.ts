import { GetModulePlaceUcDef } from '@u7-scl/domain/course/contract';
import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  StreamNextScreenDef,
  type StudyOutcomeNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationDataOf,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudyOutcomeNotificationDef;
type Data = NotificationDataOf<Note>;
type Payload = EventOf<typeof StudentEvents.completed>['payload'];

/**
 * Код `studyOutcome`: название потока читается от имени студента, исход — из
 * payload события. У `advanced` дополнительно читается место модуля в курсе:
 * следующего модуля нет — `isLastModule` (поздравление «Курс завершён»);
 * отказ чтения — как «не последний». У `not_advanced` и `unfinished` место
 * модуля не читается. Ссылка — «Что дальше?» потока из события.
 */
export class StudyOutcomeNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const completed = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: completed.streamId });
    if (!stream.ok) return stream;
    const streamTitle = stream.value.title;
    const { outcome } = completed;
    if (outcome !== 'advanced') {
      const data: Data = { streamTitle, outcome };
      return ok(data);
    }
    const place = await read(GetModulePlaceUcDef, {
      moduleId: completed.moduleId,
    });
    // Место пусто — модуль вне опубликованных курсов: это не «последний»
    const isLastModule =
      place.ok &&
      place.value !== undefined &&
      place.value.nextModuleId === undefined;
    const data: Data = {
      streamTitle,
      outcome,
      ...(isLastModule ? { isLastModule: true } : {}),
    };
    return ok(data);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const completed = payload as Payload;
    return [StreamNextScreenDef.at({ streamId: completed.streamId })];
  }
}
