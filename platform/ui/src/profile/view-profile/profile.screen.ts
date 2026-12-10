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
import { ParticipationVo } from '../shared/participation-data';
import { PersonVo } from '../shared/person-data';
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
  participation: { student: 2, mentor: 1 },
  reviewsReceived: 4,
  communityUrl: COMMUNITY,
} as const;

/** Карточка Аскара: ника нет, поток прошёл, писал модуль. */
const ASKAR_CARD = {
  person: { uuid: ASKAR, name: 'Аскар Нурланов' },
  createdAt: REGISTERED,
  owner: false,
  participation: { student: 1, author: { courses: 0, modules: 2 } },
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
    'Карточка человека: «Это твой профиль» или «Профиль пользователя», имя (временное — «Без имени», как есть), ник-ссылка, в школе с какого дня, сводка участия — сколько потоков учился, сколько вёл, сколько курсов и модулей написал (только то, что есть), число полученных отзывов. Владелец (без userId или со своим) видит «Имя», «Настройки» и «Отзывы мне»; чужой — «Отзывы» и, без ника, подсказку со ссылкой на группу сообщества. Кнопки окон «Студенчество», «Менторство» и «Авторство» — у всех, по участию. Чтения потоков, отзывов, «веду потоки», курсов и модулей декоративны: отказ скрывает свою строку.',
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
    participation: ParticipationVo,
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
            hint: '\nНапиши своё настоящее имя — по нему ментор и одногруппники поймут, с кем учатся и общаются.\n\nНе пиши крутое, но бессмысленное «fxgpp», «1_c00l», «🥰». Лучше простое и честное «Мария».',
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
      label: '🎓 Студенчество',
      description:
        'Окно «Студенчество»: по карточке на поток, где человек учился, — исход, даты, шаги, время. Видно всем, если человек учился.',
      hint: 'Где и как человек учился',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
    },
    mentoring: {
      label: '🧭 Менторство',
      description:
        'Окно «Менторство»: по карточке на поток, который вёл человек, — даты, студенты и их исходы. Видно всем, если человек вёл потоки.',
      hint: 'Какие потоки вёл человек',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    authoring: {
      label: '✍️ Авторство',
      description:
        'Окно «Авторство»: по карточке на курс и опубликованный модуль человека. Видно всем, если человек их написал.',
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
      description: 'Владелец: «Это твой профиль», «Имя» и «Настройки».',
      params: {},
      data: MARINA_CARD,
    },
    ownTemporary: {
      label: 'Свой, имя временное',
      description:
        'Имя ещё не указано: «Без имени», ник — строкой; участия нет.',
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
        participation: {},
        reviewsReceived: 0,
        communityUrl: COMMUNITY,
      },
    },
    other: {
      label: 'Чужой профиль',
      description: 'Чужой с ником: ник-ссылка.',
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
    newcomer: {
      label: 'Новичок',
      description: 'Участия нет; отзывы не прочитались — строк нет.',
      params: { userId: NEWBIE },
      data: {
        person: { uuid: NEWBIE, name: 'Дина Серикова', nick: 'dina_s' },
        createdAt: REGISTERED,
        owner: false,
        participation: {},
        communityUrl: COMMUNITY,
      },
    },
    everything: {
      label: 'Учился, вёл и писал',
      description:
        'Сводка участия целиком: потоки студента, потоки ментора, курсы и модули автора — числа со склонением.',
      params: { userId: MARINA },
      data: {
        ...MARINA_CARD,
        owner: false,
        participation: {
          student: 5,
          mentor: 3,
          author: { courses: 1, modules: 4 },
        },
        reviewsReceived: 12,
      },
    },
  },
});
