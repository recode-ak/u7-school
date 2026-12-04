import {
  GetActiveStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ENROLL_EXAMPLE, StreamEnrolledFields } from '../shared/enroll-data';
import { GROUP_INVITE_EXAMPLE_URL } from '../shared/group-invite-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * «Вы записаны»: подтверждение записи с названием потока, датой начала и
 * ссылкой школы в группу студентов (`GetGroupInviteUcDef`). Адрес открывается
 * по ссылке, из снимка беседы и руками у любого, поэтому данные показываются
 * только когда живая запись принадлежит этому потоку.
 */
export const StreamEnrolledScreenDef = ScreenDef.define({
  name: 'streamEnrolled',
  label: '✅ Запись прошла',
  description:
    'Подтверждение записи: название потока, дата начала и ссылка школы в группу студентов — только для своей живой записи этого потока (`GetActiveStudentUcDef`).',
  hint: 'Запись прошла: когда начинается учёба и как войти в группу студентов',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetActiveStudentUcDef, GetGroupInviteUcDef],
  data: v.object(StreamEnrolledFields),
  actions: {
    toStudy: {
      label: '🎓 Моя учёба',
      description:
        'Хаб учёбы — только когда запись своя и живая: уводит в учёбу кнопкой меню «🎓 Моя учёба».',
      hint: 'Открыть учёбу: первый шаг и программа модуля',
    },
    toStream: {
      label: 'К потоку',
      description:
        'Возврат в карточку потока — для входа по ссылке, когда пути назад нет.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
      hint: 'Вернуться в главное меню и выбрать другой раздел',
    },
  },
  exits: {
    study: {
      label: 'В мою учёбу',
      description:
        'Человек ушёл с экрана «Вы записаны» в свою учёбу — кнопкой меню «🎓 Моя учёба».',
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню с экрана «Вы записаны».',
    },
  },
  examples: {
    withGroup: {
      label: 'Записан, группа есть',
      description:
        'Живая запись этого потока: название, дата и время начала, место и ссылка школы в группу студентов.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        enrolled: {
          title: ENROLL_EXAMPLE.title,
          startDate: ENROLL_EXAMPLE.startDate,
          venue: ENROLL_EXAMPLE.venue,
          groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
        },
      },
    },
    withoutGroup: {
      label: 'Записан, группы нет',
      description:
        'Живая запись этого потока, ссылки в группу нет: основания нет или школа её не задала.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        enrolled: {
          title: ENROLL_EXAMPLE.title,
          startDate: ENROLL_EXAMPLE.startDate,
        },
      },
    },
    notEnrolled: {
      label: 'Запись не найдена',
      description:
        'Живой записи этого потока нет — ни названия, ни ссылки в группу.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {},
    },
  },
});
