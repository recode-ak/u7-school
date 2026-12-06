import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  type ProgramFinishedNotificationDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof ProgramFinishedNotificationDef;
type Payload = EventOf<typeof StudentEvents.programFinished>['payload'];

/**
 * Код `programFinished`: название потока и имя студента читаются от имени
 * ментора. Профиля студента нет — данных без имени (представление пишет
 * «Студент»). Ссылка — прогресс студента по записи из payload: оттуда
 * ментор ставит итог.
 */
export class ProgramFinishedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const finished = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: finished.streamId });
    if (!stream.ok) return stream;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [finished.userId],
    });
    if (!users.ok) return users;
    const studentName = users.value.find(
      (user) => user.uuid === finished.userId,
    )?.name;
    return ok({
      ...(studentName === undefined ? {} : { studentName }),
      streamTitle: stream.value.title,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const finished = payload as Payload;
    return [StudyProgressScreenDef.at({ studentId: finished.studentId })];
  }
}
