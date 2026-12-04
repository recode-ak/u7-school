import {
  GetStreamUcDef,
  ListStreamMentorsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  INACTIVITY_EXAMPLE,
  LONG_STREAM_TITLE,
  LONG_STUDENT_NAME,
  StreamTitle,
  StudentName,
} from '../shared/inactivity-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * Ментор потока узнаёт, что студент прошёл программу модуля: все шаги
 * отмечены — пора поставить итог. Ссылка ведёт на карточку потока, откуда
 * ментор открывает список студентов. Получатель — `ListStreamMentorsUcDef`:
 * ментор у потока один, выход UC — массив из 0–1 элемента.
 */
export const ProgramFinishedNotificationDef = NotificationDef.define({
  name: 'programFinished',
  label: '🏁 Студент прошёл программу',
  description:
    'Ментору потока сообщают, что студент прошёл программу модуля, и ведут на карточку потока: поставить итог.',
  event: StudentEvents.programFinished,
  recipients: {
    from: 'query',
    uc: ListStreamMentorsUcDef,
    input: { streamId: 'streamId' },
    fields: ['mentorId'],
  },
  reads: [GetUsersByIdsUcDef, GetStreamUcDef],
  data: v.object({
    studentName: StudentName,
    streamTitle: StreamTitle,
  }),
  links: () => [StreamCardScreenDef],
  examples: {
    finished: {
      label: 'Программа пройдена',
      description:
        'Студент отметил все шаги модуля — ментору пора поставить итог.',
      data: {
        studentName: INACTIVITY_EXAMPLE.studentName,
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиля студента нет — представление пишет «Студент».',
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
      },
    },
    long: {
      label: 'Длинное название и имя',
      description:
        'Длинное название потока и длинное имя студента — проверка лимитов мессенджера.',
      data: {
        studentName: LONG_STUDENT_NAME,
        streamTitle: LONG_STREAM_TITLE,
      },
    },
  },
});
