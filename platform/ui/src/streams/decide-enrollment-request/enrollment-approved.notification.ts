import { GetStreamUcDef, StudentEvents } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamEnrolledScreenDef } from '../enroll-in-stream/stream-enrolled.screen';
import { ENROLLMENT_REQUEST_EXAMPLE } from '../shared/enrollment-request-data';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import { MARKDOWN_STREAM_TITLE } from '../shared/stream-topic-data';

/**
 * Студент узнаёт, что ментор принял его заявку в идущий поток. Получатель —
 * сам студент из события. Ссылка ведёт на «Вы записаны»: там «Войти в
 * группу» и «Моя учёба» (ссылка в группу URL-кнопкой уведомления не бывает).
 */
export const EnrollmentApprovedNotificationDef = NotificationDef.define({
  name: 'enrollmentApproved',
  label: 'Заявка принята',
  description:
    'Студенту сообщают, что ментор принял его заявку в идущий поток: название потока; ссылка на «Вы записаны» с группой и учёбой.',
  event: StudentEvents.requestApproved,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef],
  data: v.object({ streamTitle: StreamTitle }),
  links: () => [StreamEnrolledScreenDef],
  examples: {
    approved: {
      label: 'Заявка принята',
      description: 'Ментор принял заявку в идущий поток.',
      data: { streamTitle: ENROLLMENT_REQUEST_EXAMPLE.streamTitle },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимитов сообщения мессенджера.',
      data: { streamTitle: LONG_STREAM_TITLE },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — проверка экранирования.',
      data: { streamTitle: MARKDOWN_STREAM_TITLE },
    },
  },
});
