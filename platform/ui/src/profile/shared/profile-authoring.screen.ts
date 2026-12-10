import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudentCardScreenDef } from '../../streams/view-stream-students/student-card.screen';
import { AuthoredItemVo } from '../shared/authoring-data';
import { WindowIndexVo, WindowPageParam } from '../shared/window-page-data';
import { OtherAchievementsVo } from '../shared/window-switch-data';
import { ProfileMentoringScreenDef } from './profile-mentoring.screen';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/**
 * Окно «✍️ Авторство» карточки человека: по карточке на курс и опубликованный
 * модуль, которые он написал, — сначала курсы. Возврат — автокнопка «Назад»
 * беседы.
 */
export const ProfileAuthoringScreenDef = ScreenDef.define({
  name: 'profileAuthoring',
  label: '✍️ Авторство',
  description:
    'Курсы и опубликованные модули человека по одной карточке, сначала курсы: название, у курса — модулей в программе, и сколько потоков по ним шло; «N из M» и листание, на первой карточке — сколько курсов и модулей всего. Курсы и модули читаются обязательно: окно и есть эти данные, отказ любого — отказ экрана; потоки — декоративно, без них строки потоков нет. Остальные участия человека (учёба и потоки ментора) читаются декоративно и дают кнопки других окон.',
  hint: 'Что написал этот человек',
  params: v.strictObject({
    userId: F.uuid('человека, чьё авторство показано'),
    page: WindowPageParam,
  }),
  reads: [
    ListCoursesUcDef,
    ListModulesUcDef,
    ListStreamsUcDef,
    GetUserStudyUcDef,
  ],
  data: v.object({
    item: v.pipe(
      v.optional(AuthoredItemVo),
      v.description('Показанная работа; работ нет — нет'),
    ),
    index: WindowIndexVo,
    courses: F.int('Курсов автора'),
    modules: F.int('Опубликованных модулей автора'),
    otherAchievements: OtherAchievementsVo,
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущая работа того же автора.',
      hint: 'Вернуться к предыдущей работе',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующая работа того же автора.',
      hint: 'Показать следующую работу',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
    study: {
      label: '🎓 Студенчество',
      description:
        'Карточка студента того же человека (вход по человеку); видно, если он учился.',
      hint: 'Где и как человек учился',
      to: (): readonly AnyScreenDef[] => [StudentCardScreenDef],
    },
    mentoring: {
      label: '🧭 Менторство',
      description:
        'Окно «Менторство» того же человека; видно, если он вёл потоки.',
      hint: 'Какие потоки вёл человек',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
  },
  examples: {
    course: {
      label: 'Первый курс',
      description:
        'Курс с программой и потоками; всего два курса и модуль — листать можно вперёд.',
      params: { userId: MARINA, page: 0 },
      data: {
        item: {
          kind: 'course',
          title: 'Основы JavaScript',
          modules: 3,
          streams: 5,
        },
        index: 0,
        courses: 2,
        modules: 1,
      },
    },
    module: {
      label: 'Модуль',
      description:
        'Последняя карточка — опубликованный модуль; потоков по нему не было.',
      params: { userId: MARINA, page: 2 },
      data: {
        item: {
          kind: 'module',
          title: 'Замыкания и область видимости',
          streams: 0,
        },
        index: 2,
        courses: 2,
        modules: 1,
      },
    },
    noStreams: {
      label: 'Потоки не прочитались',
      description:
        'Единственный курс; чтение потоков не удалось — строки потоков нет.',
      params: { userId: MARINA, page: 0 },
      data: {
        item: { kind: 'course', title: 'TypeScript с нуля', modules: 1 },
        index: 0,
        courses: 1,
        modules: 0,
      },
    },
    empty: {
      label: 'Ничего нет',
      description: 'Ни курсов, ни опубликованных модулей: одна фраза.',
      params: { userId: MARINA, page: 0 },
      data: { index: 0, courses: 0, modules: 0 },
    },
  },
});
