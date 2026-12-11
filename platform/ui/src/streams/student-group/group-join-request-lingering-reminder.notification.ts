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
 * Организаторам школы напоминают о заявке в группу студентов, которая ждёт
 * решения дольше срока (3 дня; константа домена `JOIN_REQUEST_LINGER_MS`).
 * Получателей выбирает `ListSchoolOrganizersUcDef`, имя и ник — из профиля;
 * ссылка ведёт на экран заявки. Не дело «Моих задач»: дело по заявке уже есть.
 */
export const GroupJoinRequestLingeringReminderNotificationDef =
  NotificationDef.define({
    name: 'groupJoinRequestLingeringReminder',
    label: 'Заявка в группу ждёт 3 дня',
    description:
      'Организаторам школы напоминают о заявке человека без основания войти в группу студентов, которая ждёт решения дольше срока: имя и ник из профиля, либо только факт; ссылка на экран решения. Один раз на заявку.',
    event: GroupParticipantEvents.joinRequestLingered,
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
