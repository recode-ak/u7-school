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
 * Студента сняли с учёбы за бездействие — он узнаёт об этом сам. Адресата
 * выбирает `ListAbandonmentRecipientsUcDef`: при добровольном уходе и снятии
 * по усмотрению ментора её ответ пуст, поэтому уведомления нет.
 */
export const StudentRemovedNotificationDef = NotificationDef.define({
  name: 'studentRemoved',
  label: 'Ты снят с учёбы',
  description:
    'Студенту сообщают, что его сняли с потока за бездействие: прогресс сохранён, вернуться можно через ментора.',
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
  data: v.object({ streamTitle: StreamTitle }),
  links: () => [StreamCardScreenDef],
  examples: {
    removed: {
      label: 'Снят за бездействие',
      description: 'Студента сняли с потока за бездействие.',
      data: { streamTitle: INACTIVITY_EXAMPLE.streamTitle },
    },
    otherStream: {
      label: 'Другой поток',
      description: 'Название другого потока — текст тот же.',
      data: { streamTitle: 'Python с нуля — весна' },
    },
  },
});
