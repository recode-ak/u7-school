import {
  GroupParticipantEvents,
  ListSchoolOrganizersUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { GroupRequestScreenDef } from '../decide-group-join/group-request.screen';
import {
  GROUP_APPLICANT_EXAMPLES,
  GroupMemberName,
  GroupMemberNick,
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
    examples: GROUP_APPLICANT_EXAMPLES,
  });
