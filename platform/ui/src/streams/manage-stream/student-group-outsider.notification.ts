import {
  ListStreamGroupRecipientsUcDef,
  StreamEvents,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  LONG_NICK,
  MARKDOWN_NAME,
  MARKDOWN_NICK,
  OutsiderName,
  OutsiderNick,
  STUDENT_GROUP_EXAMPLE,
} from '../shared/student-group-data';

/**
 * Ментор идущего потока и организаторы школы узнают, что в группу студентов
 * школы вступил посторонний: он не числится студентом ни одного идущего
 * потока. Событие публикуется на потоке, поэтому получателя выбирает
 * `ListStreamGroupRecipientsUcDef` по `streamId` из payload (организаторы и
 * ментор, без повторов); имя и ник — из профиля, заведённого регистрацией
 * гостя. Ссылки нет: поток в событии условен, а получатель и так знает свои.
 */
export const StudentGroupOutsiderNotificationDef = NotificationDef.define({
  name: 'studentGroupOutsider',
  label: 'Посторонний в группе студентов',
  description:
    'Ментору идущего потока и организаторам школы сообщают, что в группу студентов вступил участник, который не учится ни на одном идущем потоке: имя и ник из профиля, либо только факт вступления.',
  event: StreamEvents.outsiderJoinedGroup,
  recipients: {
    from: 'query',
    uc: ListStreamGroupRecipientsUcDef,
    input: { streamId: 'streamId' },
    fields: ['userId'],
  },
  reads: [GetUsersByIdsUcDef],
  data: v.object({ name: OutsiderName, nick: OutsiderNick }),
  examples: {
    outsider: {
      label: 'Посторонний вступил',
      description: 'Имя и ник вступившего взяты из профиля-гостя.',
      data: {
        name: STUDENT_GROUP_EXAMPLE.name,
        nick: STUDENT_GROUP_EXAMPLE.nick,
      },
    },
    noNick: {
      label: 'Без ника',
      description: 'В профиле нет `username` — строки в скобках нет.',
      data: { name: STUDENT_GROUP_EXAMPLE.name },
    },
    noProfile: {
      label: 'Без профиля',
      description:
        'Профиля вступившего нет — сообщение только о факте вступления.',
      data: {},
    },
    long: {
      label: 'Длинное имя и ник',
      description:
        'Длинные имя и ник — проверка лимитов сообщения мессенджера.',
      data: { name: LONG_STUDENT_NAME, nick: LONG_NICK },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Имя и ник со спецсимволами MarkdownV2 — проверка экранирования.',
      data: { name: MARKDOWN_NAME, nick: MARKDOWN_NICK },
    },
  },
});
