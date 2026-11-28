import {
  GetActiveStudentUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ENROLL_EXAMPLE, StreamEnrolledFields } from '../shared/enroll-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/**
 * «Вы записаны»: подтверждение записи с названием потока, датой начала и
 * ссылкой на группу. Адрес открывается по ссылке, из снимка беседы и руками у
 * любого, поэтому данные показываются только когда живая запись принадлежит
 * этому потоку: ссылку на группу иначе получил бы посторонний.
 */
export const StreamEnrolledScreenDef = ScreenDef.define({
  name: 'streamEnrolled',
  label: '✅ Вы записаны',
  description:
    'Подтверждение записи: название потока, дата начала и ссылка на группу из `GetStreamUcDef` — только для своей живой записи этого потока (`GetActiveStudentUcDef`).',
  hint: 'Запись прошла: когда начинается учёба и где группа студентов',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetActiveStudentUcDef],
  data: v.object(StreamEnrolledFields),
  actions: {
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
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню с экрана «Вы записаны».',
    },
  },
  examples: {
    withGroup: {
      label: 'Записан, группа есть',
      description:
        'Живая запись этого потока: название, дата начала и ссылка на группу.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        enrolled: {
          title: ENROLL_EXAMPLE.title,
          startDate: ENROLL_EXAMPLE.startDate,
          groupInvite: ENROLL_EXAMPLE.groupInvite,
        },
      },
    },
    withoutGroup: {
      label: 'Записан, группы нет',
      description: 'Живая запись этого потока, ссылки на группу у потока нет.',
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
        'Живой записи этого потока нет — ни названия, ни ссылки на группу.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {},
    },
  },
});
