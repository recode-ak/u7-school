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
  InactiveDays,
  LONG_STREAM_TITLE,
  LONG_STUDENT_NAME,
  StreamTitle,
  StudentName,
  WasWarned,
} from '../shared/inactivity-data';
import { RemoveCandidateScreenDef } from './remove-candidate.screen';

/**
 * Ментор потока узнаёт, что студент не занимается неделю и больше. Ссылка
 * ведёт на экран кандидата со свежими днями — не на старую кнопку снятия.
 * Получатель — `ListStreamMentorsUcDef`: ментор у потока один,
 * поэтому выход UC — массив из 0–1 элемента.
 */
export const CandidateNoticeNotificationDef = NotificationDef.define({
  name: 'candidateNotice',
  label: 'Кандидат на снятие',
  description:
    'Ментору потока сообщают, что студент неделю и больше не занимался: сколько дней, было ли предупреждение, и ведут на экран кандидата.',
  event: StudentEvents.inactivityRemoveCandidate,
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
    days: InactiveDays,
    wasWarned: WasWarned,
  }),
  links: () => [RemoveCandidateScreenDef],
  examples: {
    candidate: {
      label: 'Кандидат на снятие',
      description:
        'Студент неделю без активности, предупреждения ему уже отправляли.',
      data: {
        studentName: INACTIVITY_EXAMPLE.studentName,
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        days: 7,
        wasWarned: true,
      },
    },
    neverWarned: {
      label: 'Без предупреждения',
      description:
        'Строки о прежних уведомлениях нет: студенту их не отправляли.',
      data: {
        studentName: INACTIVITY_EXAMPLE.studentName,
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        days: 7,
        wasWarned: false,
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиля студента нет — представление пишет «Студент».',
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        days: 7,
        wasWarned: false,
      },
    },
    long: {
      label: 'Длинное название и имя',
      description:
        'Длинное название потока и длинное имя студента — проверка лимитов мессенджера.',
      data: {
        studentName: LONG_STUDENT_NAME,
        streamTitle: LONG_STREAM_TITLE,
        days: 7,
        wasWarned: true,
      },
    },
  },
});
