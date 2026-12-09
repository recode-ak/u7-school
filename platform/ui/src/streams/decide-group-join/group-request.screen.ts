import {
  ApproveJoinRequestUcDef,
  DeclineJoinRequestUcDef,
  GetGroupJoinRequestUcDef,
  GroupParticipantErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  PERSON_EXAMPLE_COMMUNITY,
  type PersonContactVo,
} from '../../profile/shared/person-data';
import { ProfileScreenDef } from '../../profile/view-profile/profile.screen';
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

/** Подавший заявку в примерах: имя задано, ник есть; `uuid` — участник адреса. */
const APPLICANT = {
  uuid: PARTICIPANT,
  name: STUDENT_GROUP_EXAMPLE.name,
  nick: STUDENT_GROUP_EXAMPLE.nick,
  nameSource: 'given',
} as const;

/** Связь с человеком примеров: группа сообщества школы. */
const contactOf = (person: PersonContactVo['person']): PersonContactVo => ({
  person,
  communityUrl: PERSON_EXAMPLE_COMMUNITY,
});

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
    'Заявка человека без основания войти в группу студентов: имя с ником или подсказкой связи, момент подачи, причина и действия «Принять», «Отклонить» с подтверждением отказа и «Профиль» подавшего; решённая заявка показывает итог.',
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
    profile: {
      label: '👤 Профиль',
      description:
        'Профиль подавшего заявку: имя, достижения, связь с ним; видна, когда профиль прочитан.',
      hint: 'Посмотреть профиль',
      to: (): readonly AnyScreenDef[] => [ProfileScreenDef],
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
        applicant: contactOf(APPLICANT),
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
      },
    },
    noNick: {
      label: 'Без ника',
      description:
        'У подавшего нет ника: вместо ссылки — подсказка и кнопка группы сообщества.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: contactOf({
          uuid: PARTICIPANT,
          name: STUDENT_GROUP_EXAMPLE.name,
          nameSource: 'given',
        }),
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
      },
    },
    temporary: {
      label: 'Временное имя',
      description:
        'Подавший ещё не указал имя: подпись с пометкой и ником, чтобы найти человека.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: contactOf({
          ...APPLICANT,
          name: 'Аскар',
          nameSource: 'default',
        }),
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
        applicant: contactOf(APPLICANT),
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
        applicant: contactOf(APPLICANT),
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
        applicant: contactOf({
          ...APPLICANT,
          name: LONG_STUDENT_NAME,
          nick: LONG_NICK,
        }),
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
      },
    },
  },
});
