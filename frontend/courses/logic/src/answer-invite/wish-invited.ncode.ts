import { GetCourseUcDef, GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import {
  StreamInviteScreenDef,
  type WishInvitedNotificationDef,
} from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof WishInvitedNotificationDef;
/** Payload `WishEvents.invited`: нужные коду поля, цель — по `targetKind`. */
type Payload = { readonly streamId: string } & (
  | { readonly targetKind: 'course'; readonly courseId: string }
  | { readonly targetKind: 'module'; readonly moduleId: string }
);

/**
 * Код «открылся набор»: вид, название цели и название потока читаются от
 * имени получателя; отказ любого чтения — уведомления нет (название id не
 * подменяет). Ссылка — экран приглашения по адресу из payload.
 */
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
