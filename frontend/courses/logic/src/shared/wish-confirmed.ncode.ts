import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import type { WishEvents } from '@u7-scl/domain/wish/contract';
import type { WishConfirmedNotificationDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import { NotificationCode, type NotificationLoadContext } from 'dmg-ui';

type Note = typeof WishConfirmedNotificationDef;
type Payload = EventOf<typeof WishEvents.confirmed>['payload'];

/** Код `wishConfirmed`: профиль автора необязателен — без него уведомление без имени. */
export class WishConfirmedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { userId, courseId } = payload as Payload;
    const authors = await read(GetUsersByIdsUcDef, { userIds: [userId] });
    if (!authors.ok) return authors;
    const course = await read(GetCourseUcDef, { courseId });
    if (!course.ok) return course;
    const author = authors.value[0];
    return ok({
      ...(author === undefined ? {} : { name: author.name }),
      course: course.value.title,
    });
  }
}
