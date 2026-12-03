import {
  ApproveJoinRequestUcDef,
  DeclineJoinRequestUcDef,
  GetGroupJoinRequestUcDef,
  GroupParticipantErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  GROUP_EXAMPLE_AT,
  GROUP_EXAMPLE_IDS,
  GROUP_REQUEST_TEXTS,
  GroupRequestFields,
  LONG_NICK,
  STUDENT_GROUP_EXAMPLE,
} from '../shared/student-group-data';

const PARTICIPANT = GROUP_EXAMPLE_IDS.participant;

/**
 * Заявка в группу студентов: организатор решает, пускать ли человека. Заявка
 * и момент подачи — из `GetGroupJoinRequestUcDef` по участнику, имя и ник — из
 * `GetUsersByIdsUcDef`; право решать и статус заявки проверяет домен. Решённая
 * заявка остаётся на экране строкой итога, действий нет; гонку двух
 * организаторов ловят `catches` — экран перечитывается. Адрес — участник:
 * повторная заявка перезаписывает прежнюю, старая ссылка открывает текущую.
 */
export const GroupRequestScreenDef = ScreenDef.define({
  name: 'groupRequest',
  label: 'Заявка в группу студентов',
  description:
    'Заявка человека без основания войти в группу студентов: имя, момент подачи, причина и действия «Принять» и «Отклонить» с подтверждением отказа; решённая заявка показывает итог.',
  hint: 'Реши, пускать ли человека в группу студентов',
  params: v.strictObject({ participantId: F.uuid('участника группы') }),
  reads: [GetGroupJoinRequestUcDef, GetUsersByIdsUcDef],
  data: v.object(GroupRequestFields),
  actions: {
    approve: {
      label: '✅ Принять',
      description:
        'Принимает заявку: человека пускают в группу студентов, он остаётся в ней по решению организатора.',
      hint: 'Пустить в группу студентов школы',
      uc: ApproveJoinRequestUcDef,
    },
    decline: {
      label: '❌ Отклонить',
      description:
        'Отклоняет заявку: человека в группу не пускают, бот ему ничего не пишет.',
      hint: 'Отказать — человеку бот ничего не напишет',
      uc: DeclineJoinRequestUcDef,
      confirm: {
        label: 'Отклонить заявку?',
        description:
          'Человек не попадёт в группу студентов, и бот ему ничего не напишет.',
      },
    },
  },
  primary: 'approve',
  catches: [
    GroupParticipantErrors.NOT_FOUND,
    GroupParticipantErrors.REQUEST_NOT_PENDING,
  ],
  examples: {
    pending: {
      label: 'Ждёт решения',
      description: 'Заявка с именем и ником: доступны «Принять» и «Отклонить».',
      params: { participantId: PARTICIPANT },
      data: {
        name: STUDENT_GROUP_EXAMPLE.name,
        nick: STUDENT_GROUP_EXAMPLE.nick,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
      },
    },
    noProfile: {
      label: 'Без профиля',
      description: 'Профиля подавшего нет — строки с именем нет.',
      params: { participantId: PARTICIPANT },
      data: { requestedAt: GROUP_EXAMPLE_AT.first, status: 'pending' },
    },
    approved: {
      label: 'Принята',
      description: 'Заявку принял организатор: строка итога, действий нет.',
      params: { participantId: PARTICIPANT },
      data: {
        name: STUDENT_GROUP_EXAMPLE.name,
        nick: STUDENT_GROUP_EXAMPLE.nick,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'approved',
        decisionLabel: GROUP_REQUEST_TEXTS.approved,
      },
    },
    declined: {
      label: 'Отклонена',
      description: 'Заявку отклонил организатор: строка итога, действий нет.',
      params: { participantId: PARTICIPANT },
      data: {
        name: STUDENT_GROUP_EXAMPLE.name,
        nick: STUDENT_GROUP_EXAMPLE.nick,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'declined',
        decisionLabel: GROUP_REQUEST_TEXTS.declined,
      },
    },
    long: {
      label: 'Длинное имя и ник',
      description:
        'Длинные имя и ник подавшего — проверка лимитов сообщения мессенджера.',
      params: { participantId: PARTICIPANT },
      data: {
        name: LONG_STUDENT_NAME,
        nick: LONG_NICK,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
      },
    },
  },
});
