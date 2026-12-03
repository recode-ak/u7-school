import {
  GroupParticipantEvents,
  ListSchoolOrganizersUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { GroupRequestScreenDef } from '../decide-group-join/group-request.screen';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  GroupMemberName,
  GroupMemberNick,
  LONG_NICK,
  MARKDOWN_NAME,
  MARKDOWN_NICK,
  STUDENT_GROUP_EXAMPLE,
} from '../shared/student-group-data';

/**
 * Организаторы школы узнают о заявке в группу студентов от человека без
 * основания. Получателей выбирает `ListSchoolOrganizersUcDef` (одно сообщение
 * на человека), имя и ник — из профиля, заведённого регистрацией гостя по
 * заявке; ссылка ведёт на экран заявки.
 */
export const GroupJoinRequestNotificationDef = NotificationDef.define({
  name: 'groupJoinRequest',
  label: 'Заявка в группу студентов',
  description:
    'Организаторам школы сообщают о заявке человека без основания войти в группу студентов: имя и ник из профиля, либо только факт заявки; ссылка на экран решения.',
  event: GroupParticipantEvents.joinRequested,
  recipients: {
    from: 'query',
    uc: ListSchoolOrganizersUcDef,
    input: {},
    fields: ['userId'],
  },
  reads: [GetUsersByIdsUcDef],
  data: v.object({ name: GroupMemberName, nick: GroupMemberNick }),
  links: () => [GroupRequestScreenDef],
  examples: {
    request: {
      label: 'Заявка',
      description: 'Имя и ник подавшего взяты из профиля-гостя.',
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
      description: 'Профиля подавшего нет — сообщение только о факте заявки.',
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
