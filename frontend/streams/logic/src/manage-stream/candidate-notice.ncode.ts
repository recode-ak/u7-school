import {
  GetStreamUcDef,
  type StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  type CandidateNoticeNotificationDef,
  RemoveCandidateScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof CandidateNoticeNotificationDef;
type Payload = EventOf<
  typeof StudentEvents.inactivityRemoveCandidate
>['payload'];

/**
 * Код `candidateNotice`: название потока и имя студента читаются от имени
 * ментора, дни и `wasWarned` — из payload. Профиля студента нет — данных без
 * имени (представление пишет «Студент»). Ссылка — экран кандидата с потоком и
 * записью из payload.
 */
export class CandidateNoticeNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const candidate = payload as Payload;
    const stream = await read(GetStreamUcDef, {
      streamId: candidate.streamId,
    });
    if (!stream.ok) return stream;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [candidate.userId],
    });
    if (!users.ok) return users;
    const studentName = users.value.find(
      (user) => user.uuid === candidate.userId,
    )?.name;
    return ok({
      ...(studentName === undefined ? {} : { studentName }),
      streamTitle: stream.value.title,
      days: candidate.days,
      wasWarned: candidate.wasWarned,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const candidate = payload as Payload;
    return [
      RemoveCandidateScreenDef.at({
        streamId: candidate.streamId,
        studentId: candidate.studentId,
      }),
    ];
  }
}
