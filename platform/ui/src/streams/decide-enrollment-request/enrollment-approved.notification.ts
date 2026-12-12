import {
  GetGroupInviteUcDef,
  GetStreamUcDef,
  StudentEvents,
} from '@o-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudyHubScreenDef } from '../../learning/my-study/study-hub.screen';
import { ENROLLMENT_REQUEST_EXAMPLE } from '../shared/enrollment-request-data';
import {
  GROUP_INVITE_EXAMPLE_URL,
  GROUP_INVITE_TEXTS,
  GroupInviteUrlField,
} from '../shared/group-invite-data';
import { LONG_STREAM_TITLE, StreamTitle } from '../shared/inactivity-data';
import { MARKDOWN_STREAM_TITLE } from '../shared/stream-topic-data';

/**
 * Студент узнаёт, что ментор принял его заявку в идущий поток. Получатель —
 * сам студент из события. Ссылка в группу читает `GetGroupInviteUcDef` от имени
 * студента: есть — кнопка «Войти в группу», нет или отказ — уведомление уходит
 * без неё. Ссылка на экран — «Моя учёба» с записью этого потока.
 */
export const EnrollmentApprovedNotificationDef = NotificationDef.define({
  name: 'enrollmentApproved',
  label: 'Заявка принята',
  description:
    'Студенту сообщают, что ментор принял его заявку в идущий поток: название потока; кнопка «Войти в группу» (если школа задала ссылку); ссылка на «Моя учёба» с записью этого потока; у каждой кнопки — строка, что за ней.',
  event: StudentEvents.requestApproved,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetStreamUcDef, GetGroupInviteUcDef],
  data: v.object({
    streamTitle: StreamTitle,
    inviteUrl: v.optional(GroupInviteUrlField),
  }),
  actions: {
    joinGroup: {
      label: GROUP_INVITE_TEXTS.button,
      description:
        'Ссылка школы в группу студентов с заявкой; адреса нет — кнопки нет.',
      link: 'inviteUrl',
    },
  },
  links: () => [StudyHubScreenDef],
  examples: {
    approved: {
      label: 'Заявка принята',
      description:
        'Ментор принял заявку в идущий поток; ссылка на группу есть: она — кнопкой «Войти в группу».',
      data: {
        streamTitle: ENROLLMENT_REQUEST_EXAMPLE.streamTitle,
        inviteUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
    noLink: {
      label: 'Без ссылки на группу',
      description:
        'Ссылки на группу нет: кнопки «Войти в группу» и её строки нет, остаётся «Моя учёба».',
      data: { streamTitle: ENROLLMENT_REQUEST_EXAMPLE.streamTitle },
    },
    long: {
      label: 'Длинное название',
      description:
        'Длинное название потока и ссылка на группу — проверка лимитов сообщения мессенджера.',
      data: {
        streamTitle: LONG_STREAM_TITLE,
        inviteUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Название потока со спецсимволами MarkdownV2 — проверка экранирования.',
      data: { streamTitle: MARKDOWN_STREAM_TITLE },
    },
  },
});
