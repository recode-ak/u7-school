import {
  QuestionnaireErrors,
  type QuestionnaireEvents,
} from '@u7-scl/domain/questionnaire/contract';
import {
  CourseWishScreenDef,
  type QuestionnaireClosedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, err, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { OwnerCourse } from '../shared/owner-course';

type Note = typeof QuestionnaireClosedNotificationDef;
type Payload = EventOf<typeof QuestionnaireEvents.abandoned>['payload'];

/**
 * Код `questionnaireClosed`: событие `abandoned` приходит на любую причину,
 * человеку нужен только простой (`timeout`) — на остальные причины загрузка
 * отказывает `NOT_ACTIVE`, и сообщения нет. Фильтра по payload у уведомления
 * нет, цена обхода — запись об отказе доставки на каждое прерывание.
 */
export class QuestionnaireClosedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const closed = payload as Payload;
    if (closed.reason !== 'timeout') {
      return err(QuestionnaireErrors.NOT_ACTIVE.make());
    }
    const course = await OwnerCourse.titleOf(closed.ownerInfo, read);
    return ok(course === undefined ? {} : { course });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const courseId = OwnerCourse.idOf((payload as Payload).ownerInfo);
    return courseId === undefined ? [] : [CourseWishScreenDef.at({ courseId })];
  }
}
