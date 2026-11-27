import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { ListCourseMentorsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { WishEvents } from '@u7-scl/domain/wish/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';

/** Менторы курса узнают, что желание пройти курс подтверждено анкетой; автору не шлём. */
export const WishConfirmedNotificationDef = NotificationDef.define({
  name: 'wishConfirmed',
  label: 'Желание подтверждено',
  description:
    'Менторам курса сообщают, что чьё-то желание пройти курс подтверждено анкетой.',
  event: WishEvents.confirmed,
  recipients: {
    from: 'query',
    uc: ListCourseMentorsUcDef,
    input: { courseId: 'courseId', exceptUserId: 'userId' },
    fields: ['mentorId'],
  },
  reads: [GetUsersByIdsUcDef, GetCourseUcDef],
  data: v.object({
    name: v.optional(
      v.pipe(v.string(), v.description('Имя автора; нет — профиля нет')),
    ),
    course: v.pipe(v.string(), v.description('Название курса')),
  }),
  examples: {
    sample: {
      label: 'Подтверждение',
      description: 'Желание пройти курс подтверждено анкетой.',
      data: { name: 'Айгерим Сериккызы', course: 'JavaScript с нуля' },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиля автора нет — уведомление без имени.',
      data: { course: 'JavaScript с нуля' },
    },
  },
});
