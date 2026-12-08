import {
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamEnrolledScreenDef } from '../enroll-in-stream/stream-enrolled.screen';
import { ENROLLMENT_REQUEST_EXAMPLE } from '../shared/enrollment-request-data';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import { MARKDOWN_STREAM_TITLE } from '../shared/stream-topic-data';

/** Счётчик шагов: целое от нуля. */
const count = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

/**
 * Студент узнаёт, что ментор вернул его в идущий поток. Получатель — сам
 * студент из события. Прогресс — число домена («пройдено из всего»);
 * не прочитался — поля нет, уведомление всё равно уходит. Ссылка ведёт на
 * «Вы записаны»: там «Войти в группу» и «Моя учёба».
 */
export const StudentReinstatedNotificationDef = NotificationDef.define({
  name: 'studentReinstated',
  label: 'Возврат в поток',
  description:
    'Студенту сообщают, что ментор вернул его в идущий поток: название потока и сохранённый прогресс «пройдено N из M шагов» (если прогресс не прочитан — без него); ссылка на «Вы записаны» с группой и учёбой.',
  event: StudentEvents.reinstated,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef, GetStudentProgressUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    progress: v.optional(
      v.pipe(
        v.object({
          completed: count('Пройдено шагов'),
          total: count('Всего шагов'),
        }),
        v.description('Сохранённый прогресс по модулю; нет — не прочитан'),
      ),
    ),
  }),
  links: () => [StreamEnrolledScreenDef],
  examples: {
    reinstated: {
      label: 'Возвращён в поток',
      description: 'Ментор вернул студента: прогресс сохранён.',
      data: {
        streamTitle: ENROLLMENT_REQUEST_EXAMPLE.streamTitle,
        progress: { completed: 7, total: 20 },
      },
    },
    noProgress: {
      label: 'Без прогресса',
      description: 'Прогресс не прочитан: фраза о нём опущена.',
      data: { streamTitle: ENROLLMENT_REQUEST_EXAMPLE.streamTitle },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока — проверка лимитов сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        progress: { completed: 7, total: 20 },
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — проверка экранирования.',
      data: {
        streamTitle: MARKDOWN_STREAM_TITLE,
        progress: { completed: 7, total: 20 },
      },
    },
  },
});
