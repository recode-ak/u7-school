import {
  GetStreamUcDef,
  GetStudentProgressUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import {
  StreamEnrolledScreenDef,
  type StudentReinstatedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StudentReinstatedNotificationDef;
type Payload = EventOf<typeof StudentEvents.reinstated>['payload'];

/**
 * Код `studentReinstated`: название потока и прогресс читаются от имени
 * студента. Прогресс — `module` домена как есть (DOM-18); отказ чтения или
 * ответ без расчётов — данные без `progress`: возврат важнее счётчика.
 * Отказ чтения потока — отказ загрузки. Ссылка — «Вы записаны» этого потока.
 */
export class StudentReinstatedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId, studentId } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const progress = await read(GetStudentProgressUcDef, { studentId });
    const module = progress.ok ? progress.value.progress?.module : undefined;
    return ok({
      streamTitle: stream.value.title,
      ...(module === undefined
        ? {}
        : { progress: { completed: module.completed, total: module.total } }),
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId } = payload as Payload;
    return [StreamEnrolledScreenDef.at({ streamId })];
  }
}
