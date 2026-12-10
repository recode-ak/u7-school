import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  GetUserStudyUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { MentoringRowVo, OutcomeBucketVo } from '../shared/mentoring-data';
import { WindowIndexVo, WindowPageParam } from '../shared/window-page-data';
import { OtherAchievementsVo } from '../shared/window-switch-data';
import { ProfileAuthoringScreenDef } from './profile-authoring.screen';
import { ProfileStudyScreenDef } from './profile-study.screen';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/** Старты и завершения потоков примеров. */
const MARCH = Date.UTC(2026, 2, 1, 5);
const SEPTEMBER = Date.UTC(2026, 8, 1, 5);
const JUNE = Date.UTC(2026, 5, 20, 10);
const DECEMBER = Date.UTC(2026, 11, 20, 10);

/** Поток примеров: идёт, часть студентов снята ментором. */
const AUTUMN = {
  title: 'Fullstack JavaScript — осень',
  status: 'active',
  startDate: SEPTEMBER,
  students: 8,
  outcomes: [
    { status: 'active', count: 6 },
    { status: 'abandoned', cause: 'by_mentor', count: 2 },
  ],
} as const;

/**
 * Окно «🧭 Менторство» карточки человека: по карточке на поток, который он
 * вёл, — даты, студенты и их исходы числами, без мест и сравнений. Итоги за
 * все потоки — на первой карточке. Идентичностей студентов и
 * идентификаторов потоков в данных нет.
 */
export const ProfileMentoringScreenDef = ScreenDef.define({
  name: 'profileMentoring',
  label: '🧭 Менторство',
  description:
    'Потоки, которые вёл человек, по одной карточке, свежие по старту сверху: название и статус, даты, студентов и их исходы; «Поток N из M» и листание. На первой карточке — итоги: различных студентов за все потоки, их исходы и «Отзывов как ментору» — число отзывов студентов о нём (нет таких или чтение не удалось — строки нет). `getUserMentoring` обязательно: отказ — отказ экрана; `listReviewsAbout` декоративно. Остальные участия человека (учёба, курсы и модули) читаются декоративно и дают кнопки других окон.',
  hint: 'Какие потоки вёл человек и как они закончились',
  params: v.strictObject({
    userId: F.uuid('человека, чьё менторство показано'),
    page: WindowPageParam,
  }),
  reads: [
    GetUserMentoringUcDef,
    ListReviewsAboutUcDef,
    GetUserStudyUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    row: v.pipe(
      v.optional(MentoringRowVo),
      v.description('Показанный поток; потоков нет — нет'),
    ),
    index: WindowIndexVo,
    total: F.int('Потоков, которые вёл человек'),
    people: v.pipe(
      v.optional(F.int('Различных студентов')),
      v.description('Различных людей среди участников всех потоков'),
    ),
    outcomes: v.pipe(
      v.array(OutcomeBucketVo),
      v.description('Исходы всех студентов; нулевые не отдаются'),
    ),
    otherAchievements: OtherAchievementsVo,
    reviewsAsMentor: v.pipe(
      v.optional(F.int('Отзывов студентов о человеке как о менторе')),
      v.description('Число отзывов студентов о нём; ноль или отказ — нет'),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущий поток того же ментора.',
      hint: 'Вернуться к более свежему потоку',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующий поток того же ментора.',
      hint: 'Показать более ранний поток',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    study: {
      label: '🎓 Студенчество',
      description:
        'Окно «Студенчество» того же человека; видно, если он учился.',
      hint: 'Где и как человек учился',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
    },
    authoring: {
      label: '✍️ Авторство',
      description:
        'Окно «Авторство» того же человека; видно, если он писал курсы или модули.',
      hint: 'Что написал человек',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
  },
  examples: {
    first: {
      label: 'Первый поток из шести',
      description:
        'Идущий поток и итоги за все потоки: студенты, исходы, отзывы как ментору; листать можно вперёд.',
      params: { userId: MARINA, page: 0 },
      data: {
        row: AUTUMN,
        index: 0,
        total: 6,
        people: 31,
        outcomes: [
          { status: 'advanced', count: 20 },
          { status: 'not_advanced', count: 4 },
          { status: 'abandoned', cause: 'voluntary', count: 5 },
          { status: 'active', count: 2 },
        ],
        reviewsAsMentor: 6,
      },
    },
    finished: {
      label: 'Завершённый поток',
      description:
        'Вторая карточка: поток с датой завершения и исходами; итогов нет — они на первой.',
      params: { userId: MARINA, page: 1 },
      data: {
        row: {
          title: 'Основы JavaScript — весна',
          status: 'completed',
          startDate: MARCH,
          completedAt: JUNE,
          students: 9,
          outcomes: [
            { status: 'advanced', count: 8 },
            { status: 'not_advanced', count: 1 },
          ],
        },
        index: 1,
        total: 6,
        outcomes: [],
      },
    },
    single: {
      label: 'Один поток в наборе',
      description:
        'Единственный поток ещё набирается: студентов нет, исходов нет, отзывов нет; листания нет.',
      params: { userId: MARINA, page: 0 },
      data: {
        row: {
          title: 'Fullstack JavaScript — зима',
          status: 'enrollment',
          startDate: DECEMBER,
          students: 0,
          outcomes: [],
        },
        index: 0,
        total: 1,
        outcomes: [],
      },
    },
    empty: {
      label: 'Потоков нет',
      description: 'Человек не вёл потоков: одна фраза.',
      params: { userId: MARINA, page: 0 },
      data: { index: 0, total: 0, outcomes: [] },
    },
  },
});
