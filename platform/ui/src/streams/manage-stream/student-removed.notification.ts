import {
  GetStreamUcDef,
  ListAbandonmentRecipientsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { INACTIVITY_EXAMPLE, StreamTitle } from '../shared/inactivity-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * Студента сняли с учёбы — он узнаёт об этом сам: текст различает, снял ли его
 * ментор по своему решению (`byMentor`) или система за бездействие. Адресата
 * выбирает `ListAbandonmentRecipientsUcDef`: при добровольном уходе её ответ
 * пуст, поэтому уведомления нет. Ссылка ведёт на карточку потока.
 */
export const StudentRemovedNotificationDef = NotificationDef.define({
  name: 'studentRemoved',
  label: 'Ты снят с учёбы',
  description:
    'Студенту сообщают, что его сняли с учёбы в потоке: по решению ментора — с просьбой написать ему, если это ошибка; за бездействие — с напоминанием, что прогресс сохранён и вернуться можно через ментора.',
  event: StudentEvents.abandoned,
  recipients: {
    from: 'query',
    uc: ListAbandonmentRecipientsUcDef,
    input: {
      streamId: 'streamId',
      userId: 'userId',
      who: 'who',
      cause: 'cause',
    },
    fields: ['userId'],
  },
  reads: [GetStreamUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    byMentor: v.pipe(
      v.boolean(),
      v.description(
        'Студента снял ментор по своему решению; нет — снят за бездействие',
      ),
    ),
  }),
  links: () => [StreamCardScreenDef],
  examples: {
    removed: {
      label: 'Снят за бездействие',
      description: 'Студента сняли с потока за бездействие.',
      data: { streamTitle: INACTIVITY_EXAMPLE.streamTitle, byMentor: false },
    },
    otherStream: {
      label: 'Другой поток',
      description: 'Название другого потока — текст тот же.',
      data: { streamTitle: 'Python с нуля — весна', byMentor: false },
    },
    byMentor: {
      label: 'Снял ментор',
      description:
        'Ментор снял студента по своему решению: сообщение зовёт написать ментору, если это ошибка.',
      data: { streamTitle: INACTIVITY_EXAMPLE.streamTitle, byMentor: true },
    },
  },
});
