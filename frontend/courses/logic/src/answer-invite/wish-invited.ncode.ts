import { GetCourseUcDef, GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import type { WishEvents } from '@u7-scl/domain/wish/contract';
import {
  StreamInviteScreenDef,
  type WishInvitedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof WishInvitedNotificationDef;
type Payload = EventOf<typeof WishEvents.invited>['payload'];

/** Код `wishInvited`: ссылка — экран приглашения по адресу из payload; название цели читается от имени получателя. */
export class WishInvitedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const invited = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: invited.streamId });
    if (!stream.ok) return stream;
    if (invited.targetKind === 'course') {
      const course = await read(GetCourseUcDef, { courseId: invited.courseId });
      if (!course.ok) return course;
      return ok({
        kind: 'course' as const,
        title: course.value.title,
        stream: stream.value.title,
      });
    }
    const module = await read(GetModuleUcDef, { moduleId: invited.moduleId });
    if (!module.ok) return module;
    return ok({
      kind: 'module' as const,
      title: module.value.title,
      stream: stream.value.title,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const invited = payload as Payload;
    return [
      StreamInviteScreenDef.at({
        streamId: invited.streamId,
        kind: invited.targetKind,
        targetId:
          invited.targetKind === 'course' ? invited.courseId : invited.moduleId,
      }),
    ];
  }
}
