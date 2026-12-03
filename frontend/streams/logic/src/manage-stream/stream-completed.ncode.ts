import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  type StreamEvents,
} from '@u7-scl/domain/stream/contract';
import {
  type StreamCompletedNotificationDef,
  StreamNextScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StreamCompletedNotificationDef;
type Payload = EventOf<typeof StreamEvents.completed>['payload'];

/**
 * Код `streamCompleted`: название потока и день удаления темы — из `getStream`,
 * исход записи — из `getStudentInStream`; оба читаются от имени получателя.
 * `canChooseNext` — модуль пройден (как на экране «Что дальше?»); записи нет —
 * «дальше» недоступно. Дня нет — у потока нет живой темы, поля в данных нет.
 * Ссылка — «Что дальше?» потока из payload.
 */
export class StreamCompletedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const record = await read(GetStudentInStreamUcDef, { streamId });
    if (!record.ok) return record;
    const { title, topicRemovalDay } = stream.value;
    return ok({
      streamTitle: title,
      ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
      canChooseNext: record.value.student?.passed === true,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    return [
      StreamNextScreenDef.at({ streamId: (payload as Payload).streamId }),
    ];
  }
}
