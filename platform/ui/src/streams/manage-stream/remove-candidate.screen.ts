import {
  GetStreamUcDef,
  GetStudentInactivityUcDef,
  MarkAbandonedUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  INACTIVITY_EXAMPLE,
  LONG_STREAM_TITLE,
  LONG_STUDENT_NAME,
  RemoveCandidateFields,
} from '../shared/inactivity-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

const { streamId: STREAM, studentId: STUDENT } = INACTIVITY_EXAMPLE;

/**
 * Кандидат на снятие: студент потока, который не занимался неделю и больше.
 * Дни берутся из `GetStudentInactivityUcDef` на момент открытия — не из
 * payload события: там число посчитано на момент прогона Job. Название потока
 * и `canManage` — из `GetStreamUcDef`, имя — из `GetUsersByIdsUcDef`; экран их
 * не пересчитывает (D-72). Оба параметра адреса — идентификаторы из payload
 * уведомления: значения адреса попадают в `data/links`.
 *
 * @see ../shared/inactivity-data.ts
 */
export const RemoveCandidateScreenDef = ScreenDef.define({
  name: 'removeCandidate',
  label: '🛑 Кандидат на снятие',
  description:
    'Студент без активности: название потока, имя и свежие дни из чтений, действие «Снять с учёбы» с подтверждением при правах и учащемся студенте, возврат к карточке потока.',
  hint: 'Посмотри, сколько студент не занимается, и реши, снимать ли его',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи студента'),
  }),
  reads: [GetStreamUcDef, GetStudentInactivityUcDef, GetUsersByIdsUcDef],
  data: v.object(RemoveCandidateFields),
  actions: {
    markAbandoned: {
      label: '⚠️ Снять с учёбы',
      description:
        'Снимает студента с учёбы за бездействие: причина снятия `inactivity`, студент получает уведомление; после снятия — карточка потока.',
      hint: 'Снять студента с учёбы за бездействие',
      uc: MarkAbandonedUcDef,
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
      confirm: {
        label: 'Снять студента с учёбы за бездействие?',
        description:
          'Студент будет исключён из группы студентов и получит уведомление.',
      },
    },
    toStream: {
      label: 'К потоку',
      description:
        'Возврат к карточке потока — для входа по ссылке, когда студента не снимают.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  primary: 'markAbandoned',
  catches: [StudentErrors.NOT_STUDYING],
  examples: {
    candidate: {
      label: 'Кандидат на снятие',
      description:
        'Ментор потока, студент учится: доступно «Снять с учёбы» с подтверждением.',
      params: { streamId: STREAM, studentId: STUDENT },
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        studentName: INACTIVITY_EXAMPLE.studentName,
        days: 7,
        inProgress: true,
        canManage: true,
      },
    },
    viewer: {
      label: 'Без прав',
      description:
        'Человек не управляет потоком: действие снятия скрыто, остаётся возврат к карточке.',
      params: { streamId: STREAM, studentId: STUDENT },
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        studentName: INACTIVITY_EXAMPLE.studentName,
        days: 7,
        inProgress: true,
        canManage: false,
      },
    },
    alreadyGone: {
      label: 'Студент уже не учится',
      description:
        'Снятие уже произошло: действие отключено с причиной, экран можно перечитать.',
      params: { streamId: STREAM, studentId: STUDENT },
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        studentName: INACTIVITY_EXAMPLE.studentName,
        days: 12,
        inProgress: false,
        canManage: true,
      },
    },
    noName: {
      label: 'Без имени',
      description:
        'Профиль студента не найден — имени нет, представление пишет «Студент».',
      params: { streamId: STREAM, studentId: STUDENT },
      data: {
        streamTitle: INACTIVITY_EXAMPLE.streamTitle,
        days: 7,
        inProgress: true,
        canManage: true,
      },
    },
    long: {
      label: 'Длинное название и имя',
      description:
        'Длинное название потока и длинное имя студента — проверка лимитов мессенджера.',
      params: { streamId: STREAM, studentId: STUDENT },
      data: {
        streamTitle: LONG_STREAM_TITLE,
        studentName: LONG_STUDENT_NAME,
        days: 7,
        inProgress: true,
        canManage: true,
      },
    },
  },
});
