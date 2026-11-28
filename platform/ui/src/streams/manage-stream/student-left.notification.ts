import {
  GetStreamUcDef,
  ListAbandonmentRecipientsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  INACTIVITY_EXAMPLE,
  StreamTitle,
  StudentName,
} from '../shared/inactivity-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * Ментор потока узнаёт, что студент ушёл сам. Адресата выбирает
 * `ListAbandonmentRecipientsUcDef`: при снятии за бездействие и по усмотрению
 * ментора её ответ пуст — тогда ментору сообщения нет.
 */
export const StudentLeftNotificationDef = NotificationDef.define({
  name: 'studentLeft',
  label: 'Студент покинул учёбу',
  description:
    'Ментору потока сообщают, что студент покинул учёбу по собственному желанию.',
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
    fields: ['mentorId'],
  },
  reads: [GetUsersByIdsUcDef, GetStreamUcDef],
  data: v.object({
    studentName: StudentName,
    streamTitle: StreamTitle,
  }),
  links: () => [StreamCardScreenDef],
  examples: {
    left: {
      label: 'Студент ушёл',
      description: 'Студент покинул поток по собственному желанию.',
      data: {
        studentName: INACTIVITY_EXAMPLE.studentName,
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиля студента нет — представление пишет «Студент».',
      data: { streamTitle: INACTIVITY_EXAMPLE.streamTitle },
    },
  },
});
