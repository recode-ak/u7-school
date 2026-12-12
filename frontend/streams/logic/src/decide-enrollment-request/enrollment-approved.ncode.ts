import {
  GetGroupInviteUcDef,
  GetStreamUcDef,
  type StudentEvents,
} from '@o-scl/domain/stream/contract';
import {
  type EnrollmentApprovedNotificationDef,
  StreamEnrolledScreenDef,
} from '@o-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof EnrollmentApprovedNotificationDef;
type Payload = EventOf<typeof StudentEvents.requestApproved>['payload'];

/**
 * Код `enrollmentApproved`: название потока и ссылку в группу читает от имени
 * студента (`getGroupInvite`: пусто или отказ — данные без `inviteUrl`, кнопки
 * нет). Получатель — студент из события. Ссылка на экран — «Вы записаны»
 * этого потока: там «Войти в группу» и «Моя учёба».
 */
export class EnrollmentApprovedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const invite = await read(GetGroupInviteUcDef, {});
    const inviteUrl = invite.ok ? invite.value.inviteUrl : undefined;
    return ok({
      streamTitle: stream.value.title,
      ...(inviteUrl === undefined ? {} : { inviteUrl }),
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { streamId } = payload as Payload;
    return [StreamEnrolledScreenDef.at({ streamId })];
  }
}
