import {
  ApproveJoinRequestUcDef,
  DeclineJoinRequestUcDef,
  GetGroupJoinRequestUcDef,
  GroupParticipantErrors,
} from '@o-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@o-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, fieldSkip, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ProfileScreenDef } from '../../profile/view-profile/profile.screen';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  GROUP_DECLINE_NOTE,
  GROUP_DECLINE_SKIP,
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
    'Заявка человека без основания войти в группу студентов: имя с ником-ссылкой (без ника — только имя), момент подачи, причина и действия «Принять», «Отклонить» (шаг необязательного слова организатора вместо подтверждения) и «Профиль» подавшего; строка о закрытом личном чате, если бот не сможет написать подавшему; решённая заявка показывает итог.',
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
        'Отклоняет заявку: человека в группу не пускают, бот пишет ему причину и слово организатора, если оно есть; подтверждение — шаг слова, кнопка «Отклонить без слова» пропускает слово и отклоняет.',
      hint: 'Отказать — бот напишет ему причину',
      uc: DeclineJoinRequestUcDef,
      fields: [
        {
          name: 'note',
          meaning: GROUP_DECLINE_NOTE,
          show: [fieldSkip(GROUP_DECLINE_SKIP)],
        },
      ],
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
        applicant: APPLICANT,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: false,
      },
    },
    noNick: {
      label: 'Без ника',
      description:
        'У подавшего нет ника: строки со ссылкой нет, связаться — через «Профиль».',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: {
          uuid: PARTICIPANT,
          name: STUDENT_GROUP_EXAMPLE.name,
          nameSource: 'given',
        },
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: false,
      },
    },
    temporary: {
      label: 'Временное имя',
      description:
        'Подавший ещё не указал имя: показано как есть — «Без имени».',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: {
          ...APPLICANT,
          name: 'Аскар',
          nameSource: 'default',
        },
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: false,
      },
    },
    noProfile: {
      label: 'Без профиля',
      description: 'Профиля подавшего нет — строки с именем нет.',
      params: { participantId: PARTICIPANT },
      data: {
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: false,
      },
    },
    approved: {
      label: 'Принята',
      description: 'Заявку принял организатор: строка итога, действий нет.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: APPLICANT,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'approved',
        directClosed: false,
        decisionLabel: GROUP_REQUEST_TEXTS.approved,
      },
    },
    declined: {
      label: 'Отклонена',
      description: 'Заявку отклонил организатор: строка итога, действий нет.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: APPLICANT,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'declined',
        directClosed: false,
        decisionLabel: GROUP_REQUEST_TEXTS.declined,
      },
    },
    closed: {
      label: 'Личный чат закрыт',
      description:
        'Подавший закрыл личный чат с ботом: строка «Написать ему бот не сможет», ник — чтобы написать самому.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: APPLICANT,
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: true,
      },
    },
    closedNoNick: {
      label: 'Личный чат закрыт, ника нет',
      description:
        'Личный чат закрыт, а ника нет: «Напиши ему сам, как найдёшь в профиле».',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: {
          uuid: PARTICIPANT,
          name: STUDENT_GROUP_EXAMPLE.name,
          nameSource: 'given',
        },
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: true,
      },
    },
    long: {
      label: 'Длинное имя и ник',
      description:
        'Длинные имя и ник подавшего — проверка лимитов сообщения мессенджера.',
      params: { participantId: PARTICIPANT },
      data: {
        applicant: {
          ...APPLICANT,
          name: LONG_STUDENT_NAME,
          nick: LONG_NICK,
        },
        requestedAt: GROUP_EXAMPLE_AT.first,
        status: 'pending',
        directClosed: false,
      },
    },
  },
});
