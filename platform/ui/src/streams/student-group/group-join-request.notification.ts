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
  examples: GROUP_APPLICANT_EXAMPLES,
});
