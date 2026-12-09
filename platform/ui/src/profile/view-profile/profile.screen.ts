import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { GetUserReviewStatsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import {
  GetUserUcDef,
  RenameUserUcDef,
  USER_NAME_DEFAULT,
} from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ProfileSettingsScreenDef } from '../edit-profile/profile-settings.screen';
import { ACHIEVEMENT_KINDS } from '../shared/achievement-data';
import { PersonVo } from '../shared/person-data';
import { STUDY_ROWS_SHOWN, StudyRowVo } from '../shared/study-data';
import { ProfileMessageScreenDef } from '../write-message/profile-message.screen';
import { ProfileAuthoringScreenDef } from './profile-authoring.screen';
import { ProfileMentoringScreenDef } from './profile-mentoring.screen';
import { ProfileReviewsScreenDef } from './profile-reviews.screen';
import { ProfileStudyScreenDef } from './profile-study.screen';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';
const ASKAR = 'c0a1b2c3-2222-4a5b-8c6d-7e8f90a1b302';
const NEWBIE = 'c0a1b2c3-3333-4a5b-8c6d-7e8f90a1b303';

/** Регистрация человека примеров: 03.03.2026 14:00 по Уральску (UTC+5). */
const REGISTERED = Date.UTC(2026, 2, 3, 9);

/** Группа сообщества школы в примерах. */
const COMMUNITY = 'https://t.me/+communityInvite';

/** Карточка Марины: учится, ведёт поток, получила отзывы. */
const MARINA_CARD = {
  person: {
    uuid: MARINA,
    name: 'Марина Иванова',
    nick: 'marina_u7',
    nameSource: 'given',
  },
  createdAt: REGISTERED,
  owner: true,
  studies: {
    rows: [
      { title: 'Fullstack JavaScript — осень', status: 'active' },
      { title: 'Основы JavaScript — весна', status: 'advanced' },
    ],
    more: 0,
  },
  achievements: ['student', 'mentor'],
  reviewsReceived: 4,
  communityUrl: COMMUNITY,
} as const;

/** Карточка Аскара: ника нет, поток прошёл, писал модуль. */
const ASKAR_CARD = {
  person: { uuid: ASKAR, name: 'Аскар Нурланов' },
  createdAt: REGISTERED,
  owner: false,
  studies: {
    rows: [{ title: 'Основы JavaScript — весна', status: 'not_advanced' }],
    more: 0,
  },
  achievements: ['student', 'author'],
  reviewsReceived: 1,
  communityUrl: COMMUNITY,
} as const;

/**
 * Данные не зависят от `owner`: от него только пометка и действия владельца,
 * поэтому строки свои и чужие одинаковы по построению.
 */
export const ProfileScreenDef = ScreenDef.define({
  name: 'profile',
  label: '👤 Профиль',
  description:
    'Карточка человека: имя (временное — «Без имени», как есть), ник-ссылка, в школе с какого дня, достижения (студент, ментор, автор), до трёх потоков с исходом и «ещё N», число полученных отзывов. Владелец (без userId или со своим) видит пометку «так твой профиль видят другие», «Имя», «Настройки» и «Отзывы мне»; чужой — «Отзывы», «Написать» (сообщение через бота; отключена, если человек остановил бота, — с подсказкой написать по нику или в группе сообщества) и, без ника, подсказку со ссылкой на группу сообщества. Кнопки окон «Учёба», «Менторство» и «Авторство» — у всех, по достижениям. Чтения потоков, отзывов, «веду потоки», курсов и модулей декоративны: отказ скрывает свою строку или достижение.',
  hint: 'Кто этот человек и как с ним связаться',
  params: v.strictObject({
    userId: v.optional(F.uuid('человека, чей профиль открыт; нет — свой')),
  }),
  reads: [
    GetUserUcDef,
    GetUserStudyUcDef,
    GetUserReviewStatsUcDef,
    ListStreamsUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    person: PersonVo,
    createdAt: F.timestamp('регистрации человека'),
    owner: v.pipe(
      v.boolean(),
      v.description('Профиль свой: смотрит сам человек'),
    ),
    studies: v.pipe(
      v.object({
        rows: v.pipe(
          v.array(StudyRowVo),
          v.maxLength(STUDY_ROWS_SHOWN),
          v.description('Первые потоки в порядке сводки учёбы'),
        ),
        more: F.int('Потоков сверх показанных'),
      }),
      v.description('Потоки человека; чтение не удалось — пусто'),
    ),
    achievements: v.pipe(
      v.array(v.picklist(ACHIEVEMENT_KINDS)),
      v.description('Достижения в порядке набора; источника нет — нет вида'),
    ),
    reviewsReceived: v.pipe(
      v.optional(F.int('Полученных отзывов')),
      v.description('Сколько отзывов получил человек; чтение не удалось — нет'),
    ),
    communityUrl: v.pipe(
      v.string(),
      v.description('Ссылка на группу сообщества школы — связь без ника'),
    ),
  }),
  actions: {
    rename: {
      label: '✏️ Имя',
      description:
        'Владелец задаёт своё имя — `renameUser`; непригодное имя получает замечание у поля, пригодное ведёт выходом «Имя сохранено» обратно в карточку.',
      hint: 'Впиши имя, под которым тебя узнают ментор и одногруппники',
      uc: RenameUserUcDef,
      fields: [
        {
          name: 'name',
          meaning: {
            hint: 'Напиши своё настоящее имя — по нему ментор и одногруппники поймут, с кем учатся и общаются. Не подойдут «fxgpp» или «1_c00l». Уважай людей рядом и отвечай за свою учёбу.',
          },
        },
      ],
    },
    settings: {
      label: '⚙️ Настройки',
      description: 'Владелец открывает свои настройки: часовой пояс.',
      to: (): readonly AnyScreenDef[] => [ProfileSettingsScreenDef],
    },
    study: {
      label: '🎓 Учёба',
      description:
        'Окно «Учёба»: потоки человека с исходом, датами, шагами и итоги. Видно всем, у кого есть достижение «студент».',
      hint: 'Где и как человек учился',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
    },
    mentoring: {
      label: '🧑‍🏫 Менторство',
      description:
        'Окно «Менторство»: потоки, которые вёл человек, и исходы студентов. Видно всем, у кого есть достижение «ментор».',
      hint: 'Какие потоки вёл человек',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    authoring: {
      label: '✍️ Авторство',
      description:
        'Окно «Авторство»: курсы и опубликованные модули человека. Видно всем, у кого есть достижение «автор».',
      hint: 'Что написал человек',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
    myReviews: {
      label: '📥 Отзывы мне',
      description:
        'Владелец открывает отзывы о себе (`listMyReviews`); видно, когда число отзывов известно, и при нуле.',
      hint: 'Что обо мне пишут',
      to: (): readonly AnyScreenDef[] => [ProfileReviewsScreenDef],
    },
    reviews: {
      label: '📥 Отзывы',
      description:
        'Чужой открывает отзывы о человеке (`listReviewsAbout`); видно, когда число отзывов известно, и при нуле.',
      hint: 'Что пишут об этом человеке',
      to: (): readonly AnyScreenDef[] => [ProfileReviewsScreenDef],
    },
    message: {
      label: '✉️ Написать',
      description:
        'Чужой открывает форму сообщения человеку через бота; у владельца кнопки нет. Отключена, если человек остановил бота: причина называет его имя, подсказка — другой путь связи.',
      hint: 'Написать человеку через бота',
      to: (): readonly AnyScreenDef[] => [ProfileMessageScreenDef],
    },
  },
  exits: {
    renamed: {
      label: '✅ Имя сохранено',
      description: 'Теперь другие видят тебя под этим именем.',
    },
  },
  examples: {
    own: {
      label: 'Свой профиль',
      description: 'Владелец: пометка «так видят другие», «Имя» и «Настройки».',
      params: {},
      data: MARINA_CARD,
    },
    ownTemporary: {
      label: 'Свой, имя временное',
      description:
        'Имя ещё не указано: «Без имени», ник — строкой; потоков и достижений нет.',
      params: {},
      data: {
        person: {
          uuid: NEWBIE,
          name: USER_NAME_DEFAULT,
          nick: 'newbie_42',
          nameSource: 'default',
        },
        createdAt: REGISTERED,
        owner: true,
        studies: { rows: [], more: 0 },
        achievements: [],
        reviewsReceived: 0,
        communityUrl: COMMUNITY,
      },
    },
    other: {
      label: 'Чужой профиль',
      description: 'Чужой с ником: ник-ссылка и «Написать» через бота.',
      params: { userId: MARINA },
      data: { ...MARINA_CARD, owner: false },
    },
    otherNoNick: {
      label: 'Чужой без ника',
      description:
        'Ника нет: подсказка, как связаться, и кнопка группы сообщества.',
      params: { userId: ASKAR },
      data: ASKAR_CARD,
    },
    otherBlocked: {
      label: 'Чужой, остановил бота',
      description:
        'Есть ник: «Написать» отключена, подсказка — написать по нику.',
      params: { userId: MARINA },
      data: {
        ...MARINA_CARD,
        owner: false,
        person: { ...MARINA_CARD.person, directChannel: 'blocked' },
      },
    },
    otherBlockedNoNick: {
      label: 'Чужой без ника, остановил бота',
      description:
        'Ника нет: «Написать» отключена, подсказка и кнопка группы сообщества.',
      params: { userId: ASKAR },
      data: {
        ...ASKAR_CARD,
        person: { ...ASKAR_CARD.person, directChannel: 'blocked' },
      },
    },
    newcomer: {
      label: 'Новичок',
      description:
        'Ни потоков, ни достижений; отзывы не прочитались — строк нет.',
      params: { userId: NEWBIE },
      data: {
        person: { uuid: NEWBIE, name: 'Дина Серикова', nick: 'dina_s' },
        createdAt: REGISTERED,
        owner: false,
        studies: { rows: [], more: 0 },
        achievements: [],
        communityUrl: COMMUNITY,
      },
    },
    manyStreams: {
      label: 'Много потоков',
      description:
        'Три потока строками, остальные — «и ещё N»; поток не найден — без названия.',
      params: { userId: MARINA },
      data: {
        ...MARINA_CARD,
        owner: false,
        studies: {
          rows: [
            { title: 'Fullstack JavaScript — осень', status: 'active' },
            { status: 'abandoned', cause: 'by_mentor' },
            { title: 'Основы JavaScript — весна', status: 'advanced' },
          ],
          more: 2,
        },
        achievements: ['student', 'mentor', 'author'],
        reviewsReceived: 12,
      },
    },
  },
});
