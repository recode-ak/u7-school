import {
  ApproveJoinRequestUcDef,
  DeclineJoinRequestUcDef,
  GetGroupJoinRequestUcDef,
  GroupParticipantErrors,
} from '@u7-scl/domain/stream/contract';
import { ListMyTasksUcDef } from '@u7-scl/domain/task/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { PersonVo } from '../../profile/shared/person-data';
import { ProfileScreenDef } from '../../profile/view-profile/profile.screen';
import { LONG_STUDENT_NAME } from '../../streams/shared/inactivity-data';
import {
  GROUP_EXAMPLE_IDS,
  GROUP_REQUEST_CONFIRM,
  LONG_NICK,
} from '../../streams/shared/student-group-data';

/** Целое от нуля. */
const count = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

/** Сколько календарных дней дело ждёт: по зоне места, от подачи (нет — от открытия задачи). */
const WaitingDays = count(
  'Календарных дней ожидания по зоне места: от подачи заявки, не прочитана — от открытия задачи',
);

/** Карточка заявки в группу студентов. */
const GroupJoinRequestCard = v.object({
  kind: v.literal('groupJoinRequest'),
  participantId: F.uuid('участника группы — адрес решения'),
  userId: F.uuid('подавшего заявку'),
  person: v.pipe(
    v.optional(PersonVo),
    v.description(
      'Подавший заявку; профиля нет или чтение отказало — поля нет',
    ),
  ),
  requestedAt: v.pipe(
    v.optional(F.timestamp('подачи заявки')),
    v.description('Момент подачи; заявка не прочитана — поля нет'),
  ),
  waitingDays: WaitingDays,
});

/**
 * Виды дел, решённых с карточки: вид адреса строки итога. Имена — как у
 * карточек (`kind` в `data.card`); новый вид — своё имя здесь и своя ветка
 * `decided`.
 */
const DecidedKind = v.pipe(
  v.picklist(['groupJoinRequest']),
  v.description(
    'Вид дела, решённого последним нажатием: заявка в группу студентов',
  ),
);

/** Строка итога решения заявки в группу. */
const GroupJoinRequestDecided = v.object({
  kind: v.literal('groupJoinRequest'),
  outcome: v.pipe(
    v.picklist(['approved', 'declined']),
    v.description('Чем решена заявка: принята или отклонена'),
  ),
  person: v.pipe(
    v.optional(PersonVo),
    v.description('Подавший решённую заявку; профиля нет — поля нет'),
  ),
  already: v.pipe(
    v.boolean(),
    v.description('Дело уже решил кто-то другой, а не это нажатие'),
  ),
});

/** Карточка дела, которое UI не умеет показать: вид не знаком или `refs` не по схеме. */
const OtherCard = v.object({
  kind: v.literal('other'),
  waitingDays: WaitingDays,
});

/** Подавшие и участники примеров: подаёт Алия, следом ждёт Бауыржан. */
const EXAMPLE_PARTICIPANTS = {
  first: GROUP_EXAMPLE_IDS.participant,
  second: GROUP_EXAMPLE_IDS.second,
} as const;
const ALIYA = {
  uuid: '00000000-0000-4000-8000-0000000a0101',
  name: 'Алия Студентова',
  nick: 'aliya_s',
  nameSource: 'given',
} as const;
const BAUYRZHAN = {
  uuid: '00000000-0000-4000-8000-0000000a0102',
  name: 'Бауыржан Ахметов',
  nick: 'baur_a',
  nameSource: 'given',
} as const;

/** Подача заявки примеров: 08.12.2026 09:35 UTC — 14:35 по Уральску. */
const REQUESTED_AT = Date.UTC(2026, 11, 8, 9, 35);

/** Карточка заявки Алии примеров: ждёт 3 дня, имя и ник есть. */
const ALIYA_CARD = {
  kind: 'groupJoinRequest',
  participantId: EXAMPLE_PARTICIPANTS.first,
  userId: ALIYA.uuid,
  person: ALIYA,
  requestedAt: REQUESTED_AT,
  waitingDays: 3,
} as const;

/** Адрес строки итога примеров: решена заявка Алии. */
const DECIDED_ALIYA = {
  decidedKind: 'groupJoinRequest',
  decidedKey: EXAMPLE_PARTICIPANTS.first,
} as const;

/** Карточка заявки Бауыржана примеров: следующая после решённой. */
const BAUYRZHAN_CARD = {
  kind: 'groupJoinRequest',
  participantId: EXAMPLE_PARTICIPANTS.second,
  userId: BAUYRZHAN.uuid,
  person: BAUYRZHAN,
  requestedAt: REQUESTED_AT,
  waitingDays: 3,
} as const;

/**
 * «Мои задачи»: дела, которые ждут решения вызывающего, — по одной карточке,
 * давние первыми. Задачи и страницу отдаёт `ListMyTasksUcDef`; карточку вида
 * дочитывает код экрана у владельца дела: заявка в группу —
 * `GetGroupJoinRequestUcDef`, имя и ник — `GetUsersByIdsUcDef`. Решение —
 * UC потоков; право и статус проверяет домен потоков, гонку организаторов
 * ловят `catches` — экран перечитывается с признаком «уже решено». Строка
 * итога прошлого нажатия приходит параметрами адреса — вид и ключ дела — и
 * сверяется чтением у владельца по виду; задачу решённого дела экран не
 * показывает и не считает, даже если реакция её ещё не закрыла. Параметры
 * адреса недоверены.
 */
export const MyTasksScreenDef = ScreenDef.define({
  name: 'myTasks',
  label: '📋 Мои задачи',
  description:
    'Дела, которые ждут моего решения, по одному: «k из N», карточка дела и кнопки решения. Заявка в группу студентов — кто подал (имя и ник-ссылка) и сколько ждёт, «Принять заявку», «Отклонить заявку» с подтверждением и «Профиль» подавшего; после решения на месте карточки — следующая со строкой итога. Дел нет — «Ничего не ждёт твоего решения»; дело незнакомого вида — карточка без кнопок «реши по сообщению-уведомлению».',
  hint: 'Дела, которые ждут твоего решения',
  params: v.strictObject({
    page: v.optional(
      v.pipe(
        v.number(),
        v.integer(),
        v.minValue(0),
        v.description('Номер карточки с нуля; нет — первая'),
      ),
    ),
    decidedKind: v.optional(DecidedKind),
    decidedKey: v.optional(
      F.uuid(
        'дела, решённого последним нажатием, у владельца: у заявки в группу — участник группы; без вида строки итога нет',
      ),
    ),
    alreadyDecided: v.optional(
      v.pipe(
        v.boolean(),
        v.description(
          'Решение отказало: дело уже решил кто-то другой; нет — решено этим нажатием',
        ),
      ),
    ),
  }),
  reads: [ListMyTasksUcDef, GetGroupJoinRequestUcDef, GetUsersByIdsUcDef],
  data: v.object({
    total: count('Сколько дел ждёт моего решения'),
    page: count('Фактический номер карточки с нуля; дел нет — 0'),
    card: v.pipe(
      v.optional(v.variant('kind', [GroupJoinRequestCard, OtherCard])),
      v.description('Карточка дела страницы; дел нет — поля нет'),
    ),
    decided: v.pipe(
      v.optional(v.variant('kind', [GroupJoinRequestDecided])),
      v.description(
        'Строка итога прошлого нажатия по виду дела: по статусу у владельца; дело ждёт или не прочитано — поля нет',
      ),
    ),
  }),
  actions: {
    approve: {
      label: '✅ Принять заявку',
      description:
        'Принимает заявку карточки: человека пускают в группу студентов; на месте карточки — следующая со строкой итога.',
      hint: 'Пустить в группу студентов школы',
      uc: ApproveJoinRequestUcDef,
    },
    decline: {
      label: '❌ Отклонить заявку',
      description:
        'Отклоняет заявку карточки: человека в группу не пускают, бот ему ничего не пишет; на месте карточки — следующая со строкой итога.',
      hint: 'Отказать — человеку бот ничего не напишет',
      uc: DeclineJoinRequestUcDef,
      confirm: GROUP_REQUEST_CONFIRM.decline,
    },
    profile: {
      label: '👤 Профиль',
      description:
        'Профиль подавшего заявку: имя, достижения, связь с ним; виден, когда профиль прочитан.',
      hint: 'Посмотреть профиль',
      to: (): readonly AnyScreenDef[] => [ProfileScreenDef],
    },
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущее дело — то, что ждёт дольше.',
      hint: 'Вернуться к предыдущему делу',
      to: (): readonly AnyScreenDef[] => [MyTasksScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующее дело — то, что ждёт меньше.',
      hint: 'Показать следующее дело',
      to: (): readonly AnyScreenDef[] => [MyTasksScreenDef],
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
    },
  },
  primary: 'approve',
  catches: [
    GroupParticipantErrors.REQUEST_NOT_PENDING,
    GroupParticipantErrors.NOT_FOUND,
  ],
  exits: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Открываю главное меню.',
    },
  },
  examples: {
    request: {
      label: 'Заявка в группу',
      description:
        'Первое из трёх дел — заявка с именем и ником, ждёт 3 дня: кнопки решения, «Профиль» и «След.».',
      params: {},
      data: { total: 3, page: 0, card: ALIYA_CARD },
    },
    noNick: {
      label: 'Без ника',
      description: 'У подавшего нет ника: имя без скобок.',
      params: {},
      data: {
        total: 3,
        page: 0,
        card: {
          ...ALIYA_CARD,
          person: {
            uuid: ALIYA.uuid,
            name: ALIYA.name,
            nameSource: 'given',
          },
        },
      },
    },
    noProfile: {
      label: 'Без профиля',
      description: 'Профиль подавшего не прочитан: «Без имени», «Профиля» нет.',
      params: {},
      data: {
        total: 3,
        page: 0,
        card: {
          kind: 'groupJoinRequest',
          participantId: EXAMPLE_PARTICIPANTS.first,
          userId: ALIYA.uuid,
          requestedAt: REQUESTED_AT,
          waitingDays: 3,
        },
      },
    },
    today: {
      label: 'Ждёт с сегодня',
      description: 'Заявка подана сегодня: «Ждёт с сегодня.»',
      params: {},
      data: { total: 3, page: 0, card: { ...ALIYA_CARD, waitingDays: 0 } },
    },
    noMoment: {
      label: 'Подача не прочитана',
      description:
        'Заявка не прочитана: дни — от открытия задачи, без «— с …».',
      params: {},
      data: {
        total: 3,
        page: 0,
        card: {
          kind: 'groupJoinRequest',
          participantId: EXAMPLE_PARTICIPANTS.first,
          userId: ALIYA.uuid,
          person: ALIYA,
          waitingDays: 3,
        },
      },
    },
    approvedNext: {
      label: 'Принято, следующее',
      description:
        'Заявку Алии приняли этим нажатием: строка итога над следующей карточкой — последней из двух.',
      params: { page: 1, ...DECIDED_ALIYA },
      data: {
        total: 2,
        page: 1,
        card: BAUYRZHAN_CARD,
        decided: {
          kind: 'groupJoinRequest',
          outcome: 'approved',
          person: ALIYA,
          already: false,
        },
      },
    },
    declinedLast: {
      label: 'Отклонено, дел больше нет',
      description:
        'Последнюю заявку отклонили этим нажатием: строка итога над пустым списком.',
      params: DECIDED_ALIYA,
      data: {
        total: 0,
        page: 0,
        decided: {
          kind: 'groupJoinRequest',
          outcome: 'declined',
          person: ALIYA,
          already: false,
        },
      },
    },
    already: {
      label: 'Уже решено',
      description:
        'Заявку раньше решил другой организатор: «Это дело уже решено» над следующей карточкой.',
      params: { ...DECIDED_ALIYA, alreadyDecided: true },
      data: {
        total: 1,
        page: 0,
        card: BAUYRZHAN_CARD,
        decided: {
          kind: 'groupJoinRequest',
          outcome: 'approved',
          person: ALIYA,
          already: true,
        },
      },
    },
    empty: {
      label: 'Дел нет',
      description: 'Ничего не ждёт решения: только «Главное меню».',
      params: {},
      data: { total: 0, page: 0 },
    },
    other: {
      label: 'Незнакомое дело',
      description:
        'Дело вида, которого UI не знает: «k из N» и подсказка решить по уведомлению, кнопок решения нет.',
      params: {},
      data: { total: 2, page: 0, card: { kind: 'other', waitingDays: 5 } },
    },
    long: {
      label: 'Длинные имя и ник',
      description:
        'Длинные имя и ник подавшего и строка итога — проверка лимитов сообщения мессенджера.',
      params: { page: 1, ...DECIDED_ALIYA },
      data: {
        total: 12,
        page: 1,
        card: {
          ...BAUYRZHAN_CARD,
          person: { ...BAUYRZHAN, name: LONG_STUDENT_NAME, nick: LONG_NICK },
          requestedAt: Date.UTC(2026, 7, 5, 9, 35),
          waitingDays: 128,
        },
        decided: {
          kind: 'groupJoinRequest',
          outcome: 'approved',
          person: { ...ALIYA, name: LONG_STUDENT_NAME, nick: LONG_NICK },
          already: false,
        },
      },
    },
  },
});
