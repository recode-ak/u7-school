import { GetStreamUcDef, StudentEvents } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  INACTIVITY_EXAMPLE,
  InactiveDays,
  StreamTitle,
} from '../shared/inactivity-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * Студент узнаёт, что не занимается, и что при бездействии ментор может его
 * снять. Сообщение без кнопок: путь ухода — карточка потока, куда ведёт
 * ссылка (D-OS-8). Дни — из payload события: они посчитаны на момент
 * прогона Job.
 */
export const StudyStalledNotificationDef = NotificationDef.define({
  name: 'studyStalled',
  label: 'Учёба стоит',
  description:
    'Студенту сообщают, сколько дней он не занимается в потоке, и что при бездействии ментор может снять его с учёбы.',
  event: StudentEvents.inactivityWarning,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef],
  data: v.object({ days: InactiveDays, streamTitle: StreamTitle }),
  links: () => [StreamCardScreenDef],
  examples: {
    first: {
      label: 'Первое предупреждение',
      description: 'Пятый день без активности: предупреждение впервые.',
      data: { days: 5, streamTitle: INACTIVITY_EXAMPLE.streamTitle },
    },
    repeat: {
      label: 'Повторное предупреждение',
      description: 'Седьмой день без активности: предупреждение повторяется.',
      data: { days: 7, streamTitle: INACTIVITY_EXAMPLE.streamTitle },
    },
  },
});
